import { type ReactNode, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Search,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { formatIsoDateReadable } from '../../data/clinicData';
import {
  type PatientRecord,
  findSimilarPatients,
  formatMobileDisplay,
  getPatientLastVisit,
  normalizeMobile,
} from '../../data/clinicStore';

interface PatientPickerWithSafeguardsProps {
  patients: PatientRecord[];
  mode: 'existing' | 'walkin';
  onModeChange: (mode: 'existing' | 'walkin') => void;
  selectedPatientId: string;
  onSelectPatientId: (patientId: string) => void;
  walkInName: string;
  onWalkInNameChange: (name: string) => void;
  walkInMobile: string;
  onWalkInMobileChange: (mobile: string) => void;
  dismissedSignature: string;
  onDismissWarning: (signature: string) => void;
  contextLabel?: string;
  extraNewPatientFields?: ReactNode;
}

export function PatientPickerWithSafeguards({
  patients,
  mode,
  onModeChange,
  selectedPatientId,
  onSelectPatientId,
  walkInName,
  onWalkInNameChange,
  walkInMobile,
  onWalkInMobileChange,
  dismissedSignature,
  onDismissWarning,
  contextLabel = 'record',
  extraNewPatientFields,
}: PatientPickerWithSafeguardsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const walkInNameRef = useRef<HTMLInputElement>(null);
  const walkInMobileRef = useRef<HTMLInputElement>(null);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) ?? null,
    [patients, selectedPatientId]
  );

  const selectedPatientLastVisit = useMemo(
    () => (selectedPatient ? getPatientLastVisit(selectedPatient) : null),
    [selectedPatient]
  );

  // Existing mode search filtering (strict: never auto-selects!)
  const existingSearchAnalysis = useMemo(() => {
    const trimmed = searchQuery.trim();
    const qLower = trimmed.toLowerCase();
    const qDigits = normalizeMobile(trimmed);

    if (!trimmed) {
      return {
        directMatches: patients,
        similarMatches: [] as PatientRecord[],
        hasExactIdentity: true,
      };
    }

    const directMatches = patients.filter(
      (p) =>
        p.name.toLowerCase().includes(qLower) ||
        (qDigits.length >= 3 && p.mobile.includes(qDigits))
    );

    const { exactNameMatches, similarNameMatches, exactMobileMatch } =
      findSimilarPatients(patients, trimmed, trimmed);

    const directIds = new Set(directMatches.map((p) => p.id));
    const extraSimilar = [...exactNameMatches, ...similarNameMatches].filter(
      (p) => !directIds.has(p.id)
    );

    const hasExactIdentity =
      exactMobileMatch !== null ||
      patients.some((p) => p.name.trim().toLowerCase() === qLower);

    return {
      directMatches,
      similarMatches: extraSimilar,
      hasExactIdentity,
    };
  }, [patients, searchQuery]);

  // Walk-In / New mode duplicate & similarity detection
  const walkInCheck = useMemo(() => {
    const { exactMobileMatch, exactNameMatches, similarNameMatches } =
      findSimilarPatients(patients, walkInName, walkInMobile);

    const nameCandidates = [...exactNameMatches, ...similarNameMatches];
    const currentSignature = walkInName.trim().toLowerCase();
    const isNameWarningDismissed =
      currentSignature.length > 0 && dismissedSignature === currentSignature;

    return {
      exactMobileMatch,
      nameCandidates,
      currentSignature,
      showNameWarning: nameCandidates.length > 0 && !isNameWarningDismissed,
    };
  }, [dismissedSignature, patients, walkInMobile, walkInName]);

  function getLastVisitLabel(patient: PatientRecord): string {
    const lv = getPatientLastVisit(patient);
    return lv ? formatIsoDateReadable(lv.visitDateIso) : 'No prior visits';
  }

  function handleSwitchToNewFromSearch() {
    const trimmed = searchQuery.trim();
    const digitsOnly = trimmed.replace(/\D/g, '');
    const looksLikePhone = digitsOnly.length >= 6 && /^\d+$/.test(trimmed.replace(/[\s+-]/g, ''));

    onSelectPatientId('');
    onModeChange('walkin');
    onDismissWarning('');

    if (looksLikePhone) {
      onWalkInMobileChange(normalizeMobile(trimmed));
      onWalkInNameChange('');
      window.setTimeout(() => walkInNameRef.current?.focus(), 40);
    } else {
      onWalkInNameChange(trimmed);
      onWalkInMobileChange('');
      window.setTimeout(() => walkInMobileRef.current?.focus(), 40);
    }
  }

  function handleUseExistingPatient(patient: PatientRecord) {
    onSelectPatientId(patient.id);
    onModeChange('existing');
    setSearchQuery('');
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Mode Toggle */}
      <div className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1">
        <button
          type="button"
          onClick={() => onModeChange('existing')}
          className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'existing'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
          <span>Existing Patient</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onModeChange('walkin');
            onSelectPatientId('');
          }}
          className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'walkin'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-slate-600 hover:text-[#0F172A]'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
          <span>New / Walk-In</span>
        </button>
      </div>

      {/* OPTION A: Existing Patient (Strict ID Binding) */}
      {mode === 'existing' ? (
        selectedPatient ? (
          /* Locked Selected Patient Confirmation Pill */
          <div className="rounded-xl border-2 border-[#0D9488] bg-[#F0FDFA] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
              <CheckCircle2
                className="w-4 h-4 sm:w-5 sm:h-5 text-[#0D9488] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-[#0F766E]">
                  Verified Patient Selected
                </p>
                <p className="text-xs sm:text-base font-bold text-[#0F172A] mt-0.5 flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5">
                  <span>{selectedPatient.name}</span>
                  <span aria-hidden="true" className="text-slate-400">
                    &bull;
                  </span>
                  <span className="tabular-nums">{formatMobileDisplay(selectedPatient.mobile)}</span>
                  <span aria-hidden="true" className="text-slate-400">
                    &bull;
                  </span>
                  <span className="text-[11px] sm:text-sm font-medium text-slate-600 tabular-nums">
                    Last Visit: {getLastVisitLabel(selectedPatient)}
                  </span>
                </p>
                {selectedPatientLastVisit && (
                  <p className="text-[11px] sm:text-xs text-slate-600 mt-1">
                    Recent treatment:{' '}
                    <strong className="text-[#0F172A]">{selectedPatientLastVisit.solution}</strong>
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectPatientId('');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl border border-teal-300 bg-white hover:bg-teal-50 text-[11px] sm:text-xs font-semibold text-[#0F766E] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              Change
            </button>
          </div>
        ) : (
          /* Unselected Search + Explicit Click Dropdown */
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4 space-y-2.5 sm:space-y-3">
            <div>
              <label
                htmlFor="strict-patient-search"
                className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
              >
                Search &amp; Click to Select Existing Patient
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="strict-patient-search"
                  type="search"
                  placeholder="Full name or 10-digit mobile..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 sm:pl-10 sm:pr-4 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>
              <p className="mt-1 sm:mt-1.5 text-[11px] text-slate-500">
                Click a verified patient row below to lock this {contextLabel}. Typing never
                auto-selects.
              </p>
            </div>

            {/* Direct Matches List */}
            {existingSearchAnalysis.directMatches.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 max-h-48 sm:max-h-56 overflow-y-auto">
                {existingSearchAnalysis.directMatches.map((patient) => (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() => handleUseExistingPatient(patient)}
                    className="w-full text-left px-3 py-2 sm:px-4 sm:py-3 hover:bg-[#F0FDFA] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-1 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">{patient.name}</p>
                      <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
                        {formatMobileDisplay(patient.mobile)}
                      </p>
                    </div>
                    <span className="text-[11px] sm:text-xs font-medium text-slate-600 tabular-nums">
                      Last Visit: {getLastVisitLabel(patient)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Similar Existing Patients (Verify Phone Number) — shown when direct match is empty or partial tokens match */}
            {existingSearchAnalysis.similarMatches.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                  <span>Similar Existing Patients (Verify Phone Number)</span>
                </p>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 divide-y divide-amber-200/60">
                  {existingSearchAnalysis.similarMatches.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => handleUseExistingPatient(patient)}
                      className="w-full text-left px-3 py-2 sm:px-4 sm:py-3 hover:bg-amber-100/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 cursor-pointer"
                    >
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">{patient.name}</p>
                        <p className="text-[11px] sm:text-xs font-medium text-slate-700 tabular-nums">
                          {formatMobileDisplay(patient.mobile)} · Last Visit:{' '}
                          {getLastVisitLabel(patient)}
                        </p>
                      </div>
                      <span className="text-[11px] sm:text-xs font-semibold text-[#0D9488] whitespace-nowrap">
                        Select if same person &rarr;
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Prominent Switch to New Patient Button when typed name/mobile isn't an exact record */}
            {searchQuery.trim().length >= 2 && !existingSearchAnalysis.hasExactIdentity && (
              <button
                type="button"
                onClick={handleSwitchToNewFromSearch}
                className="w-full flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-teal-300 bg-[#F0FDFA] hover:bg-teal-100/70 px-3 py-2.5 sm:px-4 sm:py-3 text-left transition-colors cursor-pointer"
              >
                <div className="text-xs sm:text-sm text-[#0F172A]">
                  <span className="font-bold">&ldquo;{searchQuery.trim()}&rdquo;</span> not found in
                  existing records —{' '}
                  <span className="font-semibold text-[#0F766E]">
                    Switch to New Patient &amp; Create Profile
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        )
      ) : (
        /* OPTION B: New / Walk-In Patient */
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4 space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
            <div>
              <label
                htmlFor="new-patient-name"
                className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
              >
                New Patient Full Name
              </label>
              <input
                ref={walkInNameRef}
                id="new-patient-name"
                type="text"
                placeholder="e.g., Sophia Miller"
                value={walkInName}
                onChange={(e) => onWalkInNameChange(e.target.value)}
                className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              />
            </div>

            <div>
              <label
                htmlFor="new-patient-mobile"
                className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
              >
                10-Digit Mobile Number
              </label>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0D9488]">
                <span className="px-2.5 py-2 sm:px-3 sm:py-2.5 bg-slate-50 border-r border-slate-200 text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
                  +1
                </span>
                <input
                  ref={walkInMobileRef}
                  id="new-patient-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="5552345678"
                  value={walkInMobile}
                  onChange={(e) =>
                    onWalkInMobileChange(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs sm:text-sm text-[#0F172A] tabular-nums focus:outline-none"
                />
              </div>
            </div>
          </div>

          {extraNewPatientFields}

          {/* Exact 10-Digit Mobile Duplicate Blocker */}
          {walkInCheck.exactMobileMatch && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/90 p-3 sm:p-4 space-y-2.5 sm:space-y-3"
            >
              <div className="flex items-start gap-2 sm:gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs sm:text-sm text-red-900 space-y-1">
                  <p className="font-bold">
                    Mobile Number Already Registered ({formatMobileDisplay(walkInCheck.exactMobileMatch.mobile)})
                  </p>
                  <p>
                    This 10-digit number belongs to{' '}
                    <strong>{walkInCheck.exactMobileMatch.name}</strong> (Last Visit:{' '}
                    <span className="tabular-nums">
                      {getLastVisitLabel(walkInCheck.exactMobileMatch)}
                    </span>
                    ). To avoid duplicate records, either use their existing profile or enter a
                    different mobile number.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleUseExistingPatient(walkInCheck.exactMobileMatch!)}
                className="inline-flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] sm:text-xs font-semibold px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Yes, Use This Existing Patient ({walkInCheck.exactMobileMatch.name})</span>
              </button>
            </div>
          )}

          {/* "Did you mean an existing patient?" Alert Card for Similar / Matching Names */}
          {!walkInCheck.exactMobileMatch && walkInCheck.showNameWarning && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50/90 p-3 sm:p-4 space-y-2.5 sm:space-y-3"
            >
              <div className="flex items-start gap-2 sm:gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-xs sm:text-sm text-amber-950">
                  <p className="font-bold">Did you mean an existing patient?</p>
                  <p className="mt-0.5 text-amber-900">
                    Please verify the mobile number with the patient before creating a new profile:
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {walkInCheck.nameCandidates.slice(0, 3).map((candidate) => (
                  <div
                    key={candidate.id}
                    className="rounded-xl border border-amber-200 bg-white p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-2.5"
                  >
                    <div className="text-xs sm:text-sm">
                      <p className="font-bold text-[#0F172A]">{candidate.name}</p>
                      <p className="text-[11px] sm:text-xs text-slate-600 tabular-nums mt-0.5">
                        {formatMobileDisplay(candidate.mobile)} &bull; Last Visit:{' '}
                        {getLastVisitLabel(candidate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUseExistingPatient(candidate)}
                      className="inline-flex items-center justify-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] sm:text-xs font-semibold px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Yes, Use This Existing Patient</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-0.5 sm:pt-1">
                <button
                  type="button"
                  onClick={() => onDismissWarning(walkInCheck.currentSignature)}
                  className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl border border-amber-300 bg-white hover:bg-amber-100/60 text-[11px] sm:text-xs font-semibold text-amber-950 cursor-pointer"
                >
                  No, Continue as New Patient
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
