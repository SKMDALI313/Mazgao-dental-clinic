import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  DollarSign,
  FilePlus2,
  FileText,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  User,
} from 'lucide-react';
import { formatIsoDateReadable, getMumbaiNowParts } from '../../data/clinicData';
import {
  type BillStatus,
  type InvoiceRecord,
  type PatientRecord,
  buildPatientWhatsAppUrl,
  buildWhatsAppInvoiceText,
  formatCurrency,
  formatMobileDisplay,
  getPatientDaysSinceLastVisit,
  getPatientSortedVisits,
} from '../../data/clinicStore';

interface PatientEmrTabProps {
  patients: PatientRecord[];
  invoices: InvoiceRecord[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onLogVisit: (
    patientId: string,
    visitInput: {
      problem: string;
      solution: string;
      notes?: string;
      nextFollowUpIso?: string;
      billStatus: BillStatus;
    }
  ) => void;
  onCreateBillForPatient: (patientId: string) => void;
}

type EmrSubTab = 'history' | 'log-visit' | 'bills';

export function PatientEmrTab({
  patients,
  invoices,
  selectedPatientId,
  onSelectPatient,
  onLogVisit,
  onCreateBillForPatient,
}: PatientEmrTabProps) {
  const mumbaiNow = useMemo(() => getMumbaiNowParts(), []);
  const [directorySearch, setDirectorySearch] = useState('');
  const [subTab, setSubTab] = useState<EmrSubTab>('history');
  const [expandedOlderIds, setExpandedOlderIds] = useState<Record<string, boolean>>({});

  // Log New Visit form state
  const [problem, setProblem] = useState('');
  const [solution, setSolution] = useState('');
  const [notes, setNotes] = useState('');
  const [nextFollowUpIso, setNextFollowUpIso] = useState('');
  const [billStatus, setBillStatus] = useState<BillStatus>('Pending');
  const [formError, setFormError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const filteredPatients = useMemo(() => {
    const q = directorySearch.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) => p.name.toLowerCase().includes(q) || p.mobile.includes(q)
    );
  }, [directorySearch, patients]);

  const activePatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) ?? patients[0] ?? null,
    [patients, selectedPatientId]
  );

  useEffect(() => {
    setExpandedOlderIds({});
    setSavedNotice('');
    setFormError('');
  }, [activePatient?.id]);

  const sortedVisits = useMemo(
    () => (activePatient ? getPatientSortedVisits(activePatient) : []),
    [activePatient]
  );

  const patientInvoices = useMemo(() => {
    if (!activePatient) return [];
    return invoices.filter(
      (inv) => inv.patientId === activePatient.id || inv.mobile === activePatient.mobile
    );
  }, [activePatient, invoices]);

  const daysSinceLastVisit = useMemo(
    () =>
      activePatient
        ? getPatientDaysSinceLastVisit(activePatient, mumbaiNow.todayIso)
        : null,
    [activePatient, mumbaiNow.todayIso]
  );

  function formatLastVisitedBadge(days: number | null) {
    if (days === null) return 'No visits recorded';
    if (days === 0) return 'Last Visited: Today';
    if (days === 1) return 'Last Visited: 1 day ago';
    return `Last Visited: ${days} days ago`;
  }

  function toggleOlderVisit(visitId: string) {
    setExpandedOlderIds((prev) => ({ ...prev, [visitId]: !prev[visitId] }));
  }

  function handleSaveVisit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activePatient) return;

    if (problem.trim().length < 3) {
      setFormError('Please enter the Problem / Chief Complaint.');
      return;
    }
    if (solution.trim().length < 3) {
      setFormError('Please enter the Solution / Treatment Given.');
      return;
    }

    setFormError('');
    onLogVisit(activePatient.id, {
      problem: problem.trim(),
      solution: solution.trim(),
      notes: notes.trim() || undefined,
      nextFollowUpIso: nextFollowUpIso || undefined,
      billStatus,
    });

    setProblem('');
    setSolution('');
    setNotes('');
    setNextFollowUpIso('');
    setBillStatus('Pending');
    setSubTab('history');
    setSavedNotice('New clinical visit logged with current date & time.');
    window.setTimeout(() => setSavedNotice(''), 4500);
  }

  function renderBillStatusBadge(status: BillStatus) {
    if (status === 'Paid') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
          Paid
        </span>
      );
    }
    if (status === 'Pending') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          Pending
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
        Unbilled
      </span>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      {/* Left Patient Directory Selector */}
      <aside className="lg:col-span-4 rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 bg-slate-50/60">
          <h2 className="text-xs sm:text-sm font-bold text-[#0F172A]">Patient Directory</h2>
          <div className="mt-2 relative">
            <Search
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search name or 10-digit mobile..."
              value={directorySearch}
              onChange={(e) => setDirectorySearch(e.target.value)}
              className="w-full pl-8 sm:pl-9 pr-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100 max-h-[200px] lg:max-h-[680px] overflow-y-auto">
          {filteredPatients.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 text-center">No matching patient found.</p>
          ) : (
            filteredPatients.map((patient) => {
              const isSelected = activePatient?.id === patient.id;
              const days = getPatientDaysSinceLastVisit(patient, mumbaiNow.todayIso);

              return (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => onSelectPatient(patient.id)}
                  className={`w-full text-left px-3 py-2.5 sm:px-4 sm:py-3.5 transition-colors cursor-pointer flex items-center justify-between gap-2.5 sm:gap-3 ${
                    isSelected ? 'bg-[#F0FDFA]' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs sm:text-sm font-semibold truncate ${
                        isSelected ? 'text-[#0F766E]' : 'text-[#0F172A]'
                      }`}
                    >
                      {patient.name}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums mt-0.5">
                      {formatMobileDisplay(patient.mobile)} · {patient.visits.length}{' '}
                      {patient.visits.length === 1 ? 'visit' : 'visits'}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                    {days === null ? 'New' : days === 0 ? 'Today' : `${days}d ago`}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Clinical Profile & Sub-Tabbed Workspace */}
      <div className="lg:col-span-8 space-y-4 sm:space-y-6">
        {!activePatient ? (
          <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">No patient selected</p>
          </div>
        ) : (
          <>
            {/* Compact Patient Header Card */}
            <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-[#F0FDFA] border border-teal-200 text-[#0D9488] shrink-0">
                    <User className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base sm:text-xl font-bold text-[#0F172A]">{activePatient.name}</h2>
                      {(activePatient.age || activePatient.gender) && (
                        <span className="text-xs font-medium text-slate-500">
                          {[
                            activePatient.age ? `${activePatient.age} yrs` : '',
                            activePatient.gender || '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-slate-600">
                      <span className="tabular-nums font-medium text-[#0F172A]">
                        {formatMobileDisplay(activePatient.mobile)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Total Visits: <strong>{activePatient.visits.length}</strong>
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold tabular-nums border ${
                          daysSinceLastVisit !== null && daysSinceLastVisit >= 180
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : daysSinceLastVisit !== null && daysSinceLastVisit >= 90
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-[#F0FDFA] text-[#0F766E] border-teal-200'
                        }`}
                      >
                        {formatLastVisitedBadge(daysSinceLastVisit)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 1-Click Call & WhatsApp */}
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:+1${activePatient.mobile}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] transition-colors whitespace-nowrap min-h-[38px]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                    <span>Call</span>
                  </a>

                  <a
                    href={buildPatientWhatsAppUrl(
                      activePatient.mobile,
                      `Hello ${activePatient.name}, this is Care Dental Clinic.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-[#F0FDFA] hover:bg-teal-100/70 text-xs font-semibold text-[#0F766E] transition-colors whitespace-nowrap min-h-[38px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* 3 Clean EMR Sub-Tabs */}
              <div
                role="tablist"
                aria-label="Patient clinical sections"
                className="mt-3.5 pt-3 sm:mt-5 sm:pt-4 border-t border-slate-100 flex items-center gap-1.5 sm:gap-2 overflow-x-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === 'history'}
                  onClick={() => setSubTab('history')}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'history'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Visit History ({sortedVisits.length})</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === 'log-visit'}
                  onClick={() => setSubTab('log-visit')}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'log-visit'
                      ? 'bg-[#0D9488] text-white'
                      : 'bg-[#F0FDFA] text-[#0F766E] border border-teal-200 hover:bg-teal-100/70'
                  }`}
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>+ Log New Visit</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={subTab === 'bills'}
                  onClick={() => setSubTab('bills')}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    subTab === 'bills'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Bills &amp; Receipts ({patientInvoices.length})</span>
                </button>
              </div>
            </div>

            {savedNotice && (
              <div
                role="status"
                className="rounded-xl bg-[#F0FDFA] border border-teal-200 px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm font-semibold text-[#0F766E]"
              >
                {savedNotice}
              </div>
            )}

            {/* Sub-Tab 1: Visit History (Default — Spacious Chronological Section Cards) */}
            {subTab === 'history' && (
              <div className="space-y-3.5 sm:space-y-5">
                {sortedVisits.length === 0 ? (
                  <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-center space-y-3">
                    <p className="text-sm font-semibold text-[#0F172A]">
                      No clinical visits logged yet for {activePatient.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Record their first Problem, Treatment, and Post-Care advice.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubTab('log-visit')}
                      className="inline-flex items-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
                    >
                      <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                      <span>+ Log First Visit</span>
                    </button>
                  </div>
                ) : (
                  sortedVisits.map((visit, index) => {
                    const isLatestTwo = index < 2;
                    const isExpanded = isLatestTwo || Boolean(expandedOlderIds[visit.id]);

                    return (
                      <section
                        key={visit.id}
                        aria-label={`Visit ${visit.visitNumber} on ${formatIsoDateReadable(
                          visit.visitDateIso
                        )}`}
                        className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden"
                      >
                        {/* Bold, High-Contrast Date & Visit Number Top Bar */}
                        <div className="bg-[#0F172A] text-white px-3.5 py-2.5 sm:px-6 sm:py-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                          <div className="flex items-center gap-2">
                            <Calendar
                              className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2DD4BF] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-xs sm:text-base font-bold tabular-nums">
                              {formatIsoDateReadable(visit.visitDateIso)} &bull; Visit #
                              {visit.visitNumber}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 sm:gap-3">
                            <span className="text-[11px] sm:text-xs font-medium text-slate-300 tabular-nums">
                              {visit.visitTime}
                            </span>
                            {!isLatestTwo && (
                              <button
                                type="button"
                                onClick={() => toggleOlderVisit(visit.id)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] sm:text-xs font-semibold text-white cursor-pointer"
                              >
                                <span>{isExpanded ? 'Collapse' : 'Expand'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="p-3.5 sm:p-6 space-y-3 sm:space-y-5">
                            {/* Clean 2-Column Grid: Problem Left / Solution Right */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-5">
                              <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 sm:p-4">
                                <p className="text-[11px] sm:text-xs font-semibold text-slate-500">
                                  Problem / Chief Complaint
                                </p>
                                <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm font-medium text-[#0F172A] leading-relaxed">
                                  {visit.problem}
                                </p>
                              </div>

                              <div className="rounded-xl border border-teal-200/80 bg-[#F0FDFA]/65 p-3 sm:p-4">
                                <p className="text-[11px] sm:text-xs font-semibold text-[#0F766E]">
                                  Solution / Treatment Given
                                </p>
                                <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm font-semibold text-[#0F172A] leading-relaxed">
                                  {visit.solution}
                                </p>
                              </div>
                            </div>

                            {/* Subtle Footer Row: Medicines / Follow-Up & Bill Status */}
                            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
                              <div className="space-y-1 text-slate-600">
                                <p>
                                  <strong className="text-[#0F172A] font-semibold">
                                    Medicines / Advice:
                                  </strong>{' '}
                                  {visit.notes || 'Routine oral hygiene instructions.'}
                                </p>
                                {visit.nextFollowUpIso && (
                                  <p className="text-xs font-semibold text-[#0D9488] tabular-nums">
                                    Next Follow-Up: {formatIsoDateReadable(visit.nextFollowUpIso)}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {renderBillStatusBadge(visit.billStatus)}
                                {visit.billStatus !== 'Paid' && (
                                  <button
                                    type="button"
                                    onClick={() => onCreateBillForPatient(activePatient.id)}
                                    className="text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] cursor-pointer whitespace-nowrap"
                                  >
                                    Generate Bill &rarr;
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </section>
                    );
                  })
                )}
              </div>
            )}

            {/* Sub-Tab 2: Dedicated + Log New Visit Form */}
            {subTab === 'log-visit' && (
              <form
                onSubmit={handleSaveVisit}
                className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-3.5 sm:space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                      Log New Visit for {activePatient.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 tabular-nums">
                      Automatically captures current date ({formatIsoDateReadable(mumbaiNow.todayIso)}
                      ) &amp; clinic time
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
                  <div>
                    <label
                      htmlFor="emr-problem"
                      className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                    >
                      Problem / Chief Complaint
                    </label>
                    <textarea
                      id="emr-problem"
                      rows={3}
                      required
                      placeholder="e.g., Severe sensitivity in lower right molar"
                      value={problem}
                      onChange={(e) => {
                        setProblem(e.target.value);
                        if (formError) setFormError('');
                      }}
                      className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="emr-solution"
                      className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                    >
                      Solution / Treatment Given
                    </label>
                    <textarea
                      id="emr-solution"
                      rows={3}
                      required
                      placeholder="e.g., Single-sitting Root Canal + temporary filling"
                      value={solution}
                      onChange={(e) => {
                        setSolution(e.target.value);
                        if (formError) setFormError('');
                      }}
                      className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="emr-notes"
                    className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                  >
                    Medicines / Post-Care Advice (Optional)
                  </label>
                  <input
                    id="emr-notes"
                    type="text"
                    placeholder="e.g., Warm saline rinses twice daily; avoid hard biting for 48 hrs"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
                  <div>
                    <label
                      htmlFor="emr-followup"
                      className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                    >
                      Next Follow-Up Date (Optional)
                    </label>
                    <input
                      id="emr-followup"
                      type="date"
                      min={mumbaiNow.todayIso}
                      value={nextFollowUpIso}
                      onChange={(e) => setNextFollowUpIso(e.target.value)}
                      className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="emr-bill-status"
                      className="block text-xs sm:text-sm font-medium text-[#0F172A] mb-1 sm:mb-1.5"
                    >
                      Bill Status
                    </label>
                    <select
                      id="emr-bill-status"
                      value={billStatus}
                      onChange={(e) => setBillStatus(e.target.value as BillStatus)}
                      className="w-full px-3 py-2 sm:px-4 sm:py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Unbilled">Unbilled</option>
                    </select>
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 pt-1 sm:pt-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('history')}
                    className="px-4 py-2 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl transition-colors cursor-pointer"
                  >
                    Save Visit Record
                  </button>
                </div>
              </form>
            )}

            {/* Sub-Tab 3: Bills & Receipts for This Patient */}
            {subTab === 'bills' && (
              <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="p-3.5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                      Invoices for {activePatient.name}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                      Send itemized $ receipts directly on WhatsApp or create a new invoice.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCreateBillForPatient(activePatient.id)}
                    className="inline-flex items-center justify-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    <DollarSign className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>+ New Bill for Patient</span>
                  </button>
                </div>

                {patientInvoices.length === 0 ? (
                  <div className="p-6 sm:p-8 text-center">
                    <p className="text-sm font-semibold text-[#0F172A]">
                      No invoices recorded yet
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Click &ldquo;+ New Bill for Patient&rdquo; above to generate an itemized $
                      invoice.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {patientInvoices.map((inv) => {
                      const waHref = buildPatientWhatsAppUrl(
                        inv.mobile,
                        buildWhatsAppInvoiceText(inv)
                      );
                      return (
                        <div
                          key={inv.id}
                          className="p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <span className="text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums">
                                {inv.invoiceNumber}
                              </span>
                              <span className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
                                {formatIsoDateReadable(inv.dateIso)}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold border ${
                                  inv.paymentStatus === 'Paid'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {inv.paymentStatus} · {inv.paymentMode}
                              </span>
                            </div>
                            <p className="text-[11px] sm:text-xs text-slate-600">
                              {inv.items.map((i) => `${i.name} (${formatCurrency(i.amount)})`).join(' · ')}
                            </p>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <span className="text-sm sm:text-base font-bold text-[#0F172A] tabular-nums">
                              {formatCurrency(inv.total)}
                            </span>
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-[11px] sm:text-xs font-semibold whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Send on WhatsApp</span>
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
