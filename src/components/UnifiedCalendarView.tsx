import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Moon,
} from 'lucide-react';
import {
  HIJRI_MONTHS,
  ObservanceCategory,
  getObservancesForDate,
  getUpcomingObservances,
  gregorianToHijri,
  hijriToGregorian,
  toArabicNumerals,
} from '../lib/hijri';
import {
  PrayerSettings,
  computeDaySchedule,
  computeMonthlySchedule,
  formatPrayerTime,
} from '../lib/prayer';
import {
  PrayerLogStore,
  TrackedPrayerKey,
  countCompletedForDay,
  toLocalDateKey,
} from '../lib/prayerTracker';
import { useLanguage } from '../lib/i18n';

interface UnifiedCalendarViewProps {
  lat: number;
  lng: number;
  settings: PrayerSettings;
  today: Date;
  prayerLog: PrayerLogStore;
  onChangeHijriOffset: (offset: number) => void;
  onInspectPrayerDate: (date: Date) => void;
  onOpenTrackerForDate: (date: Date) => void;
}

const WEEKDAYS_DUAL = [
  { en: 'Sun', ar: 'الأحد' },
  { en: 'Mon', ar: 'الإثنين' },
  { en: 'Tue', ar: 'الثلاثاء' },
  { en: 'Wed', ar: 'الأربعاء' },
  { en: 'Thu', ar: 'الخميس' },
  { en: 'Fri', ar: 'الجمعة' },
  { en: 'Sat', ar: 'السبت' },
];

function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDateInputValue(val: string): Date | null {
  const parts = val.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function UnifiedCalendarView({
  lat,
  lng,
  settings,
  today,
  prayerLog,
  onChangeHijriOffset,
  onInspectPrayerDate,
  onOpenTrackerForDate,
}: UnifiedCalendarViewProps) {
  const { lang, t, formatDigits, formatTime, formatDate, prayerName, hijriMonthName, weekdayShort, observanceName } = useLanguage();
  const [viewMode, setViewMode] = useState<'grid' | 'timetable'>('grid');
  const [year, setYear] = useState<number>(today.getFullYear());
  const [month, setMonth] = useState<number>(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0)
  );
  const [jumpMode, setJumpMode] = useState<'none' | 'g2h' | 'h2g'>('none');

  const todayHijri = useMemo(
    () => gregorianToHijri(today, settings.hijriOffset),
    [today, settings.hijriOffset]
  );

  const [inputHYear, setInputHYear] = useState<number>(todayHijri.year);
  const [inputHMonth, setInputHMonth] = useState<number>(todayHijri.month);
  const [inputHDay, setInputHDay] = useState<number>(todayHijri.day);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ObservanceCategory>('all');

  const monthlyRows = useMemo(
    () => computeMonthlySchedule(lat, lng, year, month, settings),
    [lat, lng, year, month, settings]
  );

  const calendarDays = useMemo(
    () =>
      monthlyRows.map((row) => {
        const hijri = gregorianToHijri(row.date, settings.hijriOffset);
        const observances = getObservancesForDate(hijri);
        return {
          date: row.date,
          times: row.times,
          hijri,
          observances,
          dateKey: toLocalDateKey(row.date),
        };
      }),
    [monthlyRows, settings.hijriOffset]
  );

  const leadingBlanks = calendarDays.length > 0 ? calendarDays[0].date.getDay() : 0;

  const { gregorianMonthLabel, hijriSpanLocal, hijriSpanAr } = useMemo(() => {
    const gLabel = formatDate(new Date(year, month, 1), {
      month: 'long',
      year: 'numeric',
    });
    if (calendarDays.length === 0) {
      return { gregorianMonthLabel: gLabel, hijriSpanLocal: '', hijriSpanAr: '' };
    }
    const first = calendarDays[0].hijri;
    const last = calendarDays[calendarDays.length - 1].hijri;
    const firstM = hijriMonthName(first.month);
    const lastM = hijriMonthName(last.month);

    if (first.month === last.month && first.year === last.year) {
      return {
        gregorianMonthLabel: gLabel,
        hijriSpanLocal: `${firstM} ${formatDigits(first.year)} ${t.calendar.ahSuffix}`,
        hijriSpanAr: `${first.monthArabic} ${toArabicNumerals(first.year)} هـ`,
      };
    }

    const spanLocal =
      first.year === last.year
        ? `${firstM} – ${lastM} ${formatDigits(last.year)} ${t.calendar.ahSuffix}`
        : `${firstM} ${formatDigits(first.year)} – ${lastM} ${formatDigits(last.year)} ${t.calendar.ahSuffix}`;

    const spanAr =
      first.year === last.year
        ? `${first.monthArabic} – ${last.monthArabic} ${toArabicNumerals(last.year)} هـ`
        : `${first.monthArabic} ${toArabicNumerals(first.year)} – ${last.monthArabic} ${toArabicNumerals(last.year)} هـ`;

    return {
      gregorianMonthLabel: gLabel,
      hijriSpanLocal: spanLocal,
      hijriSpanAr: spanAr,
    };
  }, [year, month, calendarDays, formatDate, formatDigits, hijriMonthName, t.calendar.ahSuffix]);

  const selectedHijri = useMemo(
    () => gregorianToHijri(selectedDate, settings.hijriOffset),
    [selectedDate, settings.hijriOffset]
  );

  const selectedObservances = useMemo(
    () => getObservancesForDate(selectedHijri),
    [selectedHijri]
  );

  const selectedDaySchedule = useMemo(
    () => computeDaySchedule(lat, lng, selectedDate, settings, today),
    [lat, lng, selectedDate, settings, today]
  );

  const upcomingObservances = useMemo(
    () => getUpcomingObservances(today, settings.hijriOffset),
    [today, settings.hijriOffset]
  );

  const filteredObservances = useMemo(() => {
    if (categoryFilter === 'all') return upcomingObservances;
    return upcomingObservances.filter((o) => o.category === categoryFilter);
  }, [upcomingObservances, categoryFilter]);

  const stepMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  const jumpToDate = (d: Date) => {
    const clean = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
    setSelectedDate(clean);
    setYear(clean.getFullYear());
    setMonth(clean.getMonth());
    const h = gregorianToHijri(clean, settings.hijriOffset);
    setInputHYear(h.year);
    setInputHMonth(h.month);
    setInputHDay(h.day);
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Hijri (English)',
      'Hijri (Arabic)',
      'Fajr',
      'Sunrise',
      "Dhuhr / Jumu'ah",
      'Asr',
      'Maghrib',
      'Isha',
    ];
    const lines = [headers.join(',')];
    for (const day of calendarDays) {
      const cols = [
        day.dateKey,
        `"${day.hijri.formattedEn}"`,
        `"${day.hijri.formattedAr}"`,
        formatPrayerTime(day.times.fajr, settings.timeFormat),
        formatPrayerTime(day.times.sunrise, settings.timeFormat),
        formatPrayerTime(day.times.dhuhr, settings.timeFormat),
        formatPrayerTime(day.times.asr, settings.timeFormat),
        formatPrayerTime(day.times.maghrib, settings.timeFormat),
        formatPrayerTime(day.times.isha, settings.timeFormat),
      ];
      lines.push(cols.join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nidhaa-calendar-${year}-${String(month + 1).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const selectedDateKey = toLocalDateKey(selectedDate);
  const selectedDayLog = prayerLog[selectedDateKey] ?? {};
  const isViewingCurrentMonthAndToday =
    year === today.getFullYear() &&
    month === today.getMonth() &&
    isSameCalendarDay(selectedDate, today);

  return (
    <div className="space-y-8">
      {/* Clean Dual English + Arabic Month Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#111916] dark:text-[#F2F6F4]">
              {gregorianMonthLabel}
            </h1>
            <span
              className="font-serif text-xl sm:text-2xl font-semibold text-[#8F5E14] dark:text-[#E6B65C]"
              dir="rtl"
            >
              {hijriSpanAr}
            </span>
          </div>
          {lang !== 'ar' && (
            <p className="text-sm text-[#4B5B54] dark:text-[#9AA8A1]">{hijriSpanLocal}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="ios-glass-segment inline-flex items-center p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                  : 'text-[#4B5B54] dark:text-[#9AA8A1]'
              }`}
            >
              {t.calendar.calendarTab}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timetable')}
              className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'timetable'
                  ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                  : 'text-[#4B5B54] dark:text-[#9AA8A1]'
              }`}
            >
              {t.calendar.timetableTab}
            </button>
          </div>

          <button
            type="button"
            onClick={() => stepMonth(-1)}
            aria-label={t.common.previousMonth}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#111916] dark:text-[#F2F6F4] hover:opacity-85 transition-opacity"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
          </button>
          {!isViewingCurrentMonthAndToday && (
            <button
              type="button"
              onClick={() => jumpToDate(today)}
              className="ios-glass-input px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-full text-[#0B5244] dark:text-[#47C284] hover:opacity-85 transition-opacity whitespace-nowrap"
            >
              {t.common.today}
            </button>
          )}
          <button
            type="button"
            onClick={() => stepMonth(1)}
            aria-label={t.common.nextMonth}
            className="ios-glass-input w-10 h-10 flex items-center justify-center rounded-full text-[#111916] dark:text-[#F2F6F4] hover:opacity-85 transition-opacity"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Dual English + Arabic Monthly Grid */}
            <section className="lg:col-span-7 ios-glass rounded-3xl p-5 sm:p-6">
              <div className="grid grid-cols-7 gap-1 pb-3 border-b border-black/[0.06] dark:border-white/[0.08] text-center">
                {WEEKDAYS_DUAL.map((wd, idx) => {
                  const isFri = idx === 5;
                  return (
                    <div key={wd.en} className="flex flex-col items-center">
                      <span
                        className={`text-xs font-bold ${
                          isFri
                            ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                            : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                        }`}
                      >
                        {weekdayShort(idx)}
                      </span>
                      {lang !== 'ar' && (
                        <span
                          dir="rtl"
                          className={`text-[11px] font-medium ${
                            isFri
                              ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                              : 'text-[#6B7C76] dark:text-[#7E928B]'
                          }`}
                        >
                          {wd.ar}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-7 gap-1.5 pt-3">
                {Array.from({ length: leadingBlanks }).map((_, idx) => (
                  <div key={`blank-${idx}`} className="h-[72px] sm:h-[80px]" />
                ))}

                {calendarDays.map((cell) => {
                  const isToday = isSameCalendarDay(cell.date, today);
                  const isSelected = isSameCalendarDay(cell.date, selectedDate);
                  const isFriday = cell.date.getDay() === 5;
                  const hasObservance = cell.observances.length > 0;
                  const isHijriStart = cell.hijri.day === 1;
                  const logged = countCompletedForDay(prayerLog[cell.dateKey]);

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => {
                        setSelectedDate(cell.date);
                        setInputHYear(cell.hijri.year);
                        setInputHMonth(cell.hijri.month);
                        setInputHDay(cell.hijri.day);
                      }}
                      className={`relative h-[68px] sm:h-[76px] p-1.5 sm:p-2 rounded-xl flex flex-col justify-between text-left transition-colors border ${
                        isSelected
                          ? 'bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] border-transparent shadow-xs'
                          : isToday
                            ? 'bg-[#0B5244]/10 dark:bg-[#47C284]/15 text-[#111916] dark:text-[#F2F6F4] border-[#0B5244]/40 dark:border-[#47C284]/40'
                            : hasObservance
                              ? 'bg-[#8F5E14]/[0.08] dark:bg-[#E6B65C]/[0.10] text-[#111916] dark:text-[#F2F6F4] border-[#8F5E14]/25 dark:border-[#E6B65C]/25'
                              : 'bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#111916] dark:text-[#F2F6F4] border-transparent'
                      }`}
                    >
                      <div className="flex items-start justify-between w-full gap-1">
                        <span
                          className={`font-mono tabular-nums text-sm sm:text-base font-bold leading-none ${
                            isSelected
                              ? ''
                              : isFriday
                                ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                                : ''
                          }`}
                        >
                          {formatDigits(cell.date.getDate())}
                        </span>
                        <span
                          dir="rtl"
                          className={`text-xs font-semibold leading-none ${
                            isSelected
                              ? 'text-white/90 dark:text-[#07110D]/90'
                              : isHijriStart
                                ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                                : 'text-[#5A6B65] dark:text-[#90A39C]'
                          }`}
                        >
                          {toArabicNumerals(cell.hijri.day)}
                        </span>
                      </div>

                      <div className="w-full space-y-0.5">
                        {(hasObservance || isHijriStart) && (
                          <p
                            className={`text-[10px] leading-tight truncate font-semibold ${
                              isSelected
                                ? 'text-white/90 dark:text-[#07110D]/85'
                                : 'text-[#8F5E14] dark:text-[#E6B65C]'
                            }`}
                          >
                            {hasObservance
                              ? observanceName(cell.observances[0].id, cell.observances[0].name)
                              : hijriMonthName(cell.hijri.month).split(' ')[0]}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-1">
                          {logged > 0 ? (
                            <span
                              className={`font-mono tabular-nums text-[9.5px] font-bold ${
                                isSelected
                                  ? 'text-white dark:text-[#07110D]'
                                  : logged === 5
                                    ? 'text-[#0B5244] dark:text-[#47C284]'
                                    : 'text-[#5A6B65] dark:text-[#90A39C]'
                              }`}
                            >
                              {formatDigits(`${logged}/5`)}
                            </span>
                          ) : (
                            <span />
                          )}
                          {cell.hijri.isWhiteDay && !isSelected && (
                            <Moon
                              className="w-2.5 h-2.5 text-[#8F5E14] dark:text-[#E6B65C] shrink-0"
                              aria-label="White Day"
                            />
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Hijri Moon-Sighting Offset */}
              <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#4B5B54] dark:text-[#9AA8A1]">
                  <Moon className="w-3.5 h-3.5 text-[#8F5E14] dark:text-[#E6B65C]" aria-hidden="true" />
                  {t.calendar.hijriOffset}
                </span>
                <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                  {[-2, -1, 0, 1, 2].map((offset) => (
                    <button
                      key={offset}
                      type="button"
                      onClick={() => onChangeHijriOffset(offset)}
                      className={`px-2.5 py-1 text-xs font-mono tabular-nums font-semibold rounded-lg transition-colors ${
                        settings.hijriOffset === offset
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {formatDigits(offset > 0 ? `+${offset}` : offset)}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Right: Unified Selected Day & Inline Date Converter */}
            <section className="lg:col-span-5 ios-glass rounded-3xl p-6 space-y-5">
              <div className="space-y-1.5 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
                <h2 className="font-serif text-2xl font-semibold text-[#111916] dark:text-[#F2F6F4]">
                  {formatDate(selectedDate, {
                    weekday: 'short',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h2>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  {lang !== 'ar' && (
                    <span className="text-sm font-semibold text-[#8F5E14] dark:text-[#E6B65C]">
                      {formatDigits(selectedHijri.day)} {hijriMonthName(selectedHijri.month)} {formatDigits(selectedHijri.year)} {t.calendar.ahSuffix}
                    </span>
                  )}
                  <span
                    dir="rtl"
                    className="font-serif text-lg font-semibold text-[#0B5244] dark:text-[#47C284]"
                  >
                    {selectedHijri.formattedAr}
                  </span>
                </div>
                {selectedObservances.length > 0 && (
                  <p className="pt-1 text-xs font-semibold text-[#8F5E14] dark:text-[#E6B65C]">
                    {observanceName(selectedObservances[0].id, selectedObservances[0].name)}
                    {lang !== 'ar' && (
                      <>
                        {' · '}
                        <span dir="rtl">{selectedObservances[0].arabicName}</span>
                      </>
                    )}
                  </p>
                )}
              </div>

              {/* Compact 2-Column Day Prayer Times */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                {selectedDaySchedule.entries.map((entry) => {
                  const isJumuah = selectedDaySchedule.isFriday && entry.key === 'dhuhr';
                  const loggedStatus =
                    entry.key !== 'sunrise'
                      ? selectedDayLog[entry.key as TrackedPrayerKey]
                      : undefined;

                  return (
                    <div key={entry.key} className="flex items-center justify-between gap-2 py-1">
                      <span
                        className={`font-semibold ${
                          isJumuah
                            ? 'text-[#8F5E14] dark:text-[#E6B65C]'
                            : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                        }`}
                      >
                        {prayerName(entry.key, selectedDaySchedule.isFriday)}
                      </span>
                      <span dir="ltr" className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#111916] dark:text-[#F2F6F4]">
                        {loggedStatus && (
                          <Check
                            className="w-3.5 h-3.5 text-[#0B5244] dark:text-[#47C284]"
                            strokeWidth={2.5}
                            aria-label={t.common.logged}
                          />
                        )}
                        {formatTime(entry.time, settings.timeFormat)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Primary Actions */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onInspectPrayerDate(selectedDate)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl bg-[#0B5244] hover:bg-[#083F34] dark:bg-[#47C284] dark:hover:bg-[#38AD72] text-white dark:text-[#07110D] transition-colors"
                >
                  <CalendarDays className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
                  {t.calendar.openDial}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenTrackerForDate(selectedDate)}
                  className="ios-glass-input inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl text-[#111916] dark:text-[#F2F6F4] hover:opacity-85 transition-opacity"
                >
                  {t.calendar.logBtn(countCompletedForDay(selectedDayLog))}
                </button>
              </div>

              {/* Compact On-Demand Date Converter */}
              <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1]">
                    {t.calendar.jumpConvert}
                  </span>
                  <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setJumpMode(jumpMode === 'g2h' ? 'none' : 'g2h')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                        jumpMode === 'g2h'
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {t.calendar.gregorianBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setJumpMode(jumpMode === 'h2g' ? 'none' : 'h2g')}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors ${
                        jumpMode === 'h2g'
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {t.calendar.hijriBtn}
                    </button>
                  </div>
                </div>

                {jumpMode === 'g2h' && (
                  <input
                    type="date"
                    aria-label={t.calendar.pickGregorianAria}
                    value={toDateInputValue(selectedDate)}
                    onChange={(e) => {
                      const parsed = parseDateInputValue(e.target.value);
                      if (parsed) jumpToDate(parsed);
                    }}
                    className="ios-glass-input w-full h-11 px-3.5 rounded-xl text-sm font-mono tabular-nums text-[#111916] dark:text-[#F2F6F4]"
                  />
                )}

                {jumpMode === 'h2g' && (
                  <div className="grid grid-cols-4 gap-2">
                    <select
                      aria-label={t.calendar.hijriDayAria}
                      value={inputHDay}
                      onChange={(e) => {
                        const d = Number(e.target.value);
                        setInputHDay(d);
                        jumpToDate(hijriToGregorian(inputHYear, inputHMonth, d, settings.hijriOffset));
                      }}
                      className="ios-glass-input h-11 px-2 rounded-xl text-sm font-mono text-[#111916] dark:text-[#F2F6F4]"
                    >
                      {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                        <option key={d} value={d}>
                          {formatDigits(d)}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={t.calendar.hijriMonthAria}
                      value={inputHMonth}
                      onChange={(e) => {
                        const m = Number(e.target.value);
                        setInputHMonth(m);
                        jumpToDate(hijriToGregorian(inputHYear, m, inputHDay, settings.hijriOffset));
                      }}
                      className="ios-glass-input col-span-2 h-11 px-2 rounded-xl text-sm text-[#111916] dark:text-[#F2F6F4]"
                    >
                      {HIJRI_MONTHS.map((m) => (
                        <option key={m.number} value={m.number}>
                          {lang === 'ar' ? m.arabic : `${hijriMonthName(m.number)} (${m.arabic})`}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      aria-label={t.calendar.hijriYearAria}
                      min={1350}
                      max={1550}
                      value={inputHYear}
                      onChange={(e) => {
                        const y = Number(e.target.value) || todayHijri.year;
                        setInputHYear(y);
                        if (y >= 1350 && y <= 1550) {
                          jumpToDate(hijriToGregorian(y, inputHMonth, inputHDay, settings.hijriOffset));
                        }
                      }}
                      className="ios-glass-input h-11 px-2 rounded-xl text-sm font-mono text-[#111916] dark:text-[#F2F6F4]"
                    />
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Concise Upcoming Islamic Holidays (Click any row to jump directly) */}
          <section className="ios-glass rounded-3xl p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <h2 className="font-serif text-2xl font-semibold text-[#111916] dark:text-[#F2F6F4]">
                {t.calendar.upcomingObservances}
              </h2>

              <div className="ios-glass-segment inline-flex flex-wrap items-center gap-1 p-1 rounded-xl self-start sm:self-auto">
                {(
                  [
                    { id: 'all', label: t.calendar.filterAll },
                    { id: 'eid', label: t.calendar.filterEid },
                    { id: 'fasting', label: t.calendar.filterFasting },
                    { id: 'sacred', label: t.calendar.filterSacred },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      categoryFilter === tab.id
                        ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                        : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {filteredObservances.map((obs) => {
                const countdownLabel =
                  obs.daysUntil === 0
                    ? t.common.today
                    : obs.daysUntil === 1
                      ? t.common.tomorrow
                      : `${formatDigits(obs.daysUntil)}${t.common.daysShort}`;
                return (
                  <button
                    key={obs.id}
                    type="button"
                    onClick={() => {
                      jumpToDate(obs.gregorianDate);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3.5 flex items-center justify-between gap-4 text-start hover:bg-black/[0.03] dark:hover:bg-white/[0.04] -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5">
                        <span className="text-sm font-bold text-[#111916] dark:text-[#F2F6F4]">
                          {observanceName(obs.id, obs.name)}
                        </span>
                        {lang !== 'ar' && (
                          <span
                            className="font-serif text-base text-[#0B5244] dark:text-[#47C284]"
                            dir="rtl"
                          >
                            {obs.arabicName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6B7C76] dark:text-[#869B94] truncate">
                        {formatDigits(obs.hijriDay)} {hijriMonthName(obs.hijriMonth)} {formatDigits(obs.hijriYear)} {t.calendar.ahSuffix}
                      </p>
                    </div>

                    <div className="text-end shrink-0">
                      <p className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                        {formatDate(obs.gregorianDate, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                      <p className="font-mono tabular-nums text-xs font-semibold text-[#8F5E14] dark:text-[#E6B65C]">
                        {countdownLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* Monthly Prayer Timetable */
        <section className="ios-glass rounded-3xl overflow-hidden">
          <div className="px-4 sm:px-6 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-end">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-full bg-[#0B5244] hover:bg-[#083F34] dark:bg-[#47C284] dark:hover:bg-[#38AD72] text-white dark:text-[#07110D] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
              {t.calendar.exportCsv}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1]">
                  <th className="py-3.5 px-4 sm:px-6 whitespace-nowrap">{t.calendar.colGregorian}</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">{t.calendar.colHijri}</th>
                  <th className="py-3.5 px-4 text-end whitespace-nowrap">{prayerName('fajr')}</th>
                  <th className="py-3.5 px-4 text-end whitespace-nowrap">{prayerName('sunrise')}</th>
                  <th className="py-3.5 px-4 text-end whitespace-nowrap">{t.prayerView.dhuhrOrJumuah}</th>
                  <th className="py-3.5 px-4 text-end whitespace-nowrap">{prayerName('asr')}</th>
                  <th className="py-3.5 px-4 text-end whitespace-nowrap">{prayerName('maghrib')}</th>
                  <th className="py-3.5 px-4 sm:px-6 text-end whitespace-nowrap">{prayerName('isha')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.07] text-sm">
                {calendarDays.map((row) => {
                  const isToday = isSameCalendarDay(row.date, today);
                  const isFriday = row.date.getDay() === 5;
                  return (
                    <tr
                      key={row.dateKey}
                      onClick={() => onInspectPrayerDate(row.date)}
                      className={`cursor-pointer transition-colors ${
                        isToday
                          ? 'bg-[#0B5244]/10 dark:bg-[#47C284]/15 font-semibold'
                          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <td className="py-3 px-4 sm:px-6 whitespace-nowrap text-[#111916] dark:text-[#F2F6F4]">
                        <span className="font-mono tabular-nums">
                          {formatDate(row.date, {
                            weekday: 'short',
                            day: '2-digit',
                          })}
                        </span>
                        {isToday && (
                          <span className="ms-2 text-xs text-[#0B5244] dark:text-[#47C284]">
                            · {t.common.today}
                          </span>
                        )}
                        {isFriday && (
                          <span className="ms-2 text-xs text-[#8F5E14] dark:text-[#E6B65C]">
                            · {t.prayerView.jumuah}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-[#4B5B54] dark:text-[#9AA8A1]">
                        {lang === 'ar' ? (
                          <span dir="rtl" className="font-serif text-sm text-[#111916] dark:text-[#DCE5E1]">
                            {toArabicNumerals(row.hijri.day)} {row.hijri.monthArabic}
                          </span>
                        ) : (
                          <span>
                            {formatDigits(row.hijri.day)} {hijriMonthName(row.hijri.month)}
                          </span>
                        )}
                      </td>
                      <td dir="ltr" className="py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap text-[#111916] dark:text-[#F2F6F4]">
                        {formatTime(row.times.fajr, settings.timeFormat)}
                      </td>
                      <td dir="ltr" className="py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap text-[#6B7C76] dark:text-[#869B94]">
                        {formatTime(row.times.sunrise, settings.timeFormat)}
                      </td>
                      <td
                        dir="ltr"
                        className={`py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap ${
                          isFriday
                            ? 'font-semibold text-[#8F5E14] dark:text-[#E6B65C]'
                            : 'text-[#111916] dark:text-[#F2F6F4]'
                        }`}
                      >
                        {formatTime(row.times.dhuhr, settings.timeFormat)}
                      </td>
                      <td dir="ltr" className="py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap text-[#111916] dark:text-[#F2F6F4]">
                        {formatTime(row.times.asr, settings.timeFormat)}
                      </td>
                      <td dir="ltr" className="py-3 px-4 text-end font-mono tabular-nums whitespace-nowrap text-[#111916] dark:text-[#F2F6F4]">
                        {formatTime(row.times.maghrib, settings.timeFormat)}
                      </td>
                      <td dir="ltr" className="py-3 px-4 sm:px-6 text-end font-mono tabular-nums whitespace-nowrap text-[#111916] dark:text-[#F2F6F4]">
                        {formatTime(row.times.isha, settings.timeFormat)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
