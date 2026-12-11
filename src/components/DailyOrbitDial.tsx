import React, { useEffect, useMemo, useRef } from 'react';
import {
  DayPrayerSchedule,
  PrayerEntry,
  PrayerKey,
  computeSolarPosition,
  formatCountdown,
} from '../lib/prayer';
import { SkyCondition } from '../lib/sky';
import { useLanguage } from '../lib/i18n';
import { useReducedMotion } from '../lib/useReducedMotion';
import { SkySceneWidget } from './SkySceneWidget';

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

export interface CountdownRingState {
  hasValidInterval: boolean;
  progress: number;
  angleDeg: number;
}

/**
 * Computes clockwise progress (0..1, 0°..360° from 12 o'clock) strictly from
 * the actual elapsed time between previousPrayerTime and nextPrayerTime.
 * Returns hasValidInterval = false (neutral ring) whenever previousPrayerTime
 * is unavailable or the interval is invalid, rather than guessing.
 */
export function computeCountdownProgress(
  now: Date,
  previousPrayerTime: Date | null | undefined,
  nextPrayerTime: Date | null | undefined
): CountdownRingState {
  if (!previousPrayerTime || !nextPrayerTime) {
    return { hasValidInterval: false, progress: 0, angleDeg: 0 };
  }
  const nowMs = now.getTime();
  const prevMs = previousPrayerTime.getTime();
  const nextMs = nextPrayerTime.getTime();
  if (!Number.isFinite(nowMs) || !Number.isFinite(prevMs) || !Number.isFinite(nextMs)) {
    return { hasValidInterval: false, progress: 0, angleDeg: 0 };
  }
  const span = nextMs - prevMs;
  if (span <= 0 || nowMs < prevMs) {
    return { hasValidInterval: false, progress: 0, angleDeg: 0 };
  }
  const progress = Math.max(0, Math.min(1, (nowMs - prevMs) / span));
  return {
    hasValidInterval: true,
    progress,
    angleDeg: progress * 360,
  };
}

interface DailyOrbitDialProps {
  schedule: DayPrayerSchedule;
  previousPrayerTime: Date | null;
  now: Date;
  lat: number;
  lng: number;
  timeFormat: '12h' | '24h';
  dayPhase: DayPhase;
  skyCondition: SkyCondition;
  hijriDay: number | null;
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

export function DailyOrbitDial({
  schedule,
  previousPrayerTime,
  now,
  lat,
  lng,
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
  const reducedMotion = useReducedMotion();

  const cx = 280;
  const cy = 280;
  const orbitR = 196;
  const ringW = 16;
  const cocoonR = 146;
  const countdownR = cocoonR + 5; // 151 — dedicated clockwise Next Prayer progress ring
  const countdownCircumference = 2 * Math.PI * countdownR;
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

  // Selected location's true astronomical solar elevation (works across all timezones without extra APIs)
  const sunAltitude = useMemo(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return computeSolarPosition(lat, lng, now).altitude;
  }, [lat, lng, now]);

  const isLocalNight = sunAltitude !== null ? sunAltitude < -0.833 : dayPhase === 'night' || dayPhase === 'dusk';

  const nowDeg = dateToOrbitDeg(now);

  // Arcs around the 360° daily sky
  const dawnArc = describeClockwiseArc(cx, cy, orbitR, prayerAngles.fajr, prayerAngles.sunrise);
  const daylightArc = describeClockwiseArc(cx, cy, orbitR, prayerAngles.sunrise, prayerAngles.maghrib);
  const duskArc = describeClockwiseArc(cx, cy, orbitR, prayerAngles.maghrib, prayerAngles.isha);

  // Actual elapsed progress for the Next Prayer countdown ring (starts at 12 o'clock, fills clockwise)
  const countdownRing = useMemo(() => {
    if (!isViewingToday) {
      return { hasValidInterval: false, progress: 0, angleDeg: 0 };
    }
    return computeCountdownProgress(now, previousPrayerTime, schedule.nextPrayer.time);
  }, [isViewingToday, now, previousPrayerTime, schedule.nextPrayer.time]);

  // Suppress CSS transition on initial mount / app reopen and on prayer interval changes so progress
  // appears immediately on reopen and resets cleanly to 12 o'clock on prayer transition without rewinding
  const intervalKey = `${schedule.nextPrayer.key}-${schedule.nextPrayer.time.getTime()}-${previousPrayerTime?.getTime() ?? 'none'}`;
  const prevIntervalKeyRef = useRef<string | null>(null);
  const isNewOrInitialInterval = prevIntervalKeyRef.current !== intervalKey;

  useEffect(() => {
    prevIntervalKeyRef.current = intervalKey;
  }, [intervalKey]);

  const shouldAnimateRing = !reducedMotion && !isNewOrInitialInterval && countdownRing.hasValidInterval;

  // Elapsed live arc on the outer 24h orbital track (only drawn when previous prayer time is known)
  const { elapsedArc, remainingArc } = useMemo(() => {
    if (!isViewingToday) {
      return { elapsedArc: '', remainingArc: '' };
    }
    const nextDeg = dateToOrbitDeg(schedule.nextPrayer.time);
    const prevDeg = previousPrayerTime ? dateToOrbitDeg(previousPrayerTime) : null;
    return {
      elapsedArc:
        prevDeg !== null && countdownRing.hasValidInterval
          ? describeClockwiseArc(cx, cy, orbitR, prevDeg, nowDeg)
          : '',
      remainingArc: describeClockwiseArc(cx, cy, orbitR, nowDeg, nextDeg),
    };
  }, [isViewingToday, previousPrayerTime, countdownRing.hasValidInterval, nowDeg, schedule.nextPrayer.time, cx, cy, orbitR]);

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

  const isJumuahCountdown = schedule.isFriday && !schedule.isNextTomorrow && schedule.nextPrayer.key === 'dhuhr';

  // Atmospheric radial cocoon sky fill matched to current sky & theme
  const cocoonSkyClass =
    dayPhase === 'dawn'
      ? 'from-[#FBF0E4] via-[#F9F6F0] to-[#F2EAE0] dark:from-[#211817] dark:via-[#111514] dark:to-[#080B0A]'
      : dayPhase === 'day'
        ? skyCondition.cover === 'rain'
          ? 'from-[#E5ECEF] via-[#F1F5F6] to-[#DDE5E8] dark:from-[#162026] dark:via-[#0E161A] dark:to-[#080D10]'
          : skyCondition.cover === 'cloudy'
            ? 'from-[#ECEFED] via-[#F5F7F6] to-[#E5EAE8] dark:from-[#1A2422] dark:via-[#111816] dark:to-[#0A100E]'
            : 'from-[#EFF6F3] via-[#FAFBF9] to-[#F3F0E4] dark:from-[#122620] dark:via-[#0D1614] dark:to-[#080E0C]'
        : dayPhase === 'dusk'
          ? 'from-[#281A18] via-[#12171B] to-[#080C0B]'
          : skyCondition.cover === 'rain'
            ? 'from-[#131C23] via-[#0A1116] to-[#05080B]'
            : skyCondition.cover === 'cloudy'
              ? 'from-[#141D1B] via-[#0B1210] to-[#060908]'
              : 'from-[#0E1E19] via-[#07100D] to-[#030605]';

  const isCocoonDarkOnly = dayPhase === 'dusk' || dayPhase === 'night';
  const countdownDashOffset = countdownCircumference * (1 - countdownRing.progress);
  const showActiveCountdownRing = isShowingLiveCountdown && countdownRing.hasValidInterval;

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
            <stop offset="0%" stopColor={isJumuahCountdown ? '#E6B65C' : '#3AB782'} />
            <stop offset="100%" stopColor="#0F6E5C" />
          </linearGradient>

          <linearGradient id="nidhaaCountdownRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isJumuahCountdown ? '#E6B65C' : '#47C284'} />
            <stop offset="100%" stopColor={isJumuahCountdown ? '#B57B1F' : '#0B5244'} />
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

        {/* Next Prayer Countdown Circular Progress Ring (Starts at 12 o'clock, fills clockwise) */}
        <g
          data-countdown-ring={showActiveCountdownRing ? 'active' : 'neutral'}
          data-countdown-progress={showActiveCountdownRing ? countdownRing.progress.toFixed(4) : 'neutral'}
        >
          {/* Neutral Base Track Ring (always rendered; stands cleanly alone when previous prayer time is unavailable) */}
          <circle
            cx={cx}
            cy={cy}
            r={countdownR}
            fill="none"
            className="stroke-black/[0.09] dark:stroke-white/[0.12]"
            strokeWidth="4.5"
          />

          {/* Subtle 12 o'clock origin tick so the clockwise start reference is clear */}
          <line
            x1={cx}
            y1={cy - countdownR - 4.5}
            x2={cx}
            y2={cy - countdownR + 2}
            className="stroke-black/25 dark:stroke-white/30"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Active Clockwise Progress Arc & Smooth Leading-Edge Marker */}
          {showActiveCountdownRing && (
            <>
              <circle
                cx={cx}
                cy={cy}
                r={countdownR}
                fill="none"
                stroke="url(#nidhaaCountdownRingGrad)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={countdownCircumference}
                strokeDashoffset={countdownDashOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
                style={{
                  transition: shouldAnimateRing ? 'stroke-dashoffset 950ms linear' : 'none',
                }}
              />

              {/* Leading-edge marker orbiting clockwise from 12 o'clock */}
              <g
                data-countdown-marker="true"
                style={{
                  transform: `rotate(${countdownRing.angleDeg}deg)`,
                  transformOrigin: `${cx}px ${cy}px`,
                  transition: shouldAnimateRing ? 'transform 950ms linear' : 'none',
                }}
              >
                <g transform={`translate(${cx}, ${cy - countdownR})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="8.5"
                    className={`${
                      isJumuahCountdown ? 'fill-[#E6B65C]/40' : 'fill-[#47C284]/40'
                    } ${!reducedMotion ? 'nidhaa-marker-halo' : ''}`}
                  />
                  <circle
                    cx="0"
                    cy="0"
                    r="4.2"
                    className={
                      isJumuahCountdown
                        ? 'fill-[#FFF8E6] stroke-[#B57B1F] dark:stroke-[#E6B65C]'
                        : 'fill-white stroke-[#0B5244] dark:stroke-[#47C284]'
                    }
                    strokeWidth="2.2"
                  />
                </g>
              </g>
            </>
          )}
        </g>
      </svg>

      {/* Live Sky Center Cocoon: Realistic Animated Sky Window + Steady Live Counting Time */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-live="off"
      >
        <div
          className={`w-[51.5%] h-[51.5%] rounded-full bg-radial ${cocoonSkyClass} border border-white/60 dark:border-white/[0.12] shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_12px_30px_-14px_rgba(11,82,68,0.16)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),0_14px_34px_-12px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center text-center px-5 sm:px-7 transition-colors duration-700`}
        >
          {/* Compact Realistic Animated Sky Widget */}
          <div className="flex flex-col items-center">
            <SkySceneWidget
              skyCondition={skyCondition}
              isLocalNight={isLocalNight}
              sunAltitude={sunAltitude}
              dayPhase={dayPhase}
              currentPrayer={schedule.currentPrayer}
              hijriDay={hijriDay}
              lunarPhaseLabel={lunarPhaseLabel}
              reducedMotion={reducedMotion}
            />
            <span
              className={`mt-1 text-[11px] sm:text-xs font-semibold tracking-wide ${
                isCocoonDarkOnly
                  ? 'text-[#DCE6E2]'
                  : 'text-[#394A43] dark:text-[#C5D4CE]'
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

              {/* Prominent Steady Live Counting Time */}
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
