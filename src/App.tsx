/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Compass, LucideIcon, MapPin, Settings, Square, X } from 'lucide-react';
import { CITIES, CalcMethodId } from './data/cities';
import {
  PrayerKey,
  PrayerSettings,
  computeDaySchedule,
} from './lib/prayer';
import {
  PrayerLogStatus,
  PrayerLogStore,
  TRACKED_PRAYERS,
  TrackedPrayerKey,
  toLocalDateKey,
} from './lib/prayerTracker';
import {
  AdhanStyleId,
  adhanAudio,
  getBrowserNotificationPermission,
  normalizeAdhanStyle,
  requestBrowserNotificationPermission,
  sendPrayerNotification,
} from './lib/adhanAudio';
import { PrayerTimesView, ThemeMode } from './components/PrayerTimesView';
import { DayPhase } from './components/DailyOrbitDial';
import { PrayerTrackerView } from './components/PrayerTrackerView';
import { QiblaCompassView } from './components/QiblaCompassView';
import { UnifiedCalendarView } from './components/UnifiedCalendarView';
import { AdhanSettingsView, NotificationConfig } from './components/AdhanSettingsView';
import { ActiveLocation, LocationModal } from './components/LocationModal';
import { WuduGuideModal } from './components/WuduGuideModal';
import { OfflineToast } from './components/OfflineToast';
import { registerAndroidBackButton, syncAndroidStatusBar } from './lib/androidNative';
import { LanguageProvider, useLanguage } from './lib/i18n';
import nidhaaAppIcon from './assets/images/nidhaa_app_icon_1796625259060.jpg';

type NavTab = 'prayer' | 'tracker' | 'qibla' | 'calendar' | 'adhan';

function getInitialTabFromUrl(): NavTab {
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (
      param === 'prayer' ||
      param === 'tracker' ||
      param === 'qibla' ||
      param === 'calendar' ||
      param === 'adhan'
    ) {
      return param;
    }
  } catch {
    // Ignore URL errors
  }
  return 'prayer';
}

const STORAGE_KEYS = {
  location: 'nidhaa_location_v1',
  settings: 'nidhaa_settings_v1',
  notifications: 'nidhaa_notifications_v1',
  theme: 'nidhaa_theme_v2',
  prayerLog: 'nidhaa_prayer_log_v1',
};

const LEGACY_STORAGE_KEYS: Record<Exclude<keyof typeof STORAGE_KEYS, 'prayerLog'>, string> = {
  location: 'miqat_location_v1',
  settings: 'miqat_settings_v1',
  notifications: 'miqat_notifications_v1',
  theme: 'miqat_theme_v2',
};

const DEFAULT_CITY = CITIES.find((c) => c.id === 'new-york') ?? CITIES[0];

const DEFAULT_LOCATION: ActiveLocation = {
  name: DEFAULT_CITY.name,
  country: DEFAULT_CITY.country,
  lat: DEFAULT_CITY.lat,
  lng: DEFAULT_CITY.lng,
  source: 'city',
};

const DEFAULT_SETTINGS: PrayerSettings = {
  method: DEFAULT_CITY.defaultMethod,
  madhab: 'shafi',
  highLatitudeRule: 'middleOfTheNight',
  timeFormat: '12h',
  adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  hijriOffset: 0,
  jumuahTime: null,
};

const DEFAULT_NOTIFICATIONS: NotificationConfig = {
  style: 'azan-8',
  volume: 0.75,
  reminderMinutes: 0,
  perPrayer: {
    fajr: 'adhan',
    sunrise: 'silent',
    dhuhr: 'adhan',
    asr: 'adhan',
    maghrib: 'adhan',
    isha: 'adhan',
  },
};

function loadStored<T>(key: string, fallback: T, legacyKey?: string): T {
  try {
    const raw = localStorage.getItem(key) ?? (legacyKey ? localStorage.getItem(legacyKey) : null);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export default function App() {
  return (
    <LanguageProvider>
      <NidhaaApp />
    </LanguageProvider>
  );
}

function NidhaaApp() {
  const { lang, t, formatTime, prayerName } = useLanguage();
  const [activeTab, setActiveTab] = useState<NavTab>(getInitialTabFromUrl);
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const [location, setLocation] = useState<ActiveLocation>(() =>
    loadStored(STORAGE_KEYS.location, DEFAULT_LOCATION, LEGACY_STORAGE_KEYS.location)
  );
  const [settings, setSettings] = useState<PrayerSettings>(() =>
    loadStored(STORAGE_KEYS.settings, DEFAULT_SETTINGS, LEGACY_STORAGE_KEYS.settings)
  );
  const [notifications, setNotifications] = useState<NotificationConfig>(() => {
    const loaded = loadStored(
      STORAGE_KEYS.notifications,
      DEFAULT_NOTIFICATIONS,
      LEGACY_STORAGE_KEYS.notifications
    );
    const normalized = normalizeAdhanStyle(loaded.style);
    return {
      ...loaded,
      style: normalized === 'custom' ? 'azan-8' : normalized,
    };
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEYS.theme) ??
        localStorage.getItem(LEGACY_STORAGE_KEYS.theme);
      if (saved === 'auto' || saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'auto';
  });
  const [prayerLog, setPrayerLog] = useState<PrayerLogStore>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.prayerLog);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as PrayerLogStore) : {};
    } catch {
      return {};
    }
  });

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [wuduGuideOpen, setWuduGuideOpen] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const [isAdhanPlaying, setIsAdhanPlaying] = useState(false);
  const [playingAdhanStyle, setPlayingAdhanStyle] = useState<AdhanStyleId | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string | null>(null);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{
    title: string;
    arabic: string;
    subtitle: string;
  } | null>(null);

  const triggeredAlertsRef = useRef<Set<string>>(new Set());

  // Keep canonical, OpenGraph, and localized SEO tags synchronized
  useEffect(() => {
    const seoByLang = {
      en: {
        title: 'Nidhaa: Muslim Prayer Times, Adhan & Qibla',
        description:
          'Track accurate Muslim prayer times, listen to authentic Adhan calls, find Qibla direction, and follow the Hijri calendar ad-free with Nidhaa.',
      },
      bn: {
        title: 'নিদা: নামাজের সময়সূচি, আজান ও কিবলা কম্পাস',
        description:
          'বিজ্ঞাপনমুক্ত নামাজের সঠিক সময়, ৭টি অরিজিনাল আজান, লাইভ কিবলা কম্পাস, নামাজ ট্র্যাকার ও হিজরি ক্যালেন্ডার — নিদা অ্যাপ।',
      },
      ar: {
        title: 'نداء: مواقيت الصلاة، الأذان وبوصلة القبلة',
        description:
          'مواقيت الصلاة بدقة، ٧ أصوات أذان أصيلة، بوصلة القبلة المباشرة، متتبع الصلاة والتقويم الهجري بدون إعلانات مع نداء.',
      },
    } as const;

    const seo = seoByLang[lang];
    document.title = seo.title;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = value;
    };

    const currentUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = currentUrl;

    setMeta('meta[name="description"]', 'name', 'description', seo.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', currentUrl);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', seo.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', seo.description);
  }, [lang, activeTab]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.theme, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [themeMode]);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.location, JSON.stringify(location));
    } catch {
      // Ignore
    }
  }, [location]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // Ignore
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prayerLog, JSON.stringify(prayerLog));
    } catch {
      // Ignore
    }
  }, [prayerLog]);

  // Subscribe to Adhan audio playback state
  useEffect(() => {
    return adhanAudio.subscribe((playing, style) => {
      setIsAdhanPlaying(playing);
      setPlayingAdhanStyle(style);
    });
  }, []);

  // Sync live volume slider changes to currently playing Adhan audio
  useEffect(() => {
    adhanAudio.setVolume(notifications.volume);
  }, [notifications.volume]);

  // Live 1-second timer for countdown and real-time prayer alert triggers
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const today = useMemo(
    () => new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0),
    // Only recompute day bucket when calendar day changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now.getFullYear(), now.getMonth(), now.getDate()]
  );

  // Schedule for the currently selected date on the main view
  const selectedSchedule = useMemo(
    () => computeDaySchedule(location.lat, location.lng, selectedDate, settings, now),
    [location.lat, location.lng, selectedDate, settings, now]
  );

  // Today's schedule specifically for live Adhan notifications & auto time-of-day phase
  const todaySchedule = useMemo(
    () => computeDaySchedule(location.lat, location.lng, today, settings, now),
    [location.lat, location.lng, today, settings, now]
  );

  // Determine astronomical time-of-day phase from today's exact Fajr, Sunrise, Maghrib, and Isha
  const dayPhase: DayPhase = useMemo(() => {
    const nowMs = now.getTime();
    const byKey = {} as Record<PrayerKey, number>;
    for (const e of todaySchedule.entries) {
      byKey[e.key] = e.time.getTime();
    }
    if (nowMs >= byKey.fajr && nowMs < byKey.sunrise) return 'dawn';
    if (nowMs >= byKey.sunrise && nowMs < byKey.maghrib) return 'day';
    if (nowMs >= byKey.maghrib && nowMs < byKey.isha) return 'dusk';
    return 'night';
  }, [now, todaySchedule.entries]);

  const resolvedIsDark =
    themeMode === 'dark' || (themeMode === 'auto' && (dayPhase === 'dusk' || dayPhase === 'night'));

  // Sync Tailwind v4 dark class & Android system status-bar theme-color automatically
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedIsDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const statusBarColor =
      themeMode === 'auto'
        ? dayPhase === 'dawn'
          ? '#F8F6F2'
          : dayPhase === 'day'
            ? '#FAFBF9'
            : dayPhase === 'dusk'
              ? '#090B0A'
              : '#000000'
        : resolvedIsDark
          ? '#000000'
          : '#FAFBF9';

    let metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!metaTheme) {
      metaTheme = document.createElement('meta');
      metaTheme.name = 'theme-color';
      document.head.appendChild(metaTheme);
    }
    metaTheme.content = statusBarColor;
    void syncAndroidStatusBar(statusBarColor, resolvedIsDark);
  }, [resolvedIsDark, themeMode, dayPhase]);

  // Native Android & browser Back button integration (closes open modals first, then returns to Prayer Times)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as { tab?: NavTab; modal?: boolean; wudu?: boolean } | null;
      if (wuduGuideOpen && !state?.wudu) {
        setWuduGuideOpen(false);
        return;
      }
      if (locationModalOpen && !state?.modal) {
        setLocationModalOpen(false);
        return;
      }
      if (state?.tab) {
        setActiveTab(state.tab);
      } else {
        setActiveTab('prayer');
      }
    };
    window.addEventListener('popstate', handlePopState);

    const removeAndroidBack = registerAndroidBackButton(() => {
      if (wuduGuideOpen) {
        setWuduGuideOpen(false);
        return true;
      }
      if (locationModalOpen) {
        setLocationModalOpen(false);
        return true;
      }
      if (activeTab !== 'prayer') {
        setActiveTab('prayer');
        return true;
      }
      return false;
    });

    return () => {
      window.removeEventListener('popstate', handlePopState);
      removeAndroidBack();
    };
  }, [wuduGuideOpen, locationModalOpen, activeTab]);

  const navigateTab = (nextTab: NavTab) => {
    if (nextTab === activeTab) return;
    setActiveTab(nextTab);
    try {
      window.history.pushState({ tab: nextTab }, '', nextTab === 'prayer' ? '/' : `/?tab=${nextTab}`);
    } catch {
      // Ignore history restrictions in sandboxed frames
    }
  };

  const openLocationSheet = () => {
    setLocationModalOpen(true);
    try {
      window.history.pushState({ tab: activeTab, modal: true }, '');
    } catch {
      // Ignore history restrictions
    }
  };

  const openWuduGuide = () => {
    setWuduGuideOpen(true);
    try {
      window.history.pushState({ tab: activeTab, wudu: true }, '');
    } catch {
      // Ignore history restrictions
    }
  };

  // Subtle atmospheric canvas tone aligned with Dawn, Daylight, Dusk, and Night
  const canvasSurfaceClass =
    themeMode === 'auto'
      ? dayPhase === 'dawn'
        ? 'bg-[#F8F6F2]'
        : dayPhase === 'day'
          ? 'bg-[#FAFBF9]'
          : dayPhase === 'dusk'
            ? 'bg-[#090B0A]'
            : 'bg-[#000000]'
      : resolvedIsDark
        ? 'bg-[#000000]'
        : 'bg-[#FAFBF9]';

  // Watch for live prayer arrival / pre-prayer reminder triggers
  useEffect(() => {
    const nowMs = now.getTime();
    const leadMs = notifications.reminderMinutes * 60 * 1000;
    const dayKey = today.toISOString().slice(0, 10);

    for (const entry of todaySchedule.entries) {
      const mode = notifications.perPrayer[entry.key];
      if (mode === 'silent') continue;

      const triggerMs = entry.time.getTime() - leadMs;
      const diffMs = nowMs - triggerMs;

      // Fire within a 15-second window once per day per prayer
      if (diffMs >= 0 && diffMs < 15000) {
        const alertId = `${dayKey}-${entry.key}-${notifications.reminderMinutes}`;
        if (!triggeredAlertsRef.current.has(alertId)) {
          triggeredAlertsRef.current.add(alertId);

          const isReminder = notifications.reminderMinutes > 0;
          const localizedPrayer = prayerName(entry.key, todaySchedule.isFriday);
          const title = isReminder
            ? t.prayerView.prayerInMinutes(localizedPrayer, notifications.reminderMinutes)
            : t.prayerView.timeForPrayer(localizedPrayer);
          const subtitle = `${formatTime(entry.time, settings.timeFormat)} · ${location.name}`;

          setActiveAlertBanner({
            title,
            arabic: entry.arabicName,
            subtitle,
          });

          sendPrayerNotification(title, subtitle);

          if (mode === 'adhan') {
            adhanAudio.play(notifications.style, notifications.volume);
          } else if (mode === 'chime') {
            adhanAudio.play('mosque-chime', notifications.volume);
          }
        }
      }
    }
  }, [now, today, todaySchedule.entries, todaySchedule.isFriday, notifications, settings.timeFormat, location.name, formatTime, prayerName, t.prayerView]);

  const handleSelectLocation = (nextLoc: ActiveLocation, suggestedMethod?: CalcMethodId) => {
    setLocation(nextLoc);
    if (suggestedMethod) {
      setSettings((prev) => ({ ...prev, method: suggestedMethod }));
    }
  };

  const handleRequestPermission = async () => {
    const res = await requestBrowserNotificationPermission();
    setPermissionState(res);
  };

  const handleStopAdhan = () => {
    adhanAudio.stop();
  };

  const handleUploadCustomAudio = (file: File) => {
    const name = adhanAudio.setCustomAudioFile(file);
    setCustomAudioName(name);
    setNotifications((prev) => ({ ...prev, style: 'custom' }));
  };

  const handleStepDate = (deltaDays: number) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + deltaDays);
      return next;
    });
  };

  const handleInspectDateInPrayerView = (date: Date) => {
    setSelectedDate(date);
    navigateTab('prayer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrackerForDate = (date: Date) => {
    setSelectedDate(date);
    navigateTab('tracker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSetPrayerStatus = (
    dateKey: string,
    prayer: TrackedPrayerKey,
    status: PrayerLogStatus | null
  ) => {
    setPrayerLog((prev) => {
      const nextDay = { ...(prev[dateKey] ?? {}) };
      if (status === null) {
        delete nextDay[prayer];
      } else {
        nextDay[prayer] = status;
      }
      const nextStore = { ...prev };
      if (Object.keys(nextDay).length === 0) {
        delete nextStore[dateKey];
      } else {
        nextStore[dateKey] = nextDay;
      }
      return nextStore;
    });
  };

  const handleMarkAllDay = (dateKey: string, status: PrayerLogStatus | null) => {
    setPrayerLog((prev) => {
      const nextStore = { ...prev };
      if (status === null) {
        delete nextStore[dateKey];
      } else {
        const nextDay: Partial<Record<TrackedPrayerKey, PrayerLogStatus>> = {};
        for (const p of TRACKED_PRAYERS) {
          nextDay[p] = status;
        }
        nextStore[dateKey] = nextDay;
      }
      return nextStore;
    });
  };

  const navItems: { id: NavTab; label: string; mobileLabel: string; icon: LucideIcon }[] = [
    { id: 'prayer', label: t.nav.prayer, mobileLabel: t.nav.prayerMobile, icon: Clock },
    { id: 'tracker', label: t.nav.tracker, mobileLabel: t.nav.trackerMobile, icon: CheckCircle2 },
    { id: 'qibla', label: t.nav.qibla, mobileLabel: t.nav.qiblaMobile, icon: Compass },
    { id: 'calendar', label: t.nav.calendar, mobileLabel: t.nav.calendarMobile, icon: Calendar },
    { id: 'adhan', label: t.nav.settings, mobileLabel: t.nav.settingsMobile, icon: Settings },
  ];

  const ambientGlowClass = resolvedIsDark
    ? dayPhase === 'dusk'
      ? 'bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(235,134,100,0.14),transparent_65%),radial-gradient(ellipse_60%_50%_at_85%_90%,rgba(11,82,68,0.2),transparent_65%)]'
      : 'bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(15,110,92,0.22),transparent_65%),radial-gradient(ellipse_55%_45%_at_15%_85%,rgba(230,182,92,0.08),transparent_65%)]'
    : dayPhase === 'dawn'
      ? 'bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(232,145,102,0.16),transparent_65%),radial-gradient(ellipse_60%_50%_at_85%_90%,rgba(11,82,68,0.09),transparent_65%)]'
      : 'bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(11,82,68,0.11),transparent_65%),radial-gradient(ellipse_60%_50%_at_85%_90%,rgba(230,182,92,0.1),transparent_65%)]';

  return (
    <div
      className={`relative min-h-screen flex flex-col ${canvasSurfaceClass} text-[#111916] dark:text-[#F2F6F4] transition-colors duration-700`}
    >
      {/* Subtle Time-of-Day Ambient Wash behind Translucent iOS Glass Surfaces */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 -z-0 transition-opacity duration-700 ${ambientGlowClass}`}
      />

      {/* ADA Skip-to-Content Link for Keyboard & Screen Reader Users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#0B5244] focus:text-white focus:font-semibold focus:text-sm"
      >
        {t.skipToContent}
      </a>

      {/* Top Bar Contract: Strictly 3 zones separated by gap-8 (Brand wordmark — 5 nav links — Location action) */}
      <header className="sticky top-0 z-30 border-b ios-glass-bar pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Nidhaa squircle app icon + wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('prayer')}
            className="inline-flex items-center gap-2.5 font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#111916] dark:text-[#F2F6F4] whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <img
              src={nidhaaAppIcon}
              alt=""
              aria-hidden="true"
              className="w-8 h-8 rounded-[9px] object-cover ring-1 ring-black/10 dark:ring-white/15 shrink-0"
            />
            <span>{t.appName}</span>
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-semibold"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateTab(item.id)}
                  className={`py-2 min-h-[44px] whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-[#0B5244] dark:text-[#4AD0B4] border-[#0B5244] dark:border-[#4AD0B4]'
                      : 'text-[#3E4D47] dark:text-[#B0C2BB] border-transparent hover:text-[#111916] dark:hover:text-[#F2F6F4]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Location Action (Language lives cleanly in Settings → General) */}
          <button
            type="button"
            onClick={openLocationSheet}
            aria-label={`${t.common.changeLocation}: ${location.name}`}
            className="ios-glass inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] max-w-[165px] sm:max-w-[200px] text-sm font-semibold rounded-full text-[#111916] dark:text-[#F2F6F4] hover:text-[#0B5244] dark:hover:text-[#4AD0B4] transition-colors whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4 text-[#0B5244] dark:text-[#47C284] shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span className="truncate">{location.name}</span>
          </button>
        </div>
      </header>

      {/* Live Adhan Arrival Banner */}
      {activeAlertBanner && (
        <div
          role="status"
          aria-live="polite"
          className="relative z-20 bg-[#0B5244]/88 dark:bg-[#0D2B24]/88 backdrop-blur-xl text-white border-b border-white/15"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-baseline gap-3 min-w-0">
              <p className="text-sm font-bold whitespace-nowrap">{activeAlertBanner.title}</p>
              <span className="text-lg text-white/95" dir="rtl">
                {activeAlertBanner.arabic}
              </span>
              <span className="hidden sm:inline text-sm text-white/90 truncate">
                · {activeAlertBanner.subtitle}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isAdhanPlaying && (
                <button
                  type="button"
                  onClick={handleStopAdhan}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-full bg-white text-[#0B1E19] hover:bg-white/90 transition-colors whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
                  {t.common.stopAudio}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  handleStopAdhan();
                  setActiveAlertBanner(null);
                }}
                aria-label={t.common.dismissBanner}
                className="w-10 h-10 flex items-center justify-center rounded-full text-white hover:bg-white/15 transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main
        id="main-content"
        className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-14"
      >
        {activeTab === 'prayer' && (
          <PrayerTimesView
            schedule={selectedSchedule}
            selectedDate={selectedDate}
            today={today}
            now={now}
            lat={location.lat}
            lng={location.lng}
            settings={settings}
            isAdhanPlaying={isAdhanPlaying}
            dayPhase={dayPhase}
            dayLog={prayerLog[toLocalDateKey(selectedDate)] ?? {}}
            onTogglePrayerLog={handleSetPrayerStatus}
            onOpenTracker={() => navigateTab('tracker')}
            onOpenWuduGuide={openWuduGuide}
            onStepDate={handleStepDate}
            onResetToday={() => setSelectedDate(new Date())}
            onStopAdhan={handleStopAdhan}
          />
        )}

        {activeTab === 'tracker' && (
          <PrayerTrackerView
            lat={location.lat}
            lng={location.lng}
            settings={settings}
            today={today}
            selectedDate={selectedDate}
            prayerLog={prayerLog}
            onSelectDate={(d) => setSelectedDate(d)}
            onStepDate={handleStepDate}
            onResetToday={() => setSelectedDate(new Date())}
            onSetPrayerStatus={handleSetPrayerStatus}
            onMarkAllDay={handleMarkAllDay}
          />
        )}

        {activeTab === 'qibla' && (
          <QiblaCompassView
            lat={location.lat}
            lng={location.lng}
          />
        )}

        {activeTab === 'calendar' && (
          <UnifiedCalendarView
            lat={location.lat}
            lng={location.lng}
            settings={settings}
            today={today}
            prayerLog={prayerLog}
            onChangeHijriOffset={(offset) =>
              setSettings((prev) => ({ ...prev, hijriOffset: offset }))
            }
            onInspectPrayerDate={handleInspectDateInPrayerView}
            onOpenTrackerForDate={handleOpenTrackerForDate}
          />
        )}

        {activeTab === 'adhan' && (
          <AdhanSettingsView
            settings={settings}
            onUpdateSettings={setSettings}
            notifications={notifications}
            onUpdateNotifications={setNotifications}
            permissionState={permissionState}
            onRequestPermission={handleRequestPermission}
            isAdhanPlaying={isAdhanPlaying}
            playingAdhanStyle={playingAdhanStyle}
            customAudioName={customAudioName}
            onUploadCustomAudio={handleUploadCustomAudio}
            onStopAdhan={handleStopAdhan}
            themeMode={themeMode}
            dayPhase={dayPhase}
            onChangeThemeMode={setThemeMode}
          />
        )}
      </main>

      {/* Mobile Floating Glass Dock Navigation (Android Gesture-Bar Safe-Area Aware) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-40 h-15 px-1.5 rounded-full ios-glass-dock grid grid-cols-5 items-center select-none"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => navigateTab(item.id)}
              className={`h-12 min-h-[44px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active
                  ? 'bg-[#0B5244]/12 dark:bg-white/[0.12] text-[#0B5244] dark:text-[#47C284] font-bold'
                  : 'text-[#3E4D47] dark:text-[#D5DFDA] font-medium'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
              <span className="text-[11px] leading-none">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Non-intrusive Offline Mode Indicator */}
      <OfflineToast />

      {/* Location Picker Modal */}
      <LocationModal
        open={locationModalOpen}
        activeLocation={location}
        onClose={() => setLocationModalOpen(false)}
        onSelectLocation={handleSelectLocation}
      />

      {/* Offline 7-Step Wudu Visual Guide */}
      <WuduGuideModal
        open={wuduGuideOpen}
        onClose={() => setWuduGuideOpen(false)}
      />
    </div>
  );
}
