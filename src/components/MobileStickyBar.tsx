import { MessageCircle, Phone } from 'lucide-react';
import { CLINIC_INFO, buildWhatsAppUrl } from '../data/clinicData';

export function MobileStickyBar() {
  const whatsappHref = buildWhatsAppUrl(
    'Hello Care Dental Clinic, I would like to book a dental appointment.'
  );

  return (
    <div
      role="region"
      aria-label="Quick mobile clinic actions"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-2.5 py-1.5"
    >
      <div className="grid grid-cols-2 gap-2 max-w-md mx-auto">
        <a
          href={CLINIC_INFO.phoneHref}
          className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-50 active:scale-[0.98] text-[#0F172A] border border-slate-200 font-semibold text-xs px-2.5 py-2 rounded-lg transition-all duration-150 min-h-[38px] whitespace-nowrap"
        >
          <Phone className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
          <span>Call Clinic</span>
        </a>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] active:scale-[0.98] text-white font-semibold text-xs px-2.5 py-2 rounded-lg transition-all duration-150 min-h-[38px] whitespace-nowrap"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>WhatsApp Book</span>
        </a>
      </div>
    </div>
  );
}
