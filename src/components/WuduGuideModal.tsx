import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { WUDU_GUIDE_COPY } from '../data/wuduSteps';
import { useLanguage } from '../lib/i18n';
import { useReducedMotion } from '../lib/useReducedMotion';
import { WuduStepIllustration } from './WuduStepIllustrations';

interface WuduGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function WuduGuideModal({ open, onClose }: WuduGuideModalProps) {
  const { lang, isRtl, formatDigits } = useLanguage();
  const reducedMotion = useReducedMotion();
  const copy = WUDU_GUIDE_COPY[lang];
  const totalSteps = copy.steps.length;

  const [stepIndex, setStepIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [showOverview, setShowOverview] = useState(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Reset to clean state whenever guide opens
  useEffect(() => {
    if (!open) return;
    setIsPaused(false);
    setShowOverview(false);
  }, [open]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showOverview) {
          setShowOverview(false);
        } else {
          onClose();
        }
        return;
      }
      if (showOverview) return;
      if (event.key === 'ArrowRight') {
        setStepIndex((prev) => (isRtl ? Math.max(0, prev - 1) : Math.min(totalSteps - 1, prev + 1)));
        setIsPaused(false);
      } else if (event.key === 'ArrowLeft') {
        setStepIndex((prev) => (isRtl ? Math.min(totalSteps - 1, prev + 1) : Math.max(0, prev - 1)));
        setIsPaused(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, showOverview, isRtl, totalSteps, onClose]);

  if (!open) return null;

  const activeStep = copy.steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  const goToStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(totalSteps - 1, nextIndex));
    setStepIndex(clamped);
    setIsPaused(false);
    setShowOverview(false);
  };

  const handleBack = () => {
    if (!isFirst) goToStep(stepIndex - 1);
  };

  const handleNext = () => {
    if (isLast) {
      setShowOverview(true);
    } else {
      goToStep(stepIndex + 1);
    }
  };

  const handleReplay = () => {
    setIsPaused(false);
    setReplayKey((k) => k + 1);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) return;
    touchStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || event.changedTouches.length === 0) return;

    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;

    // Require clear horizontal intent (44px+ and steeper horizontally than vertically)
    if (Math.abs(dx) < 44 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;

    const swipedForward = isRtl ? dx > 0 : dx < 0;
    if (swipedForward) {
      if (!isLast) goToStep(stepIndex + 1);
    } else if (!isFirst) {
      goToStep(stepIndex - 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wudu-guide-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="ios-glass-sheet w-full max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col max-h-[92dvh] pb-[env(safe-area-inset-bottom)]">
        {/* Header: Title + Step X of 7 + Overview toggle + Close */}
        <div className="px-5 pt-4 pb-3 border-b border-black/[0.07] dark:border-white/[0.09] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="wudu-guide-title"
              className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#111916] dark:text-[#F2F6F4] truncate"
            >
              {copy.guideTitle}
            </h2>
            <p className="text-xs font-semibold text-[#0B5244] dark:text-[#47C284]">
              {showOverview
                ? copy.allStepsTitle
                : formatDigits(copy.stepProgress(stepIndex + 1, totalSteps))}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowOverview((v) => !v)}
              aria-label={showOverview ? copy.backToCard : copy.reviewAllSteps}
              aria-pressed={showOverview}
              className={`ios-glass-input w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                showOverview
                  ? 'text-[#0B5244] dark:text-[#47C284] ring-1 ring-[#0B5244]/40 dark:ring-[#47C284]/45'
                  : 'text-[#3E4D47] dark:text-[#B0C2BB] hover:text-[#0B5244] dark:hover:text-[#47C284]'
              }`}
            >
              <ListChecks className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeAria}
              className="ios-glass-input w-10 h-10 rounded-full flex items-center justify-center text-[#3E4D47] dark:text-[#B0C2BB] hover:text-[#111916] dark:hover:text-white transition-colors"
            >
              <X className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 7-Step Progress Strip */}
        {!showOverview && (
          <div className="px-5 pt-3 flex items-center gap-1.5" aria-hidden="true">
            {copy.steps.map((step, idx) => (
              <button
                key={step.id}
                type="button"
                tabIndex={-1}
                onClick={() => goToStep(idx)}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx === stepIndex
                    ? 'bg-[#0B5244] dark:bg-[#47C284]'
                    : idx < stepIndex
                      ? 'bg-[#0B5244]/45 dark:bg-[#47C284]/45'
                      : 'bg-black/[0.1] dark:bg-white/[0.14]'
                }`}
              />
            ))}
          </div>
        )}

        {/* Body: Either Active Single Flashcard OR Accessible All-7-Steps Overview */}
        {showOverview ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
            {copy.steps.map((step, idx) => {
              const isCurrent = idx === stepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className={`w-full text-start p-3.5 rounded-2xl border transition-colors flex items-start gap-3 ${
                    isCurrent
                      ? 'bg-[#0B5244]/[0.08] dark:bg-[#47C284]/[0.12] border-[#0B5244]/30 dark:border-[#47C284]/35'
                      : 'bg-white/60 dark:bg-white/[0.04] border-black/[0.07] dark:border-white/[0.08] hover:border-[#0B5244]/30 dark:hover:border-[#47C284]/30'
                  }`}
                >
                  <span className="w-7 h-7 rounded-full bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {formatDigits(step.stepNumber)}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#111916] dark:text-[#F2F6F4]">
                        {step.title}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#8F5E14]/12 dark:bg-[#E6B65C]/18 text-[#7A4E0C] dark:text-[#F2CA78] whitespace-nowrap">
                        {step.badge}
                      </span>
                    </div>
                    {step.arabic ? (
                      <div className="space-y-1">
                        <p
                          dir="rtl"
                          className="text-sm font-semibold leading-relaxed text-[#0B5244] dark:text-[#E6B65C]"
                        >
                          {step.arabic}
                        </p>
                        {step.transliteration && !step.meaning && (
                          <p className="text-xs italic leading-relaxed text-[#3E4D47] dark:text-[#B5C6BF]">
                            {step.transliteration}
                          </p>
                        )}
                        {step.meaning && (
                          <p className="text-xs leading-relaxed text-[#3E4D47] dark:text-[#B5C6BF]">
                            {step.meaning}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs leading-relaxed text-[#3E4D47] dark:text-[#B5C6BF]">
                        {step.detail}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Animation Stage Card */}
            <div className="relative rounded-2xl bg-[#EEF4F1] dark:bg-[#0D1714] border border-black/[0.08] dark:border-white/[0.1] overflow-hidden">
              {/* Persistent High-Contrast Wash-Count Badge (always visible even when paused) */}
              <div className="absolute top-3 start-3 z-10 pointer-events-none">
                <span
                  data-wudu-badge="true"
                  className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] shadow-xs"
                >
                  {activeStep.badge}
                </span>
              </div>

              {/* Active-Card-Only Faceless 2D Vector Animation */}
              <div
                className={`wudu-stage aspect-[16/10] w-full pt-4 pb-11 px-2 flex items-center justify-center ${
                  isPaused ? 'wudu-paused' : ''
                }`}
              >
                <WuduStepIllustration
                  key={`${activeStep.id}-${replayKey}`}
                  stepId={activeStep.id}
                  labels={copy.labels}
                  reducedMotion={reducedMotion}
                  ariaLabel={`${activeStep.title} — ${activeStep.badge}`}
                />
              </div>

              {/* Stage Playback Controls: Pause / Play and Replay */}
              <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  disabled={reducedMotion}
                  aria-pressed={isPaused}
                  className="ios-glass-input inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-full text-xs font-semibold text-[#111916] dark:text-[#F2F6F4] hover:text-[#0B5244] dark:hover:text-[#47C284] disabled:opacity-45 disabled:pointer-events-none transition-colors"
                >
                  {isPaused ? (
                    <Play className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                  )}
                  <span>{isPaused ? copy.play : copy.pause}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReplay}
                  disabled={reducedMotion}
                  className="ios-glass-input inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-full text-xs font-semibold text-[#111916] dark:text-[#F2F6F4] hover:text-[#0B5244] dark:hover:text-[#47C284] disabled:opacity-45 disabled:pointer-events-none transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                  <span>{copy.replay}</span>
                </button>
              </div>
            </div>

            {/* Active Flashcard Title & High-Contrast Instruction Copy */}
            <div className="space-y-2.5 px-0.5">
              <h3 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#111916] dark:text-[#F2F6F4]">
                {activeStep.title}
              </h3>
              {activeStep.arabic ? (
                <div className="space-y-2.5">
                  <p
                    dir="rtl"
                    className="rounded-2xl bg-[#0B5244]/[0.06] dark:bg-[#47C284]/[0.09] border border-[#0B5244]/15 dark:border-[#47C284]/20 px-4 py-3 text-lg sm:text-xl font-semibold leading-loose text-center text-[#0B5244] dark:text-[#F2CA78]"
                  >
                    {activeStep.arabic}
                  </p>
                  {activeStep.transliteration && (
                    <p className="text-sm italic leading-relaxed text-[#394A43] dark:text-[#B8CBC3]">
                      {activeStep.transliteration}
                    </p>
                  )}
                  {activeStep.meaning && (
                    <p className="text-[14.5px] leading-relaxed text-[#2C3A35] dark:text-[#DCE6E2]">
                      {activeStep.meaning}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-[15px] leading-relaxed text-[#2C3A35] dark:text-[#D5E1DC]">
                  {activeStep.detail}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Navigation Bar + Required Footer Note */}
        <div className="px-5 pt-3 pb-4 border-t border-black/[0.07] dark:border-white/[0.09] space-y-3">
          {showOverview ? (
            <button
              type="button"
              onClick={() => setShowOverview(false)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] text-sm font-bold hover:opacity-92 transition-opacity"
            >
              {copy.backToCard}
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={isFirst}
                className="ios-glass-input flex-1 min-h-[44px] px-4 py-2.5 rounded-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#111916] dark:text-[#F2F6F4] disabled:opacity-40 disabled:pointer-events-none hover:text-[#0B5244] dark:hover:text-[#47C284] transition-colors"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" strokeWidth={2.3} aria-hidden="true" />
                <span>{copy.back}</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="flex-[1.35] min-h-[44px] px-4 py-2.5 rounded-full inline-flex items-center justify-center gap-1.5 bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] text-sm font-bold hover:opacity-92 transition-opacity"
              >
                {isLast ? (
                  <>
                    <ListChecks className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
                    <span>{copy.reviewAllSteps}</span>
                  </>
                ) : (
                  <>
                    <span>{copy.next}</span>
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" strokeWidth={2.3} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* Required Method Footer Note */}
          <p className="text-center text-[11.5px] leading-snug text-[#4B5B54] dark:text-[#9AA8A1]">
            {copy.footerNote}
          </p>
        </div>
      </div>
    </div>
  );
}
