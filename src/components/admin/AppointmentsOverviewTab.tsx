import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  Clock,
  DollarSign,
  MessageCircle,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  TREATMENTS,
  formatIsoDateReadable,
  getAvailableTimeSlots,
  getMumbaiNowParts,
} from '../../data/clinicData';
import {
  type AppointmentRecord,
  type AppointmentStatus,
  type InvoiceRecord,
  type PatientRecord,
  buildPatientWhatsAppUrl,
  buildWhatsAppConfirmText,
  findSimilarPatients,
  formatCurrency,
  formatMobileDisplay,
  getPatientDaysSinceLastVisit,
  getPatientLastVisit,
  normalizeMobile,
} from '../../data/clinicStore';
import { PatientPickerWithSafeguards } from './PatientPickerWithSafeguards';

interface AppointmentsOverviewTabProps {
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  invoices: InvoiceRecord[];
  onOpenPatientProfile: (patientId: string) => void;
  onUpdateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus,
    cancellationReason?: string
  ) => void;
  onAddWalkInPatient: (input: {
    mode: 'existing' | 'walkin';
    patientId?: string;
    name: string;
    mobile: string;
    age?: string;
    gender?: 'Male' | 'Female' | 'Other' | '';
    treatment: string;
    dateIso: string;
    timeSlot: string;
    status: AppointmentStatus;
  }) => void;
}

type FilterOption = 'All' | 'Today' | 'Pending' | 'Confirmed' | 'Completed';

export function AppointmentsOverviewTab({
  patients,
  appointments,
  invoices,
  onOpenPatientProfile,
  onUpdateAppointmentStatus,
  onAddWalkInPatient,
}: AppointmentsOverviewTabProps) {
  const mumbaiNow = useMemo(() => getMumbaiNowParts(), []);
  const [filter, setFilter] = useState<FilterOption>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showWalkInModal, setShowWalkInModal] = useState(false);

  // Cancel reason modal state
  const [cancelTargetAppt, setCancelTargetAppt] = useState<AppointmentRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Walk-in form state with strict patient safeguards
  const [walkInMode, setWalkInMode] = useState<'existing' | 'walkin'>('walkin');
  const [walkInSelectedPatientId, setWalkInSelectedPatientId] = useState('');
  const [walkInName, setWalkInName] = useState('');
  const [walkInMobile, setWalkInMobile] = useState('');
  const [walkInDismissedSig, setWalkInDismissedSig] = useState('');
  const [walkInConfirmModalOpen, setWalkInConfirmModalOpen] = useState(false);

  const [walkInAge, setWalkInAge] = useState('');
  const [walkInGender, setWalkInGender] = useState<'Male' | 'Female' | 'Other' | ''>('');
  const [walkInTreatment, setWalkInTreatment] = useState(TREATMENTS[0].title);
  const [walkInSlot, setWalkInSlot] = useState('11:30 AM');
  const [walkInStatus, setWalkInStatus] = useState<AppointmentStatus>('Confirmed');
  const [walkInError, setWalkInError] = useState('');

  const walkInSelectedPatient = useMemo(
    () => patients.find((p) => p.id === walkInSelectedPatientId) ?? null,
    [patients, walkInSelectedPatientId]
  );

  const walkInDuplicateCheck = useMemo(() => {
    if (walkInMode !== 'walkin') {
      return {
        exactMobileMatch: null as PatientRecord | null,
        nameCandidates: [] as PatientRecord[],
        hasUnresolvedWarning: false,
      };
    }
    const { exactMobileMatch, exactNameMatches, similarNameMatches } =
      findSimilarPatients(patients, walkInName, walkInMobile);
    const nameCandidates = [...exactNameMatches, ...similarNameMatches];
    const sig = walkInName.trim().toLowerCase();
    const isDismissed = sig.length > 0 && walkInDismissedSig === sig;

    return {
      exactMobileMatch,
      nameCandidates,
      hasUnresolvedWarning:
        exactMobileMatch !== null || (nameCandidates.length > 0 && !isDismissed),
    };
  }, [patients, walkInDismissedSig, walkInMobile, walkInMode, walkInName]);

  const kpis = useMemo(() => {
    const todayCount = appointments.filter(
      (a) => a.dateIso === mumbaiNow.todayIso && a.status !== 'Cancelled'
    ).length;

    const pendingCount = appointments.filter((a) => a.status === 'Pending').length;

    const overdueCount = patients.filter((p) => {
      const days = getPatientDaysSinceLastVisit(p, mumbaiNow.todayIso);
      return days !== null && days >= 90;
    }).length;

    const revenueTotal = invoices
      .filter((inv) => inv.paymentStatus === 'Paid')
      .reduce((sum, inv) => sum + inv.total, 0);

    return { todayCount, pendingCount, overdueCount, revenueTotal };
  }, [appointments, invoices, mumbaiNow.todayIso, patients]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...appointments]
      .sort((a, b) => {
        if (a.dateIso !== b.dateIso) return b.dateIso.localeCompare(a.dateIso);
        return b.createdAtIso.localeCompare(a.createdAtIso);
      })
      .filter((appt) => {
        if (filter === 'Today' && appt.dateIso !== mumbaiNow.todayIso) return false;
        if (filter === 'Pending' && appt.status !== 'Pending') return false;
        if (filter === 'Confirmed' && appt.status !== 'Confirmed') return false;
        if (filter === 'Completed' && appt.status !== 'Completed') return false;
        if (q) {
          return (
            appt.patientName.toLowerCase().includes(q) ||
            appt.mobile.includes(q) ||
            appt.treatment.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [appointments, filter, mumbaiNow.todayIso, searchQuery]);

  function openWalkIn() {
    const slots = getAvailableTimeSlots(mumbaiNow.todayIso);
    const defaultSlot = slots[0]?.value ?? '11:30 AM';
    setWalkInMode('walkin');
    setWalkInSelectedPatientId('');
    setWalkInName('');
    setWalkInMobile('');
    setWalkInDismissedSig('');
    setWalkInConfirmModalOpen(false);
    setWalkInAge('');
    setWalkInGender('');
    setWalkInTreatment(TREATMENTS[0].title);
    setWalkInSlot(defaultSlot);
    setWalkInStatus('Confirmed');
    setWalkInError('');
    setShowWalkInModal(true);
  }

  function commitWalkIn(
    overrideMode?: 'existing' | 'walkin',
    overridePatient?: PatientRecord
  ) {
    const modeToUse = overrideMode ?? walkInMode;
    const patientToUse = overridePatient ?? walkInSelectedPatient;

    if (modeToUse === 'existing') {
      if (!patientToUse) {
        setWalkInError('Please select a verified existing patient from the list.');
        return;
      }
      onAddWalkInPatient({
        mode: 'existing',
        patientId: patientToUse.id,
        name: patientToUse.name,
        mobile: patientToUse.mobile,
        treatment: walkInTreatment,
        dateIso: mumbaiNow.todayIso,
        timeSlot: walkInSlot,
        status: walkInStatus,
      });
      setShowWalkInModal(false);
      return;
    }

    const cleanMobile = normalizeMobile(walkInMobile);
    if (walkInName.trim().length < 2) {
      setWalkInError('Please enter the patient’s full name.');
      return;
    }
    if (cleanMobile.length !== 10) {
      setWalkInError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (walkInDuplicateCheck.exactMobileMatch) {
      setWalkInError(
        `Mobile ${formatMobileDisplay(
          walkInDuplicateCheck.exactMobileMatch.mobile
        )} is already registered to ${walkInDuplicateCheck.exactMobileMatch.name}.`
      );
      return;
    }

    onAddWalkInPatient({
      mode: 'walkin',
      name: walkInName.trim(),
      mobile: cleanMobile,
      age: walkInAge.trim() || undefined,
      gender: walkInGender || undefined,
      treatment: walkInTreatment,
      dateIso: mumbaiNow.todayIso,
      timeSlot: walkInSlot,
      status: walkInStatus,
    });
    setShowWalkInModal(false);
  }

  function handleWalkInSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (walkInMode === 'existing') {
      commitWalkIn('existing');
      return;
    }

    const cleanMobile = normalizeMobile(walkInMobile);
    if (walkInName.trim().length < 2) {
      setWalkInError('Please enter the patient’s full name.');
      return;
    }
    if (cleanMobile.length !== 10) {
      setWalkInError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (walkInDuplicateCheck.hasUnresolvedWarning) {
      setWalkInConfirmModalOpen(true);
      return;
    }

    commitWalkIn('walkin');
  }

  function handleConfirmCancel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cancelTargetAppt) return;
    onUpdateAppointmentStatus(
      cancelTargetAppt.id,
      'Cancelled',
      cancelReason.trim() || 'Rescheduled per clinic schedule.'
    );
    setCancelTargetAppt(null);
    setCancelReason('');
  }

  function renderStatusBadge(status: AppointmentStatus) {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md whitespace-nowrap">
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Pending</span>
          </span>
        );
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] border border-teal-200 px-2.5 py-0.5 rounded-md whitespace-nowrap">
            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Confirmed</span>
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md whitespace-nowrap">
            <UserCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Completed</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-md whitespace-nowrap">
            <X className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Cancelled</span>
          </span>
        );
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-tight">Today&apos;s Visits</p>
            <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 sm:mt-2.5 text-lg sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {kpis.todayCount}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500">Scheduled today</p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-tight">Pending</p>
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 sm:mt-2.5 text-lg sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {kpis.pendingCount}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500">Awaiting confirm</p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[11px] sm:text-xs font-semibold text-slate-500 leading-tight">Overdue (90d+)</p>
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600 shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 sm:mt-2.5 text-lg sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {kpis.overdueCount}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500">Recall eligible</p>
        </div>

        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-[#F0FDFA] p-3 sm:p-5">
          <div className="flex items-center justify-between gap-1.5">
            <p className="text-[11px] sm:text-xs font-semibold text-[#0F766E] leading-tight">Collected</p>
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
          </div>
          <p className="mt-1.5 sm:mt-2.5 text-lg sm:text-3xl font-bold text-[#0F172A] tabular-nums">
            {formatCurrency(kpis.revenueTotal)}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-[#0F766E]">Paid invoices</p>
        </div>
      </div>

      {/* Appointments Control Bar & Responsive List */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-3.5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Appointments Queue (Website + Walk-In Sync)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Click any patient&apos;s name to open their clinical timeline, or confirm via
              WhatsApp.
            </p>
          </div>

          <button
            type="button"
            onClick={openWalkIn}
            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] sm:min-h-[44px]"
          >
            <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span>+ Add Walk-In Patient</span>
          </button>
        </div>

        {/* Filters & Search */}
        <div className="px-3.5 sm:px-6 py-2.5 sm:py-3.5 bg-slate-50/70 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {(['All', 'Today', 'Pending', 'Confirmed', 'Completed'] as FilterOption[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0F172A]'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search patient, mobile, treatment..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 sm:pl-9 pr-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>
        </div>

        {filteredAppointments.length === 0 ? (
          <div className="p-8 sm:p-10 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">
              No appointments match this filter.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Bookings submitted on the patient homepage appear here automatically, or add a walk-in
              patient.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredAppointments.map((appt) => {
                const confirmWaHref = buildPatientWhatsAppUrl(
                  appt.mobile,
                  buildWhatsAppConfirmText(appt)
                );

                return (
                  <div key={appt.id} className="p-3 space-y-2.5 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenPatientProfile(appt.patientId)}
                          className="font-bold text-sm text-[#0F172A] hover:text-[#0D9488] underline-offset-4 hover:underline text-left cursor-pointer"
                        >
                          {appt.patientName}
                        </button>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatMobileDisplay(appt.mobile)} · {appt.source}
                        </p>
                      </div>
                      {renderStatusBadge(appt.status)}
                    </div>

                    <div className="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs space-y-0.5">
                      <p className="font-semibold text-[#0F172A]">{appt.treatment}</p>
                      <p className="text-[11px] text-slate-600 tabular-nums">
                        {formatIsoDateReadable(appt.dateIso)} · {appt.timeSlot}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5">
                      {appt.status === 'Pending' && (
                        <a
                          href={confirmWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onUpdateAppointmentStatus(appt.id, 'Confirmed')}
                          className="w-full inline-flex items-center justify-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] font-semibold px-3 py-2 rounded-lg min-h-[36px]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Confirm &amp; Send WhatsApp</span>
                        </a>
                      )}

                      <div className="grid grid-cols-2 gap-1.5">
                        {(appt.status === 'Pending' || appt.status === 'Confirmed') && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateAppointmentStatus(appt.id, 'Completed');
                              onOpenPatientProfile(appt.patientId);
                            }}
                            className="inline-flex items-center justify-center gap-1 bg-[#F0FDFA] text-[#0F766E] border border-teal-200 text-[11px] font-semibold px-2.5 py-2 rounded-lg cursor-pointer min-h-[36px]"
                          >
                            <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>Complete Visit</span>
                          </button>
                        )}

                        {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelTargetAppt(appt);
                              setCancelReason('');
                            }}
                            className="inline-flex items-center justify-center gap-1 bg-white text-slate-600 border border-slate-200 text-[11px] font-semibold px-2.5 py-2 rounded-lg cursor-pointer min-h-[36px]"
                          >
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPatientProfile(appt.patientId)}
                        className="w-full inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200/70 text-[#0F172A] text-[11px] font-semibold px-3 py-2 rounded-lg cursor-pointer min-h-[34px]"
                      >
                        Open Patient Profile (EMR)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">Patient</th>
                    <th className="py-3 px-4">Treatment</th>
                    <th className="py-3 px-4">Date &amp; Slot</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAppointments.map((appt) => {
                    const confirmWaHref = buildPatientWhatsAppUrl(
                      appt.mobile,
                      buildWhatsAppConfirmText(appt)
                    );

                    return (
                      <tr
                        key={appt.id}
                        className="hover:bg-slate-50/70 transition-colors align-middle"
                      >
                        <td className="py-3.5 px-5">
                          <button
                            type="button"
                            onClick={() => onOpenPatientProfile(appt.patientId)}
                            className="font-semibold text-[#0F172A] hover:text-[#0D9488] underline-offset-4 hover:underline text-left cursor-pointer"
                          >
                            {appt.patientName}
                          </button>
                          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                            {formatMobileDisplay(appt.mobile)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {appt.treatment}
                        </td>

                        <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                          <div className="font-medium text-[#0F172A]">
                            {formatIsoDateReadable(appt.dateIso)}
                          </div>
                          <div className="text-xs text-slate-500">{appt.timeSlot}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="text-xs font-medium text-slate-600">{appt.source}</span>
                        </td>

                        <td className="py-3.5 px-4">{renderStatusBadge(appt.status)}</td>

                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            {appt.status === 'Pending' && (
                              <a
                                href={confirmWaHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => onUpdateAppointmentStatus(appt.id, 'Confirmed')}
                                className="inline-flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Confirm</span>
                              </a>
                            )}

                            {(appt.status === 'Pending' || appt.status === 'Confirmed') && (
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateAppointmentStatus(appt.id, 'Completed');
                                  onOpenPatientProfile(appt.patientId);
                                }}
                                className="inline-flex items-center gap-1 bg-white hover:bg-[#F0FDFA] text-[#0F766E] border border-teal-200 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                <span>Complete Visit</span>
                              </button>
                            )}

                            {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCancelTargetAppt(appt);
                                  setCancelReason('');
                                }}
                                className="inline-flex items-center gap-1 bg-white hover:bg-red-50 text-slate-600 hover:text-red-700 border border-slate-200 hover:border-red-200 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <span>Cancel</span>
                              </button>
                            )}

                            {(appt.status === 'Completed' || appt.status === 'Cancelled') && (
                              <button
                                type="button"
                                onClick={() => onOpenPatientProfile(appt.patientId)}
                                className="text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
                              >
                                Open EMR
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Cancel Appointment Reason Modal */}
      {cancelTargetAppt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-appt-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 id="cancel-appt-title" className="text-sm sm:text-base font-bold text-[#0F172A]">
                Cancel Appointment
              </h3>
              <button
                type="button"
                onClick={() => setCancelTargetAppt(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmCancel} className="p-4 sm:p-6 space-y-3 sm:space-y-4">
              <p className="text-xs sm:text-sm text-slate-600">
                Cancelling <strong>{cancelTargetAppt.patientName}</strong>&apos;s slot on{' '}
                <strong className="tabular-nums">
                  {formatIsoDateReadable(cancelTargetAppt.dateIso)} ({cancelTargetAppt.timeSlot})
                </strong>
                .
              </p>
              <div>
                <label
                  htmlFor="cancel-reason-input"
                  className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
                >
                  Optional Clinic Note / Reason (visible in Patient Portal)
                </label>
                <input
                  id="cancel-reason-input"
                  type="text"
                  placeholder="e.g., Doctor unavailable — please pick next morning slot"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={() => setCancelTargetAppt(null)}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Keep Appointment
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Cancellation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Walk-In Patient Modal with Strict Patient Safeguards */}
      {showWalkInModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="walkin-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="bg-[#F0FDFA] border-b border-teal-100 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                <h3 id="walkin-modal-title" className="text-sm sm:text-base font-bold text-[#0F172A]">
                  Register Walk-In Visit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWalkInModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWalkInSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
              <PatientPickerWithSafeguards
                patients={patients}
                mode={walkInMode}
                onModeChange={(nextMode) => {
                  setWalkInMode(nextMode);
                  setWalkInError('');
                }}
                selectedPatientId={walkInSelectedPatientId}
                onSelectPatientId={(id) => {
                  setWalkInSelectedPatientId(id);
                  setWalkInError('');
                }}
                walkInName={walkInName}
                onWalkInNameChange={(val) => {
                  setWalkInName(val);
                  setWalkInError('');
                }}
                walkInMobile={walkInMobile}
                onWalkInMobileChange={(val) => {
                  setWalkInMobile(val);
                  setWalkInError('');
                }}
                dismissedSignature={walkInDismissedSig}
                onDismissWarning={(sig) => setWalkInDismissedSig(sig)}
                contextLabel="walk-in visit"
                extraNewPatientFields={
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label
                        htmlFor="walkin-age"
                        className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Age (Optional)
                      </label>
                      <input
                        id="walkin-age"
                        type="text"
                        inputMode="numeric"
                        placeholder="e.g., 32"
                        value={walkInAge}
                        onChange={(e) =>
                          setWalkInAge(e.target.value.replace(/\D/g, '').slice(0, 3))
                        }
                        className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="walkin-gender"
                        className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Gender (Optional)
                      </label>
                      <select
                        id="walkin-gender"
                        value={walkInGender}
                        onChange={(e) =>
                          setWalkInGender(e.target.value as 'Male' | 'Female' | 'Other' | '')
                        }
                        className="w-full px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                      >
                        <option value="">Select</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label
                    htmlFor="walkin-treatment"
                    className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                  >
                    Treatment
                  </label>
                  <select
                    id="walkin-treatment"
                    value={walkInTreatment}
                    onChange={(e) => setWalkInTreatment(e.target.value)}
                    className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  >
                    {TREATMENTS.map((t) => (
                      <option key={t.id} value={t.title}>
                        {t.title}
                      </option>
                    ))}
                    <option value="General Consultation / Not Sure">
                      General Consultation / Not Sure
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="walkin-slot"
                    className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                  >
                    Time Slot (Today)
                  </label>
                  <input
                    id="walkin-slot"
                    type="text"
                    value={walkInSlot}
                    onChange={(e) => setWalkInSlot(e.target.value)}
                    className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5">
                  Initial Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Confirmed', 'Pending', 'Completed'] as AppointmentStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setWalkInStatus(st)}
                      className={`py-1.5 sm:py-2 px-2.5 sm:px-3 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                        walkInStatus === st
                          ? 'bg-[#F0FDFA] border-[#0D9488] text-[#0F766E]'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {walkInError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {walkInError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 sm:gap-3 pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl cursor-pointer"
                >
                  Save Walk-In Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pre-submit "Did you mean?" Modal inside Walk-In Flow */}
      {walkInConfirmModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="did-you-mean-walkin-title"
          className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <h3 id="did-you-mean-walkin-title" className="text-sm sm:text-base font-bold text-[#0F172A]">
                  Did you mean an existing patient?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWalkInConfirmModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
              {walkInDuplicateCheck.exactMobileMatch ? (
                <>
                  <p className="text-xs sm:text-sm text-slate-700">
                    The 10-digit mobile number{' '}
                    <strong className="tabular-nums">
                      {formatMobileDisplay(walkInDuplicateCheck.exactMobileMatch.mobile)}
                    </strong>{' '}
                    is already registered to{' '}
                    <strong>{walkInDuplicateCheck.exactMobileMatch.name}</strong>.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5 pt-1 sm:pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const matched = walkInDuplicateCheck.exactMobileMatch!;
                        setWalkInConfirmModalOpen(false);
                        commitWalkIn('existing', matched);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 sm:py-3 rounded-xl cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Yes, Use Existing ({walkInDuplicateCheck.exactMobileMatch.name})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWalkInConfirmModalOpen(false)}
                      className="px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                    >
                      Edit Mobile Number
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs sm:text-sm text-slate-600">
                    You entered <strong>{walkInName.trim()}</strong> (
                    <span className="tabular-nums">{formatMobileDisplay(walkInMobile)}</span>).
                    Confirm if this walk-in matches an existing record:
                  </p>

                  <div className="space-y-2 sm:space-y-2.5">
                    {walkInDuplicateCheck.nameCandidates.slice(0, 3).map((candidate) => {
                      const lv = getPatientLastVisit(candidate);
                      return (
                        <div
                          key={candidate.id}
                          className="rounded-xl border border-slate-200 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                        >
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-[#0F172A]">{candidate.name}</p>
                            <p className="text-[11px] sm:text-xs text-slate-600 tabular-nums mt-0.5">
                              {formatMobileDisplay(candidate.mobile)} &bull; Last Visit:{' '}
                              {lv ? formatIsoDateReadable(lv.visitDateIso) : 'No prior visits'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setWalkInConfirmModalOpen(false);
                              commitWalkIn('existing', candidate);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Yes, Use This Existing Patient</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => setWalkInConfirmModalOpen(false)}
                      className="px-4 py-2 sm:py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Go Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWalkInDismissedSig(walkInName.trim().toLowerCase());
                        setWalkInConfirmModalOpen(false);
                        commitWalkIn('walkin');
                      }}
                      className="px-4 py-2 sm:py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      No, Continue as New Patient
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
