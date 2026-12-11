import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, ChevronLeft, ChevronRight, Clock3, Square } from 'lucide-react';
import {
  DayPrayerSchedule,
  PrayerKey,
  PrayerSettings,
  computeDaySchedule,
  computeSolarPosition,
} from '../lib/prayer';
import { gregorianToHijri } from '../lib/hijri';
import {
  DayPrayerLog,
  PrayerLogStatus,
  TRACKED_PRAYERS,
  TrackedPrayerKey,
  countCompletedForDay,
  toLocalDateKey,
} from '../lib/prayerTracker';
import {
  SkyCondition,
  fetchLiveSkyCondition,
  getFallbackSkyCondition,
} from '../lib/sky';
import { DailyOrbitDial, DayPhase } from './DailyOrbitDial';
import { useLanguage } from '../lib/i18n';

export type ThemeMode = 'auto' | 'light' | 'dark';

interface PrayerTimesViewProps {
  schedule: DayPrayerSchedule;
  selectedDate: Date;
  today: Date;
  now: Date;
  lat: number;
  lng: number;
  settings: PrayerSettings;
  isAdhanPlaying: boolean;
  dayPhase: DayPhase;
  dayLog: DayPrayerLog;
  onTogglePrayerLog: (dateKey: string, prayer: TrackedPrayerKey, nextStatus: PrayerLogStatus | null) => void;
  onOpenTracker: () => void;
  onStepDate: (deltaDays: number) => void;
  onResetToday: () => void;
  onStopAdhan: () => void;
}

export function PrayerTimesView({
  schedule,
  selectedDate,
  today,
  now,
  lat,
  lng,
  settings,
  isAdhanPlaying,
  dayPhase,
  dayLog,
  onTogglePrayerLog,
  onOpenTracker,
  onStepDate,
  onResetToday,
  onStopAdhan,
}: PrayerTimesViewProps) {
  const { t, formatDigits, formatDate, prayerName, hijriMonthName, skyConditionLabel } = useLanguage();
  const [focusedPrayer, setFocusedPrayer] = useState<PrayerKey | null>(null);
  const [liveSky, setLiveSky] = useState<SkyCondition | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLiveSky(null);

    const loadSky = async () => {
      const result = await fetchLiveSkyCondition(lat, lng, controller.signal);
      if (active && result) {
        setLiveSky(result);
      }
    };

    loadSky();
    const refresh = window.setInterval(loadSky, 15 * 60 * 1000);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(refresh);
    };
  }, [lat, lng]);

  const dateKey = toLocalDateKey(selectedDate);
  const todayKey = toLocalDateKey(today);
  const isViewingToday = dateKey === todayKey;

  // Determine selected location's local day/night phase using existing astronomical solar altitude
  const localSkyPhase: DayPhase = useMemo(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return dayPhase;
    const alt = computeSolarPosition(lat, lng, now).altitude;
    if (alt < -0.833) {
      return dayPhase === 'dusk' || dayPhase === 'dawn' ? dayPhase : 'night';
    }
    return dayPhase === 'dawn' ? 'dawn' : 'day';
  }, [lat, lng, now, dayPhase]);

  const skyCondition = useMemo(() => {
    const base = liveSky ?? getFallbackSkyCondition(localSkyPhase);
    return {
      ...base,
      label: skyConditionLabel(base.cover, localSkyPhase),
    };
  }, [liveSky, localSkyPhase, skyConditionLabel]);

  // Exact previous prayer timestamp for the clockwise countdown ring (uses yesterday's Isha before Fajr; never guesses)
  const yesterdayIshaTime = useMemo(() => {
    if (!isViewingToday) return null;
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12, 0, 0);
    const ySchedule = computeDaySchedule(lat, lng, yesterday, settings, now);
    return ySchedule.entries.find((e) => e.key === 'isha')?.time ?? null;
    // Only recompute when location, calendar day, or calculation settings change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isViewingToday, lat, lng, todayKey, settings]);

  const previousPrayerTime = useMemo<Date | null>(() => {
    if (!isViewingToday) return null;
    if (schedule.isNextTomorrow) {
      return schedule.entries.find((e) => e.key === 'isha')?.time ?? null;
    }
    const nextIdx = schedule.entries.findIndex((e) => e.key === schedule.nextPrayer.key);
    if (nextIdx > 0) {
      return schedule.entries[nextIdx - 1].time;
    }
    if (nextIdx === 0) {
      return yesterdayIshaTime;
    }
    return null;
  }, [isViewingToday, schedule, yesterdayIshaTime]);

  const loggedCount = countCompletedForDay(dayLog);

  const hijriSelected = useMemo(
    () => gregorianToHijri(selectedDate, settings.hijriOffset),
    [selectedDate, settings.hijriOffset]
  );

  const formattedGregorian = formatDate(selectedDate, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const isFriday = schedule.isFriday;

  return (
    <div className="max-w-3xl mx-auto flex flex-col items-center justify-between min-h-[calc(100vh-148px)] py-1 sm:py-2 gap-5">
      {/* Minimal Date Header */}
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onStepDate(-1)}
            aria-label={t.common.previousDay}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#6E5625] dark:text-[#C5A258] hover:opacity-85 transition-opacity"
          >
            <ChevronLeft className="w-5 h-5 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onResetToday}
            aria-label={isViewingToday ? t.common.viewingToday : t.common.returnToToday}
            className="px-2.5 py-1 min-h-[44px] rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <h1 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-[#8F5E14] dark:text-[#E6B65C]">
              {hijriMonthName(hijriSelected.month)} {formatDigits(hijriSelected.day)}, {formatDigits(hijriSelected.year)}
            </h1>
          </button>

          <button
            type="button"
            onClick={() => onStepDate(1)}
            aria-label={t.common.nextDay}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#6E5625] dark:text-[#C5A258] hover:opacity-85 transition-opacity"
          >
            <ChevronRight className="w-5 h-5 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <p className="mt-0.5 text-sm sm:text-base font-medium text-[#7A541A] dark:text-[#C99F52]">
          {formattedGregorian}
          {isFriday && (
            <span className="font-semibold text-[#8F5E14] dark:text-[#E6B65C]">
              {' · '}
              {t.prayerView.jumuah}
            </span>
          )}
        </p>
      </div>

      {/* Commanding 360° Daily Solar-Lunar Orbit Centerpiece */}
      <section
        aria-label="360 degree daily prayer orbit and countdown"
        className="w-full flex items-center justify-center my-auto px-2 sm:px-4"
      >
        <DailyOrbitDial
          schedule={schedule}
          previousPrayerTime={previousPrayerTime}
          now={now}
          lat={lat}
          lng={lng}
          timeFormat={settings.timeFormat}
          dayPhase={dayPhase}
          skyCondition={skyCondition}
          hijriDay={hijriSelected.day}
          lunarPhaseLabel={hijriSelected.lunarPhase}
          focusedPrayer={focusedPrayer}
          onSelectPrayer={setFocusedPrayer}
          isViewingToday={isViewingToday}
          onResetToday={onResetToday}
        />
      </section>

      {/* Single Frosted Glass Quick-Log Dock (No duplicated Adhan preview button) */}
      <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
        <div className="w-full ios-glass rounded-2xl px-2 sm:px-3 py-1.5 flex items-center gap-1">
          <div className="flex-1 grid grid-cols-5 gap-1">
            {TRACKED_PRAYERS.map((key) => {
              const status = dayLog[key] ?? null;
              const label = prayerName(key, isFriday);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onTogglePrayerLog(dateKey, key, status ? null : 'on-time')}
                  aria-label={
                    status
                      ? t.prayerView.loggedPrayerAria(label)
                      : t.prayerView.logPrayerAria(label)
                  }
                  className="flex flex-col items-center justify-center gap-1.5 min-h-[54px] py-1.5 px-1 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.07] transition-colors"
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-colors ${
                      status === 'on-time'
                        ? 'bg-[#0B5244] dark:bg-[#47C284] border-transparent text-white dark:text-[#07110D]'
                        : status === 'jamaah'
                          ? 'bg-[#8F5E14] dark:bg-[#E6B65C] border-transparent text-white dark:text-[#0B0905]'
                          : status === 'late'
                            ? 'bg-[#5B6B64] dark:bg-[#7A9188] border-transparent text-white dark:text-[#07110D]'
                            : 'border-[#B9C5C0] dark:border-[#3A524A] text-transparent'
                    }`}
                  >
                    {status === 'jamaah' ? (
                      <CheckCheck className="w-3.5 h-3.5" strokeWidth={2.4} aria-hidden="true" />
                    ) : status === 'late' ? (
                      <Clock3 className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                    ) : (
                      <Check className="w-3.5 h-3.5" strokeWidth={2.6} aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={`text-[11px] sm:text-xs font-semibold truncate max-w-full ${
                      status
                        ? 'text-[#0B5244] dark:text-[#47C284]'
                        : key === 'dhuhr' && isFriday
                          ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenTracker}
            aria-label={t.prayerView.loggedCountOf5(loggedCount)}
            className="shrink-0 ps-2 pe-2.5 min-h-[44px] border-s border-black/[0.07] dark:border-white/[0.1] font-mono tabular-nums text-xs font-bold text-[#0B5244] dark:text-[#47C284] hover:opacity-80 transition-opacity"
          >
            {formatDigits(`${loggedCount}/5`)}
          </button>
        </div>

        {isAdhanPlaying && (
          <button
            type="button"
            onClick={onStopAdhan}
            aria-label={t.prayerView.stopAdhanAria}
            className="ios-glass inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full text-xs font-semibold text-[#0B5244] dark:text-[#47C284]"
          >
            <Square className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
            <span>{t.common.stopAdhan}</span>
          </button>
        )}
      </div>
    </div>
  );
}
