import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crosshair,
  Globe,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { CITIES, CityLocation, findNearestCity, haversineDistanceKm } from '../data/cities';
import { useLanguage } from '../lib/i18n';
import {
  GpsFix,
  GpsRefinementController,
  PreciseSearchResult,
  ResolvedAddress,
  formatDistanceLabel,
  isGeolocationAlreadyGranted,
  reverseGeocodePrecise,
  roundCoord6,
  searchPrecisePlaces,
  startGpsRefinement,
} from '../lib/geoPrecision';

export interface ActiveLocation {
  name: string;
  country: string;
  lat: number;
  lng: number;
  source: 'city' | 'gps' | 'custom';
  accuracyMeters?: number;
  altitudeMeters?: number | null;
}

interface LocationModalProps {
  open: boolean;
  activeLocation: ActiveLocation;
  onClose: () => void;
  onSelectLocation: (loc: ActiveLocation, suggestedMethod?: CityLocation['defaultMethod']) => void;
}

export function LocationModal({
  open,
  activeLocation,
  onClose,
  onSelectLocation,
}: LocationModalProps) {
  const { lang, t, formatDigits } = useLanguage();
  const [tab, setTab] = useState<'cities' | 'custom'>('cities');
  const [query, setQuery] = useState('');

  // High-precision multi-sample live GPS state
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [liveGpsFix, setLiveGpsFix] = useState<GpsFix | null>(null);
  const [liveGpsAddress, setLiveGpsAddress] = useState<ResolvedAddress | null>(null);
  const [resolvingAddress, setResolvingAddress] = useState(false);

  // Worldwide + GPS-biased place search state
  const [remoteResults, setRemoteResults] = useState<PreciseSearchResult[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);

  // Exact manual coordinate tab state
  const [customName, setCustomName] = useState(activeLocation.name);
  const [customLat, setCustomLat] = useState(activeLocation.lat.toFixed(6));
  const [customLng, setCustomLng] = useState(activeLocation.lng.toFixed(6));
  const [customError, setCustomError] = useState<string | null>(null);

  const gpsControllerRef = useRef<GpsRefinementController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const lastGeocodedRef = useRef<{ lat: number; lng: number } | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  const stopGpsWatch = useCallback(() => {
    gpsControllerRef.current?.cancel();
    gpsControllerRef.current = null;
  }, []);

  const resolveFixAddress = useCallback(
    async (fix: GpsFix, force = false) => {
      // Avoid redundant reverse-geocode requests if position shifted less than 35 meters
      if (!force && lastGeocodedRef.current) {
        const movedMeters =
          haversineDistanceKm(
            lastGeocodedRef.current.lat,
            lastGeocodedRef.current.lng,
            fix.lat,
            fix.lng
          ) * 1000;
        if (movedMeters < 35) return;
      }

      lastGeocodedRef.current = { lat: fix.lat, lng: fix.lng };
      reverseAbortRef.current?.abort();
      const controller = new AbortController();
      reverseAbortRef.current = controller;
      setResolvingAddress(true);

      const resolved = await reverseGeocodePrecise(
        fix.lat,
        fix.lng,
        lang,
        t.locationModal.gpsLocationFallback,
        controller.signal
      );

      if (!controller.signal.aborted) {
        if (resolved) {
          setLiveGpsAddress(resolved);
        }
        setResolvingAddress(false);
      }
    },
    [lang, t.locationModal.gpsLocationFallback]
  );

  const beginGpsAcquisition = useCallback(
    (silentWarmup = false) => {
      if (!('geolocation' in navigator)) {
        if (!silentWarmup) {
          setGeoError(t.locationModal.geoUnsupported);
        }
        return;
      }

      stopGpsWatch();
      setGeoError(null);
      setGeoLoading(true);
      if (!silentWarmup) {
        setLiveGpsFix(null);
        setLiveGpsAddress(null);
        lastGeocodedRef.current = null;
      }

      gpsControllerRef.current = startGpsRefinement({
        maxDurationMs: 9000,
        onUpdate: (fix) => {
          setLiveGpsFix(fix);
          void resolveFixAddress(fix, false);
        },
        onComplete: (finalFix) => {
          setLiveGpsFix(finalFix);
          setGeoLoading(false);
          gpsControllerRef.current = null;
          void resolveFixAddress(finalFix, true);
        },
        onError: (err) => {
          setGeoLoading(false);
          gpsControllerRef.current = null;
          if (!silentWarmup) {
            setGeoError(
              err.code === 1 ? t.locationModal.geoDenied : t.locationModal.geoFailed
            );
          }
        },
      });
    },
    [resolveFixAddress, stopGpsWatch, t.locationModal.geoDenied, t.locationModal.geoFailed, t.locationModal.geoUnsupported]
  );

  // Sync manual form fields and silently warm up live GPS if permission is already granted
  useEffect(() => {
    if (!open) {
      stopGpsWatch();
      reverseAbortRef.current?.abort();
      searchAbortRef.current?.abort();
      setGeoLoading(false);
      return;
    }

    setCustomName(activeLocation.name);
    setCustomLat(activeLocation.lat.toFixed(6));
    setCustomLng(activeLocation.lng.toFixed(6));
    setGeoError(null);

    let cancelled = false;
    void isGeolocationAlreadyGranted().then((granted) => {
      if (granted && !cancelled) {
        beginGpsAcquisition(true);
      }
    });

    return () => {
      cancelled = true;
      stopGpsWatch();
      reverseAbortRef.current?.abort();
    };
  }, [open, activeLocation, beginGpsAcquisition, stopGpsWatch]);

  // Reference coordinates used to bias search results and compute distances
  const gpsReferenceCoords = useMemo(() => {
    if (liveGpsFix) {
      return { lat: liveGpsFix.lat, lng: liveGpsFix.lng };
    }
    if (activeLocation.source === 'gps') {
      return { lat: activeLocation.lat, lng: activeLocation.lng };
    }
    return null;
  }, [liveGpsFix, activeLocation.source, activeLocation.lat, activeLocation.lng]);

  // Built-in cities filtered by query and sorted by proximity when live GPS is active
  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? CITIES.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.country.toLowerCase().includes(q) ||
            c.region.toLowerCase().includes(q)
        )
      : [...CITIES];

    if (!gpsReferenceCoords) {
      return list.map((city) => ({ city, distanceKm: undefined as number | undefined }));
    }

    return list
      .map((city) => ({
        city,
        distanceKm: haversineDistanceKm(
          gpsReferenceCoords.lat,
          gpsReferenceCoords.lng,
          city.lat,
          city.lng
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [query, gpsReferenceCoords]);

  // Worldwide + GPS-biased exact place, street, postcode, and coordinate search
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setRemoteResults([]);
      setRemoteLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setRemoteLoading(true);
      try {
        const results = await searchPrecisePlaces(
          trimmed,
          lang,
          gpsReferenceCoords ?? { lat: activeLocation.lat, lng: activeLocation.lng },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setRemoteResults(results);
        }
      } catch {
        if (!controller.signal.aborted) {
          setRemoteResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setRemoteLoading(false);
        }
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, open, lang, gpsReferenceCoords, activeLocation.lat, activeLocation.lng]);

  if (!open) return null;

  const handleApplyLiveGps = () => {
    if (!liveGpsFix) return;
    stopGpsWatch();
    setGeoLoading(false);

    const nearest = findNearestCity(liveGpsFix.lat, liveGpsFix.lng);
    const finalName =
      liveGpsAddress?.name ??
      (nearest.distanceKm < 25
        ? nearest.city.name
        : `${liveGpsFix.lat.toFixed(5)}°, ${liveGpsFix.lng.toFixed(5)}°`);
    const finalCountry =
      liveGpsAddress?.country ??
      (nearest.distanceKm < 120 ? nearest.city.country : t.locationModal.gpsCoordsFallback);

    onSelectLocation(
      {
        name: finalName,
        country: finalCountry,
        lat: liveGpsFix.lat,
        lng: liveGpsFix.lng,
        source: 'gps',
        accuracyMeters: liveGpsFix.accuracyMeters,
        altitudeMeters: liveGpsFix.altitudeMeters,
      },
      nearest.city.defaultMethod
    );
    onClose();
  };

  const handleFillCustomFromGps = () => {
    if (!liveGpsFix) return;
    setCustomLat(liveGpsFix.lat.toFixed(6));
    setCustomLng(liveGpsFix.lng.toFixed(6));
    if (liveGpsAddress?.name) {
      setCustomName(liveGpsAddress.name);
    }
    setCustomError(null);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const latNum = parseFloat(customLat);
    const lngNum = parseFloat(customLng);
    if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
      setCustomError(t.locationModal.latError);
      return;
    }
    if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      setCustomError(t.locationModal.lngError);
      return;
    }
    setCustomError(null);
    const preciseLat = roundCoord6(latNum);
    const preciseLng = roundCoord6(lngNum);
    const nearest = findNearestCity(preciseLat, preciseLng);
    onSelectLocation(
      {
        name: customName.trim() || t.locationModal.customLocationFallback,
        country: `${Math.abs(preciseLat).toFixed(5)}°${preciseLat >= 0 ? 'N' : 'S'}, ${Math.abs(preciseLng).toFixed(5)}°${preciseLng >= 0 ? 'E' : 'W'}`,
        lat: preciseLat,
        lng: preciseLng,
        source: 'custom',
      },
      nearest.city.defaultMethod
    );
    onClose();
  };

  const qualityLabel = liveGpsFix
    ? liveGpsFix.quality === 'high'
      ? t.locationModal.gpsQualityHigh
      : liveGpsFix.quality === 'good'
        ? t.locationModal.gpsQualityGood
        : t.locationModal.gpsQualityApprox
    : '';

  const qualityColorClass = liveGpsFix
    ? liveGpsFix.quality === 'high'
      ? 'text-[#0B5244] dark:text-[#47C284]'
      : liveGpsFix.quality === 'good'
        ? 'text-[#8F5E14] dark:text-[#E6B65C]'
        : 'text-[#B45309] dark:text-[#FBBF24]'
    : '';

  const headerCoordDecimals = activeLocation.source === 'city' ? 4 : 6;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.locationModal.title}
    >
      <div className="ios-glass-sheet w-full sm:max-w-xl rounded-t-[28px] sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Mobile iOS Sheet Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-0.5" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20" />
        </div>

        {/* Header */}
        <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-serif text-2xl font-semibold text-[#111916] dark:text-[#F2F6F4]">
              {t.locationModal.title}
            </h2>
            <p className="text-xs text-[#4B5B54] dark:text-[#9AA8A1] truncate">
              {formatDigits(activeLocation.name)}
              {activeLocation.source !== 'custom' && activeLocation.country
                ? `, ${formatDigits(activeLocation.country)}`
                : ''}{' '}
              ·{' '}
              <span dir="ltr" className="font-mono tabular-nums">
                {formatDigits(activeLocation.lat.toFixed(headerCoordDecimals))}°,{' '}
                {formatDigits(activeLocation.lng.toFixed(headerCoordDecimals))}°
              </span>
              {activeLocation.accuracyMeters ? ` (±${formatDigits(activeLocation.accuracyMeters)}m)` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.locationModal.closeAria}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#4B5B54] dark:text-[#9AA8A1] hover:text-[#111916] dark:hover:text-[#F2F6F4] transition-colors shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {/* High-Accuracy GPS Section & Mode Switch */}
        <div className="px-6 pt-4 pb-3 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
          {!liveGpsFix ? (
            <button
              type="button"
              onClick={() => beginGpsAcquisition(false)}
              disabled={geoLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-[#0B5244] hover:bg-[#083F34] dark:bg-[#47C284] dark:hover:bg-[#38AD72] text-white dark:text-[#07110D] transition-colors disabled:opacity-75"
            >
              <LocateFixed
                className={`w-4 h-4 ${geoLoading ? 'animate-pulse' : ''}`}
                strokeWidth={2.2}
                aria-hidden="true"
              />
              {geoLoading ? t.locationModal.lockingGps : t.locationModal.detectGps}
            </button>
          ) : (
            <div className="rounded-2xl border border-[#0B5244]/20 dark:border-[#47C284]/20 bg-[#0B5244]/[0.06] dark:bg-[#47C284]/[0.08] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Crosshair
                      className={`w-3.5 h-3.5 shrink-0 ${
                        geoLoading
                          ? 'text-[#0B5244] dark:text-[#47C284] animate-spin'
                          : 'text-[#0B5244] dark:text-[#47C284]'
                      }`}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span className="text-[#111916] dark:text-[#F2F6F4]">
                      {geoLoading
                        ? t.locationModal.gpsRefiningSamples(
                            liveGpsFix.accuracyMeters,
                            liveGpsFix.sampleCount
                          )
                        : t.locationModal.gpsLockedTitle}
                    </span>
                    <span className={`font-semibold ${qualityColorClass}`}>
                      · ±{formatDigits(liveGpsFix.accuracyMeters)}m ({qualityLabel})
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4] truncate">
                    {liveGpsAddress?.name
                      ? `${liveGpsAddress.name}${
                          liveGpsAddress.country ? `, ${liveGpsAddress.country}` : ''
                        }`
                      : resolvingAddress
                        ? t.locationModal.resolvingCity
                        : `${formatDigits(liveGpsFix.lat.toFixed(6))}°, ${formatDigits(liveGpsFix.lng.toFixed(6))}°`}
                  </p>

                  <p className="text-xs text-[#4B5B54] dark:text-[#9AA8A1] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span dir="ltr" className="font-mono tabular-nums">
                      {formatDigits(liveGpsFix.lat.toFixed(6))}°, {formatDigits(liveGpsFix.lng.toFixed(6))}°
                    </span>
                    {liveGpsFix.altitudeMeters !== null && (
                      <span>· {t.locationModal.elevationLabel(liveGpsFix.altitudeMeters)}</span>
                    )}
                    {liveGpsAddress?.detail && (
                      <span className="truncate">· {liveGpsAddress.detail}</span>
                    )}
                  </p>
                </div>
              </div>

              {liveGpsFix.quality === 'approximate' && !geoLoading && (
                <p className="text-xs text-[#92400E] dark:text-[#FCD34D]">
                  {t.locationModal.coarseWarning}
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyLiveGps}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-xl bg-[#0B5244] hover:bg-[#083F34] dark:bg-[#47C284] dark:hover:bg-[#38AD72] text-white dark:text-[#07110D] transition-colors"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.4} aria-hidden="true" />
                  {t.locationModal.applyGps}
                </button>
                <button
                  type="button"
                  onClick={() => beginGpsAcquisition(false)}
                  disabled={geoLoading}
                  className="ios-glass-input inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold rounded-xl text-[#111916] dark:text-[#F2F6F4] hover:opacity-85 transition-opacity disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${geoLoading ? 'animate-spin' : ''}`}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  {t.locationModal.refineGps}
                </button>
              </div>
            </div>
          )}

          {geoError && (
            <p className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">{geoError}</p>
          )}

          <div className="ios-glass-segment inline-flex items-center p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('cities')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                tab === 'cities'
                  ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                  : 'text-[#4B5B54] dark:text-[#9AA8A1]'
              }`}
            >
              {t.locationModal.searchAnyCity}
            </button>
            <button
              type="button"
              onClick={() => setTab('custom')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                tab === 'custom'
                  ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                  : 'text-[#4B5B54] dark:text-[#9AA8A1]'
              }`}
            >
              {t.locationModal.exactCoordinates}
            </button>
          </div>
        </div>

        {tab === 'cities' ? (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-6 py-3 space-y-1.5">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#6B7C76] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.locationModal.searchPlaceholder}
                  className="ios-glass-input w-full h-11 ps-10 pe-4 rounded-xl text-sm text-[#111916] dark:text-[#F2F6F4] placeholder:text-[#7B8B85]"
                />
              </div>
              {gpsReferenceCoords && query.trim().length >= 2 && (
                <p className="text-[11px] font-medium text-[#0B5244] dark:text-[#47C284]">
                  {t.locationModal.nearbyBiasHint}
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4">
              {/* Worldwide + GPS-Biased Exact Matches */}
              {query.trim().length >= 2 && (
                <div>
                  <p className="text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1] mb-1">
                    {remoteLoading
                      ? t.locationModal.searchingWorldwide
                      : t.locationModal.worldwideMatches}
                  </p>
                  {remoteResults.length > 0 && (
                    <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                      {remoteResults.map((place) => {
                        const nearest = findNearestCity(place.lat, place.lng);
                        return (
                          <button
                            key={place.id}
                            type="button"
                            onClick={() => {
                              onSelectLocation(
                                {
                                  name: place.name,
                                  country: place.country || place.subtitle,
                                  lat: place.lat,
                                  lng: place.lng,
                                  source: place.source === 'coordinates' ? 'custom' : 'city',
                                },
                                nearest.city.defaultMethod
                              );
                              onClose();
                            }}
                            className="w-full py-3 min-h-[54px] flex items-center justify-between gap-3 text-start hover:bg-black/[0.04] dark:hover:bg-white/[0.05] -mx-2 px-2 rounded-xl transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Globe
                                className="w-4 h-4 text-[#8F5E14] dark:text-[#E6B65C] shrink-0"
                                strokeWidth={2.2}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4] truncate">
                                  {place.name}
                                </p>
                                <p className="text-xs text-[#4B5B54] dark:text-[#9AA8A1] truncate">
                                  {place.subtitle}
                                </p>
                              </div>
                            </div>
                            <div className="text-end shrink-0 space-y-0.5">
                              {place.distanceKm !== undefined && gpsReferenceCoords && (
                                <p className="text-[11px] font-semibold text-[#0B5244] dark:text-[#47C284] tabular-nums">
                                  {formatDigits(formatDistanceLabel(place.distanceKm, t.qibla.km))}
                                </p>
                              )}
                              <p
                                dir="ltr"
                                className="font-mono tabular-nums text-[11px] text-[#6B7C76] dark:text-[#869B94]"
                              >
                                {formatDigits(place.lat.toFixed(5))}°, {formatDigits(place.lng.toFixed(5))}°
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Built-In Major Cities (sorted nearest-first when GPS is active) */}
              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                {filteredCities.length === 0 && remoteResults.length === 0 && !remoteLoading ? (
                  <div className="py-10 text-center space-y-2">
                    <p className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                      {t.locationModal.noMatchTitle}
                    </p>
                    <p className="text-xs text-[#4B5B54] dark:text-[#9AA8A1]">
                      {t.locationModal.noMatchDesc}
                    </p>
                  </div>
                ) : (
                  filteredCities.map(({ city, distanceKm }) => {
                    const isCurrent =
                      Math.abs(city.lat - activeLocation.lat) < 0.005 &&
                      Math.abs(city.lng - activeLocation.lng) < 0.005;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => {
                          onSelectLocation(
                            {
                              name: city.name,
                              country: city.country,
                              lat: city.lat,
                              lng: city.lng,
                              source: 'city',
                            },
                            city.defaultMethod
                          );
                          onClose();
                        }}
                        className="w-full py-3.5 min-h-[54px] flex items-center justify-between gap-3 text-start hover:bg-black/[0.04] dark:hover:bg-white/[0.05] -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MapPin
                            className="w-4 h-4 text-[#0B5244] dark:text-[#47C284] shrink-0"
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4] truncate">
                              {city.name}
                              {isCurrent && (
                                <span className="ms-2 text-xs text-[#0B5244] dark:text-[#47C284]">
                                  · {t.common.active}
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#4B5B54] dark:text-[#9AA8A1] truncate">
                              {city.country} · {city.region}
                            </p>
                          </div>
                        </div>
                        <div className="text-end shrink-0 space-y-0.5">
                          {distanceKm !== undefined && (
                            <p className="text-[11px] font-semibold text-[#0B5244] dark:text-[#47C284] tabular-nums">
                              {formatDigits(formatDistanceLabel(distanceKm, t.qibla.km))}
                            </p>
                          )}
                          <p
                            dir="ltr"
                            className="font-mono tabular-nums text-[11px] text-[#6B7C76] dark:text-[#869B94]"
                          >
                            {formatDigits(city.lat.toFixed(4))}°, {formatDigits(city.lng.toFixed(4))}°
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCustomSubmit} className="p-6 space-y-4">
            {liveGpsFix && (
              <button
                type="button"
                onClick={handleFillCustomFromGps}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-xl border border-[#0B5244]/25 dark:border-[#47C284]/25 bg-[#0B5244]/[0.06] dark:bg-[#47C284]/[0.08] text-[#0B5244] dark:text-[#47C284] hover:opacity-85 transition-opacity"
              >
                <Crosshair className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                {t.locationModal.fillFromGps} ({formatDigits(liveGpsFix.lat.toFixed(6))}°,{' '}
                {formatDigits(liveGpsFix.lng.toFixed(6))}°)
              </button>
            )}
            <div>
              <label
                htmlFor="custom-loc-name"
                className="block text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1] mb-1.5"
              >
                {t.locationModal.locationLabel}
              </label>
              <input
                id="custom-loc-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={t.locationModal.locationPlaceholder}
                className="ios-glass-input w-full h-11 px-3.5 rounded-xl text-sm text-[#111916] dark:text-[#F2F6F4]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="custom-lat"
                  className="block text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1] mb-1.5"
                >
                  {t.locationModal.latitudeLabel}
                </label>
                <input
                  id="custom-lat"
                  type="number"
                  step="any"
                  dir="ltr"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  className="ios-glass-input w-full h-11 px-3.5 rounded-xl text-sm font-mono tabular-nums text-[#111916] dark:text-[#F2F6F4]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-lng"
                  className="block text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1] mb-1.5"
                >
                  {t.locationModal.longitudeLabel}
                </label>
                <input
                  id="custom-lng"
                  type="number"
                  step="any"
                  dir="ltr"
                  value={customLng}
                  onChange={(e) => setCustomLng(e.target.value)}
                  className="ios-glass-input w-full h-11 px-3.5 rounded-xl text-sm font-mono tabular-nums text-[#111916] dark:text-[#F2F6F4]"
                />
              </div>
            </div>
            {customError && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">{customError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 min-h-[44px] text-sm font-semibold rounded-xl bg-[#0B5244] hover:bg-[#083F34] dark:bg-[#47C284] dark:hover:bg-[#38AD72] text-white dark:text-[#07110D] transition-colors"
            >
              {t.locationModal.saveCoordinates}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
