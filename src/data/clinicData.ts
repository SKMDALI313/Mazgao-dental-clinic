export interface TreatmentItem {
  id: string;
  title: string;
  description: string;
  iconName: 'stethoscope' | 'shield' | 'layers' | 'sparkles' | 'smile' | 'heart';
}

export const CLINIC_INFO = {
  name: 'Care Dental Clinic',
  shortAddress: 'Mazagaon Mansion, Dr. Mascarenhas Road, Mazgaon',
  fullAddress: 'Mazagaon Mansion, Dr. Mascarenhas Road, Anjeer Wadi, Mazgaon, Mumbai',
  neighborhood: 'Mazgaon & Byculla, Mumbai',
  phoneDisplay: '+91 91676 66796',
  phoneHref: 'tel:+919167666796',
  whatsappNumber: '919167666796',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Mazagaon+Mansion,+Dr.+Mascarenhas+Road,+Anjeer+Wadi,+Mazgaon,+Mumbai',
};

export const CLINIC_HOURS_TABLE = [
  {
    id: 'mon-fri',
    daysLabel: 'Monday – Friday',
    hoursLabel: '11:00 AM – 7:30 PM',
    dayIndices: [1, 2, 3, 4, 5],
    isClosed: false,
  },
  {
    id: 'sat',
    daysLabel: 'Saturday',
    hoursLabel: '11:00 AM – 3:30 PM',
    dayIndices: [6],
    isClosed: false,
  },
  {
    id: 'sun',
    daysLabel: 'Sunday',
    hoursLabel: 'Closed',
    dayIndices: [0],
    isClosed: true,
  },
];

export const TREATMENTS: TreatmentItem[] = [
  {
    id: 'checkup-scaling',
    title: 'General Checkup & Scaling',
    description: 'Thorough oral exams, digital X-rays, and gentle ultrasonic plaque removal.',
    iconName: 'stethoscope',
  },
  {
    id: 'root-canal',
    title: 'Painless Root Canal (RCT)',
    description: 'Comfort-first rotary endodontics under local numbing to save natural teeth.',
    iconName: 'shield',
  },
  {
    id: 'implants-crowns',
    title: 'Dental Implants & Crowns',
    description: 'Biocompatible implants and precision zirconia crowns matched to your bite.',
    iconName: 'layers',
  },
  {
    id: 'whitening-smile',
    title: 'Teeth Whitening & Smile Design',
    description: 'Enamel-safe clinical brightening and custom veneers for balanced smiles.',
    iconName: 'sparkles',
  },
  {
    id: 'braces-aligners',
    title: 'Braces & Clear Aligners',
    description: 'Discreet removable aligners and modern braces tailored for teens and adults.',
    iconName: 'smile',
  },
  {
    id: 'wisdom-kids',
    title: 'Wisdom Tooth & Kids Dentistry',
    description: 'Gentle wisdom tooth care and calm, reassuring checkups built for children.',
    iconName: 'heart',
  },
];

export interface ClinicStatus {
  isOpen: boolean;
  headline: string;
  sublabel: string;
  todayHours: string;
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ... 6 = Sat
  todayIso: string; // YYYY-MM-DD in IST
  currentMinutes: number;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getMumbaiNowParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
  hours: number;
  minutes: number;
  todayIso: string;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const getPart = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  const year = Number(getPart('year'));
  const month = Number(getPart('month'));
  const day = Number(getPart('day'));
  const weekdayStr = getPart('weekday');
  const hoursRaw = Number(getPart('hour'));
  const hours = hoursRaw === 24 ? 0 : hoursRaw;
  const minutes = Number(getPart('minute'));

  const dayOfWeek = WEEKDAY_MAP[weekdayStr] ?? 1;
  const todayIso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return { year, month, day, dayOfWeek, hours, minutes, todayIso };
}

export function getClinicStatus(
  now: Date = new Date(),
  override: 'auto' | 'open' | 'closed' = 'auto'
): ClinicStatus {
  const { dayOfWeek, hours, minutes, todayIso } = getMumbaiNowParts(now);
  const currentMinutes = hours * 60 + minutes;
  const openMinutes = 11 * 60; // 11:00 AM
  const isSaturday = dayOfWeek === 6;
  const todayHours =
    dayOfWeek === 0 ? 'Closed' : isSaturday ? '11:00 AM – 3:30 PM' : '11:00 AM – 7:30 PM';

  if (override === 'open') {
    return {
      isOpen: true,
      headline: 'Open Now',
      sublabel:
        dayOfWeek === 0
          ? 'Special clinic hours · Desk active'
          : `Closes today at ${isSaturday ? '3:30 PM' : '7:30 PM'}`,
      todayHours: dayOfWeek === 0 ? 'Special Hours (Open)' : todayHours,
      dayOfWeek,
      todayIso,
      currentMinutes,
    };
  }

  if (override === 'closed') {
    return {
      isOpen: false,
      headline: 'Currently Closed',
      sublabel: 'Appointments & WhatsApp inquiries open',
      todayHours,
      dayOfWeek,
      todayIso,
      currentMinutes,
    };
  }

  if (dayOfWeek === 0) {
    return {
      isOpen: false,
      headline: 'Closed Today (Sunday)',
      sublabel: 'Opens Monday at 11:00 AM',
      todayHours: 'Closed',
      dayOfWeek,
      todayIso,
      currentMinutes,
    };
  }

  const closeMinutes = isSaturday ? 15 * 60 + 30 : 19 * 60 + 30;
  const closeLabel = isSaturday ? '3:30 PM' : '7:30 PM';

  if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
    return {
      isOpen: true,
      headline: 'Open Now',
      sublabel: `Closes today at ${closeLabel}`,
      todayHours,
      dayOfWeek,
      todayIso,
      currentMinutes,
    };
  }

  if (currentMinutes < openMinutes) {
    return {
      isOpen: false,
      headline: 'Opens Today at 11:00 AM',
      sublabel: `Hours today: ${todayHours}`,
      todayHours,
      dayOfWeek,
      todayIso,
      currentMinutes,
    };
  }

  const nextOpenLabel = isSaturday ? 'Opens Monday at 11:00 AM' : 'Opens Tomorrow at 11:00 AM';
  return {
    isOpen: false,
    headline: 'Closed for Today',
    sublabel: nextOpenLabel,
    todayHours,
    dayOfWeek,
    todayIso,
    currentMinutes,
  };
}

export function parseIsoDateParts(isoDate: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function getDayOfWeekFromIso(isoDate: string): number | null {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return null;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return dt.getUTCDay();
}

export function formatIsoDateReadable(isoDate: string): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function addDaysToIso(isoDate: string, offsetDays: number): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate;
  const dt = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + offsetDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextValidClinicDate(fromIso: string): string {
  for (let i = 0; i < 14; i++) {
    const candidate = addDaysToIso(fromIso, i);
    const dow = getDayOfWeekFromIso(candidate);
    if (dow !== null && dow !== 0) {
      const slots = getAvailableTimeSlots(candidate);
      if (slots.length > 0) return candidate;
    }
  }
  return fromIso;
}

export interface TimeSlotOption {
  value: string;
  label: string;
  minutesFromMidnight: number;
}

function formatMinutes12h(totalMinutes: number): string {
  const hrs24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const period = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `${hrs12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function getAvailableTimeSlots(isoDate: string, now: Date = new Date()): TimeSlotOption[] {
  const dow = getDayOfWeekFromIso(isoDate);
  if (dow === null || dow === 0) {
    return [];
  }

  const startMinutes = 11 * 60; // 11:00 AM
  // Last slot starts 30 min before close
  const lastSlotMinutes = dow === 6 ? 15 * 60 : 19 * 60;

  const { todayIso, hours, minutes } = getMumbaiNowParts(now);
  const isToday = isoDate === todayIso;
  const currentTotalMinutes = hours * 60 + minutes;
  // Require at least 20 mins notice for same-day slots
  const minAllowedToday = currentTotalMinutes + 20;

  const slots: TimeSlotOption[] = [];
  for (let m = startMinutes; m <= lastSlotMinutes; m += 30) {
    if (isToday && m < minAllowedToday) {
      continue;
    }
    const label = formatMinutes12h(m);
    slots.push({
      value: label,
      label,
      minutesFromMidnight: m,
    });
  }

  return slots;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${CLINIC_INFO.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
