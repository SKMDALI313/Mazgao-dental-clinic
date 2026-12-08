import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, MessageCircle, Search } from 'lucide-react';
import { formatIsoDateReadable, getMumbaiNowParts } from '../../data/clinicData';
import {
  type PatientRecord,
  buildPatientWhatsAppUrl,
  buildWhatsAppRecallText,
  formatMobileDisplay,
  getPatientDaysSinceLastVisit,
  getPatientLastVisit,
  hasMissedFollowUp,
} from '../../data/clinicStore';

interface RecallTrackerTabProps {
  patients: PatientRecord[];
  onOpenPatientProfile: (patientId: string) => void;
  onMarkRecallSent: (patientId: string) => void;
}

type RecallFilter = 'all' | '6month' | 'inactive90' | 'missed';

export function RecallTrackerTab({
  patients,
  onOpenPatientProfile,
  onMarkRecallSent,
}: RecallTrackerTabProps) {
  const mumbaiNow = useMemo(() => getMumbaiNowParts(), []);
  const [filter, setFilter] = useState<RecallFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const enrichedPatients = useMemo(() => {
    return patients
      .map((patient) => {
        const lastVisit = getPatientLastVisit(patient);
        const daysAgo = getPatientDaysSinceLastVisit(patient, mumbaiNow.todayIso);
        const missedFollowUp = hasMissedFollowUp(patient, mumbaiNow.todayIso);
        return {
          patient,
          lastVisit,
          daysAgo,
          missedFollowUp,
        };
      })
      .sort((a, b) => (b.daysAgo ?? -1) - (a.daysAgo ?? -1));
  }, [mumbaiNow.todayIso, patients]);

  const counts = useMemo(() => {
    return {
      all: enrichedPatients.length,
      sixMonth: enrichedPatients.filter((item) => item.daysAgo !== null && item.daysAgo >= 180)
        .length,
      inactive90: enrichedPatients.filter((item) => item.daysAgo !== null && item.daysAgo >= 90)
        .length,
      missed: enrichedPatients.filter((item) => item.missedFollowUp).length,
    };
  }, [enrichedPatients]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedPatients.filter((item) => {
      if (filter === '6month' && !(item.daysAgo !== null && item.daysAgo >= 180)) return false;
      if (filter === 'inactive90' && !(item.daysAgo !== null && item.daysAgo >= 90)) return false;
      if (filter === 'missed' && !item.missedFollowUp) return false;
      if (q) {
        return (
          item.patient.name.toLowerCase().includes(q) ||
          item.patient.mobile.includes(q) ||
          (item.lastVisit?.solution.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [enrichedPatients, filter, searchQuery]);

  function renderInactivityBadge(daysAgo: number | null, missedFollowUp: boolean) {
    if (daysAgo === null) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
          New Patient
        </span>
      );
    }

    if (daysAgo >= 180) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200 tabular-nums">
          <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{daysAgo} days ago</span>
        </span>
      );
    }

    if (daysAgo >= 90 || missedFollowUp) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
          <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{daysAgo === 0 ? 'Today' : `${daysAgo} days ago`}</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#F0FDFA] text-[#0F766E] border border-teal-200 tabular-nums">
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{daysAgo === 0 ? 'Visited Today' : `${daysAgo} days ago`}</span>
      </span>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-3.5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Patient Recall &amp; Inactive Tracker
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Automatically tracks days since each patient&apos;s last clinical visit for 1-click
              WhatsApp recall reminders.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search patient or treatment..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>
        </div>

        {/* 4 Recall Filter Tabs */}
        <div className="px-3.5 sm:px-6 py-2.5 sm:py-3.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              filter === 'all'
                ? 'bg-[#0F172A] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0F172A]'
            }`}
          >
            All Patients ({counts.all})
          </button>

          <button
            type="button"
            onClick={() => setFilter('6month')}
            className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              filter === '6month'
                ? 'bg-[#0F172A] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0F172A]'
            }`}
          >
            6-Month Due (180+d) ({counts.sixMonth})
          </button>

          <button
            type="button"
            onClick={() => setFilter('inactive90')}
            className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              filter === 'inactive90'
                ? 'bg-[#0F172A] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0F172A]'
            }`}
          >
            Inactive 90+d ({counts.inactive90})
          </button>

          <button
            type="button"
            onClick={() => setFilter('missed')}
            className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              filter === 'missed'
                ? 'bg-[#0F172A] text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-[#0F172A]'
            }`}
          >
            Missed Follow-Ups ({counts.missed})
          </button>
        </div>

        {filteredList.length === 0 ? (
          <div className="p-8 sm:p-10 text-center">
            <p className="text-sm font-semibold text-[#0F172A]">
              No patients match this recall segment.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try switching to &ldquo;All Patients&rdquo; or clearing your search query.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredList.map(({ patient, lastVisit, daysAgo, missedFollowUp }) => {
                const recallHref = buildPatientWhatsAppUrl(
                  patient.mobile,
                  buildWhatsAppRecallText(patient, daysAgo, missedFollowUp)
                );
                const sentRecently = Boolean(patient.lastRecallRemindedIso);

                return (
                  <div key={patient.id} className="p-3 sm:p-4 space-y-2.5 bg-white">
                    <div className="flex items-start justify-between gap-2.5">
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenPatientProfile(patient.id)}
                          className="font-bold text-sm sm:text-base text-[#0F172A] hover:text-[#0D9488] hover:underline underline-offset-4 cursor-pointer text-left"
                        >
                          {patient.name}
                        </button>
                        <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums mt-0.5">
                          {formatMobileDisplay(patient.mobile)}
                        </p>
                      </div>
                      {renderInactivityBadge(daysAgo, missedFollowUp)}
                    </div>

                    <div className="rounded-lg sm:rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 text-[11px] sm:text-xs space-y-0.5">
                      <p className="font-medium text-[#0F172A]">
                        {lastVisit?.solution ?? 'Consultation scheduled (no visits logged)'}
                      </p>
                      <p className="text-slate-500 tabular-nums">
                        Last visit: {lastVisit ? formatIsoDateReadable(lastVisit.visitDateIso) : '—'}
                      </p>
                      {missedFollowUp && lastVisit?.nextFollowUpIso && (
                        <p className="font-semibold text-amber-700 tabular-nums">
                          Follow-up due: {formatIsoDateReadable(lastVisit.nextFollowUpIso)}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={recallHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onMarkRecallSent(patient.id)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold px-2.5 py-2 rounded-lg sm:rounded-xl transition-colors min-h-[36px] ${
                          sentRecently
                            ? 'bg-[#F0FDFA] text-[#0F766E] border border-teal-200'
                            : 'bg-[#0D9488] hover:bg-[#0F766E] text-white'
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {sentRecently ? 'Sent · Resend' : 'WhatsApp Recall'}
                        </span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenPatientProfile(patient.id)}
                        className="w-full py-2 px-2.5 rounded-lg sm:rounded-xl bg-slate-100 text-[11px] font-semibold text-[#0F172A] cursor-pointer min-h-[36px]"
                      >
                        Clinical Profile
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">Patient &amp; Mobile</th>
                    <th className="py-3 px-4">Last Treatment</th>
                    <th className="py-3 px-4">Last Visit Date</th>
                    <th className="py-3 px-4">Inactivity Status</th>
                    <th className="py-3 px-5 text-right">WhatsApp Recall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredList.map(({ patient, lastVisit, daysAgo, missedFollowUp }) => {
                    const recallHref = buildPatientWhatsAppUrl(
                      patient.mobile,
                      buildWhatsAppRecallText(patient, daysAgo, missedFollowUp)
                    );
                    const sentRecently = Boolean(patient.lastRecallRemindedIso);

                    return (
                      <tr key={patient.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5">
                          <button
                            type="button"
                            onClick={() => onOpenPatientProfile(patient.id)}
                            className="font-semibold text-[#0F172A] hover:text-[#0D9488] hover:underline underline-offset-4 cursor-pointer text-left"
                          >
                            {patient.name}
                          </button>
                          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                            {formatMobileDisplay(patient.mobile)}
                          </div>
                        </td>

                        <td className="py-4 px-4 max-w-xs">
                          <p className="text-slate-700 font-medium line-clamp-2">
                            {lastVisit?.solution ?? 'Consultation scheduled (no visits logged)'}
                          </p>
                          {missedFollowUp && lastVisit?.nextFollowUpIso && (
                            <p className="text-xs font-semibold text-amber-700 mt-1 tabular-nums">
                              Follow-up due: {formatIsoDateReadable(lastVisit.nextFollowUpIso)}
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap tabular-nums text-slate-700">
                          {lastVisit ? formatIsoDateReadable(lastVisit.visitDateIso) : '—'}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {renderInactivityBadge(daysAgo, missedFollowUp)}
                        </td>

                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <a
                            href={recallHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => onMarkRecallSent(patient.id)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap ${
                              sentRecently
                                ? 'bg-[#F0FDFA] text-[#0F766E] border border-teal-200'
                                : 'bg-[#0D9488] hover:bg-[#0F766E] text-white'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {sentRecently ? 'Reminder Sent' : 'Send Recall Reminder'}
                            </span>
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
