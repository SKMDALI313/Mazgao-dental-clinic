import { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  Clock,
  DollarSign,
  Repeat,
  TrendingUp,
} from 'lucide-react';
import { getDayOfWeekFromIso, getMumbaiNowParts } from '../../data/clinicData';
import {
  type AppointmentRecord,
  type InvoiceRecord,
  type PatientRecord,
  formatCurrency,
  getPatientDaysSinceLastVisit,
} from '../../data/clinicStore';

interface AnalyticsTabProps {
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  invoices: InvoiceRecord[];
  onGoToRecallTracker: () => void;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseHourFromSlot(slot: string): number {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(slot);
  if (!match) return 12;
  let hr = Number(match[1]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hr !== 12) hr += 12;
  if (period === 'AM' && hr === 12) hr = 0;
  return hr;
}

export function AnalyticsTab({
  patients,
  appointments,
  invoices,
  onGoToRecallTracker,
}: AnalyticsTabProps) {
  const mumbaiNow = useMemo(() => getMumbaiNowParts(), []);

  // 1. Revenue & Payment Method Breakdown
  const revenueStats = useMemo(() => {
    const totalBilled = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const collected = invoices
      .filter((i) => i.paymentStatus === 'Paid')
      .reduce((sum, i) => sum + i.total, 0);
    const pendingDues = invoices
      .filter((i) => i.paymentStatus === 'Pending')
      .reduce((sum, i) => sum + i.total, 0);

    const byMode = {
      Card: 0,
      'Apple Pay / Zelle': 0,
      Cash: 0,
    };
    invoices.forEach((inv) => {
      if (inv.paymentStatus === 'Paid') {
        byMode[inv.paymentMode] = (byMode[inv.paymentMode] ?? 0) + inv.total;
      }
    });

    const collectionRate = totalBilled > 0 ? Math.round((collected / totalBilled) * 100) : 0;
    return { totalBilled, collected, pendingDues, byMode, collectionRate };
  }, [invoices]);

  // SVG Donut calculation for Payment Modes
  const paymentDonutSegments = useMemo(() => {
    const entries: Array<{ label: string; amount: number; color: string }> = [
      { label: 'Card', amount: revenueStats.byMode.Card, color: '#0D9488' },
      { label: 'Apple Pay / Zelle', amount: revenueStats.byMode['Apple Pay / Zelle'], color: '#0F172A' },
      { label: 'Cash', amount: revenueStats.byMode.Cash, color: '#F59E0B' },
    ];
    const total = entries.reduce((s, e) => s + e.amount, 0);
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return entries.map((entry) => {
      const pct = total > 0 ? entry.amount / total : 0;
      const dashLength = pct * circumference;
      const dashOffset = -cumulative * circumference;
      cumulative += pct;
      return {
        ...entry,
        pct: Math.round(pct * 100),
        dashLength,
        dashOffset,
        circumference,
      };
    });
  }, [revenueStats.byMode]);

  // 2. Top Treatments by Revenue & Volume
  const topTreatments = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; volume: number }>();

    invoices.forEach((inv) => {
      inv.items.forEach((item) => {
        const key = item.name.trim();
        const curr = map.get(key) ?? { name: key, revenue: 0, volume: 0 };
        curr.revenue += item.amount;
        curr.volume += 1;
        map.set(key, curr);
      });
    });

    // Also include booked appointment treatments so active demand is visible
    appointments.forEach((appt) => {
      const key = appt.treatment;
      const curr = map.get(key) ?? { name: key, revenue: 0, volume: 0 };
      curr.volume += 1;
      map.set(key, curr);
    });

    const sorted = Array.from(map.values()).sort((a, b) => b.revenue - a.revenue || b.volume - a.volume);
    const maxRev = Math.max(...sorted.map((t) => t.revenue), 1);
    return sorted.slice(0, 6).map((t) => ({
      ...t,
      widthPct: t.revenue > 0 ? Math.max(8, Math.round((t.revenue / maxRev) * 100)) : 8,
    }));
  }, [appointments, invoices]);

  // 3. Patient Retention & Recall Rate
  const retentionStats = useMemo(() => {
    const totalPatients = patients.length;
    const returningPatients = patients.filter((p) => p.visits.length >= 2).length;
    const newPatients = totalPatients - returningPatients;
    const retentionPct =
      totalPatients > 0 ? Math.round((returningPatients / totalPatients) * 100) : 0;

    const inactive90Plus = patients.filter((p) => {
      const d = getPatientDaysSinceLastVisit(p, mumbaiNow.todayIso);
      return d !== null && d >= 90 && d < 180;
    });
    const overdue180Plus = patients.filter((p) => {
      const d = getPatientDaysSinceLastVisit(p, mumbaiNow.todayIso);
      return d !== null && d >= 180;
    });
    const pendingReminders = [...inactive90Plus, ...overdue180Plus].filter(
      (p) => !p.lastRecallRemindedIso
    ).length;

    return {
      totalPatients,
      returningPatients,
      newPatients,
      retentionPct,
      inactive90Count: inactive90Plus.length,
      overdue180Count: overdue180Plus.length,
      pendingReminders,
    };
  }, [mumbaiNow.todayIso, patients]);

  // 4. Appointment Conversion & Peak Hours
  const conversionAndPeakStats = useMemo(() => {
    const total = appointments.length;
    const confirmed = appointments.filter((a) => a.status === 'Confirmed').length;
    const completed = appointments.filter((a) => a.status === 'Completed').length;
    const cancelled = appointments.filter((a) => a.status === 'Cancelled').length;
    const pending = appointments.filter((a) => a.status === 'Pending').length;

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    // Peak time buckets
    const buckets = [
      { label: 'Morning (11:00–1:30)', count: 0 },
      { label: 'Afternoon (2:00–4:30)', count: 0 },
      { label: 'Evening (5:00–7:30)', count: 0 },
    ];

    appointments.forEach((appt) => {
      const hr = parseHourFromSlot(appt.timeSlot);
      if (hr < 14) buckets[0].count += 1;
      else if (hr < 17) buckets[1].count += 1;
      else buckets[2].count += 1;
    });

    // Also include historical visits for richer peak hour signal
    patients.forEach((pat) => {
      pat.visits.forEach((v) => {
        const hr = parseHourFromSlot(v.visitTime);
        if (hr < 14) buckets[0].count += 1;
        else if (hr < 17) buckets[1].count += 1;
        else buckets[2].count += 1;
      });
    });

    const maxBucket = Math.max(...buckets.map((b) => b.count), 1);
    const busiestBucket = [...buckets].sort((a, b) => b.count - a.count)[0];

    // Busiest day of week (Mon–Sat)
    const dayCounts = [1, 2, 3, 4, 5, 6].map((dow) => ({
      dow,
      label: WEEKDAY_NAMES[dow],
      count: 0,
    }));
    appointments.forEach((a) => {
      const dow = getDayOfWeekFromIso(a.dateIso);
      const target = dayCounts.find((d) => d.dow === dow);
      if (target) target.count += 1;
    });
    patients.forEach((p) => {
      p.visits.forEach((v) => {
        const dow = getDayOfWeekFromIso(v.visitDateIso);
        const target = dayCounts.find((d) => d.dow === dow);
        if (target) target.count += 1;
      });
    });
    const busiestDay = [...dayCounts].sort((a, b) => b.count - a.count)[0];

    return {
      total,
      confirmed,
      completed,
      cancelled,
      pending,
      confirmedPct: pct(confirmed),
      completedPct: pct(completed),
      cancelledPct: pct(cancelled),
      pendingPct: pct(pending),
      buckets: buckets.map((b) => ({
        ...b,
        heightPct: Math.max(15, Math.round((b.count / maxBucket) * 100)),
      })),
      busiestBucket,
      busiestDay,
    };
  }, [appointments, patients]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Revenue & Collection Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <section className="lg:col-span-7 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 space-y-3.5 sm:space-y-5">
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold text-[#0D9488] flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Revenue &amp; Collections</span>
              </p>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] mt-0.5 sm:mt-1">
                Billed vs. Pending Dues ($ USD)
              </h2>
            </div>
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[11px] sm:text-xs font-semibold text-[#0F766E] tabular-nums shrink-0">
              {revenueStats.collectionRate}% Collected
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 sm:p-4">
              <p className="text-[10px] sm:text-xs font-medium text-slate-500">Total Billed</p>
              <p className="text-sm sm:text-xl font-bold text-[#0F172A] tabular-nums mt-0.5 sm:mt-1 truncate">
                {formatCurrency(revenueStats.totalBilled)}
              </p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-[#F0FDFA] p-2.5 sm:p-4">
              <p className="text-[10px] sm:text-xs font-medium text-[#0F766E]">Paid</p>
              <p className="text-sm sm:text-xl font-bold text-[#0D9488] tabular-nums mt-0.5 sm:mt-1 truncate">
                {formatCurrency(revenueStats.collected)}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 sm:p-4">
              <p className="text-[10px] sm:text-xs font-medium text-amber-800">Pending</p>
              <p className="text-sm sm:text-xl font-bold text-amber-900 tabular-nums mt-0.5 sm:mt-1 truncate">
                {formatCurrency(revenueStats.pendingDues)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 tabular-nums">
              <span>Collection Progress</span>
              <span className="font-semibold text-[#0F172A]">
                {formatCurrency(revenueStats.collected)} / {formatCurrency(revenueStats.totalBilled)}
              </span>
            </div>
            <div className="w-full h-2.5 sm:h-3 rounded-full bg-amber-100 overflow-hidden">
              <div
                className="h-full bg-[#0D9488] rounded-full transition-all duration-300"
                style={{ width: `${revenueStats.collectionRate}%` }}
              />
            </div>
          </div>
        </section>

        {/* Payment Method Split Donut */}
        <section className="lg:col-span-5 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 flex flex-col justify-between">
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-[#0D9488]">Payment Mode Split</p>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mt-0.5 sm:mt-1">
              Card vs. Apple Pay / Zelle vs. Cash
            </h3>
          </div>

          <div className="mt-3.5 sm:mt-5 flex flex-row items-center gap-4 sm:gap-6">
            <div className="relative w-24 h-24 sm:w-32 sm:h-32 shrink-0">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r="42"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="14"
                />
                {paymentDonutSegments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="55"
                    cy="55"
                    r="42"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={`${seg.dashLength} ${seg.circumference}`}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[9px] sm:text-[10px] font-semibold text-slate-500">Paid</span>
                <span className="text-[11px] sm:text-xs font-bold text-[#0F172A] tabular-nums">
                  {formatCurrency(revenueStats.collected)}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2 sm:space-y-3 min-w-0">
              {paymentDonutSegments.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-[#0F172A] truncate">{seg.label}</span>
                  </div>
                  <div className="tabular-nums text-right shrink-0">
                    <span className="font-bold text-[#0F172A]">{formatCurrency(seg.amount)}</span>
                    <span className="text-[11px] sm:text-xs text-slate-500 ml-1">({seg.pct}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 2. Top Treatments & 3. Patient Retention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Top Treatments Horizontal Bar Breakdown */}
        <section className="lg:col-span-7 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 space-y-3.5 sm:space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold text-[#0D9488] flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Procedure Performance</span>
              </p>
              <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mt-0.5 sm:mt-1">
                Top Treatments by Revenue &amp; Volume
              </h3>
            </div>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {topTreatments.map((item) => (
              <div key={item.name} className="space-y-1 sm:space-y-1.5">
                <div className="flex items-center justify-between gap-2 sm:gap-3 text-xs sm:text-sm">
                  <span className="font-semibold text-[#0F172A] truncate">{item.name}</span>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-[11px] sm:text-xs text-slate-500">
                      {item.volume} {item.volume === 1 ? 'case' : 'cases'}
                    </span>
                    <span className="font-bold text-[#0D9488]">{formatCurrency(item.revenue)}</span>
                  </div>
                </div>
                <div className="w-full h-2 sm:h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D9488]"
                    style={{ width: `${item.widthPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Patient Retention & Recall Rate */}
        <section className="lg:col-span-5 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 flex flex-col justify-between space-y-3.5 sm:space-y-5">
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-[#0D9488] flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retention &amp; Recall Health</span>
            </p>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mt-0.5 sm:mt-1">
              New vs. Returning Patients
            </h3>

            <div className="mt-3 sm:mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 sm:p-3.5">
                <p className="text-[11px] sm:text-xs text-slate-500">New (1 visit)</p>
                <p className="text-base sm:text-xl font-bold text-[#0F172A] tabular-nums mt-0.5">
                  {retentionStats.newPatients}
                </p>
              </div>
              <div className="rounded-xl border border-teal-200 bg-[#F0FDFA] p-2.5 sm:p-3.5">
                <p className="text-[11px] sm:text-xs text-[#0F766E]">Returning (2+ visits)</p>
                <p className="text-base sm:text-xl font-bold text-[#0D9488] tabular-nums mt-0.5">
                  {retentionStats.returningPatients} ({retentionStats.retentionPct}%)
                </p>
              </div>
            </div>

            <div className="mt-3 sm:mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3 sm:p-4 space-y-1.5 sm:space-y-2 text-[11px] sm:text-xs">
              <div className="flex items-center justify-between">
                <span className="text-amber-900 font-medium">Inactive (90–179 days)</span>
                <span className="font-bold text-amber-900 tabular-nums">
                  {retentionStats.inactive90Count} patients
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-red-800 font-medium">6-Month Overdue (180+ days)</span>
                <span className="font-bold text-red-800 tabular-nums">
                  {retentionStats.overdue180Count} patients
                </span>
              </div>
              <div className="pt-1.5 sm:pt-2 border-t border-amber-200/80 flex items-center justify-between">
                <span className="text-[#0F172A] font-semibold">Pending Recall Reminders</span>
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {retentionStats.pendingReminders}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToRecallTracker}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 sm:py-3 rounded-xl transition-colors cursor-pointer"
          >
            <span>Send Pending WhatsApp Recalls</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </section>
      </div>

      {/* 4. Appointment Conversion & Peak Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <section className="lg:col-span-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 space-y-3 sm:space-y-4">
          <div>
            <p className="text-[11px] sm:text-xs font-semibold text-[#0D9488] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Appointment Conversion</span>
            </p>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mt-0.5 sm:mt-1">
              Booking Outcomes ({conversionAndPeakStats.total} Total)
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 sm:p-3">
              <p className="text-[11px] font-semibold text-amber-800">Pending</p>
              <p className="text-base sm:text-lg font-bold text-[#0F172A] tabular-nums mt-0.5 sm:mt-1">
                {conversionAndPeakStats.pending}
              </p>
              <p className="text-[11px] text-amber-800 tabular-nums">
                {conversionAndPeakStats.pendingPct}%
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-2.5 sm:p-3">
              <p className="text-[11px] font-semibold text-emerald-800">Confirmed</p>
              <p className="text-base sm:text-lg font-bold text-[#0F172A] tabular-nums mt-0.5 sm:mt-1">
                {conversionAndPeakStats.confirmed}
              </p>
              <p className="text-[11px] text-emerald-800 tabular-nums">
                {conversionAndPeakStats.confirmedPct}%
              </p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-[#F0FDFA] p-2.5 sm:p-3">
              <p className="text-[11px] font-semibold text-[#0F766E]">Completed</p>
              <p className="text-base sm:text-lg font-bold text-[#0F172A] tabular-nums mt-0.5 sm:mt-1">
                {conversionAndPeakStats.completed}
              </p>
              <p className="text-[11px] text-[#0F766E] tabular-nums">
                {conversionAndPeakStats.completedPct}%
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/60 p-2.5 sm:p-3">
              <p className="text-[11px] font-semibold text-red-700">Cancelled</p>
              <p className="text-base sm:text-lg font-bold text-[#0F172A] tabular-nums mt-0.5 sm:mt-1">
                {conversionAndPeakStats.cancelled}
              </p>
              <p className="text-[11px] text-red-700 tabular-nums">
                {conversionAndPeakStats.cancelledPct}%
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold text-[#0D9488] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chair Availability Planning</span>
              </p>
              <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mt-0.5 sm:mt-1">
                Peak Clinic Hours &amp; Busiest Slot
              </h3>
            </div>
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[11px] sm:text-xs font-semibold text-[#0F766E]">
              Peak: {conversionAndPeakStats.busiestBucket?.label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1 sm:pt-2 items-end h-28 sm:h-36">
            {conversionAndPeakStats.buckets.map((bucket) => (
              <div key={bucket.label} className="flex flex-col items-center h-full justify-end gap-1.5 sm:gap-2">
                <span className="text-[11px] sm:text-xs font-bold text-[#0F172A] tabular-nums">
                  {bucket.count} visits
                </span>
                <div className="w-full max-w-[48px] sm:max-w-[64px] flex-1 flex items-end bg-slate-100 rounded-lg sm:rounded-xl overflow-hidden">
                  <div
                    className="w-full bg-[#0D9488] rounded-t-lg sm:rounded-t-xl transition-all duration-300"
                    style={{ height: `${bucket.heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] sm:text-[11px] text-slate-600 text-center font-medium leading-tight">
                  {bucket.label}
                </span>
              </div>
            ))}
          </div>

          <p className="text-[11px] sm:text-xs text-slate-500 pt-2 border-t border-slate-100">
            Highest chair demand on{' '}
            <strong className="text-[#0F172A]">
              {conversionAndPeakStats.busiestDay?.label ?? 'Weekdays'}
            </strong>{' '}
            — consider reserving extra buffer slots during{' '}
            <strong className="text-[#0F172A]">
              {conversionAndPeakStats.busiestBucket?.label}
            </strong>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
