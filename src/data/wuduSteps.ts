import { LanguageCode } from '../lib/i18n';

export type WuduStepId =
  | 'intention'
  | 'hands'
  | 'mouth-nose'
  | 'face'
  | 'arms'
  | 'head-ears'
  | 'feet'
  | 'testimony';

export interface WuduStepContent {
  id: WuduStepId;
  stepNumber: number;
  title: string;
  badge: string;
  detail: string;
  arabic?: string;
  transliteration?: string;
  meaning?: string;
}

export interface WuduGuideStrings {
  badgeLabel: string;
  cardTitle: string;
  cardSubtitle: string;
  guideTitle: string;
  stepProgress: (current: number, total: number) => string;
  back: string;
  next: string;
  reviewAllSteps: string;
  allStepsTitle: string;
  backToCard: string;
  pause: string;
  play: string;
  replay: string;
  closeAria: string;
  swipeHint: string;
  footerNote: string;
  labels: {
    mouth: string;
    nose: string;
    rightFirst: string;
    leftSecond: string;
    elbow: string;
    wrists: string;
    hairline: string;
    chin: string;
    frontToBack: string;
    ears: string;
    toes: string;
    heel: string;
    ankle: string;
  };
  steps: WuduStepContent[];
}

export const WUDU_GUIDE_COPY: Record<LanguageCode, WuduGuideStrings> = {
  en: {
    badgeLabel: 'Wudu Guide',
    cardTitle: 'How to Make Wudu',
    cardSubtitle: '8-step visual guide',
    guideTitle: 'How to Make Wudu',
    stepProgress: (current, total) => `Step ${current} of ${total}`,
    back: 'Back',
    next: 'Next',
    reviewAllSteps: 'Review all steps',
    allStepsTitle: 'All 8 Steps',
    backToCard: 'Back to step',
    pause: 'Pause',
    play: 'Play',
    replay: 'Replay',
    closeAria: 'Close Wudu guide',
    swipeHint: 'Swipe or use Back and Next',
    footerNote: 'At least one wash is required; following the exact method is Sunnah.',
    labels: {
      mouth: 'Mouth',
      nose: 'Nose',
      rightFirst: '1. Right',
      leftSecond: '2. Left',
      elbow: 'Elbow',
      wrists: 'Wrists',
      hairline: 'Hairline',
      chin: 'Chin',
      frontToBack: 'Front → Back → Front',
      ears: 'Ears',
      toes: 'Toes',
      heel: 'Heel',
      ankle: 'Ankle',
    },
    steps: [
      {
        id: 'intention',
        stepNumber: 1,
        title: 'Make the Intention',
        badge: 'Before washing',
        detail:
          'Make your intention silently in your heart before washing; no spoken phrase is needed. Say Bismillah',
      },
      {
        id: 'hands',
        stepNumber: 2,
        title: 'Wash Your Hands',
        badge: '3 washes',
        detail:
          'Wash both hands up to the wrists, rubbing between the fingers and across the backs.',
      },
      {
        id: 'mouth-nose',
        stepNumber: 3,
        title: 'Rinse Mouth & Nose',
        badge: '3 rinses each',
        detail:
          'Swirl water in your mouth and spit it out, then gently draw water into your nostrils and blow it out.',
      },
      {
        id: 'face',
        stepNumber: 4,
        title: 'Wash Your Face',
        badge: '3 washes',
        detail:
          'Wash from the top hairline down to the chin and across both sides of the face.',
      },
      {
        id: 'arms',
        stepNumber: 5,
        title: 'Wash Your Arms',
        badge: '3 per arm',
        detail:
          'Wash your right arm first, then your left, from the fingertips through the elbow.',
      },
      {
        id: 'head-ears',
        stepNumber: 6,
        title: 'Wipe Head & Ears',
        badge: '1 wipe each',
        detail:
          'Wipe once with wet hands from front to back and return to the front, then wipe both ears once.',
      },
      {
        id: 'feet',
        stepNumber: 7,
        title: 'Wash Your Feet',
        badge: '3 per foot',
        detail:
          'Wash your right foot first, then your left, reaching between the toes, the heel, and over the ankles.',
      },
      {
        id: 'testimony',
        stepNumber: 8,
        title: 'Complete Wudu with Testimony of Tawhid',
        badge: 'After washing',
        arabic:
          'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        transliteration:
          "Ash-hadu an la ilaha illallah wahdahu la sharika lah, wa ash-hadu anna Muhammadan 'abduhu wa rasuluh.",
        detail:
          "Ash-hadu an la ilaha illallah wahdahu la sharika lah, wa ash-hadu anna Muhammadan 'abduhu wa rasuluh.",
      },
    ],
  },
  bn: {
    badgeLabel: 'অজু গাইড',
    cardTitle: 'অজুর নিয়ম',
    cardSubtitle: '৮ ধাপের ভিজ্যুয়াল গাইড',
    guideTitle: 'অজুর নিয়ম',
    stepProgress: (current, total) => `ধাপ ${current} / ${total}`,
    back: 'পূর্ববর্তী',
    next: 'পরবর্তী',
    reviewAllSteps: 'সব ধাপ দেখুন',
    allStepsTitle: 'সব ৮টি ধাপ',
    backToCard: 'ধাপে ফিরুন',
    pause: 'বিরতি',
    play: 'চালু',
    replay: 'পুনরায়',
    closeAria: 'অজু গাইড বন্ধ করুন',
    swipeHint: 'স্লাইড করুন অথবা পূর্ববর্তী/পরবর্তী চাপুন',
    footerNote: 'কমপক্ষে একবার ধোয়া ফরজ; পূর্ণ পদ্ধতি অনুসরণ করা সুন্নাহ।',
    labels: {
      mouth: 'মুখ',
      nose: 'নাক',
      rightFirst: '১. ডান',
      leftSecond: '২. বাম',
      elbow: 'কনুই',
      wrists: 'কবজি',
      hairline: 'কপালের চুল',
      chin: 'থুতনি',
      frontToBack: 'সামনে → পেছনে → সামনে',
      ears: 'কান',
      toes: 'আঙুল',
      heel: 'গোড়ালি',
      ankle: 'টাখনু',
    },
    steps: [
      {
        id: 'intention',
        stepNumber: 1,
        title: 'নিয়ত করুন',
        badge: 'ধোয়ার আগে',
        detail:
          'অজু শুরুর আগে মনে মনে নীরবে নিয়ত করুন; মুখে বলার প্রয়োজন নেই। বিসমিল্লাহ বলুন।',
      },
      {
        id: 'hands',
        stepNumber: 2,
        title: 'দুই হাত ধোয়া',
        badge: '৩ বার',
        detail:
          'কবজি পর্যন্ত দুই হাত ধুয়ে নিন, আঙুলের ফাঁকে ও হাতের পিঠে ভালোভাবে ঘষে নিন।',
      },
      {
        id: 'mouth-nose',
        stepNumber: 3,
        title: 'মুখ ও নাক পরিষ্কার',
        badge: 'প্রতিটি ৩ বার',
        detail:
          'মুখে পানি নিয়ে কুলি করে ফেলে দিন, এরপর নরমভাবে নাকে পানি টেনে ঝেড়ে ফেলুন।',
      },
      {
        id: 'face',
        stepNumber: 4,
        title: 'মুখমণ্ডল ধোয়া',
        badge: '৩ বার',
        detail:
          'কপালের চুলের গোড়া থেকে থুতনি পর্যন্ত এবং দুই কানের মাঝের পুরো মুখমণ্ডল ধুয়ে নিন।',
      },
      {
        id: 'arms',
        stepNumber: 5,
        title: 'দুই বাহু ধোয়া',
        badge: 'প্রতি হাতে ৩ বার',
        detail:
          'প্রথমে ডান হাত, তারপর বাম হাত আঙুলের ডগা থেকে কনুইসহ ভালোভাবে ধুয়ে নিন।',
      },
      {
        id: 'head-ears',
        stepNumber: 6,
        title: 'মাথা ও কান মাসেহ',
        badge: 'প্রতিটি ১ বার',
        detail:
          'ভেজা হাতে একবার সামনে থেকে পেছনে ও পুনরায় সামনে মাথা মাসেহ করুন, এরপর একবার দুই কান মাসেহ করুন।',
      },
      {
        id: 'feet',
        stepNumber: 7,
        title: 'দুই পা ধোয়া',
        badge: 'প্রতি পায়ে ৩ বার',
        detail:
          'প্রথমে ডান পা, তারপর বাম পা আঙুলের ফাঁক, গোড়ালি এবং টাখনুসহ ভালোভাবে ধুয়ে নিন।',
      },
      {
        id: 'testimony',
        stepNumber: 8,
        title: 'তাওহিদের সাক্ষ্য দিয়ে অজু সমাপ্ত করুন',
        badge: 'ধোয়ার পরে',
        arabic:
          'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        transliteration:
          'আশহাদু আল লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহ।',
        meaning:
          'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই, তিনি এক, তাঁর কোনো শরিক নেই; এবং আমি আরও সাক্ষ্য দিচ্ছি যে মুহাম্মদ (সা.) তাঁর বান্দা ও রাসূল।',
        detail:
          'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই, তিনি এক, তাঁর কোনো শরিক নেই; এবং আমি আরও সাক্ষ্য দিচ্ছি যে মুহাম্মদ (সা.) তাঁর বান্দা ও রাসূল।',
      },
    ],
  },
  ar: {
    badgeLabel: 'دليل الوضوء',
    cardTitle: 'كيفية الوضوء',
    cardSubtitle: 'دليل مصور من ٨ خطوات',
    guideTitle: 'كيفية الوضوء',
    stepProgress: (current, total) => `الخطوة ${current} من ${total}`,
    back: 'السابق',
    next: 'التالي',
    reviewAllSteps: 'مراجعة كل الخطوات',
    allStepsTitle: 'الخطوات الثمان',
    backToCard: 'العودة للخطوة',
    pause: 'إيقاف',
    play: 'تشغيل',
    replay: 'إعادة',
    closeAria: 'إغلاق دليل الوضوء',
    swipeHint: 'اسحب أو استخدم السابق والتالي',
    footerNote: 'الغسل مرة واحدة على الأقل واجب، واتباع الطريقة الكاملة سنة.',
    labels: {
      mouth: 'الفم',
      nose: 'الأنف',
      rightFirst: '١. اليمنى',
      leftSecond: '٢. اليسرى',
      elbow: 'المرفق',
      wrists: 'الرسغين',
      hairline: 'منبت الشعر',
      chin: 'الذقن',
      frontToBack: 'أمام ← خلف ← أمام',
      ears: 'الأذنان',
      toes: 'الأصابع',
      heel: 'العقب',
      ankle: 'الكعب',
    },
    steps: [
      {
        id: 'intention',
        stepNumber: 1,
        title: 'النية',
        badge: 'قبل الغسل',
        detail:
          'انوِ الوضوء بقلبك سراً قبل البدء دون الحاجة للتلفظ بها، وقل: بسم الله.',
      },
      {
        id: 'hands',
        stepNumber: 2,
        title: 'غسل الكفين',
        badge: '٣ غسلات',
        detail:
          'اغسل كلتا يديك إلى الرسغين مع تخليل ما بين الأصابع ودلك ظهر الكفين.',
      },
      {
        id: 'mouth-nose',
        stepNumber: 3,
        title: 'المضمضة والاستنشاق',
        badge: '٣ مرات لكلٍّ',
        detail:
          'أدر الماء في فمك ثم مجه، ثم استنشق الماء بلطف في أنفك واستنثره.',
      },
      {
        id: 'face',
        stepNumber: 4,
        title: 'غسل الوجه',
        badge: '٣ غسلات',
        detail:
          'اغسل وجهك من منبت الشعر أعلى الجبهة إلى أسفل الذقن ومن الأذن إلى الأذن.',
      },
      {
        id: 'arms',
        stepNumber: 5,
        title: 'غسل اليدين إلى المرفقين',
        badge: '٣ لكل ذراع',
        detail:
          'اغسل ذراعك اليمنى أولاً ثم اليسرى، من أطراف الأصابع شاملةً المرفق.',
      },
      {
        id: 'head-ears',
        stepNumber: 6,
        title: 'مسح الرأس والأذنين',
        badge: 'مسحة واحدة لكلٍّ',
        detail:
          'امسح رأسك مرة واحدة بيدين مبللتين من الأمام إلى الخلف ثم ارجع للأمام، ثم امسح الأذنين مرة واحدة.',
      },
      {
        id: 'feet',
        stepNumber: 7,
        title: 'غسل القدمين',
        badge: '٣ لكل قدم',
        detail:
          'اغسل قدمك اليمنى أولاً ثم اليسرى، مع تخليل الأصابع وغسل العقبين والكعبين.',
      },
      {
        id: 'testimony',
        stepNumber: 8,
        title: 'ختم الوضوء بشهادة التوحيد',
        badge: 'بعد الغسل',
        arabic:
          'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
        detail:
          'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
      },
    ],
  },
};
