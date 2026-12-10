import React, { useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Play, RotateCcw, Square, Upload, Volume2 } from 'lucide-react';
import {
  ADHAN_STYLES,
  AdhanStyleId,
  adhanAudio,
} from '../lib/adhanAudio';
import {
  AlertMode,
  CALCULATION_METHODS,
  HighLatId,
  PrayerKey,
  PrayerSettings,
} from '../lib/prayer';
import { CalcMethodId } from '../data/cities';
import { ThemeMode } from './PrayerTimesView';
import { DayPhase } from './DailyOrbitDial';
import { LANGUAGE_OPTIONS, useLanguage } from '../lib/i18n';

export interface NotificationConfig {
  style: AdhanStyleId;
  volume: number;
  reminderMinutes: number;
  perPrayer: Record<PrayerKey, AlertMode>;
}

interface AdhanSettingsViewProps {
  settings: PrayerSettings;
  onUpdateSettings: (next: PrayerSettings) => void;
  notifications: NotificationConfig;
  onUpdateNotifications: (next: NotificationConfig) => void;
  permissionState: NotificationPermission | 'unsupported';
  onRequestPermission: () => void;
  isAdhanPlaying: boolean;
  playingAdhanStyle: AdhanStyleId | null;
  customAudioName: string | null;
  onUploadCustomAudio: (file: File) => void;
  onStopAdhan: () => void;
  themeMode: ThemeMode;
  dayPhase: DayPhase;
  onChangeThemeMode: (mode: ThemeMode) => void;
}

const PRAYER_ORDER: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function AdhanSettingsView({
  settings,
  onUpdateSettings,
  notifications,
  onUpdateNotifications,
  permissionState,
  onRequestPermission,
  isAdhanPlaying,
  playingAdhanStyle,
  customAudioName,
  onUploadCustomAudio,
  onStopAdhan,
  themeMode,
  dayPhase,
  onChangeThemeMode,
}: AdhanSettingsViewProps) {
  const {
    lang,
    setLang,
    t,
    formatDigits,
    prayerName,
    adhanName,
    calcMethodName,
    highLatName,
    dayPhaseLabel,
  } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const handlePreviewStyle = (styleId: AdhanStyleId) => {
    if (isAdhanPlaying && playingAdhanStyle === styleId) {
      onStopAdhan();
      return;
    }
    onUpdateNotifications({ ...notifications, style: styleId });
    adhanAudio.play(styleId, notifications.volume);
  };

  const resetAdjustments = () => {
    onUpdateSettings({
      ...settings,
      adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    });
  };

  const activeOffsetsCount = PRAYER_ORDER.filter((k) => settings.adjustments[k] !== 0).length;

  return (
    <div className="space-y-7">
      {/* Minimal Header (Stop button appears only while audio is actively playing) */}
      <div className="flex items-end justify-between gap-4 border-b border-black/[0.07] dark:border-white/[0.08] pb-4">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#111916] dark:text-[#F2F6F4]">
          {t.settings.title}
        </h1>
        {isAdhanPlaying && (
          <button
            type="button"
            onClick={onStopAdhan}
            className="ios-glass inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-sm font-semibold rounded-full text-[#0B5244] dark:text-[#47C284] transition-colors whitespace-nowrap shrink-0"
          >
            <Square className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
            {t.common.stopAdhan}
          </button>
        )}
      </div>

      {/* 4 Logical iOS Grouped Glass Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 1. General  &  2. Prayer Calculation */}
        <div className="lg:col-span-6 space-y-6">
          {/* Group 1: General */}
          <div className="space-y-2">
            <h2 className="px-2 text-xs font-semibold tracking-wide text-[#5A6B65] dark:text-[#90A39C]">
              {t.settings.generalSection}
            </h2>
            <section className="ios-glass rounded-2xl divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {/* Language */}
              <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                  {t.common.language}
                </span>
                <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setLang(opt.code)}
                      aria-pressed={lang === opt.code}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        lang === opt.code
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme */}
              <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                    {t.settings.theme}
                  </span>
                  {themeMode === 'auto' && (
                    <span className="ms-2 text-xs text-[#5A6B65] dark:text-[#90A39C]">
                      · {dayPhaseLabel(dayPhase)}
                    </span>
                  )}
                </div>
                <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                  {(
                    [
                      { id: 'auto', label: t.settings.themeAuto },
                      { id: 'light', label: t.settings.themeLight },
                      { id: 'dark', label: t.settings.themeDark },
                    ] as const
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => onChangeThemeMode(mode.id)}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        themeMode === mode.id
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Format */}
              <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                  {t.settings.clock}
                </span>
                <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                  {(
                    [
                      { id: '12h', label: t.settings.clock12h },
                      { id: '24h', label: t.settings.clock24h },
                    ] as const
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, timeFormat: fmt.id })}
                      className={`px-3.5 py-1.5 min-h-[34px] text-xs font-mono font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        settings.timeFormat === fmt.id
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Group 2: Prayer Calculation */}
          <div className="space-y-2">
            <h2 className="px-2 text-xs font-semibold tracking-wide text-[#5A6B65] dark:text-[#90A39C]">
              {t.settings.calculationSection}
            </h2>
            <section className="ios-glass rounded-2xl divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {/* Calculation Method */}
              <div className="px-5 py-4 space-y-2">
                <label
                  htmlFor="calc-method-select"
                  className="block text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]"
                >
                  {t.settings.calcMethod}
                </label>
                <select
                  id="calc-method-select"
                  value={settings.method}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, method: e.target.value as CalcMethodId })
                  }
                  className="ios-glass-input w-full h-11 px-3.5 rounded-xl text-sm text-[#111916] dark:text-[#F2F6F4]"
                >
                  {CALCULATION_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {calcMethodName(m.id)} ({formatDigits(m.angles)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Asr Madhab */}
              <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                  {t.settings.asrMadhab}
                </span>
                <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                  {(
                    [
                      { id: 'shafi', label: t.settings.madhabStandard },
                      { id: 'hanafi', label: t.settings.madhabHanafi },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, madhab: m.id })}
                      className={`px-3.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        settings.madhab === m.id
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Friday Jumu'ah */}
              <div className="px-5 py-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                  <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                    {t.settings.fridayJumuah}
                  </span>
                  <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, jumuahTime: null })}
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        settings.jumuahTime === null
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {t.settings.matchDhuhr}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          jumuahTime: settings.jumuahTime ?? '13:15',
                        })
                      }
                      className={`px-3 py-1.5 min-h-[34px] text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        settings.jumuahTime !== null
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {t.settings.custom}
                    </button>
                  </div>
                </div>

                {settings.jumuahTime !== null && (
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="jumuah-time-input"
                      className="text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1]"
                    >
                      {t.settings.masjidTime}
                    </label>
                    <input
                      id="jumuah-time-input"
                      type="time"
                      value={settings.jumuahTime}
                      onChange={(e) =>
                        onUpdateSettings({
                          ...settings,
                          jumuahTime: e.target.value || '13:15',
                        })
                      }
                      className="ios-glass-input h-10 px-3 rounded-xl font-mono tabular-nums text-sm text-[#111916] dark:text-[#F2F6F4]"
                    />
                  </div>
                )}
              </div>

              {/* Collapsible Advanced Calculation (High Latitude + Minute Offsets) */}
              <div className="px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  aria-expanded={advancedOpen}
                  className="w-full flex items-center justify-between gap-3 min-h-[36px] text-start"
                >
                  <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                    {t.settings.advancedSection}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5A6B65] dark:text-[#90A39C]">
                    {activeOffsetsCount === 0
                      ? t.settings.allZeroOffsets
                      : t.settings.adjustedOffsets(activeOffsetsCount)}
                    {advancedOpen ? (
                      <ChevronUp className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
                    )}
                  </span>
                </button>

                {advancedOpen && (
                  <div className="mt-4 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-4">
                    <div>
                      <label
                        htmlFor="high-lat-select"
                        className="block text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1] mb-1.5"
                      >
                        {t.settings.highLatRule}
                      </label>
                      <select
                        id="high-lat-select"
                        value={settings.highLatitudeRule}
                        onChange={(e) =>
                          onUpdateSettings({
                            ...settings,
                            highLatitudeRule: e.target.value as HighLatId,
                          })
                        }
                        className="ios-glass-input w-full h-10 px-3 rounded-xl text-sm text-[#111916] dark:text-[#F2F6F4]"
                      >
                        {(['middleOfTheNight', 'seventhOfTheNight', 'twilightAngle'] as HighLatId[]).map(
                          (id) => (
                            <option key={id} value={id}>
                              {highLatName(id)}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#4B5B54] dark:text-[#9AA8A1]">
                          {t.settings.manualOffsets}
                        </span>
                        {activeOffsetsCount > 0 && (
                          <button
                            type="button"
                            onClick={resetAdjustments}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5244] dark:text-[#47C284] hover:opacity-80"
                          >
                            <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                            {t.common.reset}
                          </button>
                        )}
                      </div>
                      <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                        {PRAYER_ORDER.map((key) => {
                          const val = settings.adjustments[key];
                          const pLabel = prayerName(key);
                          return (
                            <div key={key} className="py-2 flex items-center justify-between gap-4">
                              <span className="text-sm font-medium text-[#111916] dark:text-[#F2F6F4]">
                                {pLabel}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSettings({
                                      ...settings,
                                      adjustments: {
                                        ...settings.adjustments,
                                        [key]: Math.max(-15, val - 1),
                                      },
                                    })
                                  }
                                  aria-label={`- ${pLabel}`}
                                  className="ios-glass-input w-9 h-9 flex items-center justify-center rounded-xl text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]"
                                >
                                  −
                                </button>
                                <span
                                  dir="ltr"
                                  className="w-12 text-center font-mono tabular-nums text-xs font-semibold text-[#111916] dark:text-[#F2F6F4]"
                                >
                                  {val > 0
                                    ? `+${t.settings.minutesShort(val)}`
                                    : val < 0
                                      ? `-${t.settings.minutesShort(Math.abs(val))}`
                                      : t.settings.minutesShort(0)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateSettings({
                                      ...settings,
                                      adjustments: {
                                        ...settings.adjustments,
                                        [key]: Math.min(15, val + 1),
                                      },
                                    })
                                  }
                                  aria-label={`+ ${pLabel}`}
                                  className="ios-glass-input w-9 h-9 flex items-center justify-center rounded-xl text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Right Column: 3. Adhan Sound  &  4. Prayer Alerts */}
        <div className="lg:col-span-6 space-y-6">
          {/* Group 3: Adhan Sound */}
          <div className="space-y-2">
            <div className="px-2 flex items-center justify-between gap-4">
              <h2 className="text-xs font-semibold tracking-wide text-[#5A6B65] dark:text-[#90A39C]">
                {t.settings.adhanSoundSection}
              </h2>
              <div className="flex items-center gap-2">
                <Volume2 className="w-3.5 h-3.5 text-[#5A6B65] dark:text-[#90A39C]" strokeWidth={2.2} aria-hidden="true" />
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={notifications.volume}
                  onChange={(e) =>
                    onUpdateNotifications({ ...notifications, volume: Number(e.target.value) })
                  }
                  aria-label={t.settings.adhanVolumeAria}
                  className="w-24 accent-[#0B5244] dark:accent-[#47C284] cursor-pointer"
                />
                <span dir="ltr" className="font-mono tabular-nums text-xs text-[#5A6B65] dark:text-[#90A39C] w-9 text-end">
                  {formatDigits(`${Math.round(notifications.volume * 100)}%`)}
                </span>
              </div>
            </div>

            <section className="ios-glass rounded-2xl overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {ADHAN_STYLES.map((option) => {
                const selected = notifications.style === option.id;
                const playingThis = isAdhanPlaying && playingAdhanStyle === option.id;
                const label = adhanName(option.id);
                return (
                  <div
                    key={option.id}
                    className={`px-5 py-2 flex items-center justify-between gap-3 transition-colors ${
                      selected ? 'bg-[#0B5244]/[0.05] dark:bg-[#47C284]/[0.08]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateNotifications({ ...notifications, style: option.id })}
                      aria-pressed={selected}
                      className={`text-start flex-1 inline-flex items-center gap-3 min-h-[40px] text-sm font-semibold transition-colors min-w-0 ${
                        selected
                          ? 'text-[#0B5244] dark:text-[#47C284]'
                          : 'text-[#111916] dark:text-[#F2F6F4] hover:text-[#0B5244] dark:hover:text-[#47C284]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          selected
                            ? 'bg-[#0B5244] dark:bg-[#47C284] border-[#0B5244] dark:border-[#47C284] text-white dark:text-[#07110D]'
                            : 'border-[#B9C5C0] dark:border-[#344A42]'
                        }`}
                      >
                        {selected && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                      </span>
                      <span className="truncate">{label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePreviewStyle(option.id)}
                      aria-label={`${playingThis ? t.common.stop : t.common.play} ${label}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                        playingThis
                          ? 'bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D]'
                          : 'ios-glass-input text-[#3E4D47] dark:text-[#B0C2BB] hover:text-[#0B5244] dark:hover:text-[#47C284]'
                      }`}
                    >
                      {playingThis ? (
                        <Square className="w-3.5 h-3.5" strokeWidth={2.3} aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5 translate-x-[0.5px]" strokeWidth={2.3} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                );
              })}

              {/* Custom Audio Upload Row */}
              <div
                className={`px-5 py-2 flex items-center justify-between gap-3 transition-colors ${
                  notifications.style === 'custom' ? 'bg-[#0B5244]/[0.05] dark:bg-[#47C284]/[0.08]' : ''
                }`}
              >
                <button
                  type="button"
                  disabled={!customAudioName}
                  onClick={() => {
                    if (customAudioName) {
                      onUpdateNotifications({ ...notifications, style: 'custom' });
                    }
                  }}
                  className={`text-start flex-1 inline-flex items-center gap-3 min-h-[40px] text-sm font-semibold min-w-0 ${
                    notifications.style === 'custom'
                      ? 'text-[#0B5244] dark:text-[#47C284]'
                      : 'text-[#111916] dark:text-[#F2F6F4]'
                  } ${!customAudioName ? 'cursor-default' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                      notifications.style === 'custom'
                        ? 'bg-[#0B5244] dark:bg-[#47C284] border-[#0B5244] dark:border-[#47C284] text-white dark:text-[#07110D]'
                        : 'border-[#B9C5C0] dark:border-[#344A42]'
                    }`}
                  >
                    {notifications.style === 'custom' && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                  </span>
                  <span className="truncate">{customAudioName ? customAudioName : t.settings.customAudio}</span>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadCustomAudio(file);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="ios-glass-input inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-full text-[#111916] dark:text-[#F2F6F4] hover:text-[#0B5244] dark:hover:text-[#47C284] transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                    {t.settings.upload}
                  </button>
                  {customAudioName && (
                    <button
                      type="button"
                      onClick={() => handlePreviewStyle('custom')}
                      aria-label={
                        isAdhanPlaying && playingAdhanStyle === 'custom'
                          ? t.common.stop
                          : t.common.play
                      }
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                        isAdhanPlaying && playingAdhanStyle === 'custom'
                          ? 'bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D]'
                          : 'ios-glass-input text-[#3E4D47] dark:text-[#B0C2BB]'
                      }`}
                    >
                      {isAdhanPlaying && playingAdhanStyle === 'custom' ? (
                        <Square className="w-3.5 h-3.5" strokeWidth={2.3} aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5 translate-x-[0.5px]" strokeWidth={2.3} aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Group 4: Prayer Alerts */}
          <div className="space-y-2">
            <h2 className="px-2 text-xs font-semibold tracking-wide text-[#5A6B65] dark:text-[#90A39C]">
              {t.settings.prayerAlertsSection}
            </h2>
            <section className="ios-glass rounded-2xl divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {/* Browser Notifications Permission (Only shown when action is needed) */}
              {permissionState !== 'granted' && permissionState !== 'unsupported' && (
                <div className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                    {t.settings.notificationsLabel}
                  </span>
                  <button
                    type="button"
                    onClick={onRequestPermission}
                    className="px-3.5 py-1.5 min-h-[36px] text-xs font-semibold rounded-full bg-[#0B5244] dark:bg-[#47C284] text-white dark:text-[#07110D] transition-opacity hover:opacity-90"
                  >
                    {t.common.enable}
                  </button>
                </div>
              )}

              {/* Pre-Prayer Reminder Lead Time */}
              <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                  {t.settings.reminder}
                </span>
                <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                  {[0, 5, 10, 15].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => onUpdateNotifications({ ...notifications, reminderMinutes: mins })}
                      className={`px-2.5 py-1.5 min-h-[34px] text-xs font-mono tabular-nums font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                        notifications.reminderMinutes === mins
                          ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                          : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                      }`}
                    >
                      {mins === 0 ? t.settings.onTimeReminder : t.settings.minutesShort(mins)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Per-Prayer Alert Matrix */}
              {PRAYER_ORDER.map((key) => {
                const mode = notifications.perPrayer[key];
                const modeLabels: Record<AlertMode, string> = {
                  adhan: t.settings.modeAdhan,
                  chime: t.settings.modeChime,
                  silent: t.settings.modeSilent,
                };
                return (
                  <div key={key} className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <span className="text-sm font-semibold text-[#111916] dark:text-[#F2F6F4]">
                      {key === 'dhuhr' ? t.prayerView.dhuhrOrJumuah : prayerName(key)}
                    </span>
                    <div className="ios-glass-segment inline-flex items-center p-0.5 rounded-xl">
                      {(['adhan', 'chime', 'silent'] as AlertMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            onUpdateNotifications({
                              ...notifications,
                              perPrayer: { ...notifications.perPrayer, [key]: m },
                            })
                          }
                          className={`px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-[10px] transition-colors whitespace-nowrap ${
                            mode === m
                              ? 'bg-white dark:bg-[#0B5244] text-[#111916] dark:text-white shadow-xs'
                              : 'text-[#4B5B54] dark:text-[#9AA8A1]'
                          }`}
                        >
                          {modeLabels[m]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
