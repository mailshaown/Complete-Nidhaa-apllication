import { DayPhase } from '../components/DailyOrbitDial';

export type SkyCover = 'clear' | 'partly-cloudy' | 'cloudy';

export interface SkyCondition {
  cover: SkyCover;
  cloudPercent: number | null;
  label: string;
}

interface CachedSky {
  key: string;
  fetchedAt: number;
  condition: SkyCondition;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
let skyCache: CachedSky | null = null;

function classifySky(weatherCode: number, cloudCover: number): SkyCondition {
  if (weatherCode >= 45 || cloudCover >= 75 || weatherCode === 3) {
    return {
      cover: 'cloudy',
      cloudPercent: Math.round(cloudCover),
      label: weatherCode >= 51 ? 'Overcast & Rain' : 'Cloudy Sky',
    };
  }
  if (weatherCode === 2 || cloudCover >= 30) {
    return {
      cover: 'partly-cloudy',
      cloudPercent: Math.round(cloudCover),
      label: 'Partly Cloudy',
    };
  }
  return {
    cover: 'clear',
    cloudPercent: Math.round(cloudCover),
    label: 'Clear Sky',
  };
}

export function getFallbackSkyCondition(dayPhase: DayPhase): SkyCondition {
  if (dayPhase === 'dawn') return { cover: 'clear', cloudPercent: null, label: 'Dawn Sky' };
  if (dayPhase === 'day') return { cover: 'clear', cloudPercent: null, label: 'Clear Daylight' };
  if (dayPhase === 'dusk') return { cover: 'partly-cloudy', cloudPercent: null, label: 'Twilight Dusk' };
  return { cover: 'clear', cloudPercent: null, label: 'Clear Night' };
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
