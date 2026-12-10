import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';
import { CalcMethodId, haversineDistanceKm } from '../data/cities';

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type MadhabId = 'shafi' | 'hanafi';
export type HighLatId = 'middleOfTheNight' | 'seventhOfTheNight' | 'twilightAngle';
export type AlertMode = 'adhan' | 'chime' | 'silent';

export interface PrayerAdjustments {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface PrayerSettings {
  method: CalcMethodId;
  madhab: MadhabId;
  highLatitudeRule: HighLatId;
  timeFormat: '12h' | '24h';
  adjustments: PrayerAdjustments;
  hijriOffset: number;
  jumuahTime: string | null;
}

export interface PrayerEntry {
  key: PrayerKey;
  name: string;
  arabicName: string;
  time: Date;
  isObligatory: boolean;
  description: string;
}

export interface DayPrayerSchedule {
  date: Date;
  isFriday: boolean;
  astronomicalDhuhr: Date;
  entries: PrayerEntry[];
  sunnah: {
    middleOfTheNight: Date;
    lastThirdOfTheNight: Date;
  };
  currentPrayer: PrayerKey | null;
  nextPrayer: PrayerEntry;
  isNextTomorrow: boolean;
  progressPercent: number;
}

export const KAABA_COORDS = { lat: 21.4225, lng: 39.8262 };

export const CALCULATION_METHODS: { id: CalcMethodId; name: string; region: string; angles: string }[] = [
  { id: 'MuslimWorldLeague', name: 'Muslim World League', region: 'Europe, Far East, parts of US', angles: '18° / 17°' },
  { id: 'NorthAmerica', name: 'ISNA (North America)', region: 'United States & Canada', angles: '15° / 15°' },
  { id: 'UmmAlQura', name: 'Umm Al-Qura University', region: 'Makkah & Arabian Peninsula', angles: '18.5° / 90m' },
  { id: 'Egyptian', name: 'Egyptian General Authority', region: 'Egypt, Africa, Syria, Lebanon', angles: '19.5° / 17.5°' },
  { id: 'Karachi', name: 'University of Islamic Sciences', region: 'Pakistan, Bangladesh, India', angles: '18° / 18°' },
  { id: 'MoonsightingCommittee', name: 'Moonsighting Committee', region: 'UK, Europe & Global', angles: '18° / 18°' },
  { id: 'Dubai', name: 'Dubai (IACAD)', region: 'United Arab Emirates', angles: '18.2° / 18.2°' },
  { id: 'Singapore', name: 'MUIS Singapore', region: 'Singapore, Malaysia, Indonesia', angles: '20° / 18°' },
  { id: 'Turkey', name: 'Diyanet (Turkey)', region: 'Turkey & Balkans', angles: '18° / 17°' },
  { id: 'Kuwait', name: 'Kuwait', region: 'Kuwait', angles: '18° / 17.5°' },
  { id: 'Qatar', name: 'Qatar', region: 'Qatar', angles: '18° / 90m' },
  { id: 'Tehran', name: 'Institute of Geophysics', region: 'Tehran', angles: '17.7° / 14°' },
];

export const PRAYER_METADATA: Record<
  PrayerKey,
  { name: string; arabicName: string; isObligatory: boolean; description: string }
> = {
  fajr: {
    name: 'Fajr',
    arabicName: 'الفجر',
    isObligatory: true,
    description: 'Dawn prayer before sunrise',
  },
  sunrise: {
    name: 'Sunrise',
    arabicName: 'الشروق',
    isObligatory: false,
    description: 'End of Fajr window (Shuruq)',
  },
  dhuhr: {
    name: 'Dhuhr',
    arabicName: 'الظهر',
    isObligatory: true,
    description: 'Midday prayer after solar zenith',
  },
  asr: {
    name: 'Asr',
    arabicName: 'العصر',
    isObligatory: true,
    description: 'Late afternoon prayer',
  },
  maghrib: {
    name: 'Maghrib',
    arabicName: 'المغرب',
    isObligatory: true,
    description: 'Sunset prayer at dusk',
  },
  isha: {
    name: 'Isha',
    arabicName: 'العشاء',
    isObligatory: true,
    description: 'Night prayer after twilight',
  },
};

export function buildCalculationParams(settings: PrayerSettings): CalculationParameters {
  let params: CalculationParameters;
  switch (settings.method) {
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'MoonsightingCommittee':
      params = CalculationMethod.MoonsightingCommittee();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'MuslimWorldLeague':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }

  params.madhab = settings.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;

  if (settings.highLatitudeRule === 'seventhOfTheNight') {
    params.highLatitudeRule = HighLatitudeRule.SeventhOfTheNight;
  } else if (settings.highLatitudeRule === 'twilightAngle') {
    params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  } else {
    params.highLatitudeRule = HighLatitudeRule.MiddleOfTheNight;
  }

  params.adjustments.fajr = settings.adjustments.fajr;
  params.adjustments.sunrise = settings.adjustments.sunrise;
  params.adjustments.dhuhr = settings.adjustments.dhuhr;
  params.adjustments.asr = settings.adjustments.asr;
  params.adjustments.maghrib = settings.adjustments.maghrib;
  params.adjustments.isha = settings.adjustments.isha;

  return params;
}

export function resolveFridayJumuahTime(
  date: Date,
  dhuhrTime: Date,
  jumuahTime: string | null
): Date {
  if (!jumuahTime) return dhuhrTime;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(jumuahTime.trim());
  if (!match) return dhuhrTime;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, 0, 0);
}

export function computeDaySchedule(
  lat: number,
  lng: number,
  date: Date,
  settings: PrayerSettings,
  now: Date = new Date()
): DayPrayerSchedule {
  const coords = new Coordinates(lat, lng);
  const params = buildCalculationParams(settings);
  const pt = new PrayerTimes(coords, date, params);
  const sunnahTimes = new SunnahTimes(pt);
  const isFriday = date.getDay() === 5;

  const entries: PrayerEntry[] = (['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerKey[]).map(
    (key) => {
      if (isFriday && key === 'dhuhr') {
        const fridayTime = resolveFridayJumuahTime(date, pt.dhuhr, settings.jumuahTime);
        return {
          key,
          name: "Jumu'ah",
          arabicName: 'الجمعة',
          time: fridayTime,
          isObligatory: true,
          description: settings.jumuahTime
            ? 'Friday congregational prayer (Masjid)'
            : 'Friday congregational prayer',
        };
      }
      return {
        key,
        name: PRAYER_METADATA[key].name,
        arabicName: PRAYER_METADATA[key].arabicName,
        time: pt[key],
        isObligatory: PRAYER_METADATA[key].isObligatory,
        description: PRAYER_METADATA[key].description,
      };
    }
  );

  entries.sort((a, b) => a.time.getTime() - b.time.getTime());

  // Determine current and next prayer relative to `now`
  const nowMs = now.getTime();
  let currentPrayer: PrayerKey | null = null;
  let nextPrayer: PrayerEntry | null = null;
  let prevTimeMs = pt.fajr.getTime();
  let isNextTomorrow = false;

  for (let i = 0; i < entries.length; i++) {
    if (nowMs < entries[i].time.getTime()) {
      nextPrayer = entries[i];
      currentPrayer = i > 0 ? entries[i - 1].key : 'isha';
      prevTimeMs = i > 0 ? entries[i - 1].time.getTime() : entries[0].time.getTime() - 6 * 3600 * 1000;
      break;
    }
  }

  if (!nextPrayer) {
    // After today's Isha -> next prayer is tomorrow's Fajr
    currentPrayer = 'isha';
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowPt = new PrayerTimes(coords, tomorrow, params);
    nextPrayer = {
      key: 'fajr',
      name: PRAYER_METADATA.fajr.name,
      arabicName: PRAYER_METADATA.fajr.arabicName,
      time: tomorrowPt.fajr,
      isObligatory: true,
      description: PRAYER_METADATA.fajr.description,
    };
    prevTimeMs = pt.isha.getTime();
    isNextTomorrow = true;
  }

  const totalSpan = Math.max(1, nextPrayer.time.getTime() - prevTimeMs);
  const elapsed = Math.max(0, Math.min(totalSpan, nowMs - prevTimeMs));
  const progressPercent = Math.round((elapsed / totalSpan) * 100);

  return {
    date,
    isFriday,
    astronomicalDhuhr: pt.dhuhr,
    entries,
    sunnah: {
      middleOfTheNight: sunnahTimes.middleOfTheNight,
      lastThirdOfTheNight: sunnahTimes.lastThirdOfTheNight,
    },
    currentPrayer,
    nextPrayer,
    isNextTomorrow,
    progressPercent,
  };
}

export function computeMonthlySchedule(
  lat: number,
  lng: number,
  year: number,
  monthIndex: number,
  settings: PrayerSettings
): { date: Date; times: Record<PrayerKey, Date> }[] {
  const coords = new Coordinates(lat, lng);
  const params = buildCalculationParams(settings);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows: { date: Date; times: Record<PrayerKey, Date> }[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day, 12, 0, 0);
    const pt = new PrayerTimes(coords, d, params);
    const isFriday = d.getDay() === 5;
    rows.push({
      date: d,
      times: {
        fajr: pt.fajr,
        sunrise: pt.sunrise,
        dhuhr: isFriday ? resolveFridayJumuahTime(d, pt.dhuhr, settings.jumuahTime) : pt.dhuhr,
        asr: pt.asr,
        maghrib: pt.maghrib,
        isha: pt.isha,
      },
    });
  }
  return rows;
}

export function computeQiblaDetails(lat: number, lng: number) {
  const coords = new Coordinates(lat, lng);
  const bearing = Qibla(coords);
  const distanceKm = haversineDistanceKm(lat, lng, KAABA_COORDS.lat, KAABA_COORDS.lng);
  const distanceMiles = distanceKm * 0.621371;
  return {
    bearing,
    cardinal: bearingToCardinal(bearing),
    distanceKm,
    distanceMiles,
  };
}

export function bearingToCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(normalized / 22.5) % 16];
}

/**
 * Computes approximate solar azimuth (degrees clockwise from True North) and altitude
 * so users can visually verify Qibla relative to the Sun without needing a phone magnetometer.
 */
export function computeSolarPosition(lat: number, lng: number, date: Date): { azimuth: number; altitude: number } {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  // Julian Day
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * rad;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const epsilon = (23.439 - 0.0000004 * n) * rad;

  const decl = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  const ra = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda)) * deg;
  const lst = (((gmst + lng) % 360) + 360) % 360;
  let ha = lst - ra;
  if (ha < -180) ha += 360;
  if (ha > 180) ha -= 360;
  const haRad = ha * rad;
  const latRad = lat * rad;

  const sinAlt = Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const y = -Math.sin(haRad);
  const x = Math.tan(decl) * Math.cos(latRad) - Math.sin(latRad) * Math.cos(haRad);
  const azimuth = ((Math.atan2(y, x) * deg) % 360 + 360) % 360;

  return { azimuth, altitude: alt * deg };
}

export function formatPrayerTime(date: Date, format: '12h' | '24h'): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: format === '12h',
  });
}

export function formatCountdown(targetDate: Date, now: Date): string {
  const diffMs = Math.max(0, targetDate.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function isDaytimePrayer(currentPrayer: PrayerKey | null): boolean {
  return currentPrayer === 'sunrise' || currentPrayer === 'dhuhr' || currentPrayer === 'asr';
}
