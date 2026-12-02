import { CalendarClock, FileText, MapPin, ShieldCheck } from 'lucide-react';

const CARE_PILLARS = [
  {
    id: 'sterilization',
    number: '01',
    title: 'Class-B Autoclave Sterilization',
    description:
      'Every instrument goes through ultrasonic cleaning and sealed autoclave sterilization before each patient visit.',
    icon: ShieldCheck,
  },
  {
    id: 'transparency',
    number: '02',
    title: 'Clear Treatment & Cost Plans',
    description:
      'You receive an honest explanation of options, timelines, and upfront fees before any procedure begins.',
    icon: FileText,
  },
  {
    id: 'painless',
    number: '03',
    title: 'Unhurried, Gentle Appointments',
    description:
      'Dedicated time slots with topical numbing and calm pacing so anxious patients and children feel at ease.',
    icon: CalendarClock,
  },
  {
    id: 'convenient',
    number: '04',
    title: 'Central Mazgaon & Byculla Access',
    description:
      'Located at Mazagaon Mansion on Dr. Mascarenhas Road, easily reachable from Anjeer Wadi, Dockyard Road, and Byculla.',
    icon: MapPin,
  },
];

export function WhyChooseUs() {
  return (
    <section
      id="why-choose-us"
      className="py-8 sm:py-20 bg-[#F0FDFA]/55 border-y border-slate-200/80"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-start">
          {/* Left Editorial Intro + Custom Clinical SVG Illustration */}
          <div className="lg:col-span-5">
            <p className="text-xs sm:text-sm font-semibold text-[#0D9488]">Why Choose Us</p>
            <h2 className="mt-1 sm:mt-2 text-xl sm:text-4xl font-bold text-[#0F172A] tracking-tight text-balance">
              Clinical Precision With a Calm Neighborhood Touch
            </h2>
            <p className="mt-1.5 sm:mt-3 text-[13px] sm:text-base text-slate-600 leading-relaxed">
              We designed Care Dental Clinic to feel organized, hygienic, and predictable—removing
              the guesswork and anxiety from routine and specialized dental visits.
            </p>

            {/* Clean Custom Clinical Hygiene SVG Graphic */}
            <div className="mt-4 sm:mt-7 rounded-xl sm:rounded-2xl border border-teal-200/80 bg-white p-3.5 sm:p-6">
              <svg
                viewBox="0 0 360 150"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                role="img"
                aria-label="Illustration of clinic hygiene, digital diagnostics, and patient comfort workflow"
              >
                {/* Background subtle grid */}
                <rect width="360" height="150" rx="12" fill="#F0FDFA" />
                <path
                  d="M24 75H336"
                  stroke="#99F6E4"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Step 1 Node: Sterilization Shield */}
                <g transform="translate(36, 35)">
                  <rect
                    width="64"
                    height="80"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                  />
                  <circle cx="32" cy="30" r="14" fill="#F0FDFA" stroke="#0D9488" strokeWidth="1.5" />
                  <path
                    d="M27 30L30.5 33.5L37.5 26.5"
                    stroke="#0D9488"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="16" y="54" width="32" height="5" rx="2.5" fill="#0F172A" />
                  <rect x="20" y="63" width="24" height="4" rx="2" fill="#94A3B8" />
                </g>

                {/* Step 2 Node: Digital Tooth Care */}
                <g transform="translate(148, 25)">
                  <rect
                    width="64"
                    height="100"
                    rx="14"
                    fill="#FFFFFF"
                    stroke="#0D9488"
                    strokeWidth="1.75"
                  />
                  <path
                    d="M25.5 24C21.5 24 18.5 27.2 18.5 31.8C18.5 35.8 20.2 39.4 21.4 43.4C22.4 47 23.3 53.5 26.1 53.5C28.2 53.5 29 47.9 31.7 47.9C34.4 47.9 35.2 53.5 37.3 53.5C40.1 53.5 41 47 42 43.4C43.2 39.4 44.9 35.8 44.9 31.8C44.9 27.2 41.9 24 37.9 24C35.5 24 33.7 25.1 31.7 25.1C29.7 25.1 27.9 24 25.5 24Z"
                    fill="#F0FDFA"
                    stroke="#0D9488"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M31.7 30.5V37.5M28.2 34H35.2"
                    stroke="#0D9488"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                  <rect x="14" y="67" width="36" height="5" rx="2.5" fill="#0F172A" />
                  <rect x="18" y="77" width="28" height="4" rx="2" fill="#64748B" />
                </g>

                {/* Step 3 Node: Calm Schedule */}
                <g transform="translate(260, 35)">
                  <rect
                    width="64"
                    height="80"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                  />
                  <rect
                    x="18"
                    y="18"
                    width="28"
                    height="24"
                    rx="5"
                    fill="#F0FDFA"
                    stroke="#0D9488"
                    strokeWidth="1.5"
                  />
                  <path d="M24 15V20M40 15V20M18 26H46" stroke="#0D9488" strokeWidth="1.5" strokeLinecap="round" />
                  <rect x="16" y="54" width="32" height="5" rx="2.5" fill="#0F172A" />
                  <rect x="20" y="63" width="24" height="4" rx="2" fill="#94A3B8" />
                </g>
              </svg>
              <div className="mt-2.5 sm:mt-4 flex items-center justify-between text-[11px] sm:text-xs text-slate-600 font-medium">
                <span>1. Sealed Sterilization</span>
                <span aria-hidden="true">·</span>
                <span>2. Gentle Treatment</span>
                <span aria-hidden="true">·</span>
                <span>3. Follow-Up Care</span>
              </div>
            </div>
          </div>

          {/* Right 2x2 Structured Pillars */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-5">
            {CARE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.id}
                  className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6 flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3 sm:block">
                    <div className="flex items-center justify-between gap-3 shrink-0">
                      <span className="inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-[#F0FDFA] text-[#0D9488] border border-teal-200/80">
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                      </span>
                      <span className="hidden sm:inline text-xs font-semibold text-slate-400 tabular-nums">
                        {pillar.number}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 sm:block">
                        <h3 className="sm:mt-4 text-sm sm:text-lg font-semibold text-[#0F172A]">
                          {pillar.title}
                        </h3>
                        <span className="sm:hidden text-[11px] font-semibold text-slate-400 tabular-nums">
                          {pillar.number}
                        </span>
                      </div>
                      <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
