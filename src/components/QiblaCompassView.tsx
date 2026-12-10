import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { computeQiblaDetails } from '../lib/prayer';
import { useLanguage } from '../lib/i18n';
import { triggerQiblaAlignmentHaptic } from '../lib/androidNative';

interface QiblaCompassViewProps {
  lat: number;
  lng: number;
}

type SensorState = 'listening' | 'active' | 'needs-tap' | 'denied' | 'no-sensor';

interface ExtendedDeviceOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

function computeCompassHeading(
  alphaDeg: number,
  betaDeg: number | null,
  gammaDeg: number | null,
  screenAngleDeg: number
): number {
  const degToRad = Math.PI / 180;
  const a = alphaDeg * degToRad;
  const b = (betaDeg ?? 0) * degToRad;
  const g = (gammaDeg ?? 0) * degToRad;

  const cA = Math.cos(a);
  const sA = Math.sin(a);
  const cB = Math.cos(b);
  const sB = Math.sin(b);
  const cG = Math.cos(g);
  const sG = Math.sin(g);

  let east: number;
  let north: number;

  // Tilt-compensated compass projection (upright vs flat hold)
  if (Math.abs(betaDeg ?? 0) > 60) {
    east = -(cA * sG + sA * sB * cG);
    north = -(sA * sG - cA * sB * cG);
  } else {
    east = -sA * cB;
    north = cA * cB;
  }

  let heading = Math.atan2(east, north) * (180 / Math.PI);
  heading = (heading + screenAngleDeg) % 360;
  return (heading + 360) % 360;
}

function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  const legacy = (window as unknown as { orientation?: number }).orientation;
  return typeof legacy === 'number' ? legacy : 0;
}

function describeTurnArc(cx: number, cy: number, r: number, signedDeltaDeg: number): string {
  const clamped = Math.max(-179, Math.min(179, signedDeltaDeg));
  if (Math.abs(clamped) < 1.5) return '';
  const startRad = -Math.PI / 2;
  const endRad = ((clamped - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const sweepFlag = clamped > 0 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function QiblaCompassView({ lat, lng }: QiblaCompassViewProps) {
  const { t, formatDigits, cardinal16, cardinal4 } = useLanguage();
  const qibla = useMemo(() => computeQiblaDetails(lat, lng), [lat, lng]);

  const [heading, setHeading] = useState<number>(0);
  const [continuousAngle, setContinuousAngle] = useState<number>(0);
  const [sensorState, setSensorState] = useState<SensorState>('listening');
  const [compassAccuracy, setCompassAccuracy] = useState<number | null>(null);
  const [tilt, setTilt] = useState<{ beta: number; gamma: number } | null>(null);
  const [permissionTrigger, setPermissionTrigger] = useState(0);

  const continuousAngleRef = useRef<number>(0);
  const hasAbsoluteEventRef = useRef<boolean>(false);
  const receivedSampleRef = useRef<boolean>(false);
  const wasAlignedRef = useRef<boolean>(false);

  const applyHeading = useCallback((rawDeg: number, smoothAlpha = 0.24) => {
    const normalized = ((rawDeg % 360) + 360) % 360;
    const current = continuousAngleRef.current;
    const currentMod = ((current % 360) + 360) % 360;
    let shortestDiff = ((normalized - currentMod + 540) % 360) - 180;
    if (shortestDiff === -180) shortestDiff = 180;

    const nextContinuous = current + shortestDiff * smoothAlpha;
    continuousAngleRef.current = nextContinuous;
    const nextMod = ((nextContinuous % 360) + 360) % 360;

    setContinuousAngle(nextContinuous);
    setHeading(nextMod);
  }, []);

  const deltaToQibla = useMemo(() => {
    let diff = ((qibla.bearing - heading + 540) % 360) - 180;
    if (diff === -180) diff = 180;
    return diff;
  }, [qibla.bearing, heading]);

  const isAligned = sensorState === 'active' && Math.abs(deltaToQibla) <= 3;

  // Gentle haptic pulse when user aligns with Qibla
  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      void triggerQiblaAlignmentHaptic();
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  // Automatically bind directly to the device compass sensor on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorState('no-sensor');
      return;
    }

    let cleanedUp = false;
    hasAbsoluteEventRef.current = false;
    receivedSampleRef.current = false;

    const handleSample = (event: Event, isAbsoluteSource: boolean) => {
      if (cleanedUp) return;
      const e = event as ExtendedDeviceOrientationEvent;
      const screenAngle = getScreenOrientationAngle();
      let nextHeading: number | null = null;

      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        hasAbsoluteEventRef.current = true;
        nextHeading = (e.webkitCompassHeading + screenAngle) % 360;
        if (typeof e.webkitCompassAccuracy === 'number' && !Number.isNaN(e.webkitCompassAccuracy)) {
          setCompassAccuracy(Math.round(e.webkitCompassAccuracy));
        }
      } else if (isAbsoluteSource && typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
        hasAbsoluteEventRef.current = true;
        nextHeading = computeCompassHeading(e.alpha, e.beta, e.gamma, screenAngle);
      } else if (
        !hasAbsoluteEventRef.current &&
        typeof e.alpha === 'number' &&
        !Number.isNaN(e.alpha)
      ) {
        if (e.absolute === true) {
          hasAbsoluteEventRef.current = true;
        }
        nextHeading = computeCompassHeading(e.alpha, e.beta, e.gamma, screenAngle);
      }

      if (nextHeading !== null) {
        const isFirst = !receivedSampleRef.current;
        receivedSampleRef.current = true;
        setSensorState('active');
        applyHeading(nextHeading, isFirst ? 1 : 0.24);

        if (typeof e.beta === 'number' && typeof e.gamma === 'number') {
          setTilt({
            beta: Math.max(-45, Math.min(45, e.beta)),
            gamma: Math.max(-45, Math.min(45, e.gamma)),
          });
        }
      }
    };

    const onAbsolute = (e: Event) => handleSample(e, true);
    const onStandard = (e: Event) => handleSample(e, false);

    let noSensorTimer: number | null = null;

    const attachListeners = () => {
      if (cleanedUp) return;
      window.addEventListener('deviceorientationabsolute', onAbsolute, true);
      window.addEventListener('deviceorientation', onStandard, true);
      noSensorTimer = window.setTimeout(() => {
        if (!cleanedUp && !receivedSampleRef.current) {
          setSensorState('no-sensor');
        }
      }, 2800);
    };

    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      // On iOS 13+ Safari, try attaching if already granted; otherwise wait for a single tap on the compass
      DOE.requestPermission()
        .then((res) => {
          if (cleanedUp) return;
          if (res === 'granted') {
            attachListeners();
          } else {
            setSensorState('denied');
          }
        })
        .catch(() => {
          if (!cleanedUp) {
            setSensorState('needs-tap');
          }
        });
    } else {
      attachListeners();
    }

    return () => {
      cleanedUp = true;
      if (noSensorTimer !== null) window.clearTimeout(noSensorTimer);
      window.removeEventListener('deviceorientationabsolute', onAbsolute, true);
      window.removeEventListener('deviceorientation', onStandard, true);
    };
  }, [applyHeading, permissionTrigger]);

  // Seamless tap directly on the compass dial for iOS Safari gesture requirement
  const handleCompassTap = async () => {
    if (sensorState !== 'needs-tap') return;
    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setSensorState('listening');
          setPermissionTrigger((n) => n + 1);
        } else {
          setSensorState('denied');
        }
      } catch {
        setSensorState('denied');
      }
    }
  };

  const majorTicks = Array.from({ length: 72 }, (_, i) => i * 5);
  const turnArcPath = useMemo(() => describeTurnArc(180, 180, 168, deltaToQibla), [deltaToQibla]);

  const isFlatLevel = tilt !== null && Math.hypot(tilt.beta, tilt.gamma) <= 12;
  const needsCalibration =
    sensorState === 'active' &&
    compassAccuracy !== null &&
    (compassAccuracy < 0 || compassAccuracy > 25);

  const guidanceText = isAligned
    ? t.qibla.aligned
    : deltaToQibla > 0
      ? t.qibla.turnRight(Math.round(Math.abs(deltaToQibla)))
      : t.qibla.turnLeft(Math.round(Math.abs(deltaToQibla)));

  const qiblaBearingDisplay = `${formatDigits(qibla.bearing.toFixed(1))}° ${cardinal16(qibla.bearing)}`;
  const liveHeadingDisplay = `${formatDigits(Math.round(heading))}°`;

  return (
    <div className="max-w-2xl mx-auto flex flex-col items-center justify-between min-h-[calc(100vh-160px)] py-2 sm:py-4 gap-6">
      {/* Minimal Header: Title & Qibla Bearing */}
      <div className="w-full flex items-end justify-between gap-4 border-b border-black/[0.07] dark:border-white/[0.08] pb-4">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#111916] dark:text-[#F2F6F4]">
          {t.qibla.title}
        </h1>
        <p dir="ltr" className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#8F5E14] dark:text-[#E6B65C]">
          {qiblaBearingDisplay}
        </p>
      </div>

      {/* Centered Live Device Compass */}
      <div className="w-full flex flex-col items-center justify-center my-auto gap-5">
        <div className="flex items-center justify-center gap-2.5 text-center">
          <p
            className={`text-xl sm:text-2xl font-bold tracking-tight transition-colors ${
              isAligned
                ? 'text-[#0B5244] dark:text-[#47C284]'
                : 'text-[#111916] dark:text-[#F2F6F4]'
            }`}
          >
            {guidanceText}
          </p>
          {sensorState === 'active' && compassAccuracy !== null && compassAccuracy >= 0 && (
            <span className="font-mono tabular-nums text-xs font-semibold text-[#0B5244] dark:text-[#47C284]">
              · {t.qibla.liveAccuracy(compassAccuracy)}
            </span>
          )}
        </div>

        {/* Pure Live SVG Compass Rose framed in circular iOS glass */}
        <div
          dir="ltr"
          onClick={sensorState === 'needs-tap' ? handleCompassTap : undefined}
          className={`ios-glass relative w-full max-w-[388px] sm:max-w-[432px] aspect-square rounded-full p-3 sm:p-4 flex items-center justify-center select-none ${
            sensorState === 'needs-tap' ? 'cursor-pointer' : ''
          }`}
        >
          {/* Fixed Device-Forward Pointer */}
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-10">
            <div
              className={`w-0 h-0 border-l-[9px] border-r-[9px] border-b-[14px] border-l-transparent border-r-transparent transition-colors ${
                isAligned
                  ? 'border-b-[#0B5244] dark:border-b-[#47C284]'
                  : 'border-b-[#111916] dark:border-b-[#F2F6F4]'
              }`}
            />
          </div>

          <svg
            viewBox="0 0 360 360"
            role="img"
            aria-label={`${t.qibla.title}: ${qiblaBearingDisplay}. ${liveHeadingDisplay} ${cardinal16(heading)}`}
            className="w-full h-full"
          >
            <circle
              cx="180"
              cy="180"
              r="168"
              className={`fill-white/65 dark:fill-[#0A100E]/75 transition-colors duration-200 ${
                isAligned
                  ? 'stroke-[#0B5244] dark:stroke-[#47C284]'
                  : 'stroke-black/[0.08] dark:stroke-white/[0.10]'
              }`}
              strokeWidth={isAligned ? '3' : '1.5'}
            />

            {turnArcPath && (
              <path
                d={turnArcPath}
                fill="none"
                className="stroke-[#8F5E14]/80 dark:stroke-[#E6B65C]/85"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            )}

            <circle
              cx="180"
              cy="180"
              r="134"
              className="fill-none stroke-[#E8ECEA] dark:stroke-[#1B2824]"
              strokeWidth="1"
            />
            <circle
              cx="180"
              cy="180"
              r="62"
              className={`fill-none transition-colors duration-200 ${
                isAligned
                  ? 'stroke-[#0B5244] dark:stroke-[#47C284]'
                  : 'stroke-[#E3E7E5] dark:stroke-[#1E2B27]'
              }`}
              strokeWidth={isAligned ? '2.5' : '1'}
            />

            <g
              style={{
                transform: `rotate(${-continuousAngle}deg)`,
                transformOrigin: '180px 180px',
              }}
            >
              {majorTicks.map((deg) => {
                const isCardinal = deg % 90 === 0;
                const isMajor = deg % 30 === 0;
                const rOuter = 162;
                const rInner = isCardinal ? 146 : isMajor ? 150 : 156;
                const rad = ((deg - 90) * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={180 + rOuter * Math.cos(rad)}
                    y1={180 + rOuter * Math.sin(rad)}
                    x2={180 + rInner * Math.cos(rad)}
                    y2={180 + rInner * Math.sin(rad)}
                    className={
                      deg === 0
                        ? 'stroke-[#B91C1C] dark:stroke-[#F87171]'
                        : isMajor
                          ? 'stroke-[#485752] dark:stroke-[#8BA098]'
                          : 'stroke-[#C9D2CE] dark:stroke-[#2D3E39]'
                    }
                    strokeWidth={isCardinal ? 2.2 : isMajor ? 1.5 : 1}
                  />
                );
              })}

              {[
                { label: cardinal4.N, deg: 0, accent: true },
                { label: cardinal4.E, deg: 90, accent: false },
                { label: cardinal4.S, deg: 180, accent: false },
                { label: cardinal4.W, deg: 270, accent: false },
              ].map((c) => {
                const rad = ((c.deg - 90) * Math.PI) / 180;
                const x = 180 + 119 * Math.cos(rad);
                const y = 180 + 119 * Math.sin(rad);
                return (
                  <text
                    key={c.deg}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${continuousAngle}, ${x}, ${y})`}
                    className={`text-[14px] font-bold select-none ${
                      c.accent
                        ? 'fill-[#B91C1C] dark:fill-[#F87171]'
                        : 'fill-[#33443E] dark:fill-[#B0C2BB]'
                    }`}
                  >
                    {c.label}
                  </text>
                );
              })}

              {/* Qibla Direction Needle & Kaaba Emblem */}
              <g
                style={{
                  transform: `rotate(${qibla.bearing}deg)`,
                  transformOrigin: '180px 180px',
                }}
              >
                <line
                  x1="180"
                  y1="180"
                  x2="180"
                  y2="46"
                  className={
                    isAligned
                      ? 'stroke-[#0B5244] dark:stroke-[#47C284]'
                      : 'stroke-[#8F5E14] dark:stroke-[#E6B65C]'
                  }
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <line
                  x1="180"
                  y1="180"
                  x2="180"
                  y2="222"
                  className="stroke-[#99A9A3] dark:stroke-[#415750]"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <polygon
                  points="180,24 171,44 189,44"
                  className={
                    isAligned
                      ? 'fill-[#0B5244] dark:fill-[#47C284]'
                      : 'fill-[#8F5E14] dark:fill-[#E6B65C]'
                  }
                />
                <g transform="translate(169, 54)">
                  <rect
                    x="0"
                    y="0"
                    width="22"
                    height="22"
                    rx="3"
                    className="fill-[#111916] dark:fill-[#070B09] stroke-[#E6B65C]"
                    strokeWidth="1.6"
                  />
                  <line
                    x1="1"
                    y1="6.5"
                    x2="21"
                    y2="6.5"
                    className="stroke-[#E6B65C]"
                    strokeWidth="2.2"
                  />
                </g>
              </g>
            </g>

            {/* Center Pivot, Live Level Bubble & Localized Heading */}
            <circle
              cx="180"
              cy="180"
              r="46"
              className="fill-white/85 dark:fill-[#101715]/85 stroke-black/[0.08] dark:stroke-white/[0.12]"
              strokeWidth="1.5"
            />
            {sensorState === 'active' && tilt && (
              <circle
                cx={180 + (tilt.gamma / 45) * 26}
                cy={180 + (tilt.beta / 45) * 26}
                r="4"
                className={
                  isFlatLevel
                    ? 'fill-[#0B5244]/35 dark:fill-[#47C284]/45'
                    : 'fill-[#8F5E14]/40 dark:fill-[#E6B65C]/45'
                }
              />
            )}
            <text
              x="180"
              y="175"
              textAnchor="middle"
              className="font-mono text-[20px] font-bold fill-[#111916] dark:fill-[#F2F6F4]"
            >
              {liveHeadingDisplay}
            </text>
            <text
              x="180"
              y="196"
              textAnchor="middle"
              className="text-[11px] font-semibold fill-[#4B5B54] dark:fill-[#9AA8A1]"
            >
              {cardinal16(heading)}
            </text>
          </svg>
        </div>

        {/* Minimal contextual sensor feedback only when required */}
        {sensorState === 'needs-tap' && (
          <p className="text-xs font-medium text-[#0B5244] dark:text-[#47C284] text-center">
            {t.qibla.tapToActivateCompass}
          </p>
        )}
        {needsCalibration && (
          <p className="text-xs font-medium text-[#8F5E14] dark:text-[#E6B65C] text-center">
            {t.qibla.calibrateHint}
          </p>
        )}
        {sensorState === 'denied' && (
          <p className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171] text-center">
            {t.qibla.deniedHint}
          </p>
        )}
        {sensorState === 'no-sensor' && (
          <p className="text-xs text-[#4B5B54] dark:text-[#9AA8A1] text-center">
            {t.qibla.noSensorHint}
          </p>
        )}
      </div>
    </div>
  );
}
