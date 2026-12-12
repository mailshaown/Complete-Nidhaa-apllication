import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AdhanStyleId } from './adhanAudio';
import { CalcMethodId } from '../data/cities';
import { HighLatId, PrayerKey } from './prayer';
import { SkyCover } from './sky';

export type LanguageCode = 'en' | 'bn' | 'ar';

export const LANGUAGE_OPTIONS: { code: LanguageCode; nativeLabel: string; shortLabel: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN', dir: 'ltr' },
  { code: 'bn', nativeLabel: 'বাংলা', shortLabel: 'বাং', dir: 'ltr' },
  { code: 'ar', nativeLabel: 'العربية', shortLabel: 'عربي', dir: 'rtl' },
];

const LANG_STORAGE_KEY = 'nidhaa_lang_v1';

const LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-US',
  bn: 'bn-BD',
  ar: 'ar-SA',
};

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function localizeDigits(value: string | number, lang: LanguageCode): string {
  const str = String(value);
  if (lang === 'bn') {
    return str.replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)]);
  }
  if (lang === 'ar') {
    return str.replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
  }
  return str;
}

function toBn(value: string | number): string {
  return localizeDigits(value, 'bn');
}

function toAr(value: string | number): string {
  return localizeDigits(value, 'ar');
}


export interface Translations {
  appName: string;
  skipToContent: string;
  nav: {
    prayer: string;
    prayerMobile: string;
    tracker: string;
    trackerMobile: string;
    qibla: string;
    qiblaMobile: string;
    calendar: string;
    calendarMobile: string;
    settings: string;
    settingsMobile: string;
  };
  common: {
    today: string;
    tomorrow: string;
    next: string;
    previousDay: string;
    nextDay: string;
    previousMonth: string;
    nextMonth: string;
    returnToToday: string;
    viewingToday: string;
    backToCountdown: string;
    backToOverview: string;
    stopAdhan: string;
    stopAudio: string;
    testAdhan: string;
    adhan: string;
    play: string;
    stop: string;
    clear: string;
    reset: string;
    enable: string;
    all: string;
    active: string;
    shown: string;
    hidden: string;
    language: string;
    changeLanguage: string;
    changeLocation: string;
    dismissBanner: string;
    logged: string;
    daysShort: string;
  };
  prayerView: {
    prayerTrackingBadge: string;
    loggedCountOf5: (n: number) => string;
    logPrayerAria: (name: string) => string;
    loggedPrayerAria: (name: string) => string;
    stopAdhanAria: string;
    previewAdhanAria: string;
    adhanPreviewTitle: (name: string) => string;
    nextPrayerAt: (time: string, loc: string) => string;
    prayerInMinutes: (name: string, mins: number) => string;
    timeForPrayer: (name: string) => string;
    dhuhrLabel: string;
    jumuah: string;
    dhuhrOrJumuah: string;
  };
  tracker: {
    title: string;
    logAll: string;
    onTime: string;
    jamaah: string;
    qada: string;
    streak: string;
    days7: string;
    days30: string;
    last14Days: string;
    breakdown30: string;
  };
  qibla: {
    title: string;
    aligned: string;
    turnRight: (deg: number) => string;
    turnLeft: (deg: number) => string;
    liveCompass: string;
    liveAccuracy: (deg: number) => string;
    tapToActivateCompass: string;
    calibrateHint: string;
    deniedHint: string;
    noSensorHint: string;
    km: string;
    mi: string;
  };
  calendar: {
    calendarTab: string;
    timetableTab: string;
    hijriOffset: string;
    openDial: string;
    logBtn: (n: number) => string;
    jumpConvert: string;
    gregorianBtn: string;
    hijriBtn: string;
    upcomingObservances: string;
    filterAll: string;
    filterEid: string;
    filterFasting: string;
    filterSacred: string;
    exportCsv: string;
    colGregorian: string;
    colHijri: string;
    pickGregorianAria: string;
    hijriDayAria: string;
    hijriMonthAria: string;
    hijriYearAria: string;
    ahSuffix: string;
  };
  settings: {
    title: string;
    generalSection: string;
    calculationSection: string;
    advancedSection: string;
    adhanSoundSection: string;
    prayerAlertsSection: string;
    notificationsLabel: string;
    displayAndCalc: string;
    theme: string;
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    clock: string;
    clock12h: string;
    clock24h: string;
    calcMethod: string;
    asrMadhab: string;
    madhabStandard: string;
    madhabHanafi: string;
    fridayJumuah: string;
    matchDhuhr: string;
    custom: string;
    masjidTime: string;
    highLatRule: string;
    manualOffsets: string;
    allZeroOffsets: string;
    adjustedOffsets: (count: number) => string;
    adhanAndAlerts: string;
    adhanVolumeAria: string;
    reminder: string;
    onTimeReminder: string;
    minutesShort: (m: number) => string;
    customAudio: string;
    upload: string;
    modeAdhan: string;
    modeChime: string;
    modeSilent: string;
  };
  locationModal: {
    title: string;
    closeAria: string;
    detectGps: string;
    lockingGps: string;
    refiningGps: (acc: number) => string;
    resolvingCity: string;
    geoUnsupported: string;
    geoDenied: string;
    geoFailed: string;
    searchAnyCity: string;
    exactCoordinates: string;
    searchPlaceholder: string;
    searchingWorldwide: string;
    worldwideMatches: string;
    noMatchTitle: string;
    noMatchDesc: string;
    locationLabel: string;
    locationPlaceholder: string;
    latitudeLabel: string;
    longitudeLabel: string;
    latError: string;
    lngError: string;
    saveCoordinates: string;
    gpsLocationFallback: string;
    gpsCoordsFallback: string;
    customLocationFallback: string;
    gpsLockedTitle: string;
    gpsRefiningSamples: (acc: number, count: number) => string;
    gpsQualityHigh: string;
    gpsQualityGood: string;
    gpsQualityApprox: string;
    applyGps: string;
    refineGps: string;
    fillFromGps: string;
    elevationLabel: (meters: number) => string;
    nearbyBiasHint: string;
    coarseWarning: string;
  };
  pwa: {
    installTitle: string;
    installNow: string;
    howToInstall: string;
    guideTitleAndroid: string;
    guideTitleIOS: string;
    androidStep1: string;
    androidStep2: string;
    iosStep1: string;
    iosStep2: string;
    gotIt: string;
    closeGuide: string;
    offlineNotice: string;
  };
}

const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    appName: 'Nidhaa',
    skipToContent: 'Skip to main content',
    nav: {
      prayer: 'Prayer Times',
      prayerMobile: 'Prayers',
      tracker: 'Tracker',
      trackerMobile: 'Tracker',
      qibla: 'Qibla',
      qiblaMobile: 'Qibla',
      calendar: 'Calendar',
      calendarMobile: 'Calendar',
      settings: 'Settings',
      settingsMobile: 'Settings',
    },
    common: {
      today: 'Today',
      tomorrow: 'Tomorrow',
      next: 'Next',
      previousDay: 'Previous day',
      nextDay: 'Next day',
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      returnToToday: 'Return to today',
      viewingToday: 'Viewing today',
      backToCountdown: 'Back to countdown',
      backToOverview: 'Back to overview',
      stopAdhan: 'Stop Adhan',
      stopAudio: 'Stop Audio',
      testAdhan: 'Test Adhan',
      adhan: 'Adhan',
      play: 'Play',
      stop: 'Stop',
      clear: 'Clear',
      reset: 'Reset',
      enable: 'Enable',
      all: 'All',
      active: 'Active',
      shown: 'Shown',
      hidden: 'Hidden',
      language: 'Language',
      changeLanguage: 'Change language',
      changeLocation: 'Change location',
      dismissBanner: 'Dismiss Adhan banner',
      logged: 'Logged',
      daysShort: 'd',
    },
    prayerView: {
      prayerTrackingBadge: 'Prayer Tracking',
      loggedCountOf5: (n) => `${n}/5 logged`,
      logPrayerAria: (name) => `Log ${name} prayer`,
      loggedPrayerAria: (name) => `${name} logged. Tap to clear.`,
      stopAdhanAria: 'Stop Adhan audio',
      previewAdhanAria: 'Preview Adhan audio',
      adhanPreviewTitle: (name) => `Adhan Preview · ${name}`,
      nextPrayerAt: (time, loc) => `Next prayer at ${time} · ${loc}`,
      prayerInMinutes: (name, mins) => `${name} in ${mins} minutes`,
      timeForPrayer: (name) => `Time for ${name} Prayer`,
      dhuhrLabel: 'Dhuhr',
      jumuah: "Jumu'ah",
      dhuhrOrJumuah: "Dhuhr / Jumu'ah",
    },
    tracker: {
      title: 'Prayer Tracker',
      logAll: 'Log All',
      onTime: 'On Time',
      jamaah: "Jama'ah",
      qada: 'Qada',
      streak: 'Streak',
      days7: '7 Days',
      days30: '30 Days',
      last14Days: 'Last 14 Days',
      breakdown30: '30-Day Breakdown',
    },
    qibla: {
      title: 'Qibla',
      aligned: 'Aligned with Qibla',
      turnRight: (deg) => `Turn ${deg}° right`,
      turnLeft: (deg) => `Turn ${deg}° left`,
      liveCompass: 'Live Compass',
      liveAccuracy: (deg) => `±${deg}°`,
      tapToActivateCompass: 'Tap the compass to activate device sensor',
      calibrateHint: 'Move your device in a figure-8 away from magnets to calibrate.',
      deniedHint: 'Compass motion access was denied in browser settings.',
      noSensorHint: 'Device compass sensor not detected on this device.',
      km: 'km',
      mi: 'mi',
    },
    calendar: {
      calendarTab: 'Calendar',
      timetableTab: 'Timetable',
      hijriOffset: 'Hijri Offset',
      openDial: 'Open Dial',
      logBtn: (n) => `Log (${n}/5)`,
      jumpConvert: 'Jump / Convert Date',
      gregorianBtn: 'Gregorian',
      hijriBtn: 'Hijri',
      upcomingObservances: 'Upcoming Observances',
      filterAll: 'All',
      filterEid: 'Eids',
      filterFasting: 'Fasting',
      filterSacred: 'Sacred',
      exportCsv: 'Export CSV',
      colGregorian: 'Gregorian',
      colHijri: 'Hijri / Arabic',
      pickGregorianAria: 'Pick Gregorian date',
      hijriDayAria: 'Hijri day',
      hijriMonthAria: 'Hijri month',
      hijriYearAria: 'Hijri year',
      ahSuffix: 'AH',
    },
    settings: {
      title: 'Settings',
      generalSection: 'General',
      calculationSection: 'Prayer Calculation',
      advancedSection: 'Advanced Adjustments',
      adhanSoundSection: 'Adhan Sound',
      prayerAlertsSection: 'Prayer Alerts',
      notificationsLabel: 'Browser Notifications',
      displayAndCalc: 'Display & Calculation',
      theme: 'Theme',
      themeAuto: 'Auto',
      themeLight: 'Light',
      themeDark: 'Dark',
      clock: 'Clock',
      clock12h: '12h',
      clock24h: '24h',
      calcMethod: 'Calculation Method',
      asrMadhab: 'Asr Madhab',
      madhabStandard: 'Standard',
      madhabHanafi: 'Hanafi',
      fridayJumuah: "Friday Jumu'ah",
      matchDhuhr: 'Match Dhuhr',
      custom: 'Custom',
      masjidTime: 'Masjid Time',
      highLatRule: 'High Latitude Rule',
      manualOffsets: 'Manual Minute Offsets',
      allZeroOffsets: 'All 0m',
      adjustedOffsets: (c) => `${c} adjusted`,
      adhanAndAlerts: 'Adhan & Alerts',
      adhanVolumeAria: 'Adhan volume',
      reminder: 'Reminder',
      onTimeReminder: 'On time',
      minutesShort: (m) => `${m}m`,
      customAudio: 'Custom Audio',
      upload: 'Upload',
      modeAdhan: 'Adhan',
      modeChime: 'Chime',
      modeSilent: 'Silent',
    },
    locationModal: {
      title: 'Location & GPS',
      closeAria: 'Close location picker',
      detectGps: 'Detect Exact GPS Location',
      lockingGps: 'Locking onto high-accuracy GPS signal…',
      refiningGps: (acc) => `Refining GPS position (±${acc}m)…`,
      resolvingCity: 'Resolving exact city name…',
      geoUnsupported: 'Geolocation is not supported by this browser.',
      geoDenied: 'Location permission was declined. Enable location access in browser settings, search any city below, or enter coordinates.',
      geoFailed: 'Unable to acquire a GPS lock right now. Search any town or city below or enter exact coordinates.',
      searchAnyCity: 'Search Any City',
      exactCoordinates: 'Exact Coordinates',
      searchPlaceholder: 'Search city, neighborhood, postcode, or lat, lng…',
      searchingWorldwide: 'Searching exact locations worldwide…',
      worldwideMatches: 'Exact Location Matches',
      noMatchTitle: 'No matching location found',
      noMatchDesc: 'Try another spelling, use Exact GPS, or enter latitude & longitude directly.',
      locationLabel: 'Location Label',
      locationPlaceholder: 'e.g., Home Masjid',
      latitudeLabel: 'Latitude (-90 to 90)',
      longitudeLabel: 'Longitude (-180 to 180)',
      latError: 'Latitude must be a number between -90 and 90.',
      lngError: 'Longitude must be a number between -180 and 180.',
      saveCoordinates: 'Save Exact Coordinates',
      gpsLocationFallback: 'GPS Location',
      gpsCoordsFallback: 'GPS Coordinates',
      customLocationFallback: 'Custom Location',
      gpsLockedTitle: 'Device GPS Fix',
      gpsRefiningSamples: (acc, count) => `Refining GPS (±${acc}m · ${count} ${count === 1 ? 'sample' : 'samples'})…`,
      gpsQualityHigh: 'High precision',
      gpsQualityGood: 'Good lock',
      gpsQualityApprox: 'Approximate',
      applyGps: 'Use Exact GPS',
      refineGps: 'Refine',
      fillFromGps: 'Fill from Live GPS',
      elevationLabel: (m) => `${m}m elev.`,
      nearbyBiasHint: 'Prioritized near your GPS',
      coarseWarning: 'Coarse signal detected. Move near an open window or tap Refine for tighter GPS.',
    },
    pwa: {
      installTitle: 'Install on Android',
      installNow: 'Install App',
      howToInstall: 'Install',
      guideTitleAndroid: 'Install Nidhaa on Android',
      guideTitleIOS: 'Install Nidhaa on iPhone',
      androidStep1: 'Open the browser menu (⋮) in Chrome on your Android phone.',
      androidStep2: 'Tap “Install app” or “Add to Home screen” to launch Nidhaa full-screen and offline.',
      iosStep1: 'Tap the Share button in the Safari toolbar.',
      iosStep2: 'Scroll down and tap “Add to Home Screen”.',
      gotIt: 'Done',
      closeGuide: 'Close install guide',
      offlineNotice: 'Offline — prayer times work locally',
    },
  },
  bn: {
    appName: 'নিদা',
    skipToContent: 'মূল বিষয়বস্তুতে যান',
    nav: {
      prayer: 'নামাজের সময়',
      prayerMobile: 'নামাজ',
      tracker: 'ট্র্যাকার',
      trackerMobile: 'ট্র্যাকার',
      qibla: 'কিবলা',
      qiblaMobile: 'কিবলা',
      calendar: 'ক্যালেন্ডার',
      calendarMobile: 'ক্যালেন্ডার',
      settings: 'সেটিংস',
      settingsMobile: 'সেটিংস',
    },
    common: {
      today: 'আজ',
      tomorrow: 'আগামীকাল',
      next: 'পরবর্তী',
      previousDay: 'পূর্ববর্তী দিন',
      nextDay: 'পরবর্তী দিন',
      previousMonth: 'পূর্ববর্তী মাস',
      nextMonth: 'পরবর্তী মাস',
      returnToToday: 'আজে ফিরে যান',
      viewingToday: 'আজকের তারিখ দেখছেন',
      backToCountdown: 'কাউন্টডাউনে ফিরুন',
      backToOverview: 'সংক্ষিপ্তসারে ফিরুন',
      stopAdhan: 'আযান থামান',
      stopAudio: 'অডিও থামান',
      testAdhan: 'আযান শুনুন',
      adhan: 'আযান',
      play: 'চালান',
      stop: 'থামান',
      clear: 'মুছুন',
      reset: 'রিসেট',
      enable: 'চালু করুন',
      all: 'সব',
      active: 'সক্রিয়',
      shown: 'দৃশ্যমান',
      hidden: 'লুকানো',
      language: 'ভাষা',
      changeLanguage: 'ভাষা পরিবর্তন করুন',
      changeLocation: 'অবস্থান পরিবর্তন করুন',
      dismissBanner: 'আযান ব্যানার বন্ধ করুন',
      logged: 'আদায় হয়েছে',
      daysShort: 'দিন',
    },
    prayerView: {
      prayerTrackingBadge: 'নামাজ ট্র্যাকিং',
      loggedCountOf5: (n) => `${toBn(n)}/৫ ওয়াক্ত আদায়`,
      logPrayerAria: (name) => `${name} নামাজ নথিভুক্ত করুন`,
      loggedPrayerAria: (name) => `${name} নথিভুক্ত হয়েছে। মুছতে ট্যাপ করুন।`,
      stopAdhanAria: 'আযান অডিও থামান',
      previewAdhanAria: 'আযান অডিও শুনুন',
      adhanPreviewTitle: (name) => `আযান প্রিভিউ · ${name}`,
      nextPrayerAt: (time, loc) => `পরবর্তী ওয়াক্ত ${time} · ${loc}`,
      prayerInMinutes: (name, mins) => `${name} শুরু হতে ${toBn(mins)} মিনিট বাকি`,
      timeForPrayer: (name) => `${name} নামাজের সময় হয়েছে`,
      dhuhrLabel: 'যোহর',
      jumuah: 'জুমুআ',
      dhuhrOrJumuah: 'যোহর / জুমুআ',
    },
    tracker: {
      title: 'নামাজ ট্র্যাকার',
      logAll: 'সব আদায়',
      onTime: 'সময়ে',
      jamaah: 'জামাতে',
      qada: 'কাজা',
      streak: 'ধারাবাহিকতা',
      days7: '৭ দিন',
      days30: '৩০ দিন',
      last14Days: 'গত ১৪ দিন',
      breakdown30: '৩০ দিনের পরিসংখ্যান',
    },
    qibla: {
      title: 'কিবলা',
      aligned: 'কিবলার দিকে সঠিকভাবে আছেন',
      turnRight: (deg) => `ডানে ${toBn(deg)}° ঘুরুন`,
      turnLeft: (deg) => `বামে ${toBn(deg)}° ঘুরুন`,
      liveCompass: 'লাইভ কম্পাস',
      liveAccuracy: (deg) => `±${toBn(deg)}°`,
      tapToActivateCompass: 'ডিভাইস কম্পাস চালু করতে ডায়ালে ট্যাপ করুন',
      calibrateHint: 'ক্যালিব্রেট করতে চুম্বক থেকে দূরে ফোনটি ৮-আকৃতিতে ঘোরান।',
      deniedHint: 'ব্রাউজার সেটিংসে কম্পাস অনুমতি প্রত্যাখ্যাত হয়েছে।',
      noSensorHint: 'এই ডিভাইসে কম্পাস সেন্সর পাওয়া যায়নি।',
      km: 'কিমি',
      mi: 'মাইল',
    },
    calendar: {
      calendarTab: 'ক্যালেন্ডার',
      timetableTab: 'সময়সূচী',
      hijriOffset: 'হিজরি সমন্বয়',
      openDial: 'ডায়াল দেখুন',
      logBtn: (n) => `হিসাব (${toBn(n)}/৫)`,
      jumpConvert: 'তারিখ রূপান্তর',
      gregorianBtn: 'ইংরেজি',
      hijriBtn: 'হিজরি',
      upcomingObservances: 'আসন্ন ইসলামিক দিবস',
      filterAll: 'সব',
      filterEid: 'ঈদ',
      filterFasting: 'রোজা',
      filterSacred: 'পবিত্র দিন',
      exportCsv: 'CSV ডাউনলোড',
      colGregorian: 'ইংরেজি তারিখ',
      colHijri: 'হিজরি / আরবি',
      pickGregorianAria: 'ইংরেজি তারিখ নির্বাচন করুন',
      hijriDayAria: 'হিজরি দিন',
      hijriMonthAria: 'হিজরি মাস',
      hijriYearAria: 'হিজরি বছর',
      ahSuffix: 'হিজরি',
    },
    settings: {
      title: 'সেটিংস',
      generalSection: 'সাধারণ',
      calculationSection: 'নামাজের হিসাব',
      advancedSection: 'উন্নত সমন্বয়',
      adhanSoundSection: 'আযানের ধ্বনি',
      prayerAlertsSection: 'নামাজের অ্যালার্ট',
      notificationsLabel: 'নোটিফিকেশন',
      displayAndCalc: 'প্রদর্শন ও গণনা',
      theme: 'থিম',
      themeAuto: 'স্বয়ংক্রিয়',
      themeLight: 'হালকা',
      themeDark: 'গাঢ়',
      clock: 'ঘড়ি',
      clock12h: '১২ ঘণ্টা',
      clock24h: '২৪ ঘণ্টা',
      calcMethod: 'হিসাব পদ্ধতি',
      asrMadhab: 'আসর মাজহাব',
      madhabStandard: 'সাধারণ',
      madhabHanafi: 'হানাফি',
      fridayJumuah: 'শুক্রবার জুমুআ',
      matchDhuhr: 'যোহর অনুযায়ী',
      custom: 'কাস্টম',
      masjidTime: 'মসজিদের সময়',
      highLatRule: 'উচ্চ অক্ষাংশ নিয়ম',
      manualOffsets: 'মিনিট সমন্বয়',
      allZeroOffsets: 'সব ০ মি.',
      adjustedOffsets: (c) => `${toBn(c)}টি সমন্বিত`,
      adhanAndAlerts: 'আযান ও অ্যালার্ট',
      adhanVolumeAria: 'আযানের ভলিউম',
      reminder: 'রিমাইন্ডার',
      onTimeReminder: 'সঠিক সময়ে',
      minutesShort: (m) => `${toBn(m)}মি.`,
      customAudio: 'নিজস্ব অডিও',
      upload: 'আপলোড',
      modeAdhan: 'আযান',
      modeChime: 'ঘণ্টা',
      modeSilent: 'নীরব',
    },
    locationModal: {
      title: 'অবস্থান ও জিপিএস',
      closeAria: 'অবস্থান নির্বাচন বন্ধ করুন',
      detectGps: 'সঠিক জিপিএস অবস্থান নির্ণয় করুন',
      lockingGps: 'সঠিক জিপিএস সিগন্যাল খোঁজা হচ্ছে…',
      refiningGps: (acc) => `জিপিএস অবস্থান সূক্ষ্ম করা হচ্ছে (±${toBn(acc)}মি.)…`,
      resolvingCity: 'শহরের নাম নির্ণয় করা হচ্ছে…',
      geoUnsupported: 'এই ব্রাউজারে জিপিএস সমর্থিত নয়।',
      geoDenied: 'অবস্থানের অনুমতি প্রত্যাখ্যাত হয়েছে। ব্রাউজার সেটিংস থেকে অনুমতি দিন বা নিচে শহর খুঁজুন।',
      geoFailed: 'জিপিএস সংযোগ পাওয়া যাচ্ছে না। নিচে শহর খুঁজুন বা স্থানাঙ্ক লিখুন।',
      searchAnyCity: 'শহর খুঁজুন',
      exactCoordinates: 'সঠিক স্থানাঙ্ক',
      searchPlaceholder: 'শহর, এলাকা, পোস্টকোড বা স্থানাঙ্ক খুঁজুন…',
      searchingWorldwide: 'বিশ্বজুড়ে সঠিক অবস্থান খোঁজা হচ্ছে…',
      worldwideMatches: 'সঠিক অবস্থান ফলাফল',
      noMatchTitle: 'কোনো অবস্থান পাওয়া যায়নি',
      noMatchDesc: 'অন্য বানান চেষ্টা করুন, জিপিএস ব্যবহার করুন বা স্থানাঙ্ক লিখুন।',
      locationLabel: 'অবস্থানের নাম',
      locationPlaceholder: 'যেমন: আমার মসজিদ',
      latitudeLabel: 'অক্ষাংশ (-৯০ থেকে ৯০)',
      longitudeLabel: 'দ্রাঘিমাংশ (-১৮০ থেকে ১৮০)',
      latError: 'অক্ষাংশ -৯০ থেকে ৯০ এর মধ্যে হতে হবে।',
      lngError: 'দ্রাঘিমাংশ -১৮০ থেকে ১৮০ এর মধ্যে হতে হবে।',
      saveCoordinates: 'স্থানাঙ্ক সংরক্ষণ করুন',
      gpsLocationFallback: 'জিপিএস অবস্থান',
      gpsCoordsFallback: 'জিপিএস স্থানাঙ্ক',
      customLocationFallback: 'কাস্টম অবস্থান',
      gpsLockedTitle: 'ডিভাইস জিপিএস অবস্থান',
      gpsRefiningSamples: (acc, count) => `জিপিএস সূক্ষ্ম করা হচ্ছে (±${toBn(acc)}মি. · ${toBn(count)} নমুনা)…`,
      gpsQualityHigh: 'উচ্চ নির্ভুলতা',
      gpsQualityGood: 'ভালো সিগন্যাল',
      gpsQualityApprox: 'আনুমানিক',
      applyGps: 'সঠিক জিপিএস ব্যবহার করুন',
      refineGps: 'পুনরায় নির্ণয়',
      fillFromGps: 'লাইভ জিপিএস থেকে পূরণ করুন',
      elevationLabel: (m) => `উচ্চতা ${toBn(m)}মি.`,
      nearbyBiasHint: 'আপনার জিপিএস-এর কাছাকাছি',
      coarseWarning: 'সিগন্যাল কিছুটা দুর্বল। আরও সঠিক জিপিএস-এর জন্য জানালার কাছে যান বা পুনরায় নির্ণয় করুন।',
    },
    pwa: {
      installTitle: 'অ্যান্ড্রয়েড অ্যাপ ইনস্টল',
      installNow: 'ইনস্টল করুন',
      howToInstall: 'ইনস্টল',
      guideTitleAndroid: 'অ্যান্ড্রয়েডে নিদা ইনস্টল করুন',
      guideTitleIOS: 'আইফোনে নিদা ইনস্টল করুন',
      androidStep1: 'আপনার অ্যান্ড্রয়েড ফোনে Chrome ব্রাউজারের মেনু (⋮) খুলুন।',
      androidStep2: 'অফলাইনে ও পূর্ণ-স্ক্রিনে ব্যবহার করতে “Install app” বা “Add to Home screen” চাপুন।',
      iosStep1: 'Safari টুলবারে Share বাটনে ট্যাপ করুন।',
      iosStep2: 'নিচে স্ক্রল করে “Add to Home Screen” নির্বাচন করুন।',
      gotIt: 'ঠিক আছে',
      closeGuide: 'ইনস্টল গাইড বন্ধ করুন',
      offlineNotice: 'অফলাইন — নামাজের সময় স্থানীয়ভাবে কাজ করছে',
    },
  },
  ar: {
    appName: 'نداء',
    skipToContent: 'تخطي إلى المحتوى الرئيسي',
    nav: {
      prayer: 'أوقات الصلاة',
      prayerMobile: 'الصلاة',
      tracker: 'المتابعة',
      trackerMobile: 'المتابعة',
      qibla: 'القبلة',
      qiblaMobile: 'القبلة',
      calendar: 'التقويم',
      calendarMobile: 'التقويم',
      settings: 'الإعدادات',
      settingsMobile: 'الإعدادات',
    },
    common: {
      today: 'اليوم',
      tomorrow: 'غداً',
      next: 'القادم',
      previousDay: 'اليوم السابق',
      nextDay: 'اليوم التالي',
      previousMonth: 'الشهر السابق',
      nextMonth: 'الشهر التالي',
      returnToToday: 'العودة لليوم',
      viewingToday: 'عرض اليوم',
      backToCountdown: 'العودة للعدّاد',
      backToOverview: 'العودة للملخص',
      stopAdhan: 'إيقاف الأذان',
      stopAudio: 'إيقاف الصوت',
      testAdhan: 'تجربة الأذان',
      adhan: 'الأذان',
      play: 'تشغيل',
      stop: 'إيقاف',
      clear: 'مسح',
      reset: 'إعادة ضبط',
      enable: 'تفعيل',
      all: 'الكل',
      active: 'نشط',
      shown: 'ظاهر',
      hidden: 'مخفي',
      language: 'اللغة',
      changeLanguage: 'تغيير اللغة',
      changeLocation: 'تغيير الموقع',
      dismissBanner: 'إغلاق إشعار الأذان',
      logged: 'مسجّلة',
      daysShort: 'يوم',
    },
    prayerView: {
      prayerTrackingBadge: 'متابعة الصلاة',
      loggedCountOf5: (n) => `${toAr(n)}/٥ مسجّلة`,
      logPrayerAria: (name) => `تسجيل صلاة ${name}`,
      loggedPrayerAria: (name) => `تم تسجيل ${name}. اضغط للإلغاء.`,
      stopAdhanAria: 'إيقاف صوت الأذان',
      previewAdhanAria: 'معاينة صوت الأذان',
      adhanPreviewTitle: (name) => `معاينة الأذان · ${name}`,
      nextPrayerAt: (time, loc) => `الصلاة القادمة ${time} · ${loc}`,
      prayerInMinutes: (name, mins) => `متبقي ${toAr(mins)} دقيقة على ${name}`,
      timeForPrayer: (name) => `حان الآن وقت صلاة ${name}`,
      dhuhrLabel: 'الظهر',
      jumuah: 'الجمعة',
      dhuhrOrJumuah: 'الظهر / الجمعة',
    },
    tracker: {
      title: 'متابعة الصلوات',
      logAll: 'تسجيل الكل',
      onTime: 'في وقتها',
      jamaah: 'جماعة',
      qada: 'قضاء',
      streak: 'التتابع',
      days7: '٧ أيام',
      days30: '٣٠ يوماً',
      last14Days: 'آخر ١٤ يوماً',
      breakdown30: 'إحصائيات ٣٠ يوماً',
    },
    qibla: {
      title: 'القبلة',
      aligned: 'أنت باتجاه القبلة',
      turnRight: (deg) => `استدر ${toAr(deg)}° يميناً`,
      turnLeft: (deg) => `استدر ${toAr(deg)}° يساراً`,
      liveCompass: 'البوصلة المباشرة',
      liveAccuracy: (deg) => `±${toAr(deg)}°`,
      tapToActivateCompass: 'اضغط على البوصلة لتفعيل مستشعر الجهاز',
      calibrateHint: 'حرّك الجهاز على شكل رقم ٨ بعيداً عن المغناطيس للمعايرة.',
      deniedHint: 'تم رفض إذن مستشعر البوصلة من إعدادات المتصفح.',
      noSensorHint: 'لا يوجد مستشعر بوصلة في هذا الجهاز.',
      km: 'كم',
      mi: 'ميل',
    },
    calendar: {
      calendarTab: 'التقويم',
      timetableTab: 'الجدول الشهري',
      hijriOffset: 'تعديل التاريخ الهجري',
      openDial: 'عرض الساعة',
      logBtn: (n) => `تسجيل (${toAr(n)}/٥)`,
      jumpConvert: 'تحويل التاريخ',
      gregorianBtn: 'ميلادي',
      hijriBtn: 'هجري',
      upcomingObservances: 'المناسبات الإسلامية القادمة',
      filterAll: 'الكل',
      filterEid: 'الأعياد',
      filterFasting: 'الصيام',
      filterSacred: 'أيام مباركة',
      exportCsv: 'تصدير CSV',
      colGregorian: 'الميلادي',
      colHijri: 'الهجري',
      pickGregorianAria: 'اختر التاريخ الميلادي',
      hijriDayAria: 'اليوم الهجري',
      hijriMonthAria: 'الشهر الهجري',
      hijriYearAria: 'السنة الهجرية',
      ahSuffix: 'هـ',
    },
    settings: {
      title: 'الإعدادات',
      generalSection: 'عام',
      calculationSection: 'حساب الأوقات',
      advancedSection: 'إعدادات متقدمة',
      adhanSoundSection: 'صوت الأذان',
      prayerAlertsSection: 'تنبيهات الصلاة',
      notificationsLabel: 'إشعارات المتصفح',
      displayAndCalc: 'العرض والحساب',
      theme: 'المظهر',
      themeAuto: 'تلقائي',
      themeLight: 'فاتح',
      themeDark: 'داكن',
      clock: 'الساعة',
      clock12h: '١٢ س',
      clock24h: '٢٤ س',
      calcMethod: 'طريقة الحساب',
      asrMadhab: 'مذهب العصر',
      madhabStandard: 'جمهور',
      madhabHanafi: 'حنفي',
      fridayJumuah: 'صلاة الجمعة',
      matchDhuhr: 'وقت الظهر',
      custom: 'مخصّص',
      masjidTime: 'وقت المسجد',
      highLatRule: 'قاعدة خطوط العرض العليا',
      manualOffsets: 'تعديل الدقائق يدوياً',
      allZeroOffsets: 'الكل ٠ د',
      adjustedOffsets: (c) => `تم تعديل ${toAr(c)}`,
      adhanAndAlerts: 'الأذان والتنبيهات',
      adhanVolumeAria: 'مستوى صوت الأذان',
      reminder: 'التذكير',
      onTimeReminder: 'في الوقت',
      minutesShort: (m) => `${toAr(m)} د`,
      customAudio: 'صوت مخصّص',
      upload: 'رفع ملف',
      modeAdhan: 'أذان',
      modeChime: 'نغمة',
      modeSilent: 'صامت',
    },
    locationModal: {
      title: 'الموقع و GPS',
      closeAria: 'إغلاق نافذة الموقع',
      detectGps: 'تحديد الموقع الدقيق عبر GPS',
      lockingGps: 'جاري التقاط إشارة GPS الدقيقة…',
      refiningGps: (acc) => `تحسين دقة الموقع (±${toAr(acc)}م)…`,
      resolvingCity: 'جاري تحديد اسم المدينة…',
      geoUnsupported: 'تحديد الموقع غير مدعوم في هذا المتصفح.',
      geoDenied: 'تم رفض إذن الموقع. فعّل الإذن من الإعدادات أو ابحث عن مدينتك أدناه.',
      geoFailed: 'تعذّر التقاط إشارة GPS الآن. ابحث عن مدينتك أو أدخل الإحداثيات.',
      searchAnyCity: 'البحث عن مدينة',
      exactCoordinates: 'إحداثيات دقيقة',
      searchPlaceholder: 'ابحث عن مدينة أو حي أو رمز بريدي أو إحداثيات…',
      searchingWorldwide: 'جاري البحث عن المواقع الدقيقة…',
      worldwideMatches: 'نتائج المواقع الدقيقة',
      noMatchTitle: 'لم يتم العثور على موقع مطابق',
      noMatchDesc: 'جرّب كتابة مختلفة أو استخدم GPS أو أدخل خط الطول والعرض.',
      locationLabel: 'اسم الموقع',
      locationPlaceholder: 'مثال: المسجد القريب',
      latitudeLabel: 'خط العرض (-٩٠ إلى ٩٠)',
      longitudeLabel: 'خط الطول (-١٨٠ إلى ١٨٠)',
      latError: 'خط العرض يجب أن يكون بين -٩٠ و ٩٠.',
      lngError: 'خط الطول يجب أن يكون بين -١٨٠ و ١٨٠.',
      saveCoordinates: 'حفظ الإحداثيات الدقيقة',
      gpsLocationFallback: 'موقع GPS',
      gpsCoordsFallback: 'إحداثيات GPS',
      customLocationFallback: 'موقع مخصّص',
      gpsLockedTitle: 'إحداثيات GPS للجهاز',
      gpsRefiningSamples: (acc, count) => `تحسين دقة GPS (±${toAr(acc)}م · ${toAr(count)} قراءات)…`,
      gpsQualityHigh: 'دقة عالية',
      gpsQualityGood: 'إشارة جيدة',
      gpsQualityApprox: 'تقريبي',
      applyGps: 'اعتماد موقع GPS الدقيق',
      refineGps: 'تحسين الدقة',
      fillFromGps: 'تعبئة من GPS المباشر',
      elevationLabel: (m) => `ارتفاع ${toAr(m)}م`,
      nearbyBiasHint: 'مرتّبة قرب موقعك',
      coarseWarning: 'الإشارة تقريبية. انتقل قرب نافذة مفتوحة أو اضغط تحسين الدقة للحصول على إحداثيات أدق.',
    },
    pwa: {
      installTitle: 'تثبيت تطبيق أندرويد',
      installNow: 'تثبيت التطبيق',
      howToInstall: 'تثبيت',
      guideTitleAndroid: 'تثبيت نداء على أندرويد',
      guideTitleIOS: 'تثبيت نداء على آيفون',
      androidStep1: 'افتح قائمة المتصفح (⋮) في متصفح Chrome على هاتف أندرويد.',
      androidStep2: 'اضغط على «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية» للعمل بدون إنترنت.',
      iosStep1: 'اضغط على زر المشاركة في شريط Safari.',
      iosStep2: 'مرّر للأسفل واضغط على «إضافة إلى الصفحة الرئيسية».',
      gotIt: 'حسناً',
      closeGuide: 'إغلاق دليل التثبيت',
      offlineNotice: 'دون اتصال — أوقات الصلاة تعمل محلياً',
    },
  },
};

const PRAYER_NAMES: Record<LanguageCode, Record<PrayerKey | 'jumuah', string>> = {
  en: {
    fajr: 'Fajr',
    sunrise: 'Sunrise',
    dhuhr: 'Dhuhr',
    jumuah: "Jumu'ah",
    asr: 'Asr',
    maghrib: 'Maghrib',
    isha: 'Isha',
  },
  bn: {
    fajr: 'ফজর',
    sunrise: 'সূর্যোদয়',
    dhuhr: 'যোহর',
    jumuah: 'জুমুআ',
    asr: 'আসর',
    maghrib: 'মাগরিব',
    isha: 'এশা',
  },
  ar: {
    fajr: 'الفجر',
    sunrise: 'الشروق',
    dhuhr: 'الظهر',
    jumuah: 'الجمعة',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
  },
};

const PRAYER_DESCRIPTIONS: Record<LanguageCode, Record<PrayerKey | 'jumuah', string>> = {
  en: {
    fajr: 'Dawn prayer before sunrise',
    sunrise: 'End of Fajr window (Shuruq)',
    dhuhr: 'Midday prayer after solar zenith',
    jumuah: 'Friday congregational prayer',
    asr: 'Late afternoon prayer',
    maghrib: 'Sunset prayer at dusk',
    isha: 'Night prayer after twilight',
  },
  bn: {
    fajr: 'সূর্যোদয়ের পূর্বে ফজরের নামাজ',
    sunrise: 'ফজরের ওয়াক্ত সমাপ্তি (ইশরাক)',
    dhuhr: 'মধ্যাহ্নের নামাজ',
    jumuah: 'শুক্রবারের জুমুআর নামাজ',
    asr: 'বিকেলের নামাজ',
    maghrib: 'সূর্যাস্তের পরের নামাজ',
    isha: 'রাতের নামাজ',
  },
  ar: {
    fajr: 'صلاة الفجر قبل الشروق',
    sunrise: 'نهاية وقت صلاة الفجر',
    dhuhr: 'صلاة الظهر بعد زوال الشمس',
    jumuah: 'صلاة الجمعة المباركة',
    asr: 'صلاة العصر',
    maghrib: 'صلاة المغرب عند الغروب',
    isha: 'صلاة العشاء بعد الشفق',
  },
};

const HIJRI_MONTH_NAMES: Record<LanguageCode, string[]> = {
  en: [
    'Muharram',
    'Safar',
    "Rabi' al-Awwal",
    "Rabi' al-Thani",
    'Jumada al-Ula',
    'Jumada al-Thani',
    'Rajab',
    "Sha'ban",
    'Ramadan',
    'Shawwal',
    "Dhu al-Qi'dah",
    'Dhu al-Hijjah',
  ],
  bn: [
    'মুহাররম',
    'সফর',
    'রবিউল আউয়াল',
    'রবিউস সানি',
    'জমাদিউল আউয়াল',
    'জমাদিউস সানি',
    'রজব',
    'শাবান',
    'রমজান',
    'শাওয়াল',
    'জিলকদ',
    'জিলহজ',
  ],
  ar: [
    'محرّم',
    'صفر',
    'ربيع الأول',
    'ربيع الآخر',
    'جمادى الأولى',
    'جمادى الآخرة',
    'رجب',
    'شعبان',
    'رمضان',
    'شوّال',
    'ذو القعدة',
    'ذو الحجة',
  ],
};

const WEEKDAYS_SHORT: Record<LanguageCode, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  bn: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'],
  ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};

const OBSERVANCE_NAMES: Record<LanguageCode, Record<string, string>> = {
  en: {
    'islamic-new-year': 'Islamic New Year',
    tasua: "Day of Tasu'a",
    ashura: 'Day of Ashura',
    mawlid: '12 Rabi’ al-Awwal',
    'isra-miraj': "Isra & Mi'raj",
    'mid-shaban': "Mid-Sha'ban",
    'ramadan-start': 'Start of Ramadan',
    'laylat-al-qadr': 'Laylat al-Qadr (27th Night)',
    'eid-al-fitr': 'Eid al-Fitr',
    'day-of-arafah': 'Day of Arafah',
    'eid-al-adha': 'Eid al-Adha',
    'days-of-tashreeq': 'Days of Tashreeq',
  },
  bn: {
    'islamic-new-year': 'ইসলামিক নববর্ষ',
    tasua: 'তাসুআ (৯ মুহাররম)',
    ashura: 'পবিত্র আশুরা',
    mawlid: '১২ রবিউল আউয়াল',
    'isra-miraj': 'শবে মেরাজ',
    'mid-shaban': 'শবে বরাত',
    'ramadan-start': 'রমজান শুরু',
    'laylat-al-qadr': 'লাইলাতুল কদর (২৭তম রাত)',
    'eid-al-fitr': 'ঈদুল ফিতর',
    'day-of-arafah': 'আরাফার দিন',
    'eid-al-adha': 'ঈদুল আযহা',
    'days-of-tashreeq': 'আইয়ামে তাশরিক',
  },
  ar: {
    'islamic-new-year': 'رأس السنة الهجرية',
    tasua: 'يوم تاسوعاء',
    ashura: 'يوم عاشوراء',
    mawlid: '١٢ ربيع الأول',
    'isra-miraj': 'الإسراء والمعراج',
    'mid-shaban': 'ليلة النصف من شعبان',
    'ramadan-start': 'بداية شهر رمضان',
    'laylat-al-qadr': 'ليلة القدر (٢٧ رمضان)',
    'eid-al-fitr': 'عيد الفطر المبارك',
    'day-of-arafah': 'يوم عرفة',
    'eid-al-adha': 'عيد الأضحى المبارك',
    'days-of-tashreeq': 'أيام التشريق',
  },
};

const ADHAN_NAMES: Record<LanguageCode, Record<Exclude<AdhanStyleId, 'custom'>, string>> = {
  en: {
    'azan-8': 'Makkah Call (Adhan 8)',
    'azan-1': 'Traditional Hijaz (Adhan 1)',
    'azan-2': 'Melodic Bayati (Adhan 2)',
    'azan-3': 'Classic Haram (Adhan 3)',
    'azan-5': 'Madinah Call (Adhan 5)',
    'azan-7': 'Grand Mosque (Adhan 7)',
    'azan-11': 'Fajr Dawn (Adhan 11)',
    'mosque-chime': 'Soft Mosque Chime',
  },
  bn: {
    'azan-8': 'মক্কা আযান (আযান ৮)',
    'azan-1': 'ঐতিহ্যবাহী হিজাজ (আযান ১)',
    'azan-2': 'সুরেলা বায়াতি (আযান ২)',
    'azan-3': 'ক্লাসিক হারাম (আযান ৩)',
    'azan-5': 'মদিনা আযান (আযান ৫)',
    'azan-7': 'গ্র্যান্ড মসজিদ (আযান ৭)',
    'azan-11': 'ফজরের আযান (আযান ১১)',
    'mosque-chime': 'মৃদু মসজিদ ঘণ্টা',
  },
  ar: {
    'azan-8': 'أذان مكة (أذان ٨)',
    'azan-1': 'أذان حجازي تقليدي (أذان ١)',
    'azan-2': 'أذان بياتي شجي (أذان ٢)',
    'azan-3': 'أذان الحرم الكلاسيكي (أذان ٣)',
    'azan-5': 'أذان المدينة (أذان ٥)',
    'azan-7': 'أذان المسجد الجامع (أذان ٧)',
    'azan-11': 'أذان الفجر (أذان ١١)',
    'mosque-chime': 'نغمة مسجد هادئة',
  },
};

const CALC_METHOD_NAMES: Record<LanguageCode, Record<CalcMethodId, string>> = {
  en: {
    MuslimWorldLeague: 'Muslim World League',
    NorthAmerica: 'ISNA (North America)',
    UmmAlQura: 'Umm Al-Qura University',
    Egyptian: 'Egyptian General Authority',
    Karachi: 'University of Islamic Sciences',
    MoonsightingCommittee: 'Moonsighting Committee',
    Dubai: 'Dubai (IACAD)',
    Singapore: 'MUIS Singapore',
    Turkey: 'Diyanet (Turkey)',
    Kuwait: 'Kuwait',
    Qatar: 'Qatar',
    Tehran: 'Institute of Geophysics',
  },
  bn: {
    MuslimWorldLeague: 'মুসলিম ওয়ার্ল্ড লিগ',
    NorthAmerica: 'ইসনা (উত্তর আমেরিকা)',
    UmmAlQura: 'উম্মুল কুরা বিশ্ববিদ্যালয়',
    Egyptian: 'মিশরীয় সাধারণ কর্তৃপক্ষ',
    Karachi: 'ইসলামিক সায়েন্সেস বিশ্ববিদ্যালয় (করাচি)',
    MoonsightingCommittee: 'মুনসাইটিং কমিটি',
    Dubai: 'দুবাই (IACAD)',
    Singapore: 'মুইস সিঙ্গাপুর',
    Turkey: 'দিয়ানাত (তুরস্ক)',
    Kuwait: 'কুয়েত',
    Qatar: 'কাতার',
    Tehran: 'তেহরান জিওফিজিক্স ইনস্টিটিউট',
  },
  ar: {
    MuslimWorldLeague: 'رابطة العالم الإسلامي',
    NorthAmerica: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    UmmAlQura: 'جامعة أم القرى',
    Egyptian: 'الهيئة المصرية العامة للمساحة',
    Karachi: 'جامعة العلوم الإسلامية بكراتشي',
    MoonsightingCommittee: 'لجنة رؤية الهلال',
    Dubai: 'دائرة الشؤون الإسلامية بدبي',
    Singapore: 'المجلس الإسلامي بسنغافورة',
    Turkey: 'رئاسة الشؤون الدينية التركية',
    Kuwait: 'الكويت',
    Qatar: 'قطر',
    Tehran: 'معهد الجيوفيزياء بطهران',
  },
};

const HIGH_LAT_NAMES: Record<LanguageCode, Record<HighLatId, string>> = {
  en: {
    middleOfTheNight: 'Middle of the Night',
    seventhOfTheNight: 'Seventh of the Night',
    twilightAngle: 'Twilight Angle',
  },
  bn: {
    middleOfTheNight: 'মধ্যরাত পদ্ধতি',
    seventhOfTheNight: 'রাতের সপ্তমাংশ',
    twilightAngle: 'গোধূলি কোণ',
  },
  ar: {
    middleOfTheNight: 'منتصف الليل',
    seventhOfTheNight: 'سبع الليل',
    twilightAngle: 'زاوية الشفق',
  },
};

const DAY_PHASE_NAMES: Record<LanguageCode, Record<'dawn' | 'day' | 'dusk' | 'night', string>> = {
  en: { dawn: 'Dawn', day: 'Daylight', dusk: 'Dusk', night: 'Night' },
  bn: { dawn: 'ভোর', day: 'দিন', dusk: 'সন্ধ্যা', night: 'রাত' },
  ar: { dawn: 'الفجر', day: 'النهار', dusk: 'المساء', night: 'الليل' },
};

const CARDINAL_16: Record<LanguageCode, string[]> = {
  en: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'],
  bn: ['উ', 'উউপূ', 'উপূ', 'পূউপূ', 'পূ', 'পূদপূ', 'দপূ', 'দদপূ', 'দ', 'দদপ', 'দপ', 'পদপ', 'প', 'পউপ', 'উপ', 'উউপ'],
  ar: ['ش', 'ش ش ق', 'ش ق', 'ق ش ق', 'ق', 'ق ج ق', 'ج ق', 'ج ج ق', 'ج', 'ج ج غ', 'ج غ', 'غ ج غ', 'غ', 'غ ش غ', 'ش غ', 'ش ش غ'],
};

const CARDINAL_4: Record<LanguageCode, { N: string; E: string; S: string; W: string }> = {
  en: { N: 'N', E: 'E', S: 'S', W: 'W' },
  bn: { N: 'উ', E: 'পূ', S: 'দ', W: 'প' },
  ar: { N: 'ش', E: 'ق', S: 'ج', W: 'غ' },
};

interface LanguageContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  isRtl: boolean;
  locale: string;
  t: Translations;
  formatDigits: (value: string | number) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatTime: (date: Date, timeFormat: '12h' | '24h', compact?: boolean) => string;
  formatDate: (date: Date, options?: Intl.DateTimeFormatOptions) => string;
  prayerName: (key: PrayerKey, isFriday?: boolean) => string;
  prayerDesc: (key: PrayerKey, isFriday?: boolean) => string;
  hijriMonthName: (month1To12: number) => string;
  weekdayShort: (day0To6: number) => string;
  observanceName: (id: string, fallback: string) => string;
  adhanName: (id: Exclude<AdhanStyleId, 'custom'>) => string;
  calcMethodName: (id: CalcMethodId) => string;
  highLatName: (id: HighLatId) => string;
  dayPhaseLabel: (phase: 'dawn' | 'day' | 'dusk' | 'night') => string;
  skyConditionLabel: (cover: SkyCover, phase: 'dawn' | 'day' | 'dusk' | 'night') => string;
  cardinal16: (deg: number) => string;
  cardinal4: { N: string; E: string; S: string; W: string };
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadInitialLang(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'bn' || saved === 'ar') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(loadInitialLang);

  const setLang = (code: LanguageCode) => {
    setLangState(code);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, code);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo<LanguageContextValue>(() => {
    const t = TRANSLATIONS[lang];
    const isRtl = lang === 'ar';
    const locale = LOCALE_MAP[lang];

    const formatDigits = (val: string | number): string => localizeDigits(val, lang);

    const formatNumber = (val: number, options?: Intl.NumberFormatOptions): string =>
      localizeDigits(val.toLocaleString(locale, options), lang);

    const formatTime = (
      date: Date,
      timeFormat: '12h' | '24h',
      compact = false
    ): string => {
      const hours24 = date.getHours();
      const minutes = String(date.getMinutes()).padStart(2, '0');
      if (timeFormat === '24h') {
        const hh = String(hours24).padStart(2, '0');
        return localizeDigits(`${hh}:${minutes}`, lang);
      }
      const isPm = hours24 >= 12;
      const hours12 = hours24 % 12 || 12;
      const base = `${hours12}:${minutes}`;
      if (compact) {
        return localizeDigits(base, lang);
      }
      const meridiem =
        lang === 'ar' ? (isPm ? 'م' : 'ص') : isPm ? 'PM' : 'AM';
      return `${localizeDigits(base, lang)} ${meridiem}`;
    };

    const formatDate = (date: Date, options?: Intl.DateTimeFormatOptions): string =>
      localizeDigits(date.toLocaleDateString(locale, options), lang);

    const skyConditionLabel = (
      cover: SkyCover,
      phase: 'dawn' | 'day' | 'dusk' | 'night'
    ): string => {
      if (lang === 'bn') {
        if (cover === 'rain') return phase === 'night' ? 'বৃষ্টিময় রাত' : 'বৃষ্টি';
        if (cover === 'cloudy') return phase === 'night' ? 'মেঘলা রাত' : 'মেঘলা আকাশ';
        if (cover === 'partly-cloudy') return 'আংশিক মেঘলা';
        if (cover === 'unknown') {
          if (phase === 'night') return 'রাতের আকাশ';
          if (phase === 'dawn') return 'ভোরের আকাশ';
          if (phase === 'dusk') return 'সন্ধ্যার আকাশ';
          return 'দিনের আলো';
        }
        if (phase === 'night') return 'পরিষ্কার রাত';
        if (phase === 'dawn') return 'পরিষ্কার ভোর';
        if (phase === 'dusk') return 'পরিষ্কার সন্ধ্যা';
        return 'পরিষ্কার আকাশ';
      }
      if (lang === 'ar') {
        if (cover === 'rain') return phase === 'night' ? 'ليل ماطر' : 'ماطر';
        if (cover === 'cloudy') return phase === 'night' ? 'ليل غائم' : 'سماء غائمة';
        if (cover === 'partly-cloudy') return 'غائم جزئياً';
        if (cover === 'unknown') {
          if (phase === 'night') return 'سماء الليل';
          if (phase === 'dawn') return 'سماء الفجر';
          if (phase === 'dusk') return 'شفق المساء';
          return 'ضوء النهار';
        }
        if (phase === 'night') return 'ليل صافٍ';
        if (phase === 'dawn') return 'فجر صافٍ';
        if (phase === 'dusk') return 'مساء صافٍ';
        return 'سماء صافية';
      }
      if (cover === 'rain') return phase === 'night' ? 'Rainy Night' : 'Rain';
      if (cover === 'cloudy') return phase === 'night' ? 'Cloudy Night' : 'Cloudy Sky';
      if (cover === 'partly-cloudy') return 'Partly Cloudy';
      if (cover === 'unknown') {
        if (phase === 'night') return 'Night Sky';
        if (phase === 'dawn') return 'Dawn Sky';
        if (phase === 'dusk') return 'Twilight Dusk';
        return 'Daylight';
      }
      if (phase === 'night') return 'Clear Night';
      if (phase === 'dawn') return 'Clear Dawn';
      if (phase === 'dusk') return 'Clear Dusk';
      return 'Clear Sky';
    };

    return {
      lang,
      setLang,
      isRtl,
      locale,
      t,
      formatDigits,
      formatNumber,
      formatTime,
      formatDate,
      prayerName: (key, isFriday = false) =>
        key === 'dhuhr' && isFriday ? PRAYER_NAMES[lang].jumuah : PRAYER_NAMES[lang][key],
      prayerDesc: (key, isFriday = false) =>
        key === 'dhuhr' && isFriday ? PRAYER_DESCRIPTIONS[lang].jumuah : PRAYER_DESCRIPTIONS[lang][key],
      hijriMonthName: (month1To12) =>
        HIJRI_MONTH_NAMES[lang][Math.max(0, Math.min(11, month1To12 - 1))],
      weekdayShort: (day0To6) => WEEKDAYS_SHORT[lang][Math.max(0, Math.min(6, day0To6))],
      observanceName: (id, fallback) => OBSERVANCE_NAMES[lang][id] ?? fallback,
      adhanName: (id) => ADHAN_NAMES[lang][id],
      calcMethodName: (id) => CALC_METHOD_NAMES[lang][id],
      highLatName: (id) => HIGH_LAT_NAMES[lang][id],
      dayPhaseLabel: (phase) => DAY_PHASE_NAMES[lang][phase],
      skyConditionLabel,
      cardinal16: (deg) => {
        const normalized = ((deg % 360) + 360) % 360;
        return CARDINAL_16[lang][Math.round(normalized / 22.5) % 16];
      },
      cardinal4: CARDINAL_4[lang],
    };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
