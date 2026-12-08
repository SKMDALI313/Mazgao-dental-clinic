import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  RotateCcw,
} from 'lucide-react';
import {
  CLINIC_HOURS_TABLE,
  CLINIC_INFO,
  TREATMENTS,
  buildWhatsAppUrl,
  formatIsoDateReadable,
  getAvailableTimeSlots,
  getClinicStatus,
  getDayOfWeekFromIso,
  getMumbaiNowParts,
  getNextValidClinicDate,
} from '../data/clinicData';
import { DatePickerField } from './DatePickerField';
import { formatMobileDisplay } from '../data/clinicStore';

interface BookingSectionProps {
  preselectedTreatment: string;
  onBookingSubmitted: (booking: BookingConfirmation) => string;
  onTrackAppointment: (patientId: string) => void;
}

interface BookingConfirmation {
  fullName: string;
  mobile: string;
  email?: string;
  treatment: string;
  dateIso: string;
  timeSlot: string;
}

const VISIT_STEPS = [
  {
    step: '01',
    title: 'Choose treatment & clinic slot',
    detail: 'Pick an available Mon–Sat slot that fits your schedule.',
  },
  {
    step: '02',
    title: 'Tap Confirm via WhatsApp',
    detail: 'Send your pre-filled summary directly to our clinic desk.',
  },
  {
    step: '03',
    title: 'Arrive 10 minutes early',
    detail: 'Visit us at 123 Wellness Plaza, Central Avenue.',
  },
];

export function BookingSection({
  preselectedTreatment,
  onBookingSubmitted,
  onTrackAppointment,
}: BookingSectionProps) {
  const mumbaiNow = useMemo(() => getMumbaiNowParts(), []);
  const clinicStatus = useMemo(() => getClinicStatus(), []);

  const defaultDate = useMemo(
    () => getNextValidClinicDate(mumbaiNow.todayIso),
    [mumbaiNow.todayIso]
  );

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [treatment, setTreatment] = useState(
    preselectedTreatment || TREATMENTS[0].title
  );
  const [preferredDate, setPreferredDate] = useState(defaultDate);
  const [timeSlot, setTimeSlot] = useState('');
  const [errors, setErrors] = useState<{
    fullName?: string;
    mobile?: string;
    email?: string;
    preferredDate?: string;
    timeSlot?: string;
  }>({});
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [confirmedPatientId, setConfirmedPatientId] = useState<string>('');

  // Sync when user clicks a treatment card in TreatmentsGrid
  useEffect(() => {
    if (preselectedTreatment) {
      setTreatment(preselectedTreatment);
      setConfirmation(null);
    }
  }, [preselectedTreatment]);

  const availableSlots = useMemo(
    () => getAvailableTimeSlots(preferredDate),
    [preferredDate]
  );

  // Keep selected time slot valid whenever date changes
  useEffect(() => {
    if (availableSlots.length === 0) {
      setTimeSlot('');
    } else if (!availableSlots.some((slot) => slot.value === timeSlot)) {
      setTimeSlot(availableSlots[0].value);
    }
  }, [availableSlots, timeSlot]);

  function handleDateChange(newIso: string) {
    setPreferredDate(newIso);
    const dow = getDayOfWeekFromIso(newIso);
    if (dow === 0) {
      setErrors((prev) => ({
        ...prev,
        preferredDate: 'Clinic is closed on Sundays. Please pick Monday–Saturday.',
      }));
    } else {
      setErrors((prev) => ({ ...prev, preferredDate: undefined, timeSlot: undefined }));
    }
  }

  function handleMobileInput(raw: string) {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 10);
    setMobile(digitsOnly);
    if (errors.mobile && digitsOnly.length === 10) {
      setErrors((prev) => ({ ...prev, mobile: undefined }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: typeof errors = {};

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }

    if (!/^\d{10}$/.test(mobile)) {
      nextErrors.mobile = 'Please enter a valid 10-digit phone number.';
    }

    const dow = getDayOfWeekFromIso(preferredDate);
    if (!preferredDate || dow === null || dow === 0 || preferredDate < mumbaiNow.todayIso) {
      nextErrors.preferredDate = 'Please select an open clinic day (Mon–Sat).';
    }

    if (!timeSlot || availableSlots.length === 0) {
      nextErrors.timeSlot =
        'No remaining slots for this date. Please pick the next available day.';
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address or leave blank.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const confirmedBooking: BookingConfirmation = {
      fullName: trimmedName,
      mobile,
      email: trimmedEmail || undefined,
      treatment,
      dateIso: preferredDate,
      timeSlot,
    };
    const linkedPatientId = onBookingSubmitted(confirmedBooking);
    setConfirmedPatientId(linkedPatientId);
    setConfirmation(confirmedBooking);
  }

  const whatsappBookingHref = confirmation
    ? buildWhatsAppUrl(
        `Hello Care Dental Clinic, I would like to book an appointment:\n• Name: ${confirmation.fullName}\n• Phone: ${formatMobileDisplay(confirmation.mobile)}\n• Treatment: ${confirmation.treatment}\n• Date: ${formatIsoDateReadable(confirmation.dateIso)}\n• Time Slot: ${confirmation.timeSlot}`
      )
    : '#';

  return (
    <section id="timings-location" className="py-5 sm:py-16 lg:py-20 bg-white">
      <div id="book-appointment" className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] sm:text-sm font-semibold text-[#0D9488]">Timings &amp; Appointments</p>
          <h2 className="mt-0.5 sm:mt-2 text-lg sm:text-4xl font-bold text-[#0F172A] tracking-tight text-balance">
            Plan Your Visit in Under a Minute
          </h2>
          <p className="mt-1 sm:mt-3 text-xs sm:text-base text-slate-600 leading-relaxed">
            Check our clinic hours, choose a convenient time slot, and confirm directly with our
            front desk on WhatsApp.
          </p>
        </div>

        <div className="mt-3.5 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-10 items-start">
          {/* Left Column on Desktop / Second on Mobile: Clinic Hours Table & Steps */}
          <div className="order-2 lg:order-1 lg:col-span-5 space-y-3 sm:space-y-6">
            {/* Clinic Hours Card */}
            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="bg-[#F0FDFA] border-b border-teal-100 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                  <h3 className="text-sm sm:text-base font-semibold text-[#0F172A]">Clinic Hours</h3>
                </div>
                <span className="text-[11px] sm:text-xs font-medium text-[#0F766E]">Demo City</span>
              </div>

              <div className="divide-y divide-slate-100">
                {CLINIC_HOURS_TABLE.map((row) => {
                  const isToday = row.dayIndices.includes(clinicStatus.dayOfWeek);
                  return (
                    <div
                      key={row.id}
                      className={`px-4 py-2.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                        isToday ? 'bg-[#F0FDFA]/50' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <span className="font-medium text-[#0F172A]">{row.daysLabel}</span>
                        {isToday && (
                          <span className="text-[11px] sm:text-xs font-semibold text-[#0D9488]">· Today</span>
                        )}
                      </div>
                      <span
                        className={`tabular-nums font-semibold ${
                          row.isClosed ? 'text-slate-500' : 'text-[#0F172A]'
                        }`}
                      >
                        {row.hoursLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step-by-Step Visit Instructions */}
            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <h3 className="text-sm sm:text-base font-semibold text-[#0F172A]">What to Expect</h3>
              <ol className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-4">
                {VISIT_STEPS.map((item) => (
                  <li key={item.step} className="flex items-start gap-2.5 sm:gap-3.5">
                    <span className="inline-flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-md sm:rounded-lg bg-[#F0FDFA] border border-teal-200/80 text-[11px] sm:text-xs font-bold text-[#0D9488] tabular-nums shrink-0 mt-0.5">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">{item.title}</p>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">{item.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-4 pt-3.5 sm:mt-6 sm:pt-5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs sm:text-sm">
                <span className="text-slate-600">Need urgent toothache relief?</span>
                <a
                  href={CLINIC_INFO.phoneHref}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap shrink-0 tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Call directly</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column on Desktop / First on Mobile: Interactive Booking Form */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-8">
              {confirmation ? (
                <div aria-live="polite" className="space-y-4 sm:space-y-6">
                  <div className="rounded-xl sm:rounded-2xl bg-[#F0FDFA] border border-teal-200 p-4 sm:p-6">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0D9488] text-white shrink-0">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#0F766E]">
                          Appointment Request Ready
                        </p>
                        <h3 className="text-xl font-bold text-[#0F172A] mt-0.5">
                          We&apos;ve Prepared Your Booking Summary
                        </h3>
                        <p className="text-sm text-slate-600 mt-1">
                          Tap &ldquo;Confirm via WhatsApp&rdquo; below to send your slot request to
                          our clinic desk for instant confirmation.
                        </p>
                      </div>
                    </div>

                    <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-teal-200/70 text-sm">
                      <div>
                        <dt className="text-xs font-medium text-slate-500">Patient Name</dt>
                        <dd className="font-semibold text-[#0F172A] mt-0.5">
                          {confirmation.fullName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">Mobile Number</dt>
                        <dd className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                          {formatMobileDisplay(confirmation.mobile)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">Treatment</dt>
                        <dd className="font-semibold text-[#0F172A] mt-0.5">
                          {confirmation.treatment}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-500">Date &amp; Time</dt>
                        <dd className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                          {formatIsoDateReadable(confirmation.dateIso)} · {confirmation.timeSlot}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                    <a
                      href={whatsappBookingHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-xs sm:text-sm px-4 py-2.5 sm:px-5 sm:py-3.5 rounded-xl transition-colors min-h-[42px] sm:min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Confirm via WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onTrackAppointment(confirmedPatientId)}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 sm:px-5 sm:py-3.5 rounded-xl transition-colors min-h-[42px] sm:min-h-[48px] cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                      <span>Track My Appointment</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmation(null)}
                      className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 font-semibold text-xs sm:text-sm px-4 py-2.5 sm:py-3.5 rounded-xl transition-colors min-h-[40px] sm:min-h-[48px] cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 text-slate-500" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-5">
                  <div className="flex items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-base sm:text-xl font-bold text-[#0F172A]">
                        Book Your Appointment
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                        No advance payment required.
                      </p>
                    </div>
                    <CalendarCheck
                      className="w-6 h-6 text-[#0D9488] shrink-0 hidden sm:block"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="e.g., Daniel Carter"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName && e.target.value.trim().length >= 2) {
                            setErrors((prev) => ({ ...prev, fullName: undefined }));
                          }
                        }}
                        className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border bg-white text-[13px] sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488] min-h-[40px] sm:min-h-[46px] ${
                          errors.fullName ? 'border-red-400' : 'border-slate-200'
                        }`}
                      />
                      {errors.fullName && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    {/* 10-digit Mobile Number */}
                    <div>
                      <label
                        htmlFor="booking-mobile"
                        className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        10-Digit Mobile Number
                      </label>
                      <div
                        className={`flex items-center rounded-xl border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0D9488] focus-within:border-[#0D9488] min-h-[40px] sm:min-h-[46px] ${
                          errors.mobile ? 'border-red-400' : 'border-slate-200'
                        }`}
                      >
                        <span className="px-3 py-2 sm:px-3.5 sm:py-3 bg-slate-50 border-r border-slate-200 text-[13px] sm:text-sm font-medium text-slate-600 tabular-nums select-none">
                          +1
                        </span>
                        <input
                          id="booking-mobile"
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]{10}"
                          maxLength={10}
                          required
                          autoComplete="tel-national"
                          placeholder="555 234 5678"
                          value={mobile}
                          onChange={(e) => handleMobileInput(e.target.value)}
                          className="w-full px-3 py-2 sm:px-3.5 sm:py-3 text-[13px] sm:text-sm text-[#0F172A] placeholder:text-slate-400 tabular-nums focus:outline-none"
                        />
                      </div>
                      {errors.mobile && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {errors.mobile}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
                    {/* Optional Email */}
                    <div>
                      <label
                        htmlFor="booking-email"
                        className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        id="booking-email"
                        type="email"
                        autoComplete="email"
                        placeholder="e.g., daniel@example.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) {
                            setErrors((prev) => ({ ...prev, email: undefined }));
                          }
                        }}
                        className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border bg-white text-[13px] sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488] min-h-[40px] sm:min-h-[46px] ${
                          errors.email ? 'border-red-400' : 'border-slate-200'
                        }`}
                      />
                      {errors.email && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {/* Treatment Dropdown */}
                    <div>
                      <label
                        htmlFor="booking-treatment"
                        className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Treatment Needed
                      </label>
                      <select
                        id="booking-treatment"
                        value={treatment}
                        onChange={(e) => setTreatment(e.target.value)}
                        className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 bg-white text-[13px] sm:text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488] min-h-[40px] sm:min-h-[46px] cursor-pointer"
                      >
                        {TREATMENTS.map((item) => (
                          <option key={item.id} value={item.title}>
                            {item.title}
                          </option>
                        ))}
                        <option value="General Consultation / Not Sure">
                          General Consultation / Not Sure
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Preferred Date & Time Slot */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 items-start">
                    <div>
                      <label
                        htmlFor="booking-date"
                        className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Preferred Date
                      </label>
                      <DatePickerField
                        id="booking-date"
                        value={preferredDate}
                        minIso={mumbaiNow.todayIso}
                        onChange={handleDateChange}
                        error={errors.preferredDate}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="booking-slot"
                        className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                      >
                        Preferred Time Slot
                      </label>
                      {availableSlots.length > 0 ? (
                        <>
                          <select
                            id="booking-slot"
                            value={timeSlot}
                            onChange={(e) => {
                              setTimeSlot(e.target.value);
                              setErrors((prev) => ({ ...prev, timeSlot: undefined }));
                            }}
                            className={`w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border bg-white text-[13px] sm:text-sm font-medium text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488] min-h-[40px] sm:min-h-[46px] cursor-pointer ${
                              errors.timeSlot ? 'border-red-400' : 'border-slate-200'
                            }`}
                          >
                            {availableSlots.map((slot) => (
                              <option key={slot.value} value={slot.value}>
                                {slot.label}
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-xs text-slate-500 tabular-nums">
                            {getDayOfWeekFromIso(preferredDate) === 6
                              ? 'Saturday hours: 11:00 AM – 3:30 PM'
                              : 'Weekday hours: 11:00 AM – 7:30 PM'}
                          </p>
                        </>
                      ) : (
                        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900 leading-relaxed">
                          No open slots left for the selected date. Please pick the next open
                          clinic day.
                        </div>
                      )}

                      {errors.timeSlot && (
                        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                          {errors.timeSlot}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-1 sm:pt-2">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] active:scale-[0.99] text-white font-semibold text-xs sm:text-base px-5 py-2.5 sm:px-6 sm:py-3.5 rounded-xl transition-all duration-150 min-h-[42px] sm:min-h-[50px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                    >
                      <span>Review &amp; Confirm Appointment</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
