import React, { useMemo } from 'react';
import {
  DayPrayerSchedule,
  PrayerEntry,
  PrayerKey,
  formatCountdown,
} from '../lib/prayer';
import { SkyCondition, SkyCover } from '../lib/sky';
import { useLanguage } from '../lib/i18n';

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

interface DailyOrbitDialProps {
  schedule: DayPrayerSchedule;
  now: Date;
  timeFormat: '12h' | '24h';
  dayPhase: DayPhase;
  skyCondition: SkyCondition;
  hijriDay: number;
  lunarPhaseLabel: string;
  focusedPrayer: PrayerKey | null;
  onSelectPrayer: (key: PrayerKey | null) => void;
  isViewingToday: boolean;
  onResetToday?: () => void;
}

/**
 * Maps a Date onto the 360° solar-lunar daily orbit:
 * 12:00 (solar noon) = 0° (top)
 * 18:00 (evening/sunset) = 90° (right)
 * 00:00 (midnight) = 180° (bottom)
 * 06:00 (morning/sunrise) = 270° (left)
 */
function dateToOrbitDeg(date: Date): number {
  const hours = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  return ((((hours - 12) / 24) * 360) % 360 + 360) % 360;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeClockwiseArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const delta = ((endDeg - startDeg) % 360 + 360) % 360;
  if (delta < 0.4) return '';
  const clamped = Math.min(359.5, delta);
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, startDeg + clamped);
  const largeArcFlag = clamped > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function buildMoonLitPath(r: number, hijriDay: number): string {
  const phase = Math.max(0.05, Math.min(0.95, ((hijriDay - 1) % 29.53) / 29.53));
  const isWaxing = phase <= 0.5;
  const cosPhase = Math.cos(phase * 2 * Math.PI);
  const rx = Math.abs(cosPhase) * r;

  if (isWaxing) {
    const innerSweep = phase < 0.25 ? 0 : 1;
    return `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
  } else {
    const innerSweep = phase < 0.75 ? 1 : 0;
    return `M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
  }
}


/**
 * Prevents adjacent outer prayer labels (e.g. Fajr & Sunrise or Maghrib & Isha)
 * from colliding at high latitudes while preserving exact orbital dot positions.
 */
function spreadLabelAngles(items: { key: PrayerKey; angle: number }[], minGap = 19): Record<PrayerKey, number> {
  const sorted = [...items].sort((a, b) => a.angle - b.angle);
  const adjusted = sorted.map((item) => ({ ...item }));

  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < adjusted.length; i++) {
      const nextIdx = (i + 1) % adjusted.length;
      const a = adjusted[i].angle;
      const b = adjusted[nextIdx].angle;
      const diff = ((b - a) % 360 + 360) % 360;
      if (diff < minGap) {
        const push = (minGap - diff) / 2;
        adjusted[i].angle = (a - push + 360) % 360;
        adjusted[nextIdx].angle = (b + push) % 360;
      }
    }
  }

  const result = {} as Record<PrayerKey, number>;
  for (const item of adjusted) {
    result[item.key] = item.angle;
  }
  return result;
}

function CurrentSkyIllustration({
  dayPhase,
  skyCover,
  currentPrayer,
  hijriDay,
  lunarPhaseLabel,
}: {
  dayPhase: DayPhase;
  skyCover: SkyCover;
  currentPrayer: PrayerKey | null;
  hijriDay: number;
  lunarPhaseLabel: string;
}) {
  const isNight = dayPhase === 'night';
  const isDawn = dayPhase === 'dawn';
  const isDusk = dayPhase === 'dusk';

  // Full overcast clouds (day / dawn / dusk)
  if (!isNight && skyCover === 'cloudy') {
    return (
      <svg
        viewBox="0 0 68 44"
        className="w-16 h-10"
        role="img"
        aria-label={`Current sky: cloudy ${dayPhase}`}
      >
        {/* Subtle diffused sun glow behind clouds */}
        <circle
          cx="46"
          cy="14"
          r="8"
          className={isDusk ? 'fill-[#E8916A]/65' : 'fill-[#E5B85B]/60'}
        />
        {/* Back cloud */}
        <path
          d="M27 25h25a8 8 0 0 0 1-15.9A11 11 0 0 0 32.5 11a7 7 0 0 0-5.5 14Z"
          className="fill-[#B7C7C1] dark:fill-[#5E746C]"
        />
        {/* Front primary cloud */}
        <path
          d="M16 36h32a9.5 9.5 0 0 0 1.4-18.9A13.5 13.5 0 0 0 23.2 18a8.5 8.5 0 0 0-7.2 18Z"
          className="fill-[#DDE6E3] dark:fill-[#9FB3AB] stroke-[#6F857D]/45 dark:stroke-[#C7D6D0]/30"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Partly cloudy daytime / dawn / dusk (Sun + Cloud)
  if (!isNight && skyCover === 'partly-cloudy') {
    const sunFill = isDusk ? 'fill-[#EB8664]' : isDawn ? 'fill-[#E59267]' : 'fill-[#E2A93B]';
    const rayStroke = isDusk ? 'stroke-[#EB8664]' : isDawn ? 'stroke-[#E59267]' : 'stroke-[#E2A93B]';
    return (
      <svg
        viewBox="0 0 68 44"
        className="w-16 h-10"
        role="img"
        aria-label={`Current sky: partly cloudy ${dayPhase} with sun`}
      >
        <g className={rayStroke} strokeWidth="2.1" strokeLinecap="round">
          {[0, 45, 90, 135, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={42 + 11.5 * Math.cos(rad)}
                y1={16 + 11.5 * Math.sin(rad)}
                x2={42 + 15.2 * Math.cos(rad)}
                y2={16 + 15.2 * Math.sin(rad)}
              />
            );
          })}
        </g>
        <circle cx="42" cy="16" r="8.2" className={sunFill} />
        <path
          d="M15 36h28a8.5 8.5 0 0 0 1.2-16.9A12 12 0 0 0 21 20a7.5 7.5 0 0 0-6 16Z"
          className="fill-[#EDF2F0] dark:fill-[#B5C6BF] stroke-[#7D918A]/45 dark:stroke-white/25"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // Clear Dawn (Rising Sun over horizon)
  if (isDawn) {
    return (
      <svg
        viewBox="0 0 64 42"
        className="w-15 h-10"
        role="img"
        aria-label="Current sky: clear dawn sunrise"
      >
        <path d="M18 31 A14 14 0 0 1 46 31 Z" className="fill-[#E89166]" />
        <g className="stroke-[#E89166]" strokeWidth="2.2" strokeLinecap="round">
          <line x1="32" y1="7" x2="32" y2="12" />
          <line x1="16" y1="14" x2="20" y2="18" />
          <line x1="48" y1="14" x2="44" y2="18" />
        </g>
        <line
          x1="10"
          y1="33"
          x2="54"
          y2="33"
          className="stroke-[#53665F] dark:stroke-[#9BB2A8]"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Clear Dusk (Setting Sun + Twilight Crescent)
  if (isDusk) {
    return (
      <svg
        viewBox="0 0 64 42"
        className="w-15 h-10"
        role="img"
        aria-label="Current sky: evening dusk sunset"
      >
        <path d="M19 31 A13 13 0 0 1 45 31 Z" className="fill-[#EB8664]" />
        <path
          d="M48 8.5A4.8 4.8 0 1 0 50.6 16.5 3.8 3.8 0 0 1 48 8.5Z"
          className="fill-[#ECC978]"
        />
        <line
          x1="10"
          y1="33"
          x2="54"
          y2="33"
          className="stroke-[#6D827A] dark:stroke-[#9EB5AA]"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Clear Daylight (Radiant Sun)
  if (!isNight) {
    const isAfternoon = currentPrayer === 'asr';
    return (
      <svg
        viewBox="0 0 48 48"
        className="w-11 h-11"
        role="img"
        aria-label={isAfternoon ? 'Current sky: clear afternoon sun' : 'Current sky: clear daylight sun'}
      >
        <g
          className={isAfternoon ? 'stroke-[#D97C46]' : 'stroke-[#D99F32]'}
          strokeWidth="2.3"
          strokeLinecap="round"
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={24 + 14.5 * Math.cos(rad)}
                y1={24 + 14.5 * Math.sin(rad)}
                x2={24 + 19.5 * Math.cos(rad)}
                y2={24 + 19.5 * Math.sin(rad)}
              />
            );
          })}
        </g>
        <circle
          cx="24"
          cy="24"
          r="10"
          className={isAfternoon ? 'fill-[#D97C46]' : 'fill-[#E2A93B]'}
        />
      </svg>
    );
  }

  // Night Sky (True-phase Hijri Moon, with or without night clouds)
  const r = 12;
  const litPath = buildMoonLitPath(r, hijriDay);
  const isFullMoon = hijriDay >= 13 && hijriDay <= 15;
  const hasNightCloud = skyCover !== 'clear';

  return (
    <svg
      viewBox="0 0 68 44"
      className="w-16 h-10"
      role="img"
      aria-label={`Current sky: ${hasNightCloud ? 'cloudy night' : 'clear night'}, ${lunarPhaseLabel}`}
    >
      {!hasNightCloud && (
        <>
          <circle cx="14" cy="12" r="1.4" className="fill-[#8FA69C]" />
          <circle cx="53" cy="14" r="1.3" className="fill-[#47C284]" />
          <circle cx="49" cy="30" r="1.1" className="fill-[#ECC978]/85" />
        </>
      )}
      <g transform={hasNightCloud ? 'translate(41, 17)' : 'translate(34, 21)'}>
        <circle
          cx="0"
          cy="0"
          r={r}
          className="fill-[#14201B] stroke-[#6C887B]"
          strokeWidth="1.4"
        />
        {isFullMoon ? (
          <circle cx="0" cy="0" r={r - 0.4} className="fill-[#ECC978]" />
        ) : (
          <path d={litPath} className="fill-[#ECC978]" />
        )}
      </g>
      {hasNightCloud && (
        <path
          d="M15 37h29a8 8 0 0 0 1-15.9A11 11 0 0 0 23.5 22a7.5 7.5 0 0 0-8.5 15Z"
          className={
            skyCover === 'cloudy'
              ? 'fill-[#7E928B] dark:fill-[#637870] stroke-[#9BB2A8]/40'
              : 'fill-[#95A8A1] dark:fill-[#4D615A] stroke-[#9BB2A8]/35'
          }
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}

export function DailyOrbitDial({
  schedule,
  now,
  timeFormat,
  dayPhase,
  skyCondition,
  hijriDay,
  lunarPhaseLabel,
  focusedPrayer,
  onSelectPrayer,
  isViewingToday,
  onResetToday,
}: DailyOrbitDialProps) {
  const { t, formatDigits, formatTime, prayerName, prayerDesc } = useLanguage();
  const cx = 280;
  const cy = 280;
  const orbitR = 196;
  const ringW = 16;
  const cocoonR = 146;
  const labelR = 240;

  const entryMap = useMemo(() => {
    const map = {} as Record<PrayerKey, PrayerEntry>;
    for (const e of schedule.entries) {
      map[e.key] = e;
    }
    return map;
  }, [schedule.entries]);

  const prayerAngles = useMemo(() => {
    const map = {} as Record<PrayerKey, number>;
    for (const e of schedule.entries) {
      map[e.key] = dateToOrbitDeg(e.time);
    }
    return map;
  }, [schedule.entries]);

  const labelAngles = useMemo(
    () =>
      spreadLabelAngles(
        schedule.entries.map((e) => ({ key: e.key, angle: prayerAngles[e.key] })),
        21
      ),
    [schedule.entries, prayerAngles]
  );

  const nowDeg = dateToOrbitDeg(now);

  // Arcs around the 360° daily sky
  const dawnArc = describeClockwiseArc(cx, cy, orbitR, prayerAngles.fajr, prayerAngles.sunrise);
  const daylightArc = describeClockwiseArc(cx, cy, orbitR, prayerAngles.sunrise, prayerAngles.maghrib);
  const duskArc = describeClockwiseArc(cx, cy, orbitR, prayerAngles.maghrib, prayerAngles.isha);

  // Elapsed live arc from current prayer to now, plus subtle path to next prayer
  const { elapsedArc, remainingArc, preciseProgress } = useMemo(() => {
    if (!isViewingToday) {
      return { elapsedArc: '', remainingArc: '', preciseProgress: 0 };
    }
    const nowMs = now.getTime();
    const nextMs = schedule.nextPrayer.time.getTime();
    const idx = schedule.entries.findIndex((e) => e.key === schedule.nextPrayer.key);
    let prevDate: Date;
    if (schedule.isNextTomorrow) {
      prevDate = entryMap.isha.time;
    } else if (idx > 0) {
      prevDate = schedule.entries[idx - 1].time;
    } else {
      prevDate = new Date(entryMap.fajr.time.getTime() - 6 * 3600 * 1000);
    }
    const prevDeg = dateToOrbitDeg(prevDate);
    const nextDeg = dateToOrbitDeg(schedule.nextPrayer.time);
    const span = Math.max(1000, nextMs - prevDate.getTime());
    const frac = Math.max(0, Math.min(1, (nowMs - prevDate.getTime()) / span));
    return {
      elapsedArc: describeClockwiseArc(cx, cy, orbitR, prevDeg, nowDeg),
      remainingArc: describeClockwiseArc(cx, cy, orbitR, nowDeg, nextDeg),
      preciseProgress: Math.round(frac * 100),
    };
  }, [isViewingToday, now, nowDeg, schedule, entryMap, cx, cy, orbitR]);

  const nowPt = polarToCartesian(cx, cy, orbitR, nowDeg);
  const sunrisePt = polarToCartesian(cx, cy, orbitR - 14, prayerAngles.sunrise);
  const maghribPt = polarToCartesian(cx, cy, orbitR - 14, prayerAngles.maghrib);

  const activeEntry = focusedPrayer
    ? entryMap[focusedPrayer]
    : !isViewingToday
      ? schedule.isFriday
        ? entryMap.dhuhr
        : entryMap.fajr
      : schedule.nextPrayer;

  const isShowingLiveCountdown =
    isViewingToday && (!focusedPrayer || focusedPrayer === schedule.nextPrayer.key);

  const countdown = formatCountdown(schedule.nextPrayer.time, now);
  const cleanCountdown = countdown.startsWith('0') ? countdown.slice(1) : countdown;

  const hasCustomJumuah =
    schedule.isFriday &&
    activeEntry.key === 'dhuhr' &&
    Math.abs(activeEntry.time.getTime() - schedule.astronomicalDhuhr.getTime()) >= 60_000;

  // Atmospheric radial cocoon sky fill matched to current sky & theme
  const cocoonSkyClass =
    dayPhase === 'dawn'
      ? 'from-[#FBF0E4] via-[#F9F6F0] to-[#F2EAE0] dark:from-[#211817] dark:via-[#111514] dark:to-[#080B0A]'
      : dayPhase === 'day'
        ? skyCondition.cover === 'cloudy'
          ? 'from-[#ECEFED] via-[#F5F7F6] to-[#E5EAE8] dark:from-[#1A2422] dark:via-[#111816] dark:to-[#0A100E]'
          : 'from-[#EFF6F3] via-[#FAFBF9] to-[#F3F0E4] dark:from-[#122620] dark:via-[#0D1614] dark:to-[#080E0C]'
        : dayPhase === 'dusk'
          ? 'from-[#281A18] via-[#12171B] to-[#080C0B]'
          : skyCondition.cover === 'cloudy'
            ? 'from-[#141D1B] via-[#0B1210] to-[#060908]'
            : 'from-[#0E1E19] via-[#07100D] to-[#030605]';

  const isCocoonDarkOnly = dayPhase === 'dusk' || dayPhase === 'night';

  return (
    <div dir="ltr" className="relative w-full max-w-[540px] sm:max-w-[580px] mx-auto select-none">
      <svg
        viewBox="0 0 560 560"
        role="img"
        aria-label={
          isShowingLiveCountdown
            ? `${formatDigits(cleanCountdown)} · ${prayerName(schedule.nextPrayer.key, schedule.isFriday && !schedule.isNextTomorrow)} ${formatTime(schedule.nextPrayer.time, timeFormat)}. ${skyCondition.label}.`
            : `${prayerName(activeEntry.key, schedule.isFriday)} ${formatTime(activeEntry.time, timeFormat)}.`
        }
        className="w-full h-auto overflow-visible"
      >
        <defs>
          <linearGradient id="nidhaaDaylightArc" x1="10%" y1="50%" x2="90%" y2="50%">
            <stop offset="0%" stopColor="#F2A35E" />
            <stop offset="50%" stopColor={schedule.isFriday ? '#E8BD5A' : '#E6BE68'} />
            <stop offset="100%" stopColor="#EB8260" />
          </linearGradient>

          <linearGradient id="nidhaaDawnArc" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C85A8" />
            <stop offset="100%" stopColor="#F2A35E" />
          </linearGradient>

          <linearGradient id="nidhaaDuskArc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EB8260" />
            <stop offset="100%" stopColor="#5D7496" />
          </linearGradient>

          <linearGradient id="nidhaaActiveProgress" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={schedule.isFriday && schedule.nextPrayer.key === 'dhuhr' ? '#E6B65C' : '#3AB782'} />
            <stop offset="100%" stopColor="#0F6E5C" />
          </linearGradient>

          <filter id="celestialOrbGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="5"
              floodColor={dayPhase === 'night' ? '#ECC978' : '#F2A85A'}
              floodOpacity="0.65"
            />
          </filter>
        </defs>

        {/* Whisper-subtle horizon line linking Sunrise to Sunset across the dial */}
        <line
          x1={sunrisePt.x}
          y1={sunrisePt.y}
          x2={maghribPt.x}
          y2={maghribPt.y}
          className="stroke-black/[0.08] dark:stroke-white/[0.09]"
          strokeWidth="1.2"
          strokeDasharray="3 5"
        />

        {/* 24-Hour Precision Ticks inside the orbital track */}
        {Array.from({ length: 24 }).map((_, idx) => {
          const deg = idx * 15;
          const isCardinal = idx % 6 === 0;
          const p1 = polarToCartesian(cx, cy, orbitR - (isCardinal ? 16 : 12), deg);
          const p2 = polarToCartesian(cx, cy, orbitR - 8, deg);
          return (
            <line
              key={idx}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              className={
                isCardinal
                  ? 'stroke-black/25 dark:stroke-white/25'
                  : 'stroke-black/10 dark:stroke-white/12'
              }
              strokeWidth={isCardinal ? 1.8 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Full 360° Base Nocturnal Track */}
        <circle
          cx={cx}
          cy={cy}
          r={orbitR}
          fill="none"
          className="stroke-[#E3EAE6] dark:stroke-[#13201B]"
          strokeWidth={ringW}
        />

        {/* Dawn Twilight Arc (Fajr -> Sunrise) */}
        {dawnArc && (
          <path
            d={dawnArc}
            fill="none"
            stroke="url(#nidhaaDawnArc)"
            strokeWidth={ringW}
            strokeOpacity="0.85"
          />
        )}

        {/* Daylight Solar Arc (Sunrise -> Maghrib) */}
        {daylightArc && (
          <path
            d={daylightArc}
            fill="none"
            stroke="url(#nidhaaDaylightArc)"
            strokeWidth={ringW}
            strokeOpacity="0.88"
          />
        )}

        {/* Dusk Twilight Arc (Maghrib -> Isha) */}
        {duskArc && (
          <path
            d={duskArc}
            fill="none"
            stroke="url(#nidhaaDuskArc)"
            strokeWidth={ringW}
            strokeOpacity="0.85"
          />
        )}

        {/* Remaining Path Guide toward Next Prayer (subtle crisp line) */}
        {isViewingToday && remainingArc && (
          <path
            d={remainingArc}
            fill="none"
            className="stroke-[#0B5244]/55 dark:stroke-[#47C284]/65"
            strokeWidth="3"
            strokeDasharray="4 6"
            strokeLinecap="round"
          />
        )}

        {/* Live Elapsed Progress Arc (Current Prayer -> Now) */}
        {isViewingToday && elapsedArc && (
          <path
            d={elapsedArc}
            fill="none"
            stroke="url(#nidhaaActiveProgress)"
            strokeWidth={ringW - 6}
            strokeLinecap="round"
          />
        )}

        {/* Prayer Nodes & Labels Positioned Around the 360° Orbit */}
        {schedule.entries.map((entry) => {
          const angle = prayerAngles[entry.key];
          const lAngle = labelAngles[entry.key];
          const dotPt = polarToCartesian(cx, cy, orbitR, angle);
          const lblPt = polarToCartesian(cx, cy, labelR, lAngle);

          const isNext = isViewingToday && schedule.nextPrayer.key === entry.key;
          const isFocused =
            focusedPrayer === entry.key ||
            (!focusedPrayer && !isViewingToday && schedule.isFriday && entry.key === 'dhuhr');
          const isHighlighted = isFocused || (!focusedPrayer && isNext);
          const isJumuahNode = schedule.isFriday && entry.key === 'dhuhr';

          // Horizontal alignment based on side of circle
          const normL = ((lAngle % 360) + 360) % 360;
          const textAnchor =
            normL > 20 && normL < 160
              ? 'start'
              : normL > 200 && normL < 340
                ? 'end'
                : 'middle';

          const displayShort = prayerName(entry.key, schedule.isFriday);

          return (
            <g
              key={entry.key}
              role="button"
              tabIndex={0}
              aria-label={`${displayShort} ${formatTime(entry.time, timeFormat)}`}
              onClick={() => onSelectPrayer(focusedPrayer === entry.key ? null : entry.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPrayer(focusedPrayer === entry.key ? null : entry.key);
                }
              }}
              className="cursor-pointer focus:outline-none group"
            >
              {/* Next / Focused Luminous Halo */}
              {isHighlighted && (
                <circle
                  cx={dotPt.x}
                  cy={dotPt.y}
                  r="12"
                  className="fill-[#0B5244]/20 dark:fill-[#47C284]/25"
                />
              )}

              {/* Exact Orbital Marker Dot */}
              <circle
                cx={dotPt.x}
                cy={dotPt.y}
                r={isHighlighted ? 6.5 : 4.8}
                className={
                  isHighlighted
                    ? 'fill-[#0B5244] dark:fill-[#47C284] stroke-white dark:stroke-[#060A08]'
                    : isJumuahNode
                      ? 'fill-[#B57B1F] dark:fill-[#E6B65C] stroke-white dark:stroke-[#060A08]'
                      : 'fill-[#FAFBF9] dark:fill-[#0A110E] stroke-[#33443E] dark:stroke-[#9EB5AA]'
                }
                strokeWidth="2.2"
              />

              {/* Generous Invisible Hit Target for ADA Touch Accessibility */}
              <circle cx={dotPt.x} cy={dotPt.y} r="20" fill="transparent" />
              <circle cx={lblPt.x} cy={lblPt.y} r="24" fill="transparent" />

              {/* Outer Prayer Label & Time */}
              <text
                x={lblPt.x}
                y={lblPt.y - 4}
                textAnchor={textAnchor}
                className={`text-[13px] font-bold tracking-tight transition-colors ${
                  isHighlighted
                    ? 'fill-[#0B5244] dark:fill-[#47C284]'
                    : isJumuahNode
                      ? 'fill-[#8F5E14] dark:fill-[#E6B65C]'
                      : 'fill-[#283631] dark:fill-[#DCE5E1] group-hover:fill-[#0B5244] dark:group-hover:fill-[#47C284]'
                }`}
              >
                {displayShort}
              </text>
              <text
                x={lblPt.x}
                y={lblPt.y + 13}
                textAnchor={textAnchor}
                className={`font-mono text-[12px] font-semibold ${
                  isHighlighted
                    ? 'fill-[#0B5244] dark:fill-[#47C284]'
                    : 'fill-[#4B5B54] dark:fill-[#9AA8A1]'
                }`}
              >
                {formatTime(entry.time, timeFormat, true)}
              </text>
            </g>
          );
        })}

        {/* Live Moving Sun / Moon Body on the 360° Orbital Path */}
        {isViewingToday && (
          <g transform={`translate(${nowPt.x}, ${nowPt.y})`} filter="url(#celestialOrbGlow)">
            <circle
              cx="0"
              cy="0"
              r="11.5"
              className={
                dayPhase === 'night'
                  ? 'fill-[#0C1713] stroke-[#ECC978]'
                  : 'fill-[#FFF9EC] dark:fill-[#1A140A] stroke-[#E8A543]'
              }
              strokeWidth="2.4"
            />
            {dayPhase === 'night' ? (
              <path
                d="M1.5 -5.2A5.5 5.5 0 1 0 4.8 4.4A4.4 4.4 0 0 1 1.5 -5.2Z"
                className="fill-[#ECC978]"
              />
            ) : (
              <circle cx="0" cy="0" r="5" className="fill-[#E89B35]" />
            )}
          </g>
        )}

        {/* Inner Cocoon Rim Circle */}
        <circle
          cx={cx}
          cy={cy}
          r={cocoonR + 2}
          fill="none"
          className="stroke-black/[0.08] dark:stroke-white/[0.1]"
          strokeWidth="1.4"
        />
      </svg>

      {/* Live Sky Center Cocoon: Atmospheric Sky Dome + Sun/Moon/Cloud + Live Counting Time */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-live="off"
      >
        <div
          className={`w-[52.5%] h-[52.5%] rounded-full bg-radial ${cocoonSkyClass} border border-white/60 dark:border-white/[0.12] shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_12px_30px_-14px_rgba(11,82,68,0.16)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_14px_34px_-12px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center text-center px-5 sm:px-7 transition-colors duration-700`}
        >
          {/* Current Sky Visual (Sun, Moon, or Cloud) */}
          <div className="flex flex-col items-center">
            <CurrentSkyIllustration
              dayPhase={dayPhase}
              skyCover={skyCondition.cover}
              currentPrayer={schedule.currentPrayer}
              hijriDay={hijriDay}
              lunarPhaseLabel={lunarPhaseLabel}
            />
            <span
              className={`mt-0.5 text-[11px] sm:text-xs font-semibold tracking-wide ${
                isCocoonDarkOnly
                  ? 'text-[#B5C6BF]'
                  : 'text-[#4B5B54] dark:text-[#A9B9B2]'
              }`}
            >
              {skyCondition.label}
            </span>
          </div>

          {isShowingLiveCountdown ? (
            <>
              <p
                className={`mt-2 text-xs sm:text-sm font-semibold tracking-wide ${
                  isCocoonDarkOnly
                    ? 'text-[#47C284]'
                    : 'text-[#0B5244] dark:text-[#47C284]'
                }`}
              >
                {schedule.isNextTomorrow ? t.common.tomorrow : t.common.next} ·{' '}
                {prayerName(activeEntry.key, schedule.isFriday && !schedule.isNextTomorrow)}
              </p>

              {/* Prominent Live Counting Time */}
              <p
                dir="ltr"
                className={`mt-1 font-mono tabular-nums text-3xl sm:text-4xl font-bold tracking-tight leading-none ${
                  isCocoonDarkOnly ? 'text-white' : 'text-[#111916] dark:text-white'
                }`}
              >
                {formatDigits(cleanCountdown)}
              </p>

              <p
                dir="ltr"
                className={`mt-1.5 font-mono tabular-nums text-sm sm:text-base font-semibold ${
                  isCocoonDarkOnly
                    ? 'text-[#E6B65C]'
                    : 'text-[#7A541A] dark:text-[#E6B65C]'
                }`}
              >
                {formatTime(activeEntry.time, timeFormat)}
              </p>

              {hasCustomJumuah && (
                <p
                  className={`mt-0.5 font-mono tabular-nums text-[11px] font-medium ${
                    isCocoonDarkOnly
                      ? 'text-[#B5C6BF]'
                      : 'text-[#5A6B65] dark:text-[#9AA8A1]'
                  }`}
                >
                  {t.prayerView.dhuhrLabel}{' '}
                  <span dir="ltr">{formatTime(schedule.astronomicalDhuhr, timeFormat)}</span>
                </p>
              )}

              {/* Subtle Elapsed Time Bar */}
              <div className="mt-2.5 w-24 h-1 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0B5244] dark:bg-[#47C284] transition-all duration-1000"
                  style={{ width: `${Math.max(4, preciseProgress)}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <p
                className={`mt-2 text-xs font-medium ${
                  isCocoonDarkOnly
                    ? 'text-[#B5C6BF]'
                    : 'text-[#4B5B54] dark:text-[#B5C6BF]'
                }`}
              >
                {prayerDesc(activeEntry.key, schedule.isFriday)}
              </p>
              <h2
                className={`mt-1 font-serif text-3xl sm:text-4xl font-bold tracking-tight leading-none ${
                  isCocoonDarkOnly ? 'text-white' : 'text-[#111916] dark:text-white'
                }`}
              >
                {prayerName(activeEntry.key, schedule.isFriday)}
              </h2>
              <p
                dir="ltr"
                className={`mt-2 font-mono tabular-nums text-xl sm:text-2xl font-bold ${
                  isCocoonDarkOnly
                    ? 'text-[#47C284]'
                    : 'text-[#0B5244] dark:text-[#47C284]'
                }`}
              >
                {formatTime(activeEntry.time, timeFormat)}
              </p>
              {hasCustomJumuah && (
                <p
                  className={`mt-0.5 font-mono tabular-nums text-[11px] font-medium ${
                    isCocoonDarkOnly
                      ? 'text-[#E6B65C]'
                      : 'text-[#7A541A] dark:text-[#E6B65C]'
                  }`}
                >
                  {t.prayerView.dhuhrLabel}{' '}
                  <span dir="ltr">{formatTime(schedule.astronomicalDhuhr, timeFormat)}</span>
                </p>
              )}
              {focusedPrayer ? (
                <button
                  type="button"
                  onClick={() => onSelectPrayer(null)}
                  className={`pointer-events-auto mt-2 px-3 py-1.5 min-h-[36px] text-xs font-semibold hover:underline underline-offset-4 rounded-lg ${
                    isCocoonDarkOnly
                      ? 'text-[#47C284]'
                      : 'text-[#0B5244] dark:text-[#47C284]'
                  }`}
                >
                  {isViewingToday ? t.common.backToCountdown : t.common.backToOverview}
                </button>
              ) : (
                onResetToday && (
                  <button
                    type="button"
                    onClick={onResetToday}
                    className={`pointer-events-auto mt-2 px-3 py-1.5 min-h-[36px] text-xs font-semibold hover:underline underline-offset-4 rounded-lg ${
                      isCocoonDarkOnly
                        ? 'text-[#E6B65C]'
                        : 'text-[#8F5E14] dark:text-[#E6B65C]'
                    }`}
                  >
                    {t.common.returnToToday}
                  </button>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
