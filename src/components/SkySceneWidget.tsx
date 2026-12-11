import React, { useId } from 'react';
import { PrayerKey } from '../lib/prayer';
import { SkyCondition } from '../lib/sky';
import { DayPhase } from './DailyOrbitDial';

interface SkySceneWidgetProps {
  skyCondition: SkyCondition;
  isLocalNight: boolean;
  sunAltitude: number | null;
  dayPhase: DayPhase;
  currentPrayer: PrayerKey | null;
  hijriDay: number | null;
  lunarPhaseLabel?: string;
  reducedMotion: boolean;
}

function buildMoonLitPath(r: number, hijriDay: number): string {
  const phase = Math.max(0.05, Math.min(0.95, ((hijriDay - 1) % 29.53) / 29.53));
  const isWaxing = phase <= 0.5;
  const cosPhase = Math.cos(phase * 2 * Math.PI);
  const rx = Math.abs(cosPhase) * r;

  if (isWaxing) {
    const innerSweep = phase < 0.25 ? 0 : 1;
    return `M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
  }
  const innerSweep = phase < 0.75 ? 1 : 0;
  return `M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} 0 ${-r} Z`;
}

const RAIN_DROPS: { x: number; y: number; len: number; delay: string; slow?: boolean; opacity: number }[] = [
  { x: 18, y: 27, len: 6.5, delay: '-0.12s', opacity: 0.78 },
  { x: 26, y: 24, len: 5.5, delay: '-0.68s', slow: true, opacity: 0.55 },
  { x: 34, y: 28, len: 7.0, delay: '-0.42s', opacity: 0.85 },
  { x: 43, y: 25, len: 6.0, delay: '-0.95s', slow: true, opacity: 0.62 },
  { x: 51, y: 27, len: 7.2, delay: '-0.25s', opacity: 0.88 },
  { x: 59, y: 24, len: 5.5, delay: '-0.78s', slow: true, opacity: 0.54 },
  { x: 67, y: 28, len: 6.8, delay: '-0.55s', opacity: 0.82 },
  { x: 75, y: 26, len: 5.8, delay: '-0.05s', slow: true, opacity: 0.6 },
];

const NIGHT_STARS: { cx: number; cy: number; r: number; delay: string; opacity: number }[] = [
  { cx: 14, cy: 11, r: 0.95, delay: '0s', opacity: 0.72 },
  { cx: 25, cy: 20, r: 0.7, delay: '-1.4s', opacity: 0.5 },
  { cx: 33, cy: 9, r: 0.85, delay: '-2.6s', opacity: 0.65 },
  { cx: 68, cy: 11, r: 1.0, delay: '-0.8s', opacity: 0.78 },
  { cx: 78, cy: 21, r: 0.75, delay: '-2.1s', opacity: 0.55 },
  { cx: 61, cy: 33, r: 0.7, delay: '-3.2s', opacity: 0.45 },
];

function MoonGlyph({
  cx,
  cy,
  r,
  hijriDay,
  haloId,
}: {
  cx: number;
  cy: number;
  r: number;
  hijriDay: number | null;
  haloId: string;
}) {
  const hasValidPhase = typeof hijriDay === 'number' && Number.isFinite(hijriDay) && hijriDay >= 1 && hijriDay <= 30;
  const isFullMoon = hasValidPhase && hijriDay >= 13 && hijriDay <= 15;

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Soft lunar atmospheric glow */}
      <circle cx="0" cy="0" r={r * 2.1} fill={`url(#${haloId})`} />
      {hasValidPhase ? (
        <>
          <circle cx="0" cy="0" r={r} fill="#14232C" stroke="#89A4B0" strokeOpacity="0.38" strokeWidth="0.9" />
          {isFullMoon ? (
            <circle cx="0" cy="0" r={r - 0.35} fill="#F4DF9E" />
          ) : (
            <path d={buildMoonLitPath(r - 0.2, hijriDay)} fill="#F4DF9E" />
          )}
        </>
      ) : (
        /* Neutral moon silhouette when exact lunar phase is unavailable */
        <path
          d={`M ${r * 0.15} ${-r * 0.92} A ${r * 0.92} ${r * 0.92} 0 1 0 ${r * 0.85} ${r * 0.48} A ${r * 0.74} ${r * 0.74} 0 1 1 ${r * 0.15} ${-r * 0.92} Z`}
          fill="#F4DF9E"
        />
      )}
    </g>
  );
}

/**
 * Safe static fallback rendered when live weather is unavailable or returns an unsupported condition
 * (e.g. fog, snow, or unknown WMO code), preserving Nidhaa's calm day/night sky icon without fake weather.
 */
function FallbackSkyIcon({
  isLocalNight,
  dayPhase,
  hijriDay,
  lunarPhaseLabel,
}: {
  isLocalNight: boolean;
  dayPhase: DayPhase;
  hijriDay: number | null;
  lunarPhaseLabel?: string;
}) {
  const id = useId();
  const hasValidPhase = typeof hijriDay === 'number' && Number.isFinite(hijriDay) && hijriDay >= 1 && hijriDay <= 30;
  const isFullMoon = hasValidPhase && hijriDay >= 13 && hijriDay <= 15;

  if (isLocalNight) {
    const r = 11;
    return (
      <svg
        viewBox="0 0 68 42"
        className="w-16 h-10"
        role="img"
        aria-label={lunarPhaseLabel ? `Night sky, ${lunarPhaseLabel}` : 'Night sky'}
      >
        <defs>
          <radialGradient id={`${id}-fb-moon`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F4DF9E" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F4DF9E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform="translate(34, 21)">
          <circle cx="0" cy="0" r={r * 1.7} fill={`url(#${id}-fb-moon)`} />
          {hasValidPhase ? (
            <>
              <circle cx="0" cy="0" r={r} className="fill-[#14201B] stroke-[#6C887B]" strokeWidth="1.2" />
              {isFullMoon ? (
                <circle cx="0" cy="0" r={r - 0.4} className="fill-[#ECC978]" />
              ) : (
                <path d={buildMoonLitPath(r - 0.3, hijriDay)} className="fill-[#ECC978]" />
              )}
            </>
          ) : (
            <path
              d="M2 -10A10 10 0 1 0 9.5 5.5A8 8 0 1 1 2 -10Z"
              className="fill-[#ECC978]"
            />
          )}
        </g>
      </svg>
    );
  }

  if (dayPhase === 'dawn' || dayPhase === 'dusk') {
    const fill = dayPhase === 'dusk' ? 'fill-[#EB8664]' : 'fill-[#E89166]';
    return (
      <svg
        viewBox="0 0 64 42"
        className="w-15 h-10"
        role="img"
        aria-label={dayPhase === 'dusk' ? 'Twilight dusk sky' : 'Dawn sky'}
      >
        <path d="M18 31 A14 14 0 0 1 46 31 Z" className={fill} />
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

  return (
    <svg viewBox="0 0 48 48" className="w-11 h-11" role="img" aria-label="Daylight sky">
      <circle cx="24" cy="24" r="10.5" className="fill-[#E2A93B]" />
      <circle cx="24" cy="24" r="15.5" className="fill-[#E2A93B]/20" />
    </svg>
  );
}

export function SkySceneWidget({
  skyCondition,
  isLocalNight,
  sunAltitude,
  dayPhase,
  currentPrayer,
  hijriDay,
  lunarPhaseLabel,
  reducedMotion,
}: SkySceneWidgetProps) {
  const uid = useId().replace(/:/g, '');
  const { cover, isFallback } = skyCondition;

  // Unknown / unsupported weather conditions keep the calm fallback rather than showing fake weather
  if (isFallback || cover === 'unknown') {
    return (
      <FallbackSkyIcon
        isLocalNight={isLocalNight}
        dayPhase={dayPhase}
        hijriDay={hijriDay}
        lunarPhaseLabel={lunarPhaseLabel}
      />
    );
  }

  const isLowSun = !isLocalNight && (dayPhase === 'dawn' || currentPrayer === 'asr' || (sunAltitude !== null && sunAltitude < 14));
  const isTwilightNight = isLocalNight && sunAltitude !== null && sunAltitude >= -7 && sunAltitude < -0.833;
  const animate = !reducedMotion;

  const sceneAriaLabel = (() => {
    if (cover === 'rain') return `Current weather: ${isLocalNight ? 'rainy night' : 'rain'}`;
    if (cover === 'cloudy') return `Current weather: ${isLocalNight ? 'cloudy night' : 'cloudy sky'}`;
    if (cover === 'partly-cloudy') return `Current weather: ${isLocalNight ? 'partly cloudy night' : 'partly cloudy sky'}`;
    if (isLocalNight) {
      return lunarPhaseLabel ? `Current weather: clear night, ${lunarPhaseLabel}` : 'Current weather: clear night';
    }
    return 'Current weather: clear daytime sky';
  })();

  // 1. RAIN SCENE (Layered gray clouds + fine falling raindrops)
  if (cover === 'rain') {
    const skyTop = isLocalNight ? '#17222D' : '#586B7A';
    const skyBot = isLocalNight ? '#243442' : '#8598A6';
    const backCloud = isLocalNight ? '#344554' : '#738594';
    const midCloud = isLocalNight ? '#445869' : '#96A8B6';
    const frontCloudTop = isLocalNight ? '#607687' : '#C6D3DC';
    const frontCloudBot = isLocalNight ? '#3A4C5B' : '#8A9CA9';
    const dropColor = isLocalNight ? '#A8CBE0' : '#E2F1FA';

    return (
      <div
        data-sky-scene="rain"
        data-sky-period={isLocalNight ? 'night' : 'day'}
        className="relative w-[84px] h-[46px] sm:w-[92px] sm:h-[50px] rounded-2xl overflow-hidden ring-1 ring-black/12 dark:ring-white/16 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]"
      >
        <svg viewBox="0 0 92 50" className="w-full h-full block" role="img" aria-label={sceneAriaLabel}>
          <defs>
            <linearGradient id={`${uid}-rain-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="100%" stopColor={skyBot} />
            </linearGradient>
            <linearGradient id={`${uid}-rain-cloud`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={frontCloudTop} />
              <stop offset="100%" stopColor={frontCloudBot} />
            </linearGradient>
          </defs>

          <rect width="92" height="50" fill={`url(#${uid}-rain-sky)`} />

          {/* Fine falling raindrops behind & under the cloud deck */}
          <g stroke={dropColor} strokeLinecap="round" strokeWidth="1.05">
            {RAIN_DROPS.map((drop, i) => (
              <line
                key={i}
                x1={drop.x}
                y1={drop.y}
                x2={drop.x - 1.4}
                y2={drop.y + drop.len}
                strokeOpacity={drop.opacity}
                className={animate ? (drop.slow ? 'nidhaa-rain-drop-slow' : 'nidhaa-rain-drop') : undefined}
                style={animate ? { animationDelay: drop.delay } : undefined}
              />
            ))}
          </g>

          {/* Back gray cloud layer */}
          <g className={animate ? 'nidhaa-cloud-slow' : undefined}>
            <path
              d="M4 22h42a7.5 7.5 0 0 0 .8-14.9A10.5 10.5 0 0 0 26.5 6.5a8 8 0 0 0-14 3.5A6.5 6.5 0 0 0 4 22Z"
              fill={backCloud}
              fillOpacity="0.92"
            />
            <path
              d="M48 21h38a6.8 6.8 0 0 0 .5-13.5A9.5 9.5 0 0 0 68 6a7.2 7.2 0 0 0-12.5 3.6A6 6 0 0 0 48 21Z"
              fill={backCloud}
              fillOpacity="0.86"
            />
          </g>

          {/* Mid & foreground rain-bearing gray cloud deck */}
          <g className={animate ? 'nidhaa-cloud-mid' : undefined}>
            <path
              d="M16 26h58a8 8 0 0 0 1-15.9A12 12 0 0 0 51.5 9.5a9.5 9.5 0 0 0-17.2 2.4A7.5 7.5 0 0 0 16 26Z"
              fill={midCloud}
            />
            <path
              d="M24 27.5h45a7.2 7.2 0 0 0 .8-14.3A10.8 10.8 0 0 0 48.8 12.2a8 8 0 0 0-14.2 3A6.5 6.5 0 0 0 24 27.5Z"
              fill={`url(#${uid}-rain-cloud)`}
            />
          </g>
        </svg>
      </div>
    );
  }

  // 2. CLOUDY & PARTLY CLOUDY SCENE (Softly lit slowly drifting cloud layers)
  if (cover === 'cloudy' || cover === 'partly-cloudy') {
    const isPartly = cover === 'partly-cloudy';
    const skyTop = isLocalNight
      ? '#0D1924'
      : isPartly
        ? isLowSun
          ? '#648CA8'
          : '#5C9AD1'
        : '#7C93A6';
    const skyBot = isLocalNight
      ? isTwilightNight
        ? '#26303B'
        : '#1C2D39'
      : isPartly
        ? isLowSun
          ? '#D8B79A'
          : '#B7D5EA'
        : '#BFCFD9';
    const backCloudFill = isLocalNight ? '#334654' : '#CFDCE4';
    const frontCloudTop = isLocalNight ? '#607786' : '#FAFCFD';
    const frontCloudBot = isLocalNight ? '#3B4F5E' : '#CFDCE4';

    return (
      <div
        data-sky-scene={cover}
        data-sky-period={isLocalNight ? 'night' : 'day'}
        className="relative w-[84px] h-[46px] sm:w-[92px] sm:h-[50px] rounded-2xl overflow-hidden ring-1 ring-black/10 dark:ring-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]"
      >
        <svg viewBox="0 0 92 50" className="w-full h-full block" role="img" aria-label={sceneAriaLabel}>
          <defs>
            <linearGradient id={`${uid}-cld-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="100%" stopColor={skyBot} />
            </linearGradient>
            <linearGradient id={`${uid}-cld-front`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={frontCloudTop} />
              <stop offset="100%" stopColor={frontCloudBot} />
            </linearGradient>
            <radialGradient id={`${uid}-cld-sun`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF5D1" stopOpacity="0.95" />
              <stop offset="45%" stopColor={isLowSun ? '#F4A65D' : '#F6CA63'} stopOpacity="0.6" />
              <stop offset="100%" stopColor={isLowSun ? '#F4A65D' : '#F6CA63'} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-cld-moon`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F5E4A8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F5E4A8" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="92" height="50" fill={`url(#${uid}-cld-sky)`} />

          {/* Subtle celestial body behind clouds */}
          {!isLocalNight ? (
            <g>
              <circle
                cx={isPartly ? 64 : 62}
                cy={isPartly ? 16 : 14}
                r={isPartly ? 18 : 15}
                fill={`url(#${uid}-cld-sun)`}
                opacity={isPartly ? 0.95 : 0.45}
                className={animate && isPartly ? 'nidhaa-sun-glow' : undefined}
              />
              {isPartly && (
                <circle
                  cx="64"
                  cy="16"
                  r="7.4"
                  fill={isLowSun ? '#F6BC73' : '#FCE08B'}
                />
              )}
            </g>
          ) : (
            <>
              {isPartly &&
                NIGHT_STARS.slice(0, 3).map((star, i) => (
                  <circle
                    key={i}
                    cx={star.cx}
                    cy={star.cy}
                    r={star.r}
                    fill="#E6F0F5"
                    fillOpacity={star.opacity * 0.7}
                  />
                ))}
              <MoonGlyph
                cx={isPartly ? 64 : 60}
                cy={16}
                r={isPartly ? 7.6 : 6.8}
                hijriDay={hijriDay}
                haloId={`${uid}-cld-moon`}
              />
            </>
          )}

          {/* Back drifting cloud layer */}
          <g className={animate ? 'nidhaa-cloud-slow' : undefined}>
            <path
              d="M36 30h46a7.5 7.5 0 0 0 .8-14.9A11 11 0 0 0 61.5 14a8.2 8.2 0 0 0-14.5 3.8A6.5 6.5 0 0 0 36 30Z"
              fill={backCloudFill}
              fillOpacity={isPartly ? 0.85 : 0.95}
            />
          </g>

          {/* Foreground softly lit drifting cloud layer */}
          <g className={animate ? 'nidhaa-cloud-mid' : undefined}>
            <path
              d="M11 38h48a8.5 8.5 0 0 0 1-16.9A12.5 12.5 0 0 0 35.8 20a9 9 0 0 0-15.8 3.6A7.2 7.2 0 0 0 11 38Z"
              fill={`url(#${uid}-cld-front)`}
            />
            {!isPartly && (
              <path
                d="M46 41h37a6.5 6.5 0 0 0 .6-13A9.8 9.8 0 0 0 64.5 27a7.2 7.2 0 0 0-12.2 3.2A5.8 5.8 0 0 0 46 41Z"
                fill={`url(#${uid}-cld-front)`}
                fillOpacity="0.92"
              />
            )}
          </g>
        </svg>
      </div>
    );
  }

  // 3. CLEAR NIGHTTIME SCENE (Dark sky + moon using available phase or neutral moon + a few faint stars)
  if (isLocalNight) {
    return (
      <div
        data-sky-scene="clear-night"
        data-sky-period="night"
        className="relative w-[84px] h-[46px] sm:w-[92px] sm:h-[50px] rounded-2xl overflow-hidden ring-1 ring-white/14 shadow-[inset_0_1px_1px_rgba(255,255,255,0.16)]"
      >
        <svg viewBox="0 0 92 50" className="w-full h-full block" role="img" aria-label={sceneAriaLabel}>
          <defs>
            <linearGradient id={`${uid}-night-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#08131E" />
              <stop offset="72%" stopColor="#0E202B" />
              <stop offset="100%" stopColor={isTwilightNight ? '#2B2528' : '#132A2E'} />
            </linearGradient>
            <radialGradient id={`${uid}-night-moon-halo`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F5E3A4" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#E6C975" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#E6C975" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="92" height="50" fill={`url(#${uid}-night-sky)`} />

          {/* A few faint stars */}
          {NIGHT_STARS.map((star, i) => (
            <circle
              key={i}
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              fill="#EEF4F7"
              fillOpacity={star.opacity}
              className={animate ? 'nidhaa-star-twinkle' : undefined}
              style={animate ? { animationDelay: star.delay } : undefined}
            />
          ))}

          {/* Moon with available lunar phase or neutral fallback */}
          <MoonGlyph
            cx={47}
            cy={24}
            r={9.6}
            hijriDay={hijriDay}
            haloId={`${uid}-night-moon-halo`}
          />
        </svg>
      </div>
    );
  }

  // 4. CLEAR DAYTIME SCENE (Warm sun with soft layered glow over realistic clear daylight sky)
  const dayTop = isLowSun ? '#5A89B0' : '#4C93CF';
  const dayMid = isLowSun ? '#B9A396' : '#85BEE6';
  const dayBot = isLowSun ? '#F0C59B' : '#DCEEF7';
  const sunCore = isLowSun ? '#FFE6B0' : '#FFF7D6';
  const sunMid = isLowSun ? '#F3A757' : '#F7C95C';

  return (
    <div
      data-sky-scene="clear-day"
      data-sky-period="day"
      className="relative w-[84px] h-[46px] sm:w-[92px] sm:h-[50px] rounded-2xl overflow-hidden ring-1 ring-black/10 dark:ring-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45)]"
    >
      <svg viewBox="0 0 92 50" className="w-full h-full block" role="img" aria-label={sceneAriaLabel}>
        <defs>
          <linearGradient id={`${uid}-day-sky`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={dayTop} />
            <stop offset="62%" stopColor={dayMid} />
            <stop offset="100%" stopColor={dayBot} />
          </linearGradient>
          <radialGradient id={`${uid}-day-sun-halo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7DA" stopOpacity="0.92" />
            <stop offset="38%" stopColor={sunMid} stopOpacity="0.46" />
            <stop offset="72%" stopColor={sunMid} stopOpacity="0.14" />
            <stop offset="100%" stopColor={sunMid} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-day-sun-core`} cx="45%" cy="42%" r="55%">
            <stop offset="0%" stopColor={sunCore} />
            <stop offset="100%" stopColor={sunMid} />
          </radialGradient>
        </defs>

        <rect width="92" height="50" fill={`url(#${uid}-day-sky)`} />

        {/* Soft warm atmospheric sun glow */}
        <circle
          cx="46"
          cy={isLowSun ? 28 : 23}
          r="24"
          fill={`url(#${uid}-day-sun-halo)`}
          className={animate ? 'nidhaa-sun-glow' : undefined}
        />

        {/* Warm solar disc */}
        <circle cx="46" cy={isLowSun ? 28 : 23} r="9.2" fill={`url(#${uid}-day-sun-core)`} />
      </svg>
    </div>
  );
}
