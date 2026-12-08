import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { CLINIC_INFO, buildWhatsAppUrl, getClinicStatus, type ClinicStatus } from '../data/clinicData';
import type { ClinicStatusOverride } from '../data/clinicStore';

interface HeroSectionProps {
  clinicStatusOverride: ClinicStatusOverride;
}

export function HeroSection({ clinicStatusOverride }: HeroSectionProps) {
  const [status, setStatus] = useState<ClinicStatus>(() =>
    getClinicStatus(new Date(), clinicStatusOverride)
  );

  useEffect(() => {
    setStatus(getClinicStatus(new Date(), clinicStatusOverride));
    const timer = window.setInterval(() => {
      setStatus(getClinicStatus(new Date(), clinicStatusOverride));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [clinicStatusOverride]);

  const quickWhatsAppUrl = buildWhatsAppUrl(
    'Hello Care Dental Clinic, I would like to inquire about an appointment.'
  );

  return (
    <section
      id="top"
      className="bg-white border-b border-slate-200/80 pt-3.5 pb-5 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-12 items-stretch">
          {/* Left Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="mb-2 sm:mb-5">
              <span className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#F0FDFA] border border-teal-200/90 px-2.5 py-0.5 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-sm font-medium text-[#0F766E]">
                <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                <span>Central District&apos;s Neighborhood Dental Clinic</span>
              </span>
            </div>

            <h1 className="text-[1.375rem] sm:text-5xl lg:text-[3.25rem] font-bold text-[#0F172A] leading-[1.18] sm:leading-[1.12] tracking-tight text-balance max-w-2xl">
              Gentle, Pain-Free Dental Care You Can Trust
            </h1>

            <p className="mt-2 sm:mt-5 text-xs sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Hospital-grade sterilization, digital diagnostics, and calm, personalized dental
              treatments designed around your comfort—right in the heart of Central District.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-3.5 sm:mt-7 grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3.5">
              <a
                href="#book-appointment"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0D9488] hover:bg-[#0F766E] active:scale-[0.98] text-white font-semibold text-xs sm:text-base px-2.5 py-2 sm:px-6 sm:py-3.5 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
              >
                <span>Book Appointment</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </a>

              <a
                href={CLINIC_INFO.phoneHref}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 hover:border-slate-300 font-semibold text-xs sm:text-base px-2.5 py-2 sm:px-6 sm:py-3.5 rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[48px] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
              >
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                <span className="sm:hidden">Call Clinic</span>
                <span className="hidden sm:inline">Call {CLINIC_INFO.phoneDisplay}</span>
              </a>
            </div>

            {/* 3 Trust Pills */}
            <ul
              aria-label="Clinic standards"
              className="mt-3 sm:mt-8 flex flex-wrap items-center gap-1.5 sm:gap-3"
            >
              <li className="inline-flex items-center gap-1 sm:gap-2 rounded-full bg-[#F0FDFA] border border-teal-200/75 px-2 py-0.5 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-sm font-medium text-[#0F172A]">
                <ShieldCheck className="w-3 h-3 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                <span>100% Sterilized</span>
              </li>
              <li className="inline-flex items-center gap-1 sm:gap-2 rounded-full bg-[#F0FDFA] border border-teal-200/75 px-2 py-0.5 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-sm font-medium text-[#0F172A]">
                <HeartHandshake className="w-3 h-3 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                <span>Painless Care</span>
              </li>
              <li className="inline-flex items-center gap-1 sm:gap-2 rounded-full bg-[#F0FDFA] border border-teal-200/75 px-2 py-0.5 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-sm font-medium text-[#0F172A]">
                <CalendarCheck className="w-3 h-3 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                <span>Same-Day Slots</span>
              </li>
            </ul>
          </div>

          {/* Right Quick Clinic Status Card */}
          <div className="lg:col-span-5 flex">
            <aside
              aria-label="Quick Clinic Status"
              className="w-full rounded-xl sm:rounded-2xl border border-slate-200 bg-white flex flex-col justify-between overflow-hidden"
            >
              {/* Soft Teal Status Header */}
              <div className="bg-[#F0FDFA] border-b border-teal-100 px-3.5 py-2.5 sm:px-6 sm:py-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#0F766E]">
                    Quick Clinic Status
                  </span>
                  <span className="text-[11px] sm:text-xs font-medium text-slate-600 tabular-nums">
                    Clinic · Local Time
                  </span>
                </div>

                <div className="mt-1.5 sm:mt-3 flex items-center sm:items-start gap-2.5 sm:gap-3">
                  <div
                    className={`inline-flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl shrink-0 ${
                      status.isOpen
                        ? 'bg-[#0D9488] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {status.isOpen ? (
                      <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    ) : (
                      <Clock className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm sm:text-xl font-bold text-[#0F172A] leading-snug">
                      {status.headline}
                    </p>
                    <p className="text-[11px] sm:text-sm text-slate-600 tabular-nums">{status.sublabel}</p>
                  </div>
                </div>
              </div>

              {/* Clinic Information Body */}
              <div className="px-3.5 py-2.5 sm:px-6 sm:py-5 space-y-2 sm:space-y-4 flex-1">
                <div className="grid grid-cols-2 sm:flex sm:items-start sm:justify-between gap-2.5 pb-2 sm:pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-[10px] sm:text-xs font-medium text-slate-500">Today&apos;s Hours</p>
                    <p className="text-[11px] sm:text-sm font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                      {status.todayHours}
                    </p>
                  </div>
                  <div className="sm:hidden text-right">
                    <p className="text-[10px] font-medium text-slate-500">Phone &amp; WhatsApp</p>
                    <a
                      href={CLINIC_INFO.phoneHref}
                      className="inline-block text-[11px] font-semibold text-[#0D9488] mt-0.5 tabular-nums"
                    >
                      {CLINIC_INFO.phoneDisplay}
                    </a>
                  </div>
                  <a
                    href="#timings-location"
                    className="hidden sm:inline-block text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap py-1"
                  >
                    Full schedule
                  </a>
                </div>

                <div className="sm:pb-4 sm:border-b sm:border-slate-100">
                  <p className="text-[10px] sm:text-xs font-medium text-slate-500">Clinic Address</p>
                  <p className="text-[11px] sm:text-sm text-[#0F172A] font-medium mt-0.5 sm:mt-1 leading-snug sm:leading-relaxed">
                    {CLINIC_INFO.fullAddress}
                  </p>
                </div>

                <div className="hidden sm:block">
                  <p className="text-xs font-medium text-slate-500">Phone &amp; WhatsApp</p>
                  <a
                    href={CLINIC_INFO.phoneHref}
                    className="inline-block text-sm font-semibold text-[#0F172A] hover:text-[#0D9488] mt-1 tabular-nums transition-colors"
                  >
                    {CLINIC_INFO.phoneDisplay}
                  </a>
                </div>
              </div>

              {/* Instant WhatsApp Inquiry Action */}
              <div className="px-3.5 pb-3 pt-0.5 sm:px-6 sm:pb-6 sm:pt-2">
                <a
                  href={quickWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-slate-800 active:scale-[0.99] text-white font-semibold text-xs sm:text-sm px-4 py-2 sm:px-5 sm:py-3.5 rounded-xl transition-all duration-150 min-h-[38px] sm:min-h-[46px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                >
                  <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                  <span>WhatsApp Inquiry</span>
                </a>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
