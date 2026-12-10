import React, { useMemo } from 'react';
import { Check, ChevronLeft, ChevronRight, Flame, RotateCcw } from 'lucide-react';
import {
  PrayerEntry,
  PrayerSettings,
  computeDaySchedule,
} from '../lib/prayer';
import { gregorianToHijri } from '../lib/hijri';
import {
  PrayerLogStatus,
  PrayerLogStore,
  TRACKED_PRAYERS,
  TrackedPrayerKey,
  computePeriodStats,
  computePrayerStreak,
  countCompletedForDay,
  toLocalDateKey,
} from '../lib/prayerTracker';
import { useLanguage } from '../lib/i18n';

interface PrayerTrackerViewProps {
  lat: number;
  lng: number;
  settings: PrayerSettings;
  today: Date;
  selectedDate: Date;
  prayerLog: PrayerLogStore;
  onSelectDate: (date: Date) => void;
  onStepDate: (deltaDays: number) => void;
  onResetToday: () => void;
  onSetPrayerStatus: (dateKey: string, prayer: TrackedPrayerKey, status: PrayerLogStatus | null) => void;
  onMarkAllDay: (dateKey: string, status: PrayerLogStatus | null) => void;
}

export function PrayerTrackerView({
  lat,
  lng,
  settings,
  today,
  selectedDate,
  prayerLog,
  onSelectDate,
  onStepDate,
  onResetToday,
  onSetPrayerStatus,
  onMarkAllDay,
}: PrayerTrackerViewProps) {
  const { locale, t, formatDigits, formatTime, formatDate, prayerName, hijriMonthName } = useLanguage();
  const statusOptions: { id: PrayerLogStatus; label: string }[] = [
    { id: 'on-time', label: t.tracker.onTime },
    { id: 'jamaah', label: t.tracker.jamaah },
    { id: 'late', label: t.tracker.qada },
  ];
  const dateKey = toLocalDateKey(selectedDate);
  const isViewingToday = dateKey === toLocalDateKey(today);

  const schedule = useMemo(
    () => computeDaySchedule(lat, lng, selectedDate, settings, today),
    [lat, lng, selectedDate, settings, today]
  );

  const entryMap = useMemo(() => {
    const map = {} as Record<TrackedPrayerKey, PrayerEntry>;
    for (const e of schedule.entries) {
      if (e.key !== 'sunrise') {
        map[e.key] = e;
      }
    }
    return map;
  }, [schedule.entries]);

  const dayLog = prayerLog[dateKey] ?? {};
  const dayCompleted = countCompletedForDay(dayLog);
  const hijri = useMemo(
    () => gregorianToHijri(selectedDate, settings.hijriOffset),
    [selectedDate, settings.hijriOffset]
  );

  const streak = useMemo(() => computePrayerStreak(prayerLog, today), [prayerLog, today]);
  const stats7 = useMemo(() => computePeriodStats(prayerLog, today, 7), [prayerLog, today]);
  const stats30 = useMemo(() => computePeriodStats(prayerLog, today, 30), [prayerLog, today]);

  const recent14Days = useMemo(() => {
    const list: { date: Date; key: string; shortDay: string; dayNum: number; log: PrayerLogStore[string] }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i, 12, 0, 0);
      const k = toLocalDateKey(d);
      list.push({
        date: d,
        key: k,
        shortDay: d.toLocaleDateString(locale, { weekday: 'narrow' }),
        dayNum: d.getDate(),
        log: prayerLog[k],
      });
    }
    return list;
  }, [today, prayerLog, locale]);

  return (
    <div className="space-y-8">
      {/* Clean Header & Date Stepper */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-5">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#111916] dark:text-[#F2F6F4]">
            {t.tracker.title}
          </h1>
          <p className="mt-1 text-sm text-[#4B5B54] dark:text-[#9AA8A1]">
            {formatDate(selectedDate, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
            {' · '}
            <span className="text-[#8F5E14] dark:text-[#E6B65C] font-medium">
              {hijriMonthName(hijri.month)} {formatDigits(hijri.day)}, {formatDigits(hijri.year)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onStepDate(-1)}
            aria-label={t.common.previousDay}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#111916] dark:text-[#F2F6F4] hover:opacity-85 transition-opacity"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
          </button>
          {!isViewingToday && (
            <button
              type="button"
              onClick={onResetToday}
              className="ios-glass-input px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-full text-[#0B5244] dark:text-[#47C284] hover:opacity-85 transition-opacity whitespace-nowrap"
            >
              {t.common.today}
            </button>
          )}
          <button
            type="button"
            onClick={() => onStepDate(1)}
            aria-label={t.common.nextDay}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#111916] dark:text-[#F2F6F4] hover:opacity-85 transition-opacity"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Balanced 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Daily Prayer Log */}
        <section className="lg:col-span-7 ios-glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <span className="font-mono tabular-nums text-2xl font-bold text-[#0B5244] dark:text-[#47C284]">
              {formatDigits(`${dayCompleted}/5`)}
            </span>

            <div className="flex items-center gap-2">
              {dayCompleted < 5 && (
                <button
                  type="button"
                  onClick={() => onMarkAllDay(dateKey, 'on-time')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-full bg-[#0B5244] hover:bg-[#083F34] dark:bg-[#47C284] dark:hover:bg-[#38AD72] text-white dark:text-[#07110D] transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.4} aria-hidden="true" />
                  {t.tracker.logAll}
                </button>
              )}
              {dayCompleted > 0 && (
                <button
                  type="button"
                  onClick={() => onMarkAllDay(dateKey, null)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] text-xs font-semibold rounded-full text-[#4B5B54] dark:text-[#9AA8A1] hover:text-[#111916] dark:hover:text-[#F2F6F4] transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                  {t.common.clear}
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
            {TRACKED_PRAYERS.map((key) => {
              const entry = entryMap[key];
              const currentStatus = dayLog[key] ?? null;
              const isJumuah = schedule.isFriday && key === 'dhuhr';

              return (
                <div
                  key={key}
                  className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span
                      className={`text-base font-bold ${
                        isJumuah
                          ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                          : 'text-[#111916] dark:text-[#F2F6F4]'
                      }`}
                    >
                      {prayerName(key, schedule.isFriday)}
                    </span>
                    <span dir="ltr" className="font-mono tabular-nums text-xs text-[#4B5B54] dark:text-[#9AA8A1]">
                      {formatTime(entry.time, settings.timeFormat)}
                    </span>
                  </div>

                  {/* Single Clear Status Control (Tap active status again to unlog) */}
                  <div className="ios-glass-segment inline-flex items-center p-1 rounded-xl self-start sm:self-auto">
                    {statusOptions.map((opt) => {
                      const active = currentStatus === opt.id;
                      const activeClasses =
                        opt.id === 'jamaah'
                          ? 'bg-[#8F5E14] dark:bg-[#E6B65C] text-white dark:text-[#0B0905] shadow-xs'
                          : opt.id === 'late'
                            ? 'bg-[#4B5B54] dark:bg-[#7A9188] text-white dark:text-[#07110D] shadow-xs'
                            : 'bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] shadow-xs';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSetPrayerStatus(dateKey, key, active ? null : opt.id)}
                          className={`px-3 py-1.5 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                            active
                              ? activeClasses
                              : 'text-[#4B5B54] dark:text-[#9AA8A1] hover:text-[#111916] dark:hover:text-[#F2F6F4]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Single Consolidated Summary Panel */}
        <section className="lg:col-span-5 ios-glass rounded-3xl p-6 space-y-6">
          {/* 3 Clean Metrics */}
          <div className="grid grid-cols-3 gap-4 pb-5 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <p className="text-xs font-medium text-[#4B5B54] dark:text-[#9AA8A1]">{t.tracker.streak}</p>
              <p className="mt-1 inline-flex items-center gap-1 font-mono tabular-nums text-2xl font-bold text-[#8F5E14] dark:text-[#E6B65C]">
                <Flame className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
                {formatDigits(streak)}
                {t.common.daysShort}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#4B5B54] dark:text-[#9AA8A1]">{t.tracker.days7}</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0B5244] dark:text-[#47C284]">
                {formatDigits(`${stats7.percent}%`)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[#4B5B54] dark:text-[#9AA8A1]">{t.tracker.days30}</p>
              <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#111916] dark:text-[#F2F6F4]">
                {formatDigits(`${stats30.percent}%`)}
              </p>
            </div>
          </div>

          {/* 14-Day Interactive Strip */}
          <div className="space-y-2.5 pb-5 border-b border-black/[0.06] dark:border-white/[0.08]">
            <p className="text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1]">
              {t.tracker.last14Days}
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {recent14Days.map((item) => {
                const isSelected = item.key === dateKey;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onSelectDate(item.date)}
                    aria-label={`${item.date.toLocaleDateString(locale)}, ${t.prayerView.loggedCountOf5(countCompletedForDay(item.log))}`}
                    className={`p-1.5 rounded-xl flex flex-col items-center gap-1 border transition-colors ${
                      isSelected
                        ? 'border-[#0B5244] dark:border-[#47C284] bg-[#0B5244]/10 dark:bg-[#47C284]/15'
                        : 'border-transparent bg-black/[0.03] dark:bg-white/[0.04] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="text-[10px] font-semibold text-[#5A6B65] dark:text-[#90A39C]">
                      {item.shortDay}
                    </span>
                    <div className="flex flex-col gap-0.5 items-center">
                      {TRACKED_PRAYERS.map((pk) => {
                        const st = item.log?.[pk];
                        return (
                          <span
                            key={pk}
                            className={`w-3.5 h-1 rounded-full ${
                              st === 'on-time'
                                ? 'bg-[#0B5244] dark:bg-[#47C284]'
                                : st === 'jamaah'
                                  ? 'bg-[#8F5E14] dark:bg-[#E6B65C]'
                                  : st === 'late'
                                    ? 'bg-[#6F827B] dark:bg-[#8BA098]'
                                    : 'bg-black/10 dark:bg-white/10'
                            }`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono tabular-nums text-[11px] font-bold text-[#111916] dark:text-[#F2F6F4]">
                      {formatDigits(item.dayNum)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 30-Day Per-Prayer Consistency */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1]">
              {t.tracker.breakdown30}
            </p>
            {TRACKED_PRAYERS.map((key) => {
              const count = stats30.byPrayer[key];
              const pct = Math.round((count / 30) * 100);
              const label = key === 'dhuhr' ? t.prayerView.dhuhrOrJumuah : prayerName(key);
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#111916] dark:text-[#F2F6F4]">
                      {label}
                    </span>
                    <span className="font-mono tabular-nums text-[#4B5B54] dark:text-[#9AA8A1]">
                      {formatDigits(`${pct}%`)}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0B5244] dark:bg-[#47C284] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
