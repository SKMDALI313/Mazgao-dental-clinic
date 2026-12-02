import {
  CLINIC_INFO,
  addDaysToIso,
  formatIsoDateReadable,
  getMumbaiNowParts,
  parseIsoDateParts,
} from './clinicData';

export type ClinicStatusOverride = 'auto' | 'open' | 'closed';
export type AppointmentSource = 'Website' | 'Walk-In';
export type AppointmentStatus = 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
export type BillStatus = 'Paid' | 'Pending' | 'Unbilled';
export type PaymentMode = 'Cash' | 'UPI / GPay' | 'Card';
export type InvoicePaymentStatus = 'Paid' | 'Pending';

export interface PatientVisit {
  id: string;
  visitNumber: number;
  visitDateIso: string;
  visitTime: string;
  problem: string;
  solution: string;
  notes?: string;
  nextFollowUpIso?: string;
  billStatus: BillStatus;
  invoiceId?: string;
}

export interface PatientRecord {
  id: string;
  name: string;
  mobile: string; // 10-digit normalized mobile
  email?: string;
  age?: string;
  gender?: 'Male' | 'Female' | 'Other' | '';
  createdAtIso: string;
  lastRecallRemindedIso?: string;
  visits: PatientVisit[];
}

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  mobile: string;
  treatment: string;
  dateIso: string;
  timeSlot: string;
  source: AppointmentSource;
  status: AppointmentStatus;
  cancellationReason?: string;
  createdAtIso: string;
}

export interface InvoiceLineItem {
  id: string;
  name: string;
  amount: number;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  mobile: string;
  dateIso: string;
  items: InvoiceLineItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMode: PaymentMode;
  paymentStatus: InvoicePaymentStatus;
  createdAtIso: string;
}

export interface ClinicDatabase {
  clinicStatusOverride: ClinicStatusOverride;
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  invoices: InvoiceRecord[];
}

export const BILLING_PRESETS: Array<{ name: string; amount: number }> = [
  { name: 'Consultation', amount: 300 },
  { name: 'Scaling & Polishing', amount: 1200 },
  { name: 'Root Canal (RCT)', amount: 4500 },
  { name: 'Composite Filling', amount: 1000 },
  { name: 'Digital X-Ray (RVG)', amount: 400 },
  { name: 'Zirconia Crown', amount: 6500 },
];

const STORAGE_KEY = 'care_dental_clinic_db_v2';

export function normalizeMobile(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits.slice(0, 10);
}

export function formatMobileDisplay(mobile10: string): string {
  const clean = normalizeMobile(mobile10);
  if (clean.length !== 10) return mobile10;
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function findSimilarPatients(
  patients: PatientRecord[],
  nameInput: string,
  mobileInput: string = ''
): {
  exactMobileMatch: PatientRecord | null;
  exactNameMatches: PatientRecord[];
  similarNameMatches: PatientRecord[];
} {
  const cleanMobile = normalizeMobile(mobileInput);
  const exactMobileMatch =
    cleanMobile.length === 10
      ? patients.find((p) => p.mobile === cleanMobile) ?? null
      : null;

  const trimmedName = nameInput.trim().toLowerCase();
  if (trimmedName.length < 2) {
    return { exactMobileMatch, exactNameMatches: [], similarNameMatches: [] };
  }

  const queryTokens = trimmedName.split(/\s+/).filter((t) => t.length >= 2);
  const exactNameMatches: PatientRecord[] = [];
  const similarNameMatches: PatientRecord[] = [];

  for (const patient of patients) {
    if (exactMobileMatch && patient.id === exactMobileMatch.id) continue;
    const patNameLower = patient.name.trim().toLowerCase();
    if (patNameLower === trimmedName) {
      exactNameMatches.push(patient);
      continue;
    }

    const patTokens = patNameLower.split(/\s+/).filter((t) => t.length >= 2);
    const hasSharedToken = queryTokens.some((qt) =>
      patTokens.some((pt) => pt === qt || (qt.length >= 3 && pt.startsWith(qt)) || (pt.length >= 3 && qt.startsWith(pt)))
    );
    const hasSubstringMatch =
      patNameLower.includes(trimmedName) ||
      (trimmedName.length >= 4 && trimmedName.includes(patNameLower));

    if (hasSharedToken || hasSubstringMatch) {
      similarNameMatches.push(patient);
    }
  }

  return { exactMobileMatch, exactNameMatches, similarNameMatches };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

export function calculateDaysSinceIso(isoDate: string, todayIso: string): number {
  const d1 = parseIsoDateParts(isoDate);
  const d2 = parseIsoDateParts(todayIso);
  if (!d1 || !d2) return 0;
  const utc1 = Date.UTC(d1.year, d1.month - 1, d1.day);
  const utc2 = Date.UTC(d2.year, d2.month - 1, d2.day);
  return Math.max(0, Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24)));
}

export function getPatientSortedVisits(patient: PatientRecord): PatientVisit[] {
  return [...patient.visits].sort((a, b) => {
    if (a.visitDateIso !== b.visitDateIso) {
      return b.visitDateIso.localeCompare(a.visitDateIso);
    }
    return b.visitNumber - a.visitNumber;
  });
}

export function getPatientLastVisit(patient: PatientRecord): PatientVisit | null {
  const sorted = getPatientSortedVisits(patient);
  return sorted[0] ?? null;
}

export function getPatientDaysSinceLastVisit(
  patient: PatientRecord,
  todayIso: string
): number | null {
  const lastVisit = getPatientLastVisit(patient);
  if (!lastVisit) return null;
  return calculateDaysSinceIso(lastVisit.visitDateIso, todayIso);
}

export function hasMissedFollowUp(patient: PatientRecord, todayIso: string): boolean {
  const lastVisit = getPatientLastVisit(patient);
  if (!lastVisit || !lastVisit.nextFollowUpIso) return false;
  return lastVisit.nextFollowUpIso < todayIso;
}

function createSeedDatabase(): ClinicDatabase {
  const { todayIso } = getMumbaiNowParts();
  const dToday = todayIso;
  const d14Ago = addDaysToIso(todayIso, -14);
  const d45Ago = addDaysToIso(todayIso, -45);
  const d125Ago = addDaysToIso(todayIso, -125);
  const d185Ago = addDaysToIso(todayIso, -185);
  const d210Ago = addDaysToIso(todayIso, -210);
  const d15AgoFollowUp = addDaysToIso(todayIso, -15);
  const d30AgoFollowUp = addDaysToIso(todayIso, -30);
  const dTomorrow = addDaysToIso(todayIso, 1);

  const patients: PatientRecord[] = [
    {
      id: 'pat-1',
      name: 'Aarav Deshmukh',
      mobile: '9820411234',
      email: 'aarav.deshmukh@example.com',
      age: '34',
      gender: 'Male',
      createdAtIso: d185Ago,
      visits: [
        {
          id: 'vis-101',
          visitNumber: 1,
          visitDateIso: d185Ago,
          visitTime: '12:00 PM',
          problem: 'Mild bleeding while brushing and tartar buildup on lower incisors.',
          solution: 'Ultrasonic Scaling & Polishing with gingival irrigation.',
          notes: 'Use soft-bristle brush and warm saline rinses twice daily for 5 days.',
          billStatus: 'Paid',
          invoiceId: 'inv-101',
        },
        {
          id: 'vis-102',
          visitNumber: 2,
          visitDateIso: dToday,
          visitTime: '11:30 AM',
          problem: 'Cold sensitivity in upper right premolar while drinking chilled water.',
          solution: 'Tooth-colored Composite Filling (Class V cervical restoration).',
          notes: 'Prescribed desensitizing toothpaste for 3 weeks. Avoid very cold drinks today.',
          nextFollowUpIso: addDaysToIso(todayIso, 180),
          billStatus: 'Paid',
          invoiceId: 'inv-102',
        },
      ],
    },
    {
      id: 'pat-2',
      name: 'Neha Patwardhan',
      mobile: '9867455678',
      email: 'neha.patwardhan@example.com',
      age: '26',
      gender: 'Female',
      createdAtIso: d14Ago,
      visits: [
        {
          id: 'vis-201',
          visitNumber: 1,
          visitDateIso: d14Ago,
          visitTime: '05:00 PM',
          problem: 'Mild crowding in lower front teeth; inquired about clear aligners.',
          solution: 'Orthodontic consultation, intraoral assessment & treatment plan review.',
          notes: 'Advised digital scan and aligner tray simulation at next visit.',
          nextFollowUpIso: dToday,
          billStatus: 'Paid',
          invoiceId: 'inv-103',
        },
      ],
    },
    {
      id: 'pat-3',
      name: 'Farah Merchant',
      mobile: '9821567890',
      email: 'farah.merchant@example.com',
      age: '29',
      gender: 'Female',
      createdAtIso: d125Ago,
      visits: [
        {
          id: 'vis-301',
          visitNumber: 1,
          visitDateIso: d125Ago,
          visitTime: '04:00 PM',
          problem: 'Occasional food lodgement in lower left first molar.',
          solution: 'Digital X-Ray (RVG) & caries excavation with temporary dressing.',
          notes: 'Avoid chewing hard foods on the left side.',
          billStatus: 'Paid',
        },
        {
          id: 'vis-302',
          visitNumber: 2,
          visitDateIso: d45Ago,
          visitTime: '06:00 PM',
          problem: 'Severe throbbing ache in lower left molar on biting.',
          solution: 'Painless rotary Root Canal (RCT) obturation completed under local anesthesia.',
          notes: 'Tab Ketorol SOS if mild soreness; scheduled for permanent Zirconia Crown impression.',
          nextFollowUpIso: d15AgoFollowUp,
          billStatus: 'Pending',
          invoiceId: 'inv-104',
        },
      ],
    },
    {
      id: 'pat-4',
      name: 'Suresh Shetty',
      mobile: '9819822345',
      email: 'suresh.shetty@example.com',
      age: '52',
      gender: 'Male',
      createdAtIso: d125Ago,
      visits: [
        {
          id: 'vis-401',
          visitNumber: 1,
          visitDateIso: d125Ago,
          visitTime: '01:00 PM',
          problem: 'Tea/coffee staining and generalized plaque accumulation.',
          solution: 'Full-mouth Scaling & Polishing + clinical shade evaluation.',
          notes: 'Recommended routine 4-month periodontal review.',
          billStatus: 'Paid',
          invoiceId: 'inv-105',
        },
      ],
    },
    {
      id: 'pat-5',
      name: 'Zoya Shaikh',
      mobile: '9769344556',
      email: 'zoya.shaikh@example.com',
      age: '41',
      gender: 'Female',
      createdAtIso: d210Ago,
      visits: [
        {
          id: 'vis-501',
          visitNumber: 1,
          visitDateIso: d210Ago,
          visitTime: '03:00 PM',
          problem: 'Missing upper left molar affecting chewing efficiency.',
          solution: 'Zirconia Crown cementation over healed dental implant + bite equilibration.',
          notes: 'Use water flosser around implant crown nightly. 6-month recall advised.',
          nextFollowUpIso: d30AgoFollowUp,
          billStatus: 'Paid',
          invoiceId: 'inv-106',
        },
      ],
    },
  ];

  const appointments: AppointmentRecord[] = [
    {
      id: 'appt-1',
      patientId: 'pat-1',
      patientName: 'Aarav Deshmukh',
      mobile: '9820411234',
      treatment: 'General Checkup & Scaling',
      dateIso: dToday,
      timeSlot: '11:30 AM',
      source: 'Walk-In',
      status: 'Completed',
      createdAtIso: dToday,
    },
    {
      id: 'appt-2',
      patientId: 'pat-2',
      patientName: 'Neha Patwardhan',
      mobile: '9867455678',
      treatment: 'Braces & Clear Aligners',
      dateIso: dToday,
      timeSlot: '5:30 PM',
      source: 'Website',
      status: 'Pending',
      createdAtIso: dToday,
    },
    {
      id: 'appt-3',
      patientId: 'pat-3',
      patientName: 'Farah Merchant',
      mobile: '9821567890',
      treatment: 'Dental Implants & Crowns',
      dateIso: dTomorrow,
      timeSlot: '6:00 PM',
      source: 'Website',
      status: 'Pending',
      createdAtIso: dToday,
    },
    {
      id: 'appt-4',
      patientId: 'pat-4',
      patientName: 'Suresh Shetty',
      mobile: '9819822345',
      treatment: 'General Checkup & Scaling',
      dateIso: dToday,
      timeSlot: '6:30 PM',
      source: 'Website',
      status: 'Confirmed',
      createdAtIso: dToday,
    },
  ];

  const invoices: InvoiceRecord[] = [
    {
      id: 'inv-102',
      invoiceNumber: 'CDC-2026-105',
      patientId: 'pat-1',
      patientName: 'Aarav Deshmukh',
      mobile: '9820411234',
      dateIso: dToday,
      items: [
        { id: 'li-1', name: 'Consultation', amount: 300 },
        { id: 'li-2', name: 'Composite Filling', amount: 1000 },
      ],
      subtotal: 1300,
      discount: 0,
      total: 1300,
      paymentMode: 'UPI / GPay',
      paymentStatus: 'Paid',
      createdAtIso: dToday,
    },
    {
      id: 'inv-103',
      invoiceNumber: 'CDC-2026-104',
      patientId: 'pat-2',
      patientName: 'Neha Patwardhan',
      mobile: '9867455678',
      dateIso: d14Ago,
      items: [{ id: 'li-3', name: 'Consultation', amount: 300 }],
      subtotal: 300,
      discount: 0,
      total: 300,
      paymentMode: 'UPI / GPay',
      paymentStatus: 'Paid',
      createdAtIso: d14Ago,
    },
    {
      id: 'inv-104',
      invoiceNumber: 'CDC-2026-103',
      patientId: 'pat-3',
      patientName: 'Farah Merchant',
      mobile: '9821567890',
      dateIso: d45Ago,
      items: [
        { id: 'li-4', name: 'Root Canal (RCT)', amount: 4500 },
        { id: 'li-5', name: 'Digital X-Ray (RVG)', amount: 400 },
      ],
      subtotal: 4900,
      discount: 400,
      total: 4500,
      paymentMode: 'Cash',
      paymentStatus: 'Pending',
      createdAtIso: d45Ago,
    },
    {
      id: 'inv-105',
      invoiceNumber: 'CDC-2026-102',
      patientId: 'pat-4',
      patientName: 'Suresh Shetty',
      mobile: '9819822345',
      dateIso: d125Ago,
      items: [{ id: 'li-6', name: 'Scaling & Polishing', amount: 1200 }],
      subtotal: 1200,
      discount: 0,
      total: 1200,
      paymentMode: 'Card',
      paymentStatus: 'Paid',
      createdAtIso: d125Ago,
    },
    {
      id: 'inv-106',
      invoiceNumber: 'CDC-2026-101',
      patientId: 'pat-5',
      patientName: 'Zoya Shaikh',
      mobile: '9769344556',
      dateIso: d210Ago,
      items: [{ id: 'li-7', name: 'Zirconia Crown', amount: 6500 }],
      subtotal: 6500,
      discount: 500,
      total: 6000,
      paymentMode: 'UPI / GPay',
      paymentStatus: 'Paid',
      createdAtIso: d210Ago,
    },
  ];

  return {
    clinicStatusOverride: 'auto',
    patients,
    appointments,
    invoices,
  };
}

export function loadClinicDatabase(): ClinicDatabase {
  try {
    // Also migrate v1 if v2 does not exist yet
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('care_dental_clinic_db_v1');
    if (!raw) {
      const seed = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<ClinicDatabase>;
    if (
      !parsed ||
      !Array.isArray(parsed.patients) ||
      !Array.isArray(parsed.appointments) ||
      !Array.isArray(parsed.invoices)
    ) {
      const seed = createSeedDatabase();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    // Ensure seeded emails exist if migrated from v1
    const defaultEmails: Record<string, string> = {
      '9820411234': 'aarav.deshmukh@example.com',
      '9867455678': 'neha.patwardhan@example.com',
      '9821567890': 'farah.merchant@example.com',
      '9819822345': 'suresh.shetty@example.com',
      '9769344556': 'zoya.shaikh@example.com',
    };
    const hydratedPatients = parsed.patients.map((p) => ({
      ...p,
      email: p.email || defaultEmails[p.mobile] || undefined,
    }));

    return {
      clinicStatusOverride: parsed.clinicStatusOverride ?? 'auto',
      patients: hydratedPatients,
      appointments: parsed.appointments,
      invoices: parsed.invoices,
    };
  } catch {
    return createSeedDatabase();
  }
}

export function saveClinicDatabase(db: ClinicDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function buildPatientWhatsAppUrl(mobile10: string, message: string): string {
  const clean = normalizeMobile(mobile10);
  return `https://wa.me/91${clean}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppConfirmText(appt: AppointmentRecord): string {
  return (
    `Hello ${appt.patientName},\n\n` +
    `Your appointment at *${CLINIC_INFO.name}* (Mazgaon, Mumbai) is *Confirmed*.\n` +
    `• Treatment: ${appt.treatment}\n` +
    `• Date: ${formatIsoDateReadable(appt.dateIso)}\n` +
    `• Time Slot: ${appt.timeSlot}\n` +
    `• Address: ${CLINIC_INFO.fullAddress}\n\n` +
    `Please arrive 10 minutes early. Reply here or call ${CLINIC_INFO.phoneDisplay} if you need to reschedule.`
  );
}

export function buildWhatsAppRecallText(
  patient: PatientRecord,
  daysAgo: number | null,
  missedFollowUp: boolean
): string {
  const lastVisit = getPatientLastVisit(patient);
  const daysPhrase =
    daysAgo !== null
      ? `it has been ${daysAgo} days since your last dental visit`
      : 'it has been a while since your last checkup';

  const followUpLine =
    missedFollowUp && lastVisit?.nextFollowUpIso
      ? ` We noticed your follow-up from ${formatIsoDateReadable(lastVisit.nextFollowUpIso)} is still pending.`
      : '';

  return (
    `Hello ${patient.name},\n\n` +
    `Warm greetings from *${CLINIC_INFO.name}*, Mazgaon! We wanted to gently remind you that ${daysPhrase}.${followUpLine}\n\n` +
    `Routine dental checkups and ultrasonic scaling every 6 months help keep your teeth and gums healthy and pain-free.\n\n` +
    `Would you like us to reserve a convenient slot this week (Mon–Fri 11 AM–7:30 PM, Sat 11 AM–3:30 PM)? Call ${CLINIC_INFO.phoneDisplay} or reply here to confirm.`
  );
}

export function buildWhatsAppInvoiceText(invoice: InvoiceRecord): string {
  const itemLines = invoice.items
    .map((item) => `• ${item.name}: ₹${item.amount.toLocaleString('en-IN')}`)
    .join('\n');

  const discountLine =
    invoice.discount > 0
      ? `\nSubtotal: ₹${invoice.subtotal.toLocaleString('en-IN')}\nDiscount: -₹${invoice.discount.toLocaleString('en-IN')}`
      : '';

  return (
    `*${CLINIC_INFO.name}* — Dental Receipt\n` +
    `${CLINIC_INFO.shortAddress}\n` +
    `--------------------------------\n` +
    `Invoice No: ${invoice.invoiceNumber}\n` +
    `Date: ${formatIsoDateReadable(invoice.dateIso)}\n` +
    `Patient: ${invoice.patientName}\n\n` +
    `*Treatments / Services:*\n` +
    `${itemLines}` +
    `${discountLine}\n` +
    `*Total ${invoice.paymentStatus === 'Paid' ? 'Paid' : 'Due'}: ₹${invoice.total.toLocaleString('en-IN')}*\n` +
    `Payment Mode: ${invoice.paymentMode} (${invoice.paymentStatus})\n` +
    `--------------------------------\n` +
    `Thank you for trusting ${CLINIC_INFO.name}! For any post-care queries, call ${CLINIC_INFO.phoneDisplay}.`
  );
}
