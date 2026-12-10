export type TrackedPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerLogStatus = 'on-time' | 'jamaah' | 'late';

export type DayPrayerLog = Partial<Record<TrackedPrayerKey, PrayerLogStatus>>;

export type PrayerLogStore = Record<string, DayPrayerLog>;

export const TRACKED_PRAYERS: TrackedPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function countCompletedForDay(log?: DayPrayerLog): number {
  if (!log) return 0;
  let count = 0;
  for (const key of TRACKED_PRAYERS) {
    if (log[key]) count += 1;
  }
  return count;
}

export function computePrayerStreak(store: PrayerLogStore, today: Date): number {
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0);
  const todayCount = countCompletedForDay(store[toLocalDateKey(base)]);

  let streak = 0;
  // If today already has all 5 logged, count from today backwards; otherwise start from yesterday
  let offset = todayCount === 5 ? 0 : 1;

  for (let i = 0; i < 365; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (offset + i), 12, 0, 0);
    if (countCompletedForDay(store[toLocalDateKey(d)]) === 5) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

export interface TrackerPeriodStats {
  days: number;
  possible: number;
  completed: number;
  onTime: number;
  jamaah: number;
  late: number;
  percent: number;
  byPrayer: Record<TrackedPrayerKey, number>;
}

export function computePeriodStats(
  store: PrayerLogStore,
  today: Date,
  days: number
): TrackerPeriodStats {
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0);
  const byPrayer: Record<TrackedPrayerKey, number> = {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  };

  let completed = 0;
  let onTime = 0;
  let jamaah = 0;
  let late = 0;

  for (let i = 0; i < days; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i, 12, 0, 0);
    const log = store[toLocalDateKey(d)];
    if (!log) continue;
    for (const key of TRACKED_PRAYERS) {
      const status = log[key];
      if (!status) continue;
      completed += 1;
      byPrayer[key] += 1;
      if (status === 'on-time') onTime += 1;
      else if (status === 'jamaah') jamaah += 1;
      else if (status === 'late') late += 1;
    }
  }

  const possible = days * 5;
  const percent = possible > 0 ? Math.round((completed / possible) * 100) : 0;

  return {
    days,
    possible,
    completed,
    onTime,
    jamaah,
    late,
    percent,
    byPrayer,
  };
}
