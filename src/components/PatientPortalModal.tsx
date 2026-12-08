import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  LogOut,
  MapPin,
  MessageCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { CLINIC_INFO, buildWhatsAppUrl, formatIsoDateReadable } from '../data/clinicData';
import {
  type AppointmentRecord,
  type AppointmentStatus,
  type InvoiceRecord,
  type PatientRecord,
  formatCurrency,
  formatMobileDisplay,
  getPatientSortedVisits,
  normalizeMobile,
} from '../data/clinicStore';
import { ToothLogo } from './ToothLogo';

interface PatientPortalModalProps {
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  invoices: InvoiceRecord[];
  initialPatientId?: string | null;
  onClose: () => void;
  onBookNew: () => void;
}

const DEMO_OTP = '1234';

export function PatientPortalModal({
  patients,
  appointments,
  invoices,
  initialPatientId = null,
  onClose,
  onBookNew,
}: PatientPortalModalProps) {
  const [loggedInPatientId, setLoggedInPatientId] = useState<string | null>(initialPatientId);
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [loginError, setLoginError] = useState('');
  const [receiptInvoice, setReceiptInvoice] = useState<InvoiceRecord | null>(null);

  const activePatient = useMemo(
    () => patients.find((p) => p.id === loggedInPatientId) ?? null,
    [loggedInPatientId, patients]
  );

  const patientAppointments = useMemo(() => {
    if (!activePatient) return [];
    return appointments
      .filter((a) => a.patientId === activePatient.id || a.mobile === activePatient.mobile)
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  }, [activePatient, appointments]);

  const patientVisits = useMemo(
    () => (activePatient ? getPatientSortedVisits(activePatient) : []),
    [activePatient]
  );

  const patientInvoices = useMemo(() => {
    if (!activePatient) return [];
    return invoices.filter(
      (inv) => inv.patientId === activePatient.id || inv.mobile === activePatient.mobile
    );
  }, [activePatient, invoices]);

  function findPatientByIdentifier(raw: string): PatientRecord | undefined {
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) return undefined;
    const asMobile = normalizeMobile(trimmed);
    return patients.find(
      (p) =>
        (asMobile.length === 10 && p.mobile === asMobile) ||
        (p.email && p.email.toLowerCase() === trimmed)
    );
  }

  function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const matched = findPatientByIdentifier(identifier);
    if (!matched) {
      setLoginError(
        'No patient record found for that Mobile Number or Email. Try a sample patient below or book first.'
      );
      return;
    }
    if (otp.trim() !== DEMO_OTP) {
      setLoginError('Invalid OTP. Use Demo OTP 1234 to view your appointments.');
      return;
    }
    setLoginError('');
    setLoggedInPatientId(matched.id);
  }

  function handleQuickSampleLogin(patient: PatientRecord) {
    setIdentifier(patient.mobile);
    setOtp(DEMO_OTP);
    setLoginError('');
    setLoggedInPatientId(patient.id);
  }

  function renderStatusBadge(status: AppointmentStatus) {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pending Approval</span>
          </span>
        );
      case 'Confirmed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Confirmed</span>
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F0FDFA] text-[#0F766E] border border-teal-200 whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Completed</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Cancelled</span>
          </span>
        );
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="patient-portal-title"
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5"
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xl flex flex-col">
        {/* Top Portal Header */}
        <div className="bg-[#F0FDFA] border-b border-teal-100 px-3.5 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white border border-teal-200 text-[#0D9488] shrink-0">
              <ToothLogo className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold text-[#0F766E]">Care Dental Clinic</p>
              <h2
                id="patient-portal-title"
                className="text-sm sm:text-lg font-bold text-[#0F172A] truncate"
              >
                {activePatient ? `My Appointments · ${activePatient.name}` : 'Patient Portal'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activePatient && (
              <button
                type="button"
                onClick={() => {
                  setLoggedInPatientId(null);
                  setIdentifier('');
                  setOtp('');
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 rounded-lg border border-teal-200 bg-white text-[11px] sm:text-xs font-semibold text-[#0F766E] hover:bg-teal-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Switch Patient</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close patient portal"
              className="p-1.5 sm:p-2 rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
          {!activePatient ? (
            <div className="max-w-md mx-auto space-y-4 sm:space-y-6">
              <div>
                <h3 className="text-base sm:text-xl font-bold text-[#0F172A]">
                  Track Your Appointment &amp; Receipts
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Sign in with your 10-digit mobile number or email to see real-time approval status,
                  visit summaries, and clinic bills.
                </p>
              </div>

              <div className="rounded-xl bg-[#F0FDFA] border border-teal-200 px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-[#0F766E]">
                  <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                  <span>
                    Simulated Demo OTP:{' '}
                    <strong className="font-bold text-[#0F172A] tabular-nums">1234</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOtp(DEMO_OTP)}
                  className="text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
                >
                  Fill OTP
                </button>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-3 sm:space-y-4">
                <div>
                  <label
                    htmlFor="portal-identifier"
                    className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                  >
                    10-Digit Mobile Number or Email
                  </label>
                  <input
                    id="portal-identifier"
                    type="text"
                    required
                    placeholder="e.g., 5553895678 or emily.brooks@example.com"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 text-[13px] sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488] min-h-[40px] sm:min-h-[46px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="portal-otp"
                    className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                  >
                    4-Digit Verification OTP
                  </label>
                  <input
                    id="portal-otp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    placeholder="1234"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 4));
                      if (loginError) setLoginError('');
                    }}
                    className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 text-[13px] sm:text-sm font-semibold tracking-widest text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488] min-h-[40px] sm:min-h-[46px]"
                  />
                </div>

                {loginError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-xs sm:text-sm py-2.5 sm:py-3.5 rounded-xl transition-colors cursor-pointer min-h-[40px] sm:min-h-[48px]"
                >
                  View My Appointments
                </button>
              </form>

              {/* 1-Click Sample Patient Autofill */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-slate-500">
                  Quick Demo: 1-Click Sample Patient Login
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {patients.slice(0, 3).map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleQuickSampleLogin(sample)}
                      className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-[#0D9488] hover:bg-[#F0FDFA]/60 transition-colors cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#0F172A] truncate">{sample.name}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {formatMobileDisplay(sample.mobile)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              {/* Patient Identity Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200 text-[#0D9488] shrink-0">
                    <User className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{activePatient.name}</p>
                    <p className="text-[11px] sm:text-xs text-slate-600 tabular-nums">
                      {formatMobileDisplay(activePatient.mobile)}
                      {activePatient.email ? ` · ${activePatient.email}` : ''}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBookNew();
                  }}
                  className="inline-flex items-center justify-center bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  + Book New Appointment
                </button>
              </div>

              {/* Section 1: Live Appointments */}
              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] flex items-center gap-1.5 sm:gap-2">
                    <Calendar className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                    <span>My Appointments (Live Clinic Sync)</span>
                  </h3>
                  <span className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
                    {patientAppointments.length} total
                  </span>
                </div>

                {patientAppointments.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 p-4 sm:p-6 text-center">
                    <p className="text-xs sm:text-sm font-medium text-[#0F172A]">
                      No upcoming or recent appointments found.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 sm:space-y-3">
                    {patientAppointments.map((appt) => {
                      const rescheduleHref = buildWhatsAppUrl(
                        `Hello Care Dental Clinic, I am ${activePatient.name} (${formatMobileDisplay(activePatient.mobile)}). I'd like to inquire or reschedule my appointment for ${appt.treatment} on ${formatIsoDateReadable(appt.dateIso)} at ${appt.timeSlot}.`
                      );

                      return (
                        <div
                          key={appt.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5 space-y-2.5 sm:space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
                            <div>
                              <p className="text-sm sm:text-base font-bold text-[#0F172A]">
                                {appt.treatment}
                              </p>
                              <p className="text-xs sm:text-sm font-medium text-[#0D9488] tabular-nums mt-0.5">
                                {formatIsoDateReadable(appt.dateIso)} · {appt.timeSlot}
                              </p>
                            </div>
                            {renderStatusBadge(appt.status)}
                          </div>

                          {appt.status === 'Cancelled' && appt.cancellationReason && (
                            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                              <strong>Clinic Note:</strong> {appt.cancellationReason}
                            </div>
                          )}

                          <div className="pt-2.5 sm:pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 text-[11px] sm:text-xs text-slate-600">
                            <span className="inline-flex items-start gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{CLINIC_INFO.fullAddress}</span>
                            </span>

                            <a
                              href={rescheduleHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#F0FDFA] hover:bg-teal-100/70 border border-teal-200 text-xs font-semibold text-[#0F766E] whitespace-nowrap shrink-0"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                              <span>WhatsApp Clinic / Reschedule</span>
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 2: Completed Visit Summaries */}
              <div className="space-y-2.5 sm:space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                  <span>Completed Visit Summaries ({patientVisits.length})</span>
                </h3>

                {patientVisits.length === 0 ? (
                  <p className="text-xs text-slate-500 rounded-xl border border-slate-200 p-3 sm:p-4">
                    Your clinical treatment summaries will appear here after your clinic visit.
                  </p>
                ) : (
                  <div className="space-y-2.5 sm:space-y-3">
                    {patientVisits.map((visit) => (
                      <div
                        key={visit.id}
                        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
                      >
                        <div className="bg-slate-900 text-white px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between text-[11px] sm:text-xs font-semibold tabular-nums">
                          <span>
                            {formatIsoDateReadable(visit.visitDateIso)} &bull; Visit #
                            {visit.visitNumber}
                          </span>
                          <span className="text-slate-300">{visit.visitTime}</span>
                        </div>
                        <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs sm:text-sm">
                          <div>
                            <p className="text-[11px] sm:text-xs font-semibold text-slate-500">Problem</p>
                            <p className="text-[#0F172A] mt-0.5">{visit.problem}</p>
                          </div>
                          <div>
                            <p className="text-[11px] sm:text-xs font-semibold text-[#0F766E]">
                              Treatment Given
                            </p>
                            <p className="text-[#0F172A] font-medium mt-0.5">{visit.solution}</p>
                          </div>
                        </div>
                        {(visit.notes || visit.nextFollowUpIso) && (
                          <div className="px-3 py-2 sm:px-4 sm:py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] sm:text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                            {visit.notes && <span>Advice: {visit.notes}</span>}
                            {visit.nextFollowUpIso && (
                              <span className="font-semibold text-[#0D9488] tabular-nums">
                                Follow-up: {formatIsoDateReadable(visit.nextFollowUpIso)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 3: Receipts & Bills */}
              <div className="space-y-2.5 sm:space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <Printer className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                  <span>Clinic Bills &amp; Receipts ({patientInvoices.length})</span>
                </h3>

                {patientInvoices.length === 0 ? (
                  <p className="text-xs text-slate-500 rounded-xl border border-slate-200 p-3 sm:p-4">
                    No invoices generated yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                    {patientInvoices.map((inv) => (
                      <div
                        key={inv.id}
                        className="p-3 sm:p-4 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums">
                              {inv.invoiceNumber}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold border ${
                                inv.paymentStatus === 'Paid'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {inv.paymentStatus}
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 tabular-nums">
                            {formatIsoDateReadable(inv.dateIso)} ·{' '}
                            {inv.items.map((i) => i.name).join(', ')}
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <span className="text-sm sm:text-base font-bold text-[#0F172A] tabular-nums">
                            {formatCurrency(inv.total)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setReceiptInvoice(inv)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] sm:text-xs font-semibold text-[#0F172A] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                            <span>View Receipt</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Printable Receipt Modal inside Patient Portal */}
      {receiptInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-slate-900/60 flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="w-full max-w-md rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xl">
            <div id="printable-receipt" className="p-4 sm:p-6 space-y-3 sm:space-y-4 bg-white">
              <div className="flex items-start justify-between gap-3 pb-2.5 sm:pb-3 border-b border-slate-200">
                <div>
                  <h4 className="text-sm sm:text-base font-bold text-[#0F172A]">{CLINIC_INFO.name}</h4>
                  <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">{CLINIC_INFO.shortAddress}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[11px] sm:text-xs font-bold text-[#0D9488]">{receiptInvoice.invoiceNumber}</p>
                  <p className="text-[11px] sm:text-xs text-slate-500">
                    {formatIsoDateReadable(receiptInvoice.dateIso)}
                  </p>
                </div>
              </div>

              <div className="text-[11px] sm:text-xs text-slate-700 flex justify-between bg-slate-50 p-2.5 sm:p-3 rounded-lg border border-slate-200">
                <span>
                  Patient: <strong>{receiptInvoice.patientName}</strong>
                </span>
                <span className="tabular-nums">{formatMobileDisplay(receiptInvoice.mobile)}</span>
              </div>

              <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                {receiptInvoice.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span className="text-slate-700">{item.name}</span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 sm:pt-3 border-t border-slate-200 space-y-1 text-xs sm:text-sm tabular-nums">
                {receiptInvoice.discount > 0 && (
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(receiptInvoice.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-[#0F172A]">
                  <span>
                    Total {receiptInvoice.paymentStatus} ({receiptInvoice.paymentMode})
                  </span>
                  <span className="text-[#0D9488]">{formatCurrency(receiptInvoice.total)}</span>
                </div>
              </div>
            </div>

            <div className="no-print px-4 py-3 sm:px-6 sm:py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
