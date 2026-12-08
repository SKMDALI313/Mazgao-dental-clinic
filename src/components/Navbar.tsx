import { useState } from 'react';
import { CalendarCheck, Lock, Menu, User, X } from 'lucide-react';
import { ToothLogo } from './ToothLogo';
import { CLINIC_INFO } from '../data/clinicData';

interface NavbarProps {
  onOpenAdmin: () => void;
  onOpenPatientPortal: () => void;
}

export function Navbar({ onOpenAdmin, onOpenPatientPortal }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto h-12 md:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 md:gap-6">
        <a
          href="#top"
          className="flex items-center gap-2 text-[#0F172A] font-semibold tracking-tight text-[13px] sm:text-lg whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-lg"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F0FDFA] text-[#0D9488] border border-teal-200/80 shrink-0">
            <ToothLogo className="w-4 h-4 sm:w-5 sm:h-5" />
          </span>
          <span className="font-[var(--font-heading)]">{CLINIC_INFO.name}</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#treatments"
            className="hover:text-[#0F172A] hover:underline underline-offset-4 decoration-[#0D9488]/60 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Treatments
          </a>
          <a
            href="#before-after"
            className="hover:text-[#0F172A] hover:underline underline-offset-4 decoration-[#0D9488]/60 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Results
          </a>
          <a
            href="#why-choose-us"
            className="hover:text-[#0F172A] hover:underline underline-offset-4 decoration-[#0D9488]/60 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Why Choose Us
          </a>
          <a
            href="#timings-location"
            className="hover:text-[#0F172A] hover:underline underline-offset-4 decoration-[#0D9488]/60 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Timings &amp; Location
          </a>
        </nav>

        {/* Desktop & Tablet Actions */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPatientPortal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F172A] text-xs font-semibold px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            <User className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
            <span>Patient Login / Track Status</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDFA] hover:bg-teal-100/70 border border-teal-200 text-[#0F766E] text-xs font-semibold px-3 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            <Lock className="w-3 h-3 text-[#0D9488] shrink-0" aria-hidden="true" />
            <span>Admin Demo</span>
          </button>

          <a
            href="#book-appointment"
            className="inline-flex items-center justify-center bg-[#0D9488] hover:bg-[#0F766E] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 min-h-[38px]"
          >
            Book Appointment
          </a>
        </div>

        {/* Mobile Compact Actions (Fits 360px cleanly) */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPatientPortal}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white text-[#0F172A] text-[11px] font-semibold px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer min-h-[32px]"
          >
            <User className="w-3 h-3 text-[#0D9488] shrink-0" aria-hidden="true" />
            <span>Track Status</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-[#0F172A] cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <a
            href="#treatments"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-[#0F172A]"
          >
            Treatments
          </a>
          <a
            href="#before-after"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-[#0F172A]"
          >
            Before &amp; After
          </a>
          <a
            href="#why-choose-us"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-[#0F172A]"
          >
            Why Choose Us
          </a>
          <a
            href="#timings-location"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-medium text-[#0F172A]"
          >
            Timings &amp; Location
          </a>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
            <a
              href="#book-appointment"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 bg-[#0D9488] text-white text-xs font-semibold px-3 py-2.5 rounded-xl min-h-[40px]"
            >
              <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Book Slot</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="inline-flex items-center justify-center gap-1.5 bg-[#F0FDFA] border border-teal-200 text-[#0F766E] text-xs font-semibold px-3 py-2.5 rounded-xl cursor-pointer min-h-[40px]"
            >
              <Lock className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
              <span>Admin Demo</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
