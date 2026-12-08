import { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BellRing,
  CalendarDays,
  DollarSign,
  FileText,
  Lock,
} from 'lucide-react';
import { getClinicStatus } from '../../data/clinicData';
import {
  type AppointmentRecord,
  type AppointmentStatus,
  type BillStatus,
  type ClinicStatusOverride,
  type InvoiceLineItem,
  type InvoicePaymentStatus,
  type InvoiceRecord,
  type PatientRecord,
  type PaymentMode,
} from '../../data/clinicStore';
import { ToothLogo } from '../ToothLogo';
import { AnalyticsTab } from './AnalyticsTab';
import { AppointmentsOverviewTab } from './AppointmentsOverviewTab';
import { BillingTab } from './BillingTab';
import { PatientEmrTab } from './PatientEmrTab';
import { RecallTrackerTab } from './RecallTrackerTab';

export type AdminTabKey = 'appointments' | 'emr' | 'recall' | 'billing' | 'analytics';

interface AdminDashboardProps {
  clinicStatusOverride: ClinicStatusOverride;
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  invoices: InvoiceRecord[];
  onChangeClinicStatusOverride: (override: ClinicStatusOverride) => void;
  onUpdateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus,
    cancellationReason?: string
  ) => void;
  onAddWalkInPatient: (input: {
    mode: 'existing' | 'walkin';
    patientId?: string;
    name: string;
    mobile: string;
    age?: string;
    gender?: 'Male' | 'Female' | 'Other' | '';
    treatment: string;
    dateIso: string;
    timeSlot: string;
    status: AppointmentStatus;
  }) => void;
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
  onMarkRecallSent: (patientId: string) => void;
  onCreateInvoice: (input: {
    mode: 'existing' | 'walkin';
    patientId?: string;
    name: string;
    mobile: string;
    items: InvoiceLineItem[];
    discount: number;
    paymentMode: PaymentMode;
    paymentStatus: InvoicePaymentStatus;
  }) => InvoiceRecord;
  onToggleInvoiceStatus: (invoiceId: string) => void;
  onBackToWebsite: () => void;
  onLockAdmin: () => void;
}

const NAV_TABS: Array<{
  key: AdminTabKey;
  label: string;
  shortLabel: string;
  icon: typeof CalendarDays;
}> = [
  {
    key: 'appointments',
    label: 'Appointments & Overview',
    shortLabel: 'Appointments',
    icon: CalendarDays,
  },
  {
    key: 'emr',
    label: 'Patient Profiles (EMR)',
    shortLabel: 'Patient EMR',
    icon: FileText,
  },
  {
    key: 'recall',
    label: 'Recall & Inactive Tracker',
    shortLabel: 'Recall',
    icon: BellRing,
  },
  {
    key: 'billing',
    label: 'Billing & WhatsApp Invoices',
    shortLabel: 'Billing',
    icon: DollarSign,
  },
  {
    key: 'analytics',
    label: 'Clinic Analytics',
    shortLabel: 'Analytics',
    icon: BarChart3,
  },
];

export function AdminDashboard({
  clinicStatusOverride,
  patients,
  appointments,
  invoices,
  onChangeClinicStatusOverride,
  onUpdateAppointmentStatus,
  onAddWalkInPatient,
  onLogVisit,
  onMarkRecallSent,
  onCreateInvoice,
  onToggleInvoiceStatus,
  onBackToWebsite,
  onLockAdmin,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('appointments');
  const [selectedPatientId, setSelectedPatientId] = useState<string>(patients[0]?.id ?? '');
  const [billingPatientId, setBillingPatientId] = useState<string>('');

  const liveStatus = getClinicStatus(new Date(), clinicStatusOverride);
  const currentTabMeta = NAV_TABS.find((t) => t.key === activeTab) ?? NAV_TABS[0];

  function handleOpenPatientProfile(patientId: string) {
    setSelectedPatientId(patientId);
    setActiveTab('emr');
  }

  function handleCreateBillForPatient(patientId: string) {
    setBillingPatientId(patientId);
    setActiveTab('billing');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-[#0F172A] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F172A] text-white border-r border-slate-800">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#0D9488] text-white shrink-0">
            <ToothLogo className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">Care Dental Clinic</p>
            <p className="text-[11px] text-slate-400">Clinic Admin &amp; EMR</p>
          </div>
        </div>

        <nav aria-label="Admin sections" className="flex-1 p-3 space-y-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  if (tab.key === 'billing') setBillingPatientId('');
                  setActiveTab(tab.key);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-[#0D9488] text-white font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={onBackToWebsite}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Patient Website</span>
          </button>

          <button
            type="button"
            onClick={onLockAdmin}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lock Admin Session</span>
          </button>

          <div className="pt-2 border-t border-slate-800/80 text-center">
            <span className="inline-block text-[11px] font-semibold text-[#2DD4BF]">
              Crafted by ~ Mohammad Ali
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="px-2.5 sm:px-6 lg:px-8 h-12 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBackToWebsite}
                className="lg:hidden inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                <span>Site</span>
              </button>

              <div className="min-w-0">
                <p className="text-xs text-slate-500 hidden sm:block">
                  Care Dental Clinic &bull; Central District
                </p>
                <h1 className="text-[13px] sm:text-lg font-bold text-[#0F172A] truncate">
                  {currentTabMeta.label}
                </h1>
              </div>
            </div>

            {/* Live Clinic Open/Closed Status Toggle + Back to Website */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <div
                role="group"
                aria-label="Live clinic open or closed override"
                className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-lg sm:rounded-xl bg-slate-100 border border-slate-200"
              >
                <span className="hidden md:inline-block px-2 text-[11px] font-semibold text-slate-500">
                  Clinic:
                </span>
                {(['auto', 'open', 'closed'] as ClinicStatusOverride[]).map((mode) => {
                  const active = clinicStatusOverride === mode;
                  const label = mode === 'auto' ? 'Auto' : mode === 'open' ? 'Open' : 'Closed';
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeClinicStatusOverride(mode)}
                      className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? mode === 'closed'
                            ? 'bg-slate-800 text-white'
                            : 'bg-[#0D9488] text-white'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onBackToWebsite}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                <span>Back to Patient Website</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Scrollable Pill Bar */}
          <div className="lg:hidden px-2.5 sm:px-6 pb-2 flex items-center gap-1.5 overflow-x-auto">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    if (tab.key === 'billing') setBillingPatientId('');
                    setActiveTab(tab.key);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0D9488] text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Live Status Sync Banner */}
        <div className="px-2.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-5">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs">
            <span className="text-slate-600">
              Homepage:{' '}
              <strong className={liveStatus.isOpen ? 'text-[#0D9488]' : 'text-[#0F172A]'}>
                {liveStatus.headline}
              </strong>{' '}
              <span className="hidden sm:inline">({liveStatus.sublabel})</span>
            </span>
            <span className="text-slate-500">
              Mode:{' '}
              <strong className="text-[#0F172A]">
                {clinicStatusOverride === 'auto'
                  ? 'Auto Hours'
                  : clinicStatusOverride === 'open'
                  ? 'Override: Open'
                  : 'Override: Closed'}
              </strong>
            </span>
          </div>
        </div>

        {/* Active Tab Viewport */}
        <main className="flex-1 p-2.5 sm:p-6 lg:p-8">
          {activeTab === 'appointments' && (
            <AppointmentsOverviewTab
              patients={patients}
              appointments={appointments}
              invoices={invoices}
              onOpenPatientProfile={handleOpenPatientProfile}
              onUpdateAppointmentStatus={onUpdateAppointmentStatus}
              onAddWalkInPatient={onAddWalkInPatient}
            />
          )}

          {activeTab === 'emr' && (
            <PatientEmrTab
              patients={patients}
              invoices={invoices}
              selectedPatientId={selectedPatientId}
              onSelectPatient={setSelectedPatientId}
              onLogVisit={onLogVisit}
              onCreateBillForPatient={handleCreateBillForPatient}
            />
          )}

          {activeTab === 'recall' && (
            <RecallTrackerTab
              patients={patients}
              onOpenPatientProfile={handleOpenPatientProfile}
              onMarkRecallSent={onMarkRecallSent}
            />
          )}

          {activeTab === 'billing' && (
            <BillingTab
              patients={patients}
              invoices={invoices}
              preselectedPatientId={billingPatientId}
              onCreateInvoice={onCreateInvoice}
              onToggleInvoiceStatus={onToggleInvoiceStatus}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsTab
              patients={patients}
              appointments={appointments}
              invoices={invoices}
              onGoToRecallTracker={() => setActiveTab('recall')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
