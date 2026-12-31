/** What the buttons and the map say, in both languages. */
import type { Text } from "./script";

export const words = {
  title: { en: "Enter the city", ar: "ادخل المدينة" },
  mapTitle: { en: "The street, floor by floor", ar: "الشارع، دور دور" },
  map: { en: "Map", ar: "الخريطة" },
  back: { en: "Back", ar: "رجوع" },
  skip: { en: "Skip tour", ar: "إنهاء الجولة" },
  close: { en: "Close", ar: "قفل" },
  mute: { en: "Turn his voice off", ar: "اقفل الصوت" },
  unmute: { en: "Turn his voice on", ar: "شغّل الصوت" },
  guide: { en: "Guide", ar: "المرشد" },
  keeper: { en: "Lamp keeper", ar: "عم الفوانيس" },
  sayed: { en: "Am Sayed", ar: "عم سيد" },
  opens: { en: "Opens January 10", ar: "بيفتح يوم 10 يناير" },
  previous: { en: "Previous stop", ar: "الوقفة اللي قبلها" },
  next: { en: "Next stop", ar: "الوقفة اللي بعدها" },
  hurry: { en: "Skip the walk", ar: "عدّي المشوار" },
  pause: { en: "Pause", ar: "استنى" },
  resume: { en: "Carry on", ar: "كمّل" },
  again: { en: "Walk it again", ar: "نعيدها؟" },
  whole: { en: "See the whole street", ar: "شوف الشارع كله" },
  floors: { en: "Floors", ar: "الأدوار" },
  ground: { en: "Ground floor", ar: "الدور الأرضي" },
  floor: { en: "Floor", ar: "الدور" },
  visit: { en: "Visit", ar: "زور" },
  later: { en: "The door opens later.", ar: "بابه هيفتح بعدين." },
  opening: { en: "Opening the street", ar: "بنفتح الشارع" },
  lost: {
    en: "The 3D street stopped on this device. Here is the same tour to read.",
    ar: "الشارع الـ 3D وقف على الجهاز ده. دي نفس الجولة تقراها.",
  },
  calm: {
    en: "Your device asks for less motion, so here is the tour to read.",
    ar: "جهازك طالب حركة أقل، فدي الجولة تقراها.",
  },
  stills: { en: "See the street in still pictures", ar: "شوف الشارع صور ثابتة" },
} as const satisfies Record<string, Text>;
