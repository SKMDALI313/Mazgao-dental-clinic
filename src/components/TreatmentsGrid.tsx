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
  const iconClass = 'w-5 h-5 text-[#0D9488]';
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
    <section id="treatments" className="py-14 sm:py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#0D9488]">Dental Treatments</p>
          <h2 className="mt-2 text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight text-balance">
            Comprehensive Dental Care Under One Roof
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Clear explanations before every step, modern equipment, and gentle care tailored to your
            comfort.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TREATMENTS.map((treatment) => (
            <article
              key={treatment.id}
              className="group rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between transition-colors duration-150 hover:border-teal-300"
            >
              <div>
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#F0FDFA] border border-teal-200/80">
                  <TreatmentIcon name={treatment.iconName} />
                </div>

                <h3 className="mt-4 text-lg font-semibold text-[#0F172A] leading-snug">
                  {treatment.title}
                </h3>

                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {treatment.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectTreatment(treatment.title)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488] hover:text-[#0F766E] transition-colors cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-md"
                >
                  <span>Book this treatment</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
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
