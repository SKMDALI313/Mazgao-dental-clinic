import { ExternalLink, Lock, MapPin, MessageCircle, Phone, User } from 'lucide-react';
import { CLINIC_INFO, buildWhatsAppUrl } from '../data/clinicData';
import { ToothLogo } from './ToothLogo';

interface LocationFooterProps {
  onOpenAdmin: () => void;
  onOpenPatientPortal: () => void;
}

export function LocationFooter({ onOpenAdmin, onOpenPatientPortal }: LocationFooterProps) {
  const footerWhatsAppHref = buildWhatsAppUrl(
    'Hello Care Dental Clinic, I need directions or appointment details.'
  );

  return (
    <footer className="bg-slate-50 border-t border-slate-200 pt-5 pb-16 sm:pt-14 md:pb-12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        {/* Location & Directions Card */}
        <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-semibold text-[#0D9488]">
                <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Visit Care Dental Clinic</span>
              </div>

              <h2 className="mt-1 sm:mt-2 text-lg sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                Easy to Reach in Central District
              </h2>

              <p className="mt-1.5 sm:mt-3 text-xs sm:text-lg font-medium text-[#0F172A] leading-relaxed">
                {CLINIC_INFO.fullAddress}
              </p>

              <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-slate-600 leading-relaxed">
                Conveniently situated near Park Street on Central Avenue, with easy parking and
                quick access from nearby transit hubs.
              </p>

              <div className="mt-3 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                <a
                  href={CLINIC_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-[11px] sm:text-sm px-2.5 py-2 sm:px-5 sm:py-3 rounded-xl transition-colors min-h-[38px] sm:min-h-[46px] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                >
                  <span className="sm:hidden">Google Maps</span>
                  <span className="hidden sm:inline">Get Directions on Google Maps</span>
                  <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href={CLINIC_INFO.phoneHref}
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 font-semibold text-[11px] sm:text-sm px-2.5 py-2 sm:px-5 sm:py-3 rounded-xl transition-colors min-h-[38px] sm:min-h-[46px] whitespace-nowrap tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2"
                >
                  <Phone className="w-3 h-3 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
                  <span className="sm:hidden">Call Clinic</span>
                  <span className="hidden sm:inline">{CLINIC_INFO.phoneDisplay}</span>
                </a>
              </div>
            </div>

            {/* Clean Architectural Location Visual Card (no stock photos) */}
            <div className="lg:col-span-5">
              <div className="rounded-xl sm:rounded-2xl bg-[#F0FDFA] border border-teal-200/80 p-3 sm:p-6">
                <div className="flex items-start justify-between gap-3 pb-3 sm:pb-4 border-b border-teal-200/60">
                  <div>
                    <p className="text-[11px] sm:text-xs font-semibold text-[#0F766E]">Landmark &amp; Access</p>
                    <p className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5 sm:mt-1">
                      123 Wellness Plaza
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                      Central Avenue, Park Street
                    </p>
                  </div>
                  <span className="inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-white border border-teal-200 text-[#0D9488] shrink-0">
                    <MapPin className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5 text-xs sm:text-sm text-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Mon – Fri</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      11:00 AM – 7:30 PM
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Saturday</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      11:00 AM – 3:30 PM
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Sunday</span>
                    <span className="font-medium text-slate-500">Closed</span>
                  </div>
                </div>

                <div className="mt-3.5 pt-3 sm:mt-5 sm:pt-4 border-t border-teal-200/60">
                  <a
                    href={footerWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0D9488] hover:text-[#0F766E] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Message clinic desk on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Copyright Footer */}
        <div className="mt-6 pt-4 sm:mt-10 sm:pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 text-xs sm:text-sm text-slate-500">
          <div className="flex items-center gap-2 text-[#0F172A] font-semibold">
            <ToothLogo className="w-4 h-4 text-[#0D9488]" />
            <span>{CLINIC_INFO.name}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-x-5 sm:gap-y-2">
            <a href="#treatments" className="hover:text-[#0F172A] transition-colors">
              Treatments
            </a>
            <a href="#before-after" className="hover:text-[#0F172A] transition-colors">
              Before &amp; After
            </a>
            <a href="#why-choose-us" className="hover:text-[#0F172A] transition-colors">
              Why Choose Us
            </a>
            <a href="#timings-location" className="hover:text-[#0F172A] transition-colors">
              Book Appointment
            </a>
            <button
              type="button"
              onClick={onOpenPatientPortal}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0D9488] transition-colors cursor-pointer"
            >
              <User className="w-3 h-3" aria-hidden="true" />
              <span>Patient Login</span>
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-[#0D9488] transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Admin Login</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] sm:text-xs text-slate-500">
              &copy; {new Date().getFullYear()} {CLINIC_INFO.name}. Demo City.
            </p>
            <span className="inline-flex items-center rounded-full bg-[#F0FDFA] border border-teal-200 px-2.5 py-0.5 text-[11px] sm:text-xs font-semibold text-[#0F766E]">
              Made by ~ Mohammad Ali
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
