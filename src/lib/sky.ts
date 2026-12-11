import { DayPhase } from '../components/DailyOrbitDial';

export type SkyCover = 'clear' | 'partly-cloudy' | 'cloudy' | 'rain' | 'unknown';

export interface SkyCondition {
  cover: SkyCover;
  cloudPercent: number | null;
  weatherCode: number | null;
  isFallback: boolean;
  label: string;
}

interface CachedSky {
  key: string;
  fetchedAt: number;
  condition: SkyCondition;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
let skyCache: CachedSky | null = null;

// WMO weather interpretation codes representing rain, drizzle, showers, or thunderstorms
const RAIN_WEATHER_CODES = new Set([
  51, 53, 55, 56, 57, // Drizzle & freezing drizzle
  61, 63, 65, 66, 67, // Rain & freezing rain
  80, 81, 82,         // Rain showers
  95, 96, 99,         // Thunderstorm with rain/hail
]);

// WMO weather codes explicitly supported by clear / cloudy / partly-cloudy sky scenes
const CLEAR_OR_CLOUD_WEATHER_CODES = new Set([0, 1, 2, 3]);

export function classifySky(weatherCode: number, cloudCover: number): SkyCondition {
  if (!Number.isFinite(weatherCode) || !Number.isFinite(cloudCover)) {
    return {
      cover: 'unknown',
      cloudPercent: null,
      weatherCode: null,
      isFallback: true,
      label: 'Current Sky',
    };
  }

  const roundedCloud = Math.max(0, Math.min(100, Math.round(cloudCover)));

  if (RAIN_WEATHER_CODES.has(weatherCode)) {
    return {
      cover: 'rain',
      cloudPercent: roundedCloud,
      weatherCode,
      isFallback: false,
      label: 'Rain',
    };
  }

  if (!CLEAR_OR_CLOUD_WEATHER_CODES.has(weatherCode)) {
    // Unsupported condition (e.g. snow, fog, or unknown WMO code): keep safe fallback
    return {
      cover: 'unknown',
      cloudPercent: roundedCloud,
      weatherCode,
      isFallback: true,
      label: 'Current Sky',
    };
  }

  if (weatherCode === 3 || roundedCloud >= 75) {
    return {
      cover: 'cloudy',
      cloudPercent: roundedCloud,
      weatherCode,
      isFallback: false,
      label: 'Cloudy Sky',
    };
  }

  if (weatherCode === 2 || roundedCloud >= 30) {
    return {
      cover: 'partly-cloudy',
      cloudPercent: roundedCloud,
      weatherCode,
      isFallback: false,
      label: 'Partly Cloudy',
    };
  }

  return {
    cover: 'clear',
    cloudPercent: roundedCloud,
    weatherCode,
    isFallback: false,
    label: 'Clear Sky',
  };
}

export function getFallbackSkyCondition(dayPhase: DayPhase): SkyCondition {
  if (dayPhase === 'dawn') {
    return { cover: 'unknown', cloudPercent: null, weatherCode: null, isFallback: true, label: 'Dawn Sky' };
  }
  if (dayPhase === 'day') {
    return { cover: 'unknown', cloudPercent: null, weatherCode: null, isFallback: true, label: 'Daylight' };
  }
  if (dayPhase === 'dusk') {
    return { cover: 'unknown', cloudPercent: null, weatherCode: null, isFallback: true, label: 'Twilight Dusk' };
  }
  return { cover: 'unknown', cloudPercent: null, weatherCode: null, isFallback: true, label: 'Night Sky' };
}

export async function fetchLiveSkyCondition(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<SkyCondition | null> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  if (skyCache && skyCache.key === key && Date.now() - skyCache.fetchedAt < CACHE_TTL_MS) {
    return skyCache.condition;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      lat.toFixed(4)
    )}&longitude=${encodeURIComponent(lng.toFixed(4))}&current=cloud_cover,weather_code`;
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      current?: { cloud_cover?: number; weather_code?: number };
    };
    const cloudCover = data.current?.cloud_cover;
    const weatherCode = data.current?.weather_code;
    if (typeof cloudCover !== 'number' || typeof weatherCode !== 'number') {
      return null;
    }
    const condition = classifySky(weatherCode, cloudCover);
    skyCache = { key, fetchedAt: Date.now(), condition };
    return condition;
  } catch {
    return null;
  }
}
