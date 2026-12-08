import {
  ArrowRight,
  Heart,
  Layers,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { TREATMENTS, type TreatmentItem } from '../data/clinicData';

interface TreatmentsGridProps {
  onSelectTreatment: (treatmentTitle: string) => void;
}

function TreatmentIcon({ name }: { name: TreatmentItem['iconName'] }) {
  const iconClass = 'w-4 h-4 sm:w-5 sm:h-5 text-[#0D9488]';
  switch (name) {
    case 'stethoscope':
      return <Stethoscope className={iconClass} aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className={iconClass} aria-hidden="true" />;
    case 'layers':
      return <Layers className={iconClass} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={iconClass} aria-hidden="true" />;
    case 'smile':
      return <Smile className={iconClass} aria-hidden="true" />;
    case 'heart':
      return <Heart className={iconClass} aria-hidden="true" />;
  }
}

export function TreatmentsGrid({ onSelectTreatment }: TreatmentsGridProps) {
  return (
    <section id="treatments" className="py-5 sm:py-16 lg:py-20 bg-white">
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] sm:text-sm font-semibold text-[#0D9488]">Dental Treatments</p>
          <h2 className="mt-0.5 sm:mt-2 text-lg sm:text-4xl font-bold text-[#0F172A] tracking-tight text-balance">
            Comprehensive Dental Care Under One Roof
          </h2>
          <p className="mt-1 sm:mt-3 text-xs sm:text-base text-slate-600 leading-relaxed">
            Clear explanations before every step, modern equipment, and gentle care tailored to your
            comfort.
          </p>
        </div>

        <div className="mt-3.5 sm:mt-10 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-5">
          {TREATMENTS.map((treatment) => (
            <article
              key={treatment.id}
              className="group rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-6 flex flex-col justify-between transition-colors duration-150 hover:border-teal-300"
            >
              <div>
                <div className="inline-flex items-center justify-center w-7 h-7 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-[#F0FDFA] border border-teal-200/80 shrink-0">
                  <TreatmentIcon name={treatment.iconName} />
                </div>

                <h3 className="mt-2 sm:mt-4 text-xs sm:text-lg font-semibold text-[#0F172A] leading-snug">
                  {treatment.title}
                </h3>

                <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-slate-600 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-none">
                  {treatment.description}
                </p>
              </div>

              <div className="mt-2 pt-1.5 sm:mt-5 sm:pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectTreatment(treatment.title)}
                  className="inline-flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-sm font-semibold text-[#0D9488] hover:text-[#0F766E] transition-colors cursor-pointer py-0.5 sm:py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-md"
                >
                  <span className="sm:hidden">Book slot</span>
                  <span className="hidden sm:inline">Book this treatment</span>
                  <ArrowRight
                    className="w-3 h-3 sm:w-4 sm:h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
