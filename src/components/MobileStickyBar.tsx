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
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2"
    >
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        <a
          href={CLINIC_INFO.phoneHref}
          className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 active:scale-[0.98] text-[#0F172A] border border-slate-200 font-semibold text-sm px-3 py-2.5 rounded-xl transition-all duration-150 min-h-[44px] whitespace-nowrap"
        >
          <Phone className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
          <span>Call Clinic</span>
        </a>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] active:scale-[0.98] text-white font-semibold text-sm px-3 py-2.5 rounded-xl transition-all duration-150 min-h-[44px] whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp Book</span>
        </a>
      </div>
    </div>
  );
}
