export interface HijriDate {
  year: number;
  month: number; // 1–12
  day: number; // 1–30
  monthName: string;
  monthArabic: string;
  weekdayEn: string;
  weekdayAr: string;
  formattedEn: string;
  formattedAr: string;
  isWhiteDay: boolean;
  lunarPhase: string;
}

export type ObservanceCategory = 'eid' | 'fasting' | 'sacred';

export interface IslamicObservance {
  id: string;
  name: string;
  arabicName: string;
  hijriMonth: number;
  hijriDay: number;
  category: ObservanceCategory;
  significance: string;
}

export interface UpcomingObservance extends IslamicObservance {
  hijriYear: number;
  gregorianDate: Date;
  daysUntil: number;
  hijriLabel: string;
}

export const HIJRI_MONTHS: { number: number; name: string; arabic: string; meaning: string }[] = [
  { number: 1, name: 'Muharram', arabic: 'محرّم', meaning: 'Sacred month beginning the Islamic year' },
  { number: 2, name: 'Safar', arabic: 'صفر', meaning: 'Second lunar month' },
  { number: 3, name: "Rabi' al-Awwal", arabic: 'ربيع الأول', meaning: 'Month of the Prophet’s birth' },
  { number: 4, name: "Rabi' al-Thani", arabic: 'ربيع الآخر', meaning: 'Fourth lunar month' },
  { number: 5, name: 'Jumada al-Ula', arabic: 'جمادى الأولى', meaning: 'Fifth lunar month' },
  { number: 6, name: 'Jumada al-Thani', arabic: 'جمادى الآخرة', meaning: 'Sixth lunar month' },
  { number: 7, name: 'Rajab', arabic: 'رجب', meaning: 'One of the four sacred months' },
  { number: 8, name: "Sha'ban", arabic: 'شعبان', meaning: 'Month of preparation before Ramadan' },
  { number: 9, name: 'Ramadan', arabic: 'رمضان', meaning: 'Holy month of fasting and revelation' },
  { number: 10, name: 'Shawwal', arabic: 'شوّال', meaning: 'Month of Eid al-Fitr and six Sunnah fasts' },
  { number: 11, name: "Dhu al-Qi'dah", arabic: 'ذو القعدة', meaning: 'Sacred month preceding Hajj' },
  { number: 12, name: 'Dhu al-Hijjah', arabic: 'ذو الحجة', meaning: 'Sacred month of Hajj and Eid al-Adha' },
];

export const ISLAMIC_OBSERVANCES: IslamicObservance[] = [
  {
    id: 'islamic-new-year',
    name: 'Islamic New Year',
    arabicName: 'رأس السنة الهجرية',
    hijriMonth: 1,
    hijriDay: 1,
    category: 'sacred',
    significance: 'First day of Muharram marking the Hijrah to Madinah.',
  },
  {
    id: 'tasua',
    name: "Day of Tasu'a",
    arabicName: 'تاسوعاء',
    hijriMonth: 1,
    hijriDay: 9,
    category: 'fasting',
    significance: 'Recommended Sunnah fast preceding the Day of Ashura.',
  },
  {
    id: 'ashura',
    name: 'Day of Ashura',
    arabicName: 'يوم عاشوراء',
    hijriMonth: 1,
    hijriDay: 10,
    category: 'fasting',
    significance: 'Blessed day of voluntary fasting and gratitude.',
  },
  {
    id: 'mawlid',
    name: '12 Rabi’ al-Awwal',
    arabicName: 'المولد النبوي',
    hijriMonth: 3,
    hijriDay: 12,
    category: 'sacred',
    significance: 'Commemoration of the birth of Prophet Muhammad (peace be upon him).',
  },
  {
    id: 'isra-miraj',
    name: "Isra & Mi'raj",
    arabicName: 'الإسراء والمعراج',
    hijriMonth: 7,
    hijriDay: 27,
    category: 'sacred',
    significance: 'The Night Journey and Ascension when the five daily prayers were enjoined.',
  },
  {
    id: 'mid-shaban',
    name: "Mid-Sha'ban",
    arabicName: 'ليلة النصف من شعبان',
    hijriMonth: 8,
    hijriDay: 15,
    category: 'sacred',
    significance: '15th of Sha’ban, a night of reflection prior to Ramadan.',
  },
  {
    id: 'ramadan-start',
    name: 'Start of Ramadan',
    arabicName: 'أول رمضان',
    hijriMonth: 9,
    hijriDay: 1,
    category: 'fasting',
    significance: 'Beginning of the blessed month of daily fasting, Quran, and Taraweeh.',
  },
  {
    id: 'laylat-al-qadr',
    name: 'Laylat al-Qadr (27th Night)',
    arabicName: 'ليلة القدر',
    hijriMonth: 9,
    hijriDay: 27,
    category: 'sacred',
    significance: 'The Night of Decree sought during the odd nights of the last ten days of Ramadan.',
  },
  {
    id: 'eid-al-fitr',
    name: 'Eid al-Fitr',
    arabicName: 'عيد الفطر',
    hijriMonth: 10,
    hijriDay: 1,
    category: 'eid',
    significance: 'Festival of Breaking the Fast marking the completion of Ramadan.',
  },
  {
    id: 'day-of-arafah',
    name: 'Day of Arafah',
    arabicName: 'يوم عرفة',
    hijriMonth: 12,
    hijriDay: 9,
    category: 'fasting',
    significance: 'Pinnacle day of Hajj; fasting is highly recommended for non-pilgrims.',
  },
  {
    id: 'eid-al-adha',
    name: 'Eid al-Adha',
    arabicName: 'عيد الأضحى',
    hijriMonth: 12,
    hijriDay: 10,
    category: 'eid',
    significance: 'Festival of Sacrifice honoring Prophet Ibrahim’s devotion.',
  },
  {
    id: 'days-of-tashreeq',
    name: 'Days of Tashreeq',
    arabicName: 'أيام التشريق',
    hijriMonth: 12,
    hijriDay: 11,
    category: 'sacred',
    significance: 'Three blessed days of remembrance and celebration following Eid al-Adha (11–13 Dhu al-Hijjah).',
  },
];

const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function toArabicNumerals(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)]);
}

function getLunarPhaseLabel(hijriDay: number): string {
  if (hijriDay <= 2 || hijriDay >= 29) return 'New Crescent';
  if (hijriDay <= 6) return 'Waxing Crescent';
  if (hijriDay <= 9) return 'First Quarter';
  if (hijriDay <= 12) return 'Waxing Gibbous';
  if (hijriDay <= 15) return 'Full Moon (White Days)';
  if (hijriDay <= 20) return 'Waning Gibbous';
  if (hijriDay <= 23) return 'Last Quarter';
  return 'Waning Crescent';
}

/**
 * Pure mathematical tabular Islamic calendar conversion (Kuwaiti / Civil algorithm)
 * used as fallback and for fast Hijri -> Gregorian lookups.
 */
export function gregorianToHijriTabular(date: Date): { year: number; month: number; day: number } {
  const gYear = date.getFullYear();
  const gMonth = date.getMonth() + 1;
  const gDay = date.getDate();

  const a = Math.floor((14 - gMonth) / 12);
  const y = gYear + 4800 - a;
  const m = gMonth + 12 * a - 3;
  const jd =
    gDay +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;

  const month = Math.floor((24 * l3) / 709);
  const day = l3 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  return { year, month: Math.max(1, Math.min(12, month)), day: Math.max(1, Math.min(30, day)) };
}

/**
 * Converts a Gregorian Date to Hijri using Umm al-Qura calendar via Intl (with tabular fallback)
 * and optional moon-sighting day adjustment (-2 to +2).
 */
export function gregorianToHijri(date: Date, dayOffset = 0): HijriDate {
  const shifted = new Date(date.getFullYear(), date.getMonth(), date.getDate() + dayOffset, 12, 0, 0);
  let year: number;
  let month: number;
  let day: number;

  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(shifted);
    const yPart = parts.find((p) => p.type === 'year')?.value;
    const mPart = parts.find((p) => p.type === 'month')?.value;
    const dPart = parts.find((p) => p.type === 'day')?.value;

    const parsedY = yPart ? parseInt(yPart, 10) : NaN;
    const parsedM = mPart ? parseInt(mPart, 10) : NaN;
    const parsedD = dPart ? parseInt(dPart, 10) : NaN;

    if (!Number.isNaN(parsedY) && !Number.isNaN(parsedM) && !Number.isNaN(parsedD) && parsedY > 1000 && parsedY < 2000) {
      year = parsedY;
      month = Math.max(1, Math.min(12, parsedM));
      day = Math.max(1, Math.min(30, parsedD));
    } else {
      const fb = gregorianToHijriTabular(shifted);
      year = fb.year;
      month = fb.month;
      day = fb.day;
    }
  } catch {
    const fb = gregorianToHijriTabular(shifted);
    year = fb.year;
    month = fb.month;
    day = fb.day;
  }

  const monthInfo = HIJRI_MONTHS[month - 1] ?? HIJRI_MONTHS[0];
  const weekdayIdx = date.getDay();

  return {
    year,
    month,
    day,
    monthName: monthInfo.name,
    monthArabic: monthInfo.arabic,
    weekdayEn: WEEKDAYS_EN[weekdayIdx],
    weekdayAr: WEEKDAYS_AR[weekdayIdx],
    formattedEn: `${day} ${monthInfo.name} ${year} AH`,
    formattedAr: `${toArabicNumerals(day)} ${monthInfo.arabic} ${toArabicNumerals(year)} هـ`,
    isWhiteDay: day === 13 || day === 14 || day === 15,
    lunarPhase: getLunarPhaseLabel(day),
  };
}

/**
 * Converts a Hijri date (year, month, day) back to its corresponding Gregorian Date.
 * Uses tabular estimate then refines via gregorianToHijri so it matches Umm al-Qura exactly.
 */
export function hijriToGregorian(hYear: number, hMonth: number, hDay: number, dayOffset = 0): Date {
  // Tabular estimate to Julian Day
  const jd =
    Math.floor((11 * hYear + 3) / 30) +
    354 * hYear +
    30 * hMonth -
    Math.floor((hMonth - 1) / 2) +
    hDay +
    1948440 -
    385;

  // Julian Day to Gregorian
  let l = jd + 68569;
  const n = Math.floor((4 * l) / 146097);
  l = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l + 1)) / 1461001);
  l = l - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l) / 2447);
  const gDay = l - Math.floor((2447 * j) / 80);
  l = Math.floor(j / 11);
  const gMonth = j + 2 - 12 * l;
  const gYear = 100 * (n - 49) + i + l;

  const estimate = new Date(gYear, gMonth - 1, gDay, 12, 0, 0);

  // Refine within ±5 days so it aligns precisely with Intl Umm al-Qura + dayOffset
  for (let delta = 0; delta <= 5; delta++) {
    for (const sign of delta === 0 ? [0] : [1, -1]) {
      const candidate = new Date(
        estimate.getFullYear(),
        estimate.getMonth(),
        estimate.getDate() + delta * sign,
        12,
        0,
        0
      );
      const check = gregorianToHijri(candidate, dayOffset);
      if (check.year === hYear && check.month === hMonth && check.day === hDay) {
        return candidate;
      }
    }
  }

  return estimate;
}

export interface HijriCalendarCell {
  gregorianDate: Date;
  hijri: HijriDate;
  observances: IslamicObservance[];
}

/**
 * Generates all days belonging to a specific Hijri month & year.
 */
export function buildHijriMonthDays(hYear: number, hMonth: number, dayOffset = 0): HijriCalendarCell[] {
  const firstDayGreg = hijriToGregorian(hYear, hMonth, 1, dayOffset);
  const cells: HijriCalendarCell[] = [];

  for (let i = 0; i < 31; i++) {
    const d = new Date(firstDayGreg.getFullYear(), firstDayGreg.getMonth(), firstDayGreg.getDate() + i, 12, 0, 0);
    const h = gregorianToHijri(d, dayOffset);
    if (h.year !== hYear || h.month !== hMonth) {
      if (i > 25) break;
      continue;
    }
    const obs = ISLAMIC_OBSERVANCES.filter((o) => o.hijriMonth === h.month && o.hijriDay === h.day);
    cells.push({ gregorianDate: d, hijri: h, observances: obs });
  }

  return cells;
}

/**
 * Computes all upcoming Islamic holidays & observances sorted chronologically from `fromDate`.
 */
export function getUpcomingObservances(fromDate: Date = new Date(), dayOffset = 0): UpcomingObservance[] {
  const todayMidday = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 12, 0, 0);
  const currentHijri = gregorianToHijri(todayMidday, dayOffset);

  const upcoming: UpcomingObservance[] = ISLAMIC_OBSERVANCES.map((obs) => {
    // Check current Hijri year first; if already passed, use next Hijri year
    let targetYear = currentHijri.year;
    let greg = hijriToGregorian(targetYear, obs.hijriMonth, obs.hijriDay, dayOffset);
    let diffDays = Math.round((greg.getTime() - todayMidday.getTime()) / 86400000);

    if (diffDays < 0) {
      targetYear += 1;
      greg = hijriToGregorian(targetYear, obs.hijriMonth, obs.hijriDay, dayOffset);
      diffDays = Math.round((greg.getTime() - todayMidday.getTime()) / 86400000);
    }

    const monthInfo = HIJRI_MONTHS[obs.hijriMonth - 1];
    return {
      ...obs,
      hijriYear: targetYear,
      gregorianDate: greg,
      daysUntil: Math.max(0, diffDays),
      hijriLabel: `${obs.hijriDay} ${monthInfo.name} ${targetYear} AH`,
    };
  });

  return upcoming.sort((a, b) => a.daysUntil - b.daysUntil);
}

export function getObservancesForDate(hijri: HijriDate): IslamicObservance[] {
  return ISLAMIC_OBSERVANCES.filter((o) => o.hijriMonth === hijri.month && o.hijriDay === hijri.day);
}
