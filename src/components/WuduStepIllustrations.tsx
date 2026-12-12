import React, { useId } from 'react';
import { WuduGuideStrings, WuduStepId } from '../data/wuduSteps';

interface WuduStepIllustrationProps {
  stepId: WuduStepId;
  labels: WuduGuideStrings['labels'];
  reducedMotion: boolean;
  ariaLabel: string;
}

/**
 * Faceless 2D cartoon vector illustrations for the 7 Wudu flashcards.
 * Strictly zero facial features, zero talking heads, and zero full-body characters —
 * only cropped hands, arms, feet, top/rear head views, and blank outlines.
 */
export function WuduStepIllustration({
  stepId,
  labels,
  reducedMotion,
  ariaLabel,
}: WuduStepIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const anim = !reducedMotion;

  // Shared high-contrast vector arrow markers for directional cues & reduced-motion still frames
  const arrowDefs = (
    <defs>
      <marker
        id={`${uid}-arrow-water`}
        viewBox="0 0 10 10"
        refX="7.5"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#2196D3" />
      </marker>
      <marker
        id={`${uid}-arrow-emerald`}
        viewBox="0 0 10 10"
        refX="7.5"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" className="fill-[#0B5244] dark:fill-[#47C284]" />
      </marker>
      <marker
        id={`${uid}-arrow-gold`}
        viewBox="0 0 10 10"
        refX="7.5"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" className="fill-[#C9912B] dark:fill-[#E6B65C]" />
      </marker>
      <linearGradient id={`${uid}-water-fill`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#5ECBF7" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#1E88C7" stopOpacity="0.92" />
      </linearGradient>
    </defs>
  );

  // CARD 1: Make the Intention — Soft concentric ripples pulsing around a minimalist heart outline
  if (stepId === 'intention') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="intention"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        {arrowDefs}
        {/* Concentric ripples */}
        <circle
          cx="160"
          cy="102"
          r="46"
          fill="none"
          className={`stroke-[#0B5244]/35 dark:stroke-[#47C284]/40 ${anim ? 'wudu-ripple' : ''}`}
          strokeWidth="2.2"
        />
        <circle
          cx="160"
          cy="102"
          r="64"
          fill="none"
          className={`stroke-[#2196D3]/30 dark:stroke-[#5ECBF7]/32 ${anim ? 'wudu-ripple' : ''}`}
          strokeWidth="1.8"
          style={anim ? { animationDelay: '-0.95s' } : undefined}
        />
        <circle
          cx="160"
          cy="102"
          r="82"
          fill="none"
          className={`stroke-[#C9912B]/28 dark:stroke-[#E6B65C]/28 ${anim ? 'wudu-ripple' : ''}`}
          strokeWidth="1.5"
          strokeDasharray={reducedMotion ? '5 5' : undefined}
          style={anim ? { animationDelay: '-1.9s' } : undefined}
        />

        {/* Reduced-motion outward intention directional arrows */}
        {reducedMotion && (
          <g className="stroke-[#0B5244] dark:stroke-[#47C284]" strokeWidth="1.8" strokeLinecap="round">
            <line x1="160" y1="45" x2="160" y2="27" markerEnd={`url(#${uid}-arrow-emerald)`} />
            <line x1="212" y1="102" x2="232" y2="102" markerEnd={`url(#${uid}-arrow-emerald)`} />
            <line x1="108" y1="102" x2="88" y2="102" markerEnd={`url(#${uid}-arrow-emerald)`} />
            <line x1="160" y1="156" x2="160" y2="174" markerEnd={`url(#${uid}-arrow-emerald)`} />
          </g>
        )}

        {/* Soft glow disc behind minimalist heart */}
        <circle cx="160" cy="102" r="34" className="fill-[#0B5244]/[0.08] dark:fill-[#47C284]/[0.12]" />

        {/* Minimalist heart outline */}
        <g className={anim ? 'wudu-heart-pulse' : undefined}>
          <path
            d="M160 128 C160 128 130 109 130 89 C130 78 139 71 148.5 71 C154.5 71 158.5 74.5 160 78.5 C161.5 74.5 165.5 71 171.5 71 C181 71 190 78 190 89 C190 109 160 128 160 128 Z"
            className="fill-[#FAFBF9] dark:fill-[#0F1B17] stroke-[#0B5244] dark:stroke-[#47C284]"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M142 87 C142 82 146 79 150 79"
            fill="none"
            className="stroke-[#C9912B] dark:stroke-[#E6B65C]"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  // CARD 2: Wash Your Hands — Cropped hands rubbing palms/backs with water to wrists & between fingers
  if (stepId === 'hands') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="hands"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        {arrowDefs}

        {/* Water stream from top */}
        <path
          d="M160 16 C160 36 160 44 160 66"
          fill="none"
          stroke={`url(#${uid}-water-fill)`}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="10 8"
          className={anim ? 'wudu-dash-flow' : undefined}
        />

        {/* Falling droplets around fingers and wrists */}
        {[
          { x: 132, y: 50, delay: '0s' },
          { x: 188, y: 52, delay: '-0.45s' },
          { x: 146, y: 126, delay: '-0.25s' },
          { x: 174, y: 128, delay: '-0.8s' },
        ].map((d, idx) => (
          <path
            key={idx}
            d={`M${d.x} ${d.y} c-3 5 -3 8 0 10 c3 -2 3 -5 0 -10 Z`}
            fill="#38B2EC"
            fillOpacity="0.82"
            className={anim ? 'wudu-water-fall' : undefined}
            style={anim ? { animationDelay: d.delay } : undefined}
          />
        ))}

        {/* Left cropped hand + wrist */}
        <g className={anim ? 'wudu-rub-left' : undefined}>
          {/* Wrist cuff highlight */}
          <rect
            x="56"
            y="102"
            width="28"
            height="30"
            rx="8"
            className="fill-[#E7EFEA] dark:fill-[#1B2C26] stroke-[#0B5244] dark:stroke-[#47C284]"
            strokeWidth="2.4"
          />
          {/* Hand palm + separated fingers */}
          <path
            d="M80 105 L112 96 L146 84 C151 82 155 86 153 91 L126 101 L154 96 C159 95 162 100 158 104 L128 110 L152 109 C157 109 159 114 154 117 L124 120 L145 123 C149 124 149 129 144 130 L108 130 L80 128 Z"
            className="fill-[#F3E7D8] dark:fill-[#273832] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Wrist marker ring */}
          <line
            x1="82"
            y1="100"
            x2="82"
            y2="134"
            className="stroke-[#C9912B] dark:stroke-[#E6B65C]"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Right cropped hand + wrist overlapping/rubbing */}
        <g className={anim ? 'wudu-rub-right' : undefined}>
          <rect
            x="236"
            y="102"
            width="28"
            height="30"
            rx="8"
            className="fill-[#E7EFEA] dark:fill-[#1B2C26] stroke-[#0B5244] dark:stroke-[#47C284]"
            strokeWidth="2.4"
          />
          <path
            d="M240 105 L208 96 L174 84 C169 82 165 86 167 91 L194 101 L166 96 C161 95 158 100 162 104 L192 110 L168 109 C163 109 161 114 166 117 L196 120 L175 123 C171 124 171 129 176 130 L212 130 L240 128 Z"
            className="fill-[#EFE0CC] dark:fill-[#1F302A] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Wrist marker ring */}
          <line
            x1="238"
            y1="100"
            x2="238"
            y2="134"
            className="stroke-[#C9912B] dark:stroke-[#E6B65C]"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* Water sheen between fingers & backs */}
        <path
          d="M144 92 Q160 80 176 92"
          fill="none"
          stroke="#2196D3"
          strokeWidth="2.2"
          strokeLinecap="round"
          markerStart={reducedMotion ? `url(#${uid}-arrow-water)` : undefined}
          markerEnd={`url(#${uid}-arrow-water)`}
        />
        <path
          d="M144 139 Q160 150 176 139"
          fill="none"
          stroke="#2196D3"
          strokeWidth="2.2"
          strokeLinecap="round"
          markerStart={`url(#${uid}-arrow-water)`}
          markerEnd={reducedMotion ? `url(#${uid}-arrow-water)` : undefined}
        />

        {/* Wrist label */}
        <text
          x="160"
          y="174"
          textAnchor="middle"
          className="fill-[#5A6B65] dark:fill-[#A7BBB3] text-[11px] font-semibold"
        >
          {labels.wrists}
        </text>
      </svg>
    );
  }

  // CARD 3: Rinse Mouth & Nose — Two side-by-side labeled faceless outlines ("Mouth" & "Nose")
  if (stepId === 'mouth-nose') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="mouth-nose"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        {arrowDefs}

        {/* LEFT PANEL: Mouth (Abstract chamber outline, zero facial features) */}
        <g>
          <rect
            x="22"
            y="22"
            width="126"
            height="144"
            rx="18"
            className="fill-white/60 dark:fill-white/[0.04] stroke-black/10 dark:stroke-white/12"
            strokeWidth="1.4"
          />
          {/* Minimalist blank oral chamber outline */}
          <rect
            x="45"
            y="54"
            width="64"
            height="46"
            rx="23"
            className="fill-[#F3E7D8]/70 dark:fill-[#20302B] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.5"
          />

          {/* Swirling water inside chamber */}
          <g className={anim ? 'wudu-swirl' : undefined}>
            <path
              d="M77 65 A12 12 0 1 1 65 77"
              fill="none"
              stroke="#2196D3"
              strokeWidth="2.8"
              strokeLinecap="round"
              markerEnd={`url(#${uid}-arrow-water)`}
            />
            <path
              d="M77 89 A12 12 0 0 1 89 77"
              fill="none"
              stroke="#5ECBF7"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>

          {/* Exiting / spit-out water arc */}
          <path
            d="M107 82 Q122 86 132 104"
            fill="none"
            stroke="#2196D3"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="4 4"
            markerEnd={`url(#${uid}-arrow-water)`}
          />
          <circle
            cx="114"
            cy="86"
            r="3.8"
            fill="#38B2EC"
            className={anim ? 'wudu-spit-out' : undefined}
          />
          <circle
            cx="121"
            cy="95"
            r="2.6"
            fill="#5ECBF7"
            className={anim ? 'wudu-spit-out' : undefined}
            style={anim ? { animationDelay: '-0.25s' } : undefined}
          />

          <text
            x="85"
            y="146"
            textAnchor="middle"
            className="fill-[#111916] dark:fill-[#F2F6F4] text-[13px] font-bold"
          >
            {labels.mouth}
          </text>
        </g>

        {/* RIGHT PANEL: Nose (Abstract dual-channel passage outline, zero facial features) */}
        <g>
          <rect
            x="172"
            y="22"
            width="126"
            height="144"
            rx="18"
            className="fill-white/60 dark:fill-white/[0.04] stroke-black/10 dark:stroke-white/12"
            strokeWidth="1.4"
          />

          {/* Abstract featureless inverted-V airway outline */}
          <path
            d="M235 48 C221 48 214 68 209 94 C207 104 214 110 223 108 L235 104 L247 108 C256 110 263 104 261 94 C256 68 249 48 235 48 Z"
            className="fill-[#F3E7D8]/70 dark:fill-[#20302B] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Subtle central divider */}
          <line
            x1="235"
            y1="62"
            x2="235"
            y2="103"
            className="stroke-[#182924]/45 dark:stroke-[#C5D8D1]/45"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Left channel: gentle draw-in arrow (upward) */}
          <path
            d="M222 117 L224 78"
            fill="none"
            stroke="#2196D3"
            strokeWidth="2.4"
            strokeLinecap="round"
            markerEnd={`url(#${uid}-arrow-water)`}
          />
          {/* Right channel: blow-out arrow (downward) */}
          <path
            d="M246 76 L248 117"
            fill="none"
            stroke="#2196D3"
            strokeWidth="2.4"
            strokeLinecap="round"
            markerEnd={`url(#${uid}-arrow-water)`}
          />

          {/* Animated water droplets cycling gently in then out */}
          <g className={anim ? 'wudu-nose-cycle' : undefined}>
            <circle cx="223" cy="95" r="3.5" fill="#38B2EC" />
            <circle cx="247" cy="95" r="3.5" fill="#5ECBF7" />
          </g>

          <text
            x="235"
            y="146"
            textAnchor="middle"
            className="fill-[#111916] dark:fill-[#F2F6F4] text-[13px] font-bold"
          >
            {labels.nose}
          </text>
        </g>
      </svg>
    );
  }

  // CARD 4: Wash Your Face — Blank, featureless head outline with water sweeping hairline→chin & ear→ear
  if (stepId === 'face') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="face"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        {arrowDefs}
        <defs>
          <clipPath id={`${uid}-face-clip`}>
            <path d="M160 36 C125 36 106 62 106 96 C106 135 128 164 160 164 C192 164 214 135 214 96 C214 62 195 36 160 36 Z" />
          </clipPath>
        </defs>

        {/* Side ear boundary outlines (zero facial features!) */}
        <path
          d="M106 86 C96 86 96 112 106 112"
          className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M214 86 C224 86 224 112 214 112"
          className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Completely blank featureless oval head outline */}
        <path
          d="M160 36 C125 36 106 62 106 96 C106 135 128 164 160 164 C192 164 214 135 214 96 C214 62 195 36 160 36 Z"
          className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.8"
        />

        {/* Hairline boundary arc */}
        <path
          d="M116 60 Q160 44 204 60"
          fill="none"
          className="stroke-[#C9912B] dark:stroke-[#E6B65C]"
          strokeWidth="2.2"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />

        {/* Clipped animated water sweeps inside blank outline */}
        <g clipPath={`url(#${uid}-face-clip)`}>
          <path
            d="M102 82 Q132 70 160 82 T218 82 L218 110 Q188 98 160 110 T102 110 Z"
            fill="#38B2EC"
            fillOpacity="0.28"
            className={anim ? 'wudu-face-sweep-y' : undefined}
          />
          <rect
            x="110"
            y="88"
            width="100"
            height="22"
            rx="11"
            fill="#5ECBF7"
            fillOpacity="0.24"
            className={anim ? 'wudu-face-sweep-x' : undefined}
          />
        </g>

        {/* Directional sweep guides: Hairline -> Chin & Ear -> Ear */}
        <line
          x1="160"
          y1="56"
          x2="160"
          y2="148"
          stroke="#2196D3"
          strokeWidth="2.6"
          strokeLinecap="round"
          markerEnd={`url(#${uid}-arrow-water)`}
        />
        <line
          x1="118"
          y1="100"
          x2="202"
          y2="100"
          stroke="#2196D3"
          strokeWidth="2.4"
          strokeLinecap="round"
          markerStart={`url(#${uid}-arrow-water)`}
          markerEnd={`url(#${uid}-arrow-water)`}
        />

        {/* Hairline & Chin boundary callouts */}
        <text
          x="160"
          y="24"
          textAnchor="middle"
          className="fill-[#5A6B65] dark:fill-[#A7BBB3] text-[11px] font-semibold"
        >
          {labels.hairline}
        </text>
        <text
          x="160"
          y="184"
          textAnchor="middle"
          className="fill-[#5A6B65] dark:fill-[#A7BBB3] text-[11px] font-semibold"
        >
          {labels.chin}
        </text>
      </svg>
    );
  }

  // CARD 5: Wash Your Arms — Right arm first, then left arm; fingertips through highlighted elbow
  if (stepId === 'arms') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="arms"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        {arrowDefs}

        {/* 1. RIGHT ARM (top row — washed first) */}
        <g className={anim ? 'wudu-seq-first' : undefined}>
          <text
            x="24"
            y="42"
            className="fill-[#0B5244] dark:fill-[#47C284] text-[12px] font-bold"
          >
            {labels.rightFirst}
          </text>

          {/* Cropped forearm from fingertips (left) through elbow (right) */}
          <path
            d="M44 64 C36 64 36 74 44 74 L68 74 L68 77 L50 79 C43 80 44 88 51 87 L82 84 L224 88 C242 88 256 80 264 68 L272 52 L252 44 L240 62 C236 67 230 69 220 69 L80 62 L52 57 C45 56 44 63 50 64 Z"
            className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Clearly highlighted elbow ring */}
          <circle
            cx="240"
            cy="74"
            r="16"
            className={`fill-[#E6B65C]/25 stroke-[#C9912B] dark:stroke-[#E6B65C] ${anim ? 'wudu-highlight-pulse' : ''}`}
            strokeWidth="2.5"
          />
          <text
            x="240"
            y="38"
            textAnchor="middle"
            className="fill-[#8F5E14] dark:fill-[#E6B65C] text-[10.5px] font-bold"
          >
            {labels.elbow}
          </text>

          {/* Water trace from fingertips through elbow */}
          <path
            d="M46 73 L244 74"
            fill="none"
            stroke="#2196D3"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={anim ? '165' : 'none'}
            className={anim ? 'wudu-arm-trace-1' : undefined}
            markerEnd={`url(#${uid}-arrow-water)`}
          />
        </g>

        {/* 2. LEFT ARM (bottom row — washed second) */}
        <g className={anim ? 'wudu-seq-second' : undefined}>
          <text
            x="24"
            y="128"
            className="fill-[#0B5244] dark:fill-[#47C284] text-[12px] font-bold"
          >
            {labels.leftSecond}
          </text>

          <path
            d="M44 150 C36 150 36 160 44 160 L68 160 L68 163 L50 165 C43 166 44 174 51 173 L82 170 L224 174 C242 174 256 166 264 154 L272 138 L252 130 L240 148 C236 153 230 155 220 155 L80 148 L52 143 C45 142 44 149 50 150 Z"
            className="fill-[#EFE0CC] dark:fill-[#1F302A] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Clearly highlighted elbow ring */}
          <circle
            cx="240"
            cy="160"
            r="16"
            className={`fill-[#E6B65C]/25 stroke-[#C9912B] dark:stroke-[#E6B65C] ${anim ? 'wudu-highlight-pulse' : ''}`}
            strokeWidth="2.5"
            style={anim ? { animationDelay: '-1s' } : undefined}
          />

          {/* Water trace from fingertips through elbow */}
          <path
            d="M46 159 L244 160"
            fill="none"
            stroke="#2196D3"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={anim ? '165' : 'none'}
            className={anim ? 'wudu-arm-trace-2' : undefined}
            markerEnd={`url(#${uid}-arrow-water)`}
          />
        </g>
      </svg>
    );
  }

  // CARD 6: Wipe Head & Ears — Top/rear view of featureless head, single damp wipe front→back→front + 1 ear wipe (NO pouring water)
  if (stepId === 'head-ears') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="head-ears"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
        {arrowDefs}

        {/* Top-down featureless head crown outline (zero face) */}
        <ellipse
          cx="160"
          cy="98"
          rx="54"
          ry="62"
          className="fill-[#E7EFEA] dark:fill-[#1C2D27] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.8"
        />
        {/* Subtle hair crown swirl lines (top view) */}
        <path
          d="M132 58 Q160 48 188 58"
          fill="none"
          className="stroke-[#182924]/25 dark:stroke-[#C5D8D1]/25"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Both ear outlines on sides (highlighted in phase 2 for single wipe) */}
        <g>
          <path
            d="M106 84 C93 84 93 114 106 114"
            className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M214 84 C227 84 227 114 214 114"
            className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Ear single-wipe glow rings & curved directional strokes */}
          <g className={anim ? 'wudu-ears-wipe' : undefined}>
            <circle
              cx="99"
              cy="99"
              r="14"
              className="fill-[#38B2EC]/20 stroke-[#2196D3]"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle
              cx="221"
              cy="99"
              r="14"
              className="fill-[#38B2EC]/20 stroke-[#2196D3]"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            {reducedMotion && (
              <>
                <path
                  d="M84 92 Q80 99 84 107"
                  fill="none"
                  stroke="#2196D3"
                  strokeWidth="2.2"
                  markerEnd={`url(#${uid}-arrow-water)`}
                />
                <path
                  d="M236 92 Q240 99 236 107"
                  fill="none"
                  stroke="#2196D3"
                  strokeWidth="2.2"
                  markerEnd={`url(#${uid}-arrow-water)`}
                />
              </>
            )}
          </g>
        </g>

        {/* Single front -> back -> front wipe path guide */}
        <line
          x1="160"
          y1="48"
          x2="160"
          y2="148"
          stroke="#2196D3"
          strokeWidth="2.6"
          strokeDasharray="5 4"
          strokeLinecap="round"
          markerStart={`url(#${uid}-arrow-water)`}
          markerEnd={`url(#${uid}-arrow-water)`}
        />

        {/* Two damp hands gliding front -> back -> front in one stroke (NO pouring water) */}
        <g className={anim ? 'wudu-head-wipe' : undefined}>
          {/* Left damp hand pad */}
          <rect
            x="119"
            y="84"
            width="32"
            height="20"
            rx="10"
            className="fill-[#F3E7D8] dark:fill-[#2B4039] stroke-[#0B5244] dark:stroke-[#47C284]"
            strokeWidth="2.3"
          />
          {/* Right damp hand pad */}
          <rect
            x="169"
            y="84"
            width="32"
            height="20"
            rx="10"
            className="fill-[#F3E7D8] dark:fill-[#2B4039] stroke-[#0B5244] dark:stroke-[#47C284]"
            strokeWidth="2.3"
          />
          {/* Subtle damp sheen lines on hands */}
          <line x1="127" y1="94" x2="143" y2="94" stroke="#38B2EC" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="177" y1="94" x2="193" y2="94" stroke="#38B2EC" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* Clean top & ear callout labels */}
        <text
          x="160"
          y="23"
          textAnchor="middle"
          className="fill-[#0B5244] dark:fill-[#47C284] text-[11px] font-bold"
        >
          {labels.frontToBack}
        </text>
        <text
          x="160"
          y="184"
          textAnchor="middle"
          className="fill-[#5A6B65] dark:fill-[#A7BBB3] text-[11px] font-semibold"
        >
          {labels.ears}
        </text>
      </svg>
    );
  }

  // CARD 7: Wash Your Feet — Right foot first, then left foot; water over toes, heel, and ankle
  if (stepId === 'feet') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        role="img"
        aria-label={ariaLabel}
        data-wudu-illustration="feet"
        data-reduced-motion={reducedMotion ? 'true' : 'false'}
      >
      {arrowDefs}

      {/* 1. RIGHT FOOT (left side — washed first) */}
      <g className={anim ? 'wudu-seq-first' : undefined}>
        <text
          x="84"
          y="28"
          textAnchor="middle"
          className="fill-[#0B5244] dark:fill-[#47C284] text-[12px] font-bold"
        >
          {labels.rightFirst}
        </text>

        {/* Cropped lower leg + foot profile */}
        <path
          d="M52 46 L82 46 L86 92 C92 104 114 114 134 118 C144 120 144 134 130 136 L58 136 C44 136 42 122 48 108 L52 46 Z"
          className="fill-[#F3E7D8] dark:fill-[#24352F] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Water flow line over ankle, heel, and toes */}
        <path
          d="M68 42 C68 78 72 102 128 124"
          fill="none"
          stroke="#2196D3"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="8 6"
          className={anim ? 'wudu-dash-flow' : undefined}
          markerEnd={`url(#${uid}-arrow-water)`}
        />

        {/* 3 Required Highlight Zones: Ankle, Heel, Between Toes */}
        <circle
          cx="68"
          cy="86"
          r="10"
          className={`fill-[#E6B65C]/28 stroke-[#C9912B] dark:stroke-[#E6B65C] ${anim ? 'wudu-highlight-pulse' : ''}`}
          strokeWidth="2.2"
        />
        <circle
          cx="52"
          cy="127"
          r="9"
          className={`fill-[#38B2EC]/25 stroke-[#2196D3] ${anim ? 'wudu-highlight-pulse' : ''}`}
          strokeWidth="2.2"
          style={anim ? { animationDelay: '-0.5s' } : undefined}
        />
        <circle
          cx="132"
          cy="127"
          r="9.5"
          className={`fill-[#0B5244]/20 dark:fill-[#47C284]/25 stroke-[#0B5244] dark:stroke-[#47C284] ${anim ? 'wudu-highlight-pulse' : ''}`}
          strokeWidth="2.2"
          style={anim ? { animationDelay: '-1s' } : undefined}
        />
      </g>

      {/* 2. LEFT FOOT (right side — washed second) */}
      <g className={anim ? 'wudu-seq-second' : undefined}>
        <text
          x="234"
          y="28"
          textAnchor="middle"
          className="fill-[#0B5244] dark:fill-[#47C284] text-[12px] font-bold"
        >
          {labels.leftSecond}
        </text>

        <path
          d="M202 46 L232 46 L236 92 C242 104 264 114 284 118 C294 120 294 134 280 136 L208 136 C194 136 192 122 198 108 L202 46 Z"
          className="fill-[#EFE0CC] dark:fill-[#1F302A] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        <path
          d="M218 42 C218 78 222 102 278 124"
          fill="none"
          stroke="#2196D3"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="8 6"
          className={anim ? 'wudu-dash-flow' : undefined}
          markerEnd={`url(#${uid}-arrow-water)`}
        />

        {/* Ankle, Heel, Between Toes highlights */}
        <circle
          cx="218"
          cy="86"
          r="10"
          className={`fill-[#E6B65C]/28 stroke-[#C9912B] dark:stroke-[#E6B65C] ${anim ? 'wudu-highlight-pulse' : ''}`}
          strokeWidth="2.2"
        />
        <circle
          cx="202"
          cy="127"
          r="9"
          className={`fill-[#38B2EC]/25 stroke-[#2196D3] ${anim ? 'wudu-highlight-pulse' : ''}`}
          strokeWidth="2.2"
          style={anim ? { animationDelay: '-0.5s' } : undefined}
        />
        <circle
          cx="282"
          cy="127"
          r="9.5"
          className={`fill-[#0B5244]/20 dark:fill-[#47C284]/25 stroke-[#0B5244] dark:stroke-[#47C284] ${anim ? 'wudu-highlight-pulse' : ''}`}
          strokeWidth="2.2"
          style={anim ? { animationDelay: '-1s' } : undefined}
        />
      </g>

      {/* Crisp legend labels for Ankle, Heel, Toes */}
      <g className="text-[11px] font-semibold">
        <circle cx="72" cy="172" r="4" className="fill-[#C9912B] dark:fill-[#E6B65C]" />
        <text x="81" y="176" className="fill-[#4B5B54] dark:fill-[#B2C4BC]">
          {labels.ankle}
        </text>
        <circle cx="146" cy="172" r="4" fill="#2196D3" />
        <text x="155" y="176" className="fill-[#4B5B54] dark:fill-[#B2C4BC]">
          {labels.heel}
        </text>
        <circle cx="216" cy="172" r="4" className="fill-[#0B5244] dark:fill-[#47C284]" />
        <text x="225" y="176" className="fill-[#4B5B54] dark:fill-[#B2C4BC]">
          {labels.toes}
        </text>
      </g>
    </svg>
    );
  }

  // CARD 8: Complete Wudu with Testimony of Tawhid — Cropped faceless upward-facing open hands framed by gentle golden glow & rising rays
  return (
    <svg
      viewBox="0 0 320 200"
      className="w-full h-full block"
      role="img"
      aria-label={ariaLabel}
      data-wudu-illustration="testimony"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {arrowDefs}
      <defs>
        <radialGradient id={`${uid}-gold-halo`} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#F5D380" stopOpacity="0.62" />
          <stop offset="52%" stopColor="#E6B65C" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#E6B65C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Gentle golden radial light glow framing the open hands */}
      <circle
        cx="160"
        cy="104"
        r="76"
        fill={`url(#${uid}-gold-halo)`}
        className={anim ? 'wudu-gold-glow' : undefined}
      />

      {/* Soft rising golden rays (or still upward accent arrows in reduced-motion mode) */}
      {reducedMotion ? (
        <g
          className="stroke-[#C9912B] dark:stroke-[#E6B65C]"
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <line x1="126" y1="88" x2="118" y2="48" markerEnd={`url(#${uid}-arrow-gold)`} />
          <line x1="160" y1="82" x2="160" y2="34" markerEnd={`url(#${uid}-arrow-gold)`} />
          <line x1="194" y1="88" x2="202" y2="48" markerEnd={`url(#${uid}-arrow-gold)`} />
        </g>
      ) : (
        <g className="stroke-[#D49B35] dark:stroke-[#F2CA78]" strokeLinecap="round">
          {[
            { x1: 112, y1: 96, x2: 102, y2: 58, w: 2.2, delay: '0s' },
            { x1: 136, y1: 88, x2: 131, y2: 44, w: 2.6, delay: '-0.55s' },
            { x1: 160, y1: 84, x2: 160, y2: 34, w: 3.0, delay: '-1.1s' },
            { x1: 184, y1: 88, x2: 189, y2: 44, w: 2.6, delay: '-1.65s' },
            { x1: 208, y1: 96, x2: 218, y2: 58, w: 2.2, delay: '-2.2s' },
          ].map((ray, idx) => (
            <line
              key={idx}
              x1={ray.x1}
              y1={ray.y1}
              x2={ray.x2}
              y2={ray.y2}
              strokeWidth={ray.w}
              className="wudu-ray-rise"
              style={{ animationDelay: ray.delay }}
            />
          ))}
        </g>
      )}

      {/* Cropped, faceless upward-facing open hands (palms open side-by-side, wrists cropped cleanly) */}
      <g className={anim ? 'wudu-hands-dua' : undefined}>
        {/* Left upward-facing open palm & wrist */}
        <path
          d="M116 174 L116 150 C100 144 92 132 90 116 C89 108 96 105 100 112 L106 125 L103 100 C102 93 110 92 112 99 L117 121 L119 95 C120 88 128 89 128 96 L128 121 L135 98 C137 91 144 93 143 100 L140 124 L148 110 C152 104 158 109 155 117 L146 144 C143 151 139 154 136 156 L136 174 Z"
          className="fill-[#F3E7D8] dark:fill-[#253630] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Open palm crease detail (left) */}
        <path
          d="M112 138 Q125 133 137 140"
          fill="none"
          className="stroke-[#C9912B]/65 dark:stroke-[#E6B65C]/65"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Right upward-facing open palm & wrist */}
        <path
          d="M204 174 L204 150 C220 144 228 132 230 116 C231 108 224 105 220 112 L214 125 L217 100 C218 93 210 92 208 99 L203 121 L201 95 C200 88 192 89 192 96 L192 121 L185 98 C183 91 176 93 177 100 L180 124 L172 110 C168 104 162 109 165 117 L174 144 C177 151 181 154 184 156 L184 174 Z"
          className="fill-[#EFE0CC] dark:fill-[#1F302A] stroke-[#182924] dark:stroke-[#C5D8D1]"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Open palm crease detail (right) */}
        <path
          d="M208 138 Q195 133 183 140"
          fill="none"
          className="stroke-[#C9912B]/65 dark:stroke-[#E6B65C]/65"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Subtle emerald cuff bands at the cropped wrists */}
        <rect
          x="111"
          y="166"
          width="30"
          height="12"
          rx="5"
          className="fill-[#E7EFEA] dark:fill-[#1B2C26] stroke-[#0B5244] dark:stroke-[#47C284]"
          strokeWidth="2.2"
        />
        <rect
          x="179"
          y="166"
          width="30"
          height="12"
          rx="5"
          className="fill-[#E7EFEA] dark:fill-[#1B2C26] stroke-[#0B5244] dark:stroke-[#47C284]"
          strokeWidth="2.2"
        />
      </g>
    </svg>
  );
}
