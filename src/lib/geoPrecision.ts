import { haversineDistanceKm } from '../data/cities';
import { LanguageCode } from './i18n';

export type GpsQualityTier = 'high' | 'good' | 'approximate';

export interface GpsFix {
  lat: number;
  lng: number;
  accuracyMeters: number;
  altitudeMeters: number | null;
  sampleCount: number;
  quality: GpsQualityTier;
  timestamp: number;
  isFinal: boolean;
}

export interface ResolvedAddress {
  name: string;
  detail?: string;
  country: string;
}

export interface PreciseSearchResult {
  id: string;
  name: string;
  subtitle: string;
  country: string;
  lat: number;
  lng: number;
  source: 'nominatim' | 'open-meteo' | 'coordinates';
  distanceKm?: number;
}

interface WeightedSample {
  lat: number;
  lng: number;
  accuracy: number;
  altitude: number | null;
  timestamp: number;
}

export function roundCoord6(val: number): number {
  return Math.round(val * 1e6) / 1e6;
}

export function classifyGpsQuality(accuracyMeters: number): GpsQualityTier {
  if (accuracyMeters <= 20) return 'high';
  if (accuracyMeters <= 65) return 'good';
  return 'approximate';
}

export function formatDistanceLabel(km: number, kmUnit: string): string {
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000))} m`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} ${kmUnit}`;
  }
  return `${Math.round(km).toLocaleString()} ${kmUnit}`;
}

/**
 * Parses direct coordinate input such as:
 *   "23.792534, 90.407812"
 *   "21.4225° N, 39.8262° E"
 *   "40.7128 -74.0060"
 */
export function parseCoordinateQuery(raw: string): { lat: number; lng: number } | null {
  const cleaned = raw.trim();
  const match = cleaned.match(
    /^([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NSns])?[\s,;]+([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EWew])?$/
  );
  if (!match) return null;

  let lat = parseFloat(match[1]);
  const latHem = match[2]?.toUpperCase();
  let lng = parseFloat(match[3]);
  const lngHem = match[4]?.toUpperCase();

  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (latHem === 'S' && lat > 0) lat = -lat;
  if (latHem === 'N' && lat < 0) lat = Math.abs(lat);
  if (lngHem === 'W' && lng > 0) lng = -lng;
  if (lngHem === 'E' && lng < 0) lng = Math.abs(lng);

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat: roundCoord6(lat), lng: roundCoord6(lng) };
}

function computeWeightedFix(samples: WeightedSample[], isFinal: boolean): GpsFix {
  let weightSum = 0;
  let latSum = 0;
  let lngSum = 0;
  let bestAcc = Infinity;
  let altWeightSum = 0;
  let altSum = 0;
  let latestTs = 0;

  for (const s of samples) {
    const acc = Math.max(s.accuracy, 2);
    const weight = 1 / (acc * acc);
    weightSum += weight;
    latSum += s.lat * weight;
    lngSum += s.lng * weight;
    if (acc < bestAcc) bestAcc = acc;
    if (s.timestamp > latestTs) latestTs = s.timestamp;
    if (s.altitude !== null && Number.isFinite(s.altitude)) {
      altWeightSum += weight;
      altSum += s.altitude * weight;
    }
  }

  const combinedVarAcc = 1 / Math.sqrt(weightSum);
  // Never claim accuracy tighter than 80% of the sharpest physical sensor fix
  const effectiveAcc = Math.max(
    1,
    Math.round(Math.max(bestAcc * 0.8, Math.min(bestAcc, combinedVarAcc)))
  );

  return {
    lat: roundCoord6(latSum / weightSum),
    lng: roundCoord6(lngSum / weightSum),
    accuracyMeters: effectiveAcc,
    altitudeMeters: altWeightSum > 0 ? Math.round(altSum / altWeightSum) : null,
    sampleCount: samples.length,
    quality: classifyGpsQuality(effectiveAcc),
    timestamp: latestTs || Date.now(),
    isFinal,
  };
}

export interface GpsRefinementController {
  cancel: () => void;
}

/**
 * Acquires high-precision device GPS coordinates via multi-sample watchPosition
 * with stale-fix rejection, accuracy-tier upgrades, outlier rejection, and
 * inverse-variance weighted averaging.
 */
export function startGpsRefinement(options: {
  maxDurationMs?: number;
  onUpdate: (fix: GpsFix) => void;
  onComplete: (fix: GpsFix) => void;
  onError: (error: GeolocationPositionError) => void;
}): GpsRefinementController {
  const maxDurationMs = options.maxDurationMs ?? 9000;
  let settled = false;
  let freshSamples: WeightedSample[] = [];
  let staleFallback: WeightedSample | null = null;
  let bestFreshAcc = Infinity;

  const stopAll = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    window.clearTimeout(maxTimer);
    window.clearTimeout(graceTimer);
  };

  const finishWithCurrent = () => {
    if (settled) return;
    const pool = freshSamples.length > 0 ? freshSamples : staleFallback ? [staleFallback] : [];
    if (pool.length === 0) return;
    settled = true;
    stopAll();
    const finalFix = computeWeightedFix(pool, true);
    options.onUpdate(finalFix);
    options.onComplete(finalFix);
  };

  const handlePosition = (pos: GeolocationPosition) => {
    if (settled) return;

    const ageMs = Date.now() - pos.timestamp;
    const sample: WeightedSample = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: Math.max(1, pos.coords.accuracy || 100),
      altitude: typeof pos.coords.altitude === 'number' ? pos.coords.altitude : null,
      timestamp: pos.timestamp || Date.now(),
    };

    // Ignore stale cached readings (> 25s old) if we can wait for a fresh satellite fix
    if (ageMs > 25000 && freshSamples.length === 0) {
      if (!staleFallback || sample.accuracy < staleFallback.accuracy) {
        staleFallback = sample;
        options.onUpdate(computeWeightedFix([staleFallback], false));
      }
      return;
    }

    // If a significantly sharper accuracy tier arrives (e.g., cell -> GPS), discard older coarse fixes
    if (freshSamples.length > 0 && sample.accuracy < bestFreshAcc * 0.45) {
      freshSamples = [sample];
      bestFreshAcc = sample.accuracy;
    } else if (freshSamples.length > 0) {
      // Discard noisy regression samples much worse than our established lock
      if (bestFreshAcc <= 60 && sample.accuracy > bestFreshAcc * 2.5) {
        return;
      }

      // Check spatial jump against current centroid
      const current = computeWeightedFix(freshSamples, false);
      const jumpMeters = haversineDistanceKm(current.lat, current.lng, sample.lat, sample.lng) * 1000;
      const maxAllowedJump = Math.max(sample.accuracy * 3, 250);
      if (jumpMeters > maxAllowedJump && sample.accuracy >= bestFreshAcc) {
        return;
      }

      freshSamples = [...freshSamples.slice(-5), sample];
      if (sample.accuracy < bestFreshAcc) {
        bestFreshAcc = sample.accuracy;
      }
    } else {
      freshSamples = [sample];
      bestFreshAcc = sample.accuracy;
    }

    const fix = computeWeightedFix(freshSamples, false);
    options.onUpdate(fix);

    // Converge early once we achieve a verified multi-sample sharp lock
    if (
      (freshSamples.length >= 3 && fix.accuracyMeters <= 12) ||
      (freshSamples.length >= 4 && fix.accuracyMeters <= 22) ||
      (freshSamples.length >= 2 && fix.accuracyMeters <= 6)
    ) {
      finishWithCurrent();
    }
  };

  const handleError = (err: GeolocationPositionError) => {
    if (settled) return;

    // If we already collected at least one valid sample, settle with our best fix
    if (freshSamples.length > 0 || staleFallback) {
      finishWithCurrent();
      return;
    }

    if (err.code === err.PERMISSION_DENIED) {
      settled = true;
      stopAll();
      options.onError(err);
      return;
    }

    // Fallback to standard geolocation for desktops/browsers without strict GPS hardware
    stopAll();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settled) return;
        settled = true;
        const fix = computeWeightedFix(
          [
            {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: Math.max(1, pos.coords.accuracy || 150),
              altitude: typeof pos.coords.altitude === 'number' ? pos.coords.altitude : null,
              timestamp: pos.timestamp || Date.now(),
            },
          ],
          true
        );
        options.onUpdate(fix);
        options.onComplete(fix);
      },
      (err2) => {
        if (settled) return;
        settled = true;
        options.onError(err2);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
    );
  };

  let watchId: number | null = navigator.geolocation.watchPosition(
    handlePosition,
    handleError,
    {
      enableHighAccuracy: true,
      timeout: 18000,
      maximumAge: 0,
    }
  );

  // After maxDurationMs, finalize with the sharpest weighted lock collected so far
  const maxTimer = window.setTimeout(() => {
    if (!settled && (freshSamples.length > 0 || staleFallback)) {
      finishWithCurrent();
    }
  }, maxDurationMs);

  // Absolute failsafe if watchPosition never emits anything
  const graceTimer = window.setTimeout(() => {
    if (!settled && freshSamples.length === 0 && staleFallback) {
      finishWithCurrent();
    }
  }, maxDurationMs + 3500);

  return {
    cancel: () => {
      settled = true;
      stopAll();
    },
  };
}

/**
 * Checks whether geolocation permission is already granted without prompting the user.
 */
export async function isGeolocationAlreadyGranted(): Promise<boolean> {
  try {
    if (!('permissions' in navigator) || typeof navigator.permissions.query !== 'function') {
      return false;
    }
    const status = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    return status.state === 'granted';
  } catch {
    return false;
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener('abort', onParentAbort, { once: true });

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Reverse-geocodes exact coordinates at neighborhood/street zoom (zoom=18) using
 * OpenStreetMap Nominatim and BigDataCloud in parallel for hyper-local accuracy.
 */
export async function reverseGeocodePrecise(
  lat: number,
  lng: number,
  lang: LanguageCode,
  gpsFallback: string,
  signal?: AbortSignal
): Promise<ResolvedAddress | null> {
  const latStr = encodeURIComponent(lat.toFixed(6));
  const lngStr = encodeURIComponent(lng.toFixed(6));

  type NominatimReverse = {
    address?: {
      neighbourhood?: string;
      quarter?: string;
      suburb?: string;
      city_district?: string;
      borough?: string;
      hamlet?: string;
      village?: string;
      town?: string;
      city?: string;
      municipality?: string;
      county?: string;
      state?: string;
      postcode?: string;
      road?: string;
      country?: string;
      country_code?: string;
      'ISO3166-2-lvl4'?: string;
    };
  };

  type BigDataCloudReverse = {
    city?: string;
    locality?: string;
    principalSubdivision?: string;
    principalSubdivisionCode?: string;
    countryName?: string;
    countryCode?: string;
    postcode?: string;
  };

  const [nomData, bdcData] = await Promise.all([
    fetchJsonWithTimeout<NominatimReverse>(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latStr}&lon=${lngStr}&zoom=18&addressdetails=1&accept-language=${lang}`,
      4500,
      signal
    ),
    fetchJsonWithTimeout<BigDataCloudReverse>(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latStr}&longitude=${lngStr}&localityLanguage=${lang}`,
      4000,
      signal
    ),
  ]);

  if (nomData?.address) {
    const a = nomData.address;
    const microArea = a.neighbourhood || a.quarter || a.suburb || a.city_district || a.borough;
    const cityArea = a.city || a.town || a.village || a.municipality || a.hamlet || a.county;
    const countryCode = a.country_code?.toUpperCase();
    const stateCode =
      countryCode === 'US' || countryCode === 'CA' || countryCode === 'AU'
        ? a['ISO3166-2-lvl4']?.split('-')[1]
        : undefined;

    let name = '';
    if (microArea && cityArea && microArea.toLowerCase() !== cityArea.toLowerCase()) {
      name = `${microArea}, ${cityArea}`;
    } else if (cityArea) {
      name = stateCode ? `${cityArea}, ${stateCode}` : cityArea;
    } else if (microArea) {
      name = microArea;
    } else if (a.state) {
      name = a.state;
    }

    if (name) {
      const detailParts = [a.road, a.postcode, a.state && !name.includes(a.state) ? a.state : undefined]
        .filter((part): part is string => Boolean(part && part.trim().length > 0));
      return {
        name,
        detail: detailParts.length > 0 ? detailParts.slice(0, 2).join(' · ') : undefined,
        country: a.country || bdcData?.countryName || gpsFallback,
      };
    }
  }

  if (bdcData) {
    const city = bdcData.city || bdcData.locality || bdcData.principalSubdivision;
    if (city) {
      const stateCode =
        bdcData.countryCode === 'US' || bdcData.countryCode === 'CA' || bdcData.countryCode === 'AU'
          ? bdcData.principalSubdivisionCode?.split('-')[1]
          : undefined;
      const localityDistinct =
        bdcData.locality &&
        bdcData.city &&
        bdcData.locality.toLowerCase() !== bdcData.city.toLowerCase();

      const formattedName = localityDistinct
        ? `${bdcData.locality}, ${bdcData.city}`
        : stateCode
          ? `${city}, ${stateCode}`
          : city;

      const detailParts = [bdcData.postcode, bdcData.principalSubdivision]
        .filter((part): part is string => Boolean(part && !formattedName.includes(part)));

      return {
        name: formattedName,
        detail: detailParts.length > 0 ? detailParts.join(' · ') : undefined,
        country: bdcData.countryName || bdcData.principalSubdivision || gpsFallback,
      };
    }
  }

  return null;
}

/**
 * Searches exact streets, neighborhoods, postcodes, landmarks, towns, and cities worldwide
 * using Nominatim (biased around user's GPS when available) + Open-Meteo in parallel,
 * returning 6-decimal coordinates and distance from the user's device GPS.
 */
export async function searchPrecisePlaces(
  query: string,
  lang: LanguageCode,
  biasCoords: { lat: number; lng: number } | null,
  signal?: AbortSignal
): Promise<PreciseSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  // Direct coordinate input support (e.g. "23.792534, 90.407812")
  const parsedCoords = parseCoordinateQuery(trimmed);
  if (parsedCoords) {
    const resolved = await reverseGeocodePrecise(
      parsedCoords.lat,
      parsedCoords.lng,
      lang,
      '',
      signal
    );
    const distanceKm = biasCoords
      ? haversineDistanceKm(biasCoords.lat, biasCoords.lng, parsedCoords.lat, parsedCoords.lng)
      : undefined;
    return [
      {
        id: `coords-${parsedCoords.lat}-${parsedCoords.lng}`,
        name: resolved?.name || `${parsedCoords.lat.toFixed(6)}°, ${parsedCoords.lng.toFixed(6)}°`,
        subtitle: resolved?.detail
          ? `${resolved.detail}${resolved.country ? ` · ${resolved.country}` : ''}`
          : resolved?.country || `${parsedCoords.lat.toFixed(6)}°, ${parsedCoords.lng.toFixed(6)}°`,
        country: resolved?.country || '',
        lat: parsedCoords.lat,
        lng: parsedCoords.lng,
        source: 'coordinates',
        distanceKm,
      },
    ];
  }

  // Construct proximity viewbox (±0.45 deg ~ 50km) around user's GPS/active coordinates
  // bounded=0 allows global queries to return matches everywhere while boosting local matches
  const viewboxParam = biasCoords
    ? `&viewbox=${(biasCoords.lng - 0.45).toFixed(4)},${(biasCoords.lat + 0.45).toFixed(4)},${(
        biasCoords.lng + 0.45
      ).toFixed(4)},${(biasCoords.lat - 0.45).toFixed(4)}&bounded=0`
    : '';

  type NominatimItem = {
    place_id: number;
    lat: string;
    lon: string;
    name?: string;
    display_name: string;
    address?: {
      road?: string;
      neighbourhood?: string;
      suburb?: string;
      city_district?: string;
      village?: string;
      town?: string;
      city?: string;
      state?: string;
      postcode?: string;
      country?: string;
    };
  };

  type OpenMeteoResponse = {
    results?: {
      id: number;
      name: string;
      admin1?: string;
      admin2?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }[];
  };

  const [nomResults, omData] = await Promise.all([
    fetchJsonWithTimeout<NominatimItem[]>(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        trimmed
      )}&addressdetails=1&limit=7&accept-language=${lang}${viewboxParam}`,
      5000,
      signal
    ),
    fetchJsonWithTimeout<OpenMeteoResponse>(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=6&language=${lang}&format=json`,
      4000,
      signal
    ),
  ]);

  const combined: PreciseSearchResult[] = [];

  for (const item of nomResults ?? []) {
    const lat = roundCoord6(parseFloat(item.lat));
    const lng = roundCoord6(parseFloat(item.lon));
    if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

    const a = item.address;
    const primaryName =
      item.name?.trim() ||
      a?.neighbourhood ||
      a?.suburb ||
      a?.town ||
      a?.city ||
      item.display_name.split(',')[0].trim();

    const localityParts = [
      a?.suburb && a.suburb !== primaryName ? a.suburb : undefined,
      a?.city && a.city !== primaryName ? a.city : a?.town && a.town !== primaryName ? a.town : undefined,
      a?.state && a.state !== primaryName ? a.state : undefined,
      a?.postcode,
      a?.country,
    ].filter((p): p is string => Boolean(p && p.trim().length > 0));

    const dedupedSubtitle = Array.from(new Set(localityParts)).join(', ');
    const citySuffix =
      a?.city && a.city !== primaryName && !primaryName.includes(a.city)
        ? `, ${a.city}`
        : a?.state && !a?.city && a.state !== primaryName
          ? `, ${a.state}`
          : '';

    const distanceKm = biasCoords
      ? haversineDistanceKm(biasCoords.lat, biasCoords.lng, lat, lng)
      : undefined;

    combined.push({
      id: `nom-${item.place_id}`,
      name: `${primaryName}${citySuffix}`,
      subtitle: dedupedSubtitle || item.display_name,
      country: a?.country || '',
      lat,
      lng,
      source: 'nominatim',
      distanceKm,
    });
  }

  for (const r of omData?.results ?? []) {
    const lat = roundCoord6(r.latitude);
    const lng = roundCoord6(r.longitude);

    // Deduplicate against higher-detail Nominatim matches within 2.5km with same base name
    const duplicate = combined.some(
      (existing) =>
        haversineDistanceKm(existing.lat, existing.lng, lat, lng) < 2.5 &&
        existing.name.toLowerCase().includes(r.name.toLowerCase())
    );
    if (duplicate) continue;

    const subtitleParts = [r.admin2, r.admin1, r.country].filter(
      (p): p is string => Boolean(p && p !== r.name)
    );
    const distanceKm = biasCoords
      ? haversineDistanceKm(biasCoords.lat, biasCoords.lng, lat, lng)
      : undefined;

    combined.push({
      id: `om-${r.id}`,
      name: r.admin1 && r.admin1 !== r.name ? `${r.name}, ${r.admin1}` : r.name,
      subtitle: Array.from(new Set(subtitleParts)).join(', ') || (r.country ?? ''),
      country: r.country ?? '',
      lat,
      lng,
      source: 'open-meteo',
      distanceKm,
    });
  }

  // If we have a GPS fix, gently bubble nearby exact matches (< 50km) to the top
  if (biasCoords) {
    combined.sort((a, b) => {
      const aNear = (a.distanceKm ?? Infinity) < 50 ? 0 : 1;
      const bNear = (b.distanceKm ?? Infinity) < 50 ? 0 : 1;
      if (aNear !== bNear) return aNear - bNear;
      if (aNear === 0 && bNear === 0) {
        return (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity);
      }
      return 0;
    });
  }

  return combined.slice(0, 10);
}
