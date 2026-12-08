import { useState } from 'react';
import { ArrowRight, Columns2, MoveHorizontal, Sparkles } from 'lucide-react';
import beforeWhiteningImg from '../assets/images/whitening_before_mild_1796733655778.jpg';
import afterWhiteningImg from '../assets/images/whitening_after_clear_1796733401092.jpg';
import beforeAlignersImg from '../assets/images/aligners_before_clear_1796733401569.jpg';
import afterAlignersImg from '../assets/images/aligners_after_clear_1796733402435.jpg';
import beforeVeneersImg from '../assets/images/veneers_before_clear_1796733401389.jpg';
import afterVeneersImg from '../assets/images/veneers_after_clear_1796733402739.jpg';

interface BeforeAfterCase {
  id: string;
  shortTab: string;
  title: string;
  treatmentTitle: string;
  category: string;
  duration: string;
  outcomeSummary: string;
  beforeImg: string;
  afterImg: string;
  beforeAlt: string;
  afterAlt: string;
}

const BEFORE_AFTER_CASES: BeforeAfterCase[] = [
  {
    id: 'whitening',
    shortTab: '01 · Whitening',
    title: 'In-Clinic Enamel Brightening',
    treatmentTitle: 'Teeth Whitening & Smile Design',
    category: 'Cosmetic Whitening',
    duration: '1 Session (60 mins)',
    outcomeSummary:
      'Lifted everyday tea and coffee dullness by 5+ shades to a clean, natural bright white finish.',
    beforeImg: beforeWhiteningImg,
    afterImg: afterWhiteningImg,
    beforeAlt: 'Macro dental photo before whitening showing mild warm-yellow enamel discoloration',
    afterAlt: 'Macro dental photo after clinical whitening showing bright clean white teeth',
  },
  {
    id: 'veneers',
    shortTab: '02 · Veneers',
    title: 'Gap Closure & Porcelain Veneers',
    treatmentTitle: 'Dental Implants & Crowns',
    category: 'Smile Restoration',
    duration: '2 Visits · Digital Scan',
    outcomeSummary:
      'Closed wide front spacing and repaired chipped incisal edges with seamless natural porcelain veneers.',
    beforeImg: beforeVeneersImg,
    afterImg: afterVeneersImg,
    beforeAlt: 'Macro dental photo before veneers showing wide front tooth gap and chipped edge',
    afterAlt: 'Macro dental photo after porcelain veneers showing closed gap and even symmetrical teeth',
  },
  {
    id: 'aligners',
    shortTab: '03 · Aligners',
    title: 'Clear Aligner Arch Alignment',
    treatmentTitle: 'Braces & Clear Aligners',
    category: 'Orthodontics',
    duration: '6 Months · 14 Trays',
    outcomeSummary:
      'Aligned rotated canines, closed dark gaps, and balanced bite symmetry using discreet clear aligners.',
    beforeImg: beforeAlignersImg,
    afterImg: afterAlignersImg,
    beforeAlt: 'Macro dental photo before clear aligners showing spacing, crowding, and uneven teeth',
    afterAlt: 'Macro dental photo after clear aligners showing straight symmetrical aligned teeth',
  },
];

interface BeforeAfterCardProps {
  item: BeforeAfterCase;
  onSelectTreatment: (treatmentTitle: string) => void;
}

function BeforeAfterCard({ item, onSelectTreatment }: BeforeAfterCardProps) {
  const [viewMode, setViewMode] = useState<'slider' | 'side-by-side'>('slider');
  const [sliderPos, setSliderPos] = useState(50);
  const [beforeFailed, setBeforeFailed] = useState(false);
  const [afterFailed, setAfterFailed] = useState(false);

  return (
    <article className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between transition-colors duration-150 hover:border-teal-300">
      <div>
        {/* Comparison Visual Frame */}
        {viewMode === 'side-by-side' ? (
          <div className="grid grid-cols-2 gap-0.5 bg-slate-200">
            {/* BEFORE Photo */}
            <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
              {beforeFailed ? (
                <div className="w-full h-full flex items-center justify-center bg-slate-200 text-[11px] font-semibold text-slate-600 p-2 text-center">
                  Before
                </div>
              ) : (
                <img
                  src={item.beforeImg}
                  alt={item.beforeAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setBeforeFailed(true)}
                  className="w-full h-full object-cover block"
                />
              )}
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-900/85 text-white backdrop-blur-xs">
                Before
              </span>
            </div>

            {/* AFTER Photo */}
            <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
              {afterFailed ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#F0FDFA] text-[#0F766E] p-2 text-center">
                  <Sparkles className="w-4 h-4 mb-1" aria-hidden="true" />
                  <span className="text-[11px] font-semibold">After</span>
                </div>
              ) : (
                <img
                  src={item.afterImg}
                  alt={item.afterAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setAfterFailed(true)}
                  className="w-full h-full object-cover block"
                />
              )}
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#0D9488] text-white backdrop-blur-xs">
                After
              </span>
            </div>
          </div>
        ) : (
          <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full overflow-hidden bg-slate-100 select-none">
            {/* After Photo (Base Layer) */}
            {afterFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#F0FDFA] text-[#0F766E] p-4 text-center">
                <Sparkles className="w-6 h-6 mb-1.5" aria-hidden="true" />
                <span className="text-xs font-semibold">After Result · {item.title}</span>
              </div>
            ) : (
              <img
                src={item.afterImg}
                alt={item.afterAlt}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setAfterFailed(true)}
                className="w-full h-full object-cover block"
              />
            )}

            {/* Before Photo (Top Clipped Layer) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              {beforeFailed ? (
                <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-700 p-4 text-center text-xs font-semibold">
                  Before Photo · {item.title}
                </div>
              ) : (
                <img
                  src={item.beforeImg}
                  alt={item.beforeAlt}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setBeforeFailed(true)}
                  className="w-full h-full object-cover block"
                />
              )}
            </div>

            <span
              className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-900/85 text-white pointer-events-none transition-opacity duration-150 ${
                sliderPos < 18 ? 'opacity-0' : 'opacity-100'
              }`}
            >
              Before
            </span>
            <span
              className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#0D9488] text-white pointer-events-none transition-opacity duration-150 ${
                sliderPos > 82 ? 'opacity-0' : 'opacity-100'
              }`}
            >
              After
            </span>

            <div
              aria-hidden="true"
              className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_10px_rgba(15,23,42,0.55)] pointer-events-none"
              style={{ left: `${sliderPos}%` }}
            >
              <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#0F172A] border-2 border-[#0D9488] shadow-md">
                <MoveHorizontal className="w-4 h-4 text-[#0D9488]" />
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              aria-label={`Drag slider arrow to compare before and after photos for ${item.title}`}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-10 m-0 touch-pan-y"
            />
          </div>
        )}

        {/* Comparison Mode Switcher + Clinical Details */}
        <div className="p-3 sm:p-5 space-y-2 sm:space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-500 font-medium min-w-0">
              <span className="text-[#0F766E] font-semibold">{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums truncate">{item.duration}</span>
            </div>

            <div
              role="group"
              aria-label={`Comparison view mode for ${item.title}`}
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 border border-slate-200/70 shrink-0"
            >
              <button
                type="button"
                onClick={() => setViewMode('slider')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'slider'
                    ? 'bg-[#0D9488] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <MoveHorizontal className="w-3 h-3" aria-hidden="true" />
                <span>Slider</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('side-by-side')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'side-by-side'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Columns2 className="w-3 h-3 text-[#0D9488]" aria-hidden="true" />
                <span>Side-by-Side</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm sm:text-lg font-semibold text-[#0F172A] leading-snug">
              {item.title}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {item.outcomeSummary}
            </p>
          </div>
        </div>
      </div>

      <div className="px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="pt-2 sm:pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onSelectTreatment(item.treatmentTitle)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0D9488] hover:text-[#0F766E] transition-colors cursor-pointer py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] rounded-md"
          >
            <span>Book consultation for this result</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

interface BeforeAfterSectionProps {
  onSelectTreatment: (treatmentTitle: string) => void;
}

export function BeforeAfterSection({ onSelectTreatment }: BeforeAfterSectionProps) {
  const [mobileCaseIndex, setMobileCaseIndex] = useState(0);
  const activeMobileCase = BEFORE_AFTER_CASES[mobileCaseIndex] ?? BEFORE_AFTER_CASES[0];

  return (
    <section
      id="before-after"
      className="py-5 sm:py-16 lg:py-20 bg-slate-50/70 border-t border-slate-200/80"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-6">
          <div className="max-w-2xl">
            <p className="text-[11px] sm:text-sm font-semibold text-[#0D9488]">
              Clinical Smile Transformations
            </p>
            <h2 className="mt-0.5 sm:mt-2 text-lg sm:text-4xl font-bold text-[#0F172A] tracking-tight text-balance">
              Real Before &amp; After Results
            </h2>
            <p className="mt-1 sm:mt-3 text-xs sm:text-base text-slate-600 leading-relaxed">
              Drag the before &amp; after slider arrow left or right across each photo, or switch to
              side-by-side view to inspect real clinical results.
            </p>
          </div>

          <p className="hidden sm:block text-xs text-slate-500 font-medium shrink-0">
            Unretouched macro photography · Documented clinical cases
          </p>
        </div>

        {/* Mobile Compact Tabbed Single-Card View (< md) */}
        <div className="mt-3.5 md:hidden space-y-2.5">
          <div
            role="tablist"
            aria-label="Select dental transformation case"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white border border-slate-200"
          >
            {BEFORE_AFTER_CASES.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={mobileCaseIndex === idx}
                onClick={() => setMobileCaseIndex(idx)}
                className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  mobileCaseIndex === idx
                    ? 'bg-[#0D9488] text-white'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {item.shortTab}
              </button>
            ))}
          </div>

          <BeforeAfterCard
            key={activeMobileCase.id}
            item={activeMobileCase}
            onSelectTreatment={onSelectTreatment}
          />
        </div>

        {/* Desktop & Tablet 3-Column Grid (>= md) */}
        <div className="mt-8 hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {BEFORE_AFTER_CASES.map((item) => (
            <BeforeAfterCard
              key={item.id}
              item={item}
              onSelectTreatment={onSelectTreatment}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
