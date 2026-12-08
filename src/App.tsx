import { useEffect, useState } from 'react';
import { BookingSection } from './components/BookingSection';
import { HeroSection } from './components/HeroSection';
import { BeforeAfterSection } from './components/BeforeAfterSection';
import { LocationFooter } from './components/LocationFooter';
import { MobileStickyBar } from './components/MobileStickyBar';
import { Navbar } from './components/Navbar';
import { PatientPortalModal } from './components/PatientPortalModal';
import { TreatmentsGrid } from './components/TreatmentsGrid';
import { WhyChooseUs } from './components/WhyChooseUs';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginModal } from './components/admin/AdminLoginModal';
import { getMumbaiNowParts } from './data/clinicData';
import {
  type AppointmentRecord,
  type AppointmentStatus,
  type BillStatus,
  type ClinicDatabase,
  type ClinicStatusOverride,
  type InvoiceLineItem,
  type InvoicePaymentStatus,
  type InvoiceRecord,
  type PatientRecord,
  type PaymentMode,
  loadClinicDatabase,
  normalizeMobile,
  saveClinicDatabase,
} from './data/clinicStore';

function formatCurrentIstTime(): string {
  const { hours, minutes } = getMumbaiNowParts();
  const period = hours >= 12 ? 'PM' : 'AM';
  const hrs12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hrs12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${period}`;
}

export default function App() {
  const [db, setDb] = useState<ClinicDatabase>(() => loadClinicDatabase());
  const [selectedTreatment, setSelectedTreatment] = useState<string>('');
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isAdminView, setIsAdminView] = useState(false);

  const [showPatientPortal, setShowPatientPortal] = useState(false);
  const [portalInitialPatientId, setPortalInitialPatientId] = useState<string | null>(null);

  useEffect(() => {
    saveClinicDatabase(db);
  }, [db]);

  function handleSelectTreatment(treatmentTitle: string) {
    setSelectedTreatment(treatmentTitle);
    const target = document.getElementById('book-appointment');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleOpenAdmin() {
    if (isAdminAuthenticated) {
      setIsAdminView(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setShowAdminLogin(true);
    }
  }

  function handleLoginSuccess() {
    setIsAdminAuthenticated(true);
    setShowAdminLogin(false);
    setIsAdminView(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleOpenPatientPortal(patientId: string | null = null) {
    setPortalInitialPatientId(patientId);
    setShowPatientPortal(true);
  }

  function handleChangeClinicStatusOverride(override: ClinicStatusOverride) {
    setDb((prev) => ({
      ...prev,
      clinicStatusOverride: override,
    }));
  }

  // Website booking submission -> Smart match by 10-digit mobile (or email) + Pending appointment
  function handleWebsiteBookingSubmitted(booking: {
    fullName: string;
    mobile: string;
    email?: string;
    treatment: string;
    dateIso: string;
    timeSlot: string;
  }): string {
    const cleanMobile = normalizeMobile(booking.mobile);
    const cleanEmail = booking.email?.trim().toLowerCase();
    const { todayIso } = getMumbaiNowParts();

    const existingPatient = db.patients.find(
      (p) =>
        p.mobile === cleanMobile ||
        (cleanEmail && p.email && p.email.toLowerCase() === cleanEmail)
    );
    const resolvedPatientId = existingPatient?.id ?? `pat-${Date.now()}`;

    setDb((prev) => {
      const matchedInPrev = prev.patients.find((p) => p.id === resolvedPatientId);
      let nextPatients = prev.patients;

      if (!matchedInPrev) {
        const newPatient: PatientRecord = {
          id: resolvedPatientId,
          name: booking.fullName.trim(),
          mobile: cleanMobile,
          email: booking.email?.trim() || undefined,
          createdAtIso: todayIso,
          visits: [],
        };
        nextPatients = [newPatient, ...prev.patients];
      } else if (booking.email && !matchedInPrev.email) {
        nextPatients = prev.patients.map((p) =>
          p.id === resolvedPatientId ? { ...p, email: booking.email?.trim() } : p
        );
      }

      const newAppointment: AppointmentRecord = {
        id: `appt-${Date.now()}`,
        patientId: resolvedPatientId,
        patientName: matchedInPrev ? matchedInPrev.name : booking.fullName.trim(),
        mobile: cleanMobile,
        treatment: booking.treatment,
        dateIso: booking.dateIso,
        timeSlot: booking.timeSlot,
        source: 'Website',
        status: 'Pending',
        createdAtIso: todayIso,
      };

      return {
        ...prev,
        patients: nextPatients,
        appointments: [newAppointment, ...prev.appointments],
      };
    });

    return resolvedPatientId;
  }

  // Walk-In Patient Registration -> Strict patientId binding in existing mode, exact 10-digit mobile check in walk-in mode
  function handleAddWalkInPatient(input: {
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
  }) {
    const cleanMobile = normalizeMobile(input.mobile);
    const { todayIso } = getMumbaiNowParts();

    setDb((prev) => {
      const existingPatient =
        input.mode === 'existing' && input.patientId
          ? prev.patients.find((p) => p.id === input.patientId)
          : prev.patients.find((p) => p.mobile === cleanMobile);
      let patientId = existingPatient?.id;
      let nextPatients = prev.patients;

      if (!existingPatient) {
        patientId = `pat-${Date.now()}`;
        const newPatient: PatientRecord = {
          id: patientId,
          name: input.name.trim(),
          mobile: cleanMobile,
          age: input.age,
          gender: input.gender,
          createdAtIso: todayIso,
          visits: [],
        };
        nextPatients = [newPatient, ...prev.patients];
      }

      const newAppointment: AppointmentRecord = {
        id: `appt-${Date.now()}`,
        patientId: patientId!,
        patientName: existingPatient ? existingPatient.name : input.name.trim(),
        mobile: existingPatient ? existingPatient.mobile : cleanMobile,
        treatment: input.treatment,
        dateIso: input.dateIso,
        timeSlot: input.timeSlot,
        source: 'Walk-In',
        status: input.status,
        createdAtIso: todayIso,
      };

      return {
        ...prev,
        patients: nextPatients,
        appointments: [newAppointment, ...prev.appointments],
      };
    });
  }

  function handleUpdateAppointmentStatus(
    appointmentId: string,
    status: AppointmentStatus,
    cancellationReason?: string
  ) {
    setDb((prev) => ({
      ...prev,
      appointments: prev.appointments.map((appt) =>
        appt.id === appointmentId
          ? {
              ...appt,
              status,
              cancellationReason:
                status === 'Cancelled' ? cancellationReason : undefined,
            }
          : appt
      ),
    }));
  }

  function handleLogVisit(
    patientId: string,
    visitInput: {
      problem: string;
      solution: string;
      notes?: string;
      nextFollowUpIso?: string;
      billStatus: BillStatus;
    }
  ) {
    const { todayIso } = getMumbaiNowParts();
    const visitTime = formatCurrentIstTime();

    setDb((prev) => ({
      ...prev,
      patients: prev.patients.map((patient) => {
        if (patient.id !== patientId) return patient;
        const nextNumber =
          patient.visits.reduce((max, v) => Math.max(max, v.visitNumber), 0) + 1;
        return {
          ...patient,
          visits: [
            ...patient.visits,
            {
              id: `vis-${Date.now()}`,
              visitNumber: nextNumber,
              visitDateIso: todayIso,
              visitTime,
              problem: visitInput.problem,
              solution: visitInput.solution,
              notes: visitInput.notes,
              nextFollowUpIso: visitInput.nextFollowUpIso,
              billStatus: visitInput.billStatus,
            },
          ],
        };
      }),
    }));
  }

  function handleMarkRecallSent(patientId: string) {
    const { todayIso } = getMumbaiNowParts();
    setDb((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId ? { ...p, lastRecallRemindedIso: todayIso } : p
      ),
    }));
  }

  function handleCreateInvoice(input: {
    mode: 'existing' | 'walkin';
    patientId?: string;
    name: string;
    mobile: string;
    items: InvoiceLineItem[];
    discount: number;
    paymentMode: PaymentMode;
    paymentStatus: InvoicePaymentStatus;
  }): InvoiceRecord {
    const cleanMobile = normalizeMobile(input.mobile);
    const { todayIso, year } = getMumbaiNowParts();
    const subtotal = input.items.reduce((sum, i) => sum + i.amount, 0);
    const discount = Math.min(input.discount, subtotal);
    const total = Math.max(0, subtotal - discount);

    const matchedPatient =
      input.mode === 'existing'
        ? input.patientId
          ? db.patients.find((p) => p.id === input.patientId)
          : undefined
        : db.patients.find((p) => p.mobile === cleanMobile);

    const resolvedPatientId = matchedPatient?.id ?? `pat-${Date.now()}`;
    const resolvedPatientName = matchedPatient ? matchedPatient.name : input.name.trim();
    const resolvedMobile = matchedPatient ? matchedPatient.mobile : cleanMobile;

    const invoiceNumber = `CDC-${year}-${101 + db.invoices.length}`;
    const newInvoice: InvoiceRecord = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      patientId: resolvedPatientId,
      patientName: resolvedPatientName,
      mobile: resolvedMobile,
      dateIso: todayIso,
      items: input.items,
      subtotal,
      discount,
      total,
      paymentMode: input.paymentMode,
      paymentStatus: input.paymentStatus,
      createdAtIso: todayIso,
    };

    setDb((prev) => {
      const existsNow = prev.patients.some((p) => p.id === resolvedPatientId);
      let nextPatients = prev.patients;

      if (!existsNow) {
        nextPatients = [
          {
            id: resolvedPatientId,
            name: resolvedPatientName,
            mobile: cleanMobile,
            createdAtIso: todayIso,
            visits: [],
          },
          ...prev.patients,
        ];
      } else if (input.paymentStatus === 'Paid') {
        nextPatients = prev.patients.map((pat) => {
          if (pat.id !== resolvedPatientId || pat.visits.length === 0) return pat;
          const sortedDesc = [...pat.visits].sort((a, b) => b.visitNumber - a.visitNumber);
          const latestPending = sortedDesc.find((v) => v.billStatus !== 'Paid');
          if (!latestPending) return pat;
          return {
            ...pat,
            visits: pat.visits.map((v) =>
              v.id === latestPending.id
                ? { ...v, billStatus: 'Paid', invoiceId: newInvoice.id }
                : v
            ),
          };
        });
      }

      return {
        ...prev,
        patients: nextPatients,
        invoices: [newInvoice, ...prev.invoices],
      };
    });

    return newInvoice;
  }

  function handleToggleInvoiceStatus(invoiceId: string) {
    setDb((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              paymentStatus: inv.paymentStatus === 'Paid' ? 'Pending' : 'Paid',
            }
          : inv
      ),
    }));
  }

  if (isAdminView && isAdminAuthenticated) {
    return (
      <AdminDashboard
        clinicStatusOverride={db.clinicStatusOverride}
        patients={db.patients}
        appointments={db.appointments}
        invoices={db.invoices}
        onChangeClinicStatusOverride={handleChangeClinicStatusOverride}
        onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
        onAddWalkInPatient={handleAddWalkInPatient}
        onLogVisit={handleLogVisit}
        onMarkRecallSent={handleMarkRecallSent}
        onCreateInvoice={handleCreateInvoice}
        onToggleInvoiceStatus={handleToggleInvoiceStatus}
        onBackToWebsite={() => {
          setIsAdminView(false);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onLockAdmin={() => {
          setIsAdminAuthenticated(false);
          setIsAdminView(false);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#0F172A] flex flex-col overflow-x-hidden">
      <div className="bg-[#0F172A] text-slate-200 text-center text-[11px] sm:text-xs font-medium py-1.5 px-3 border-b border-slate-800">
        Designed &amp; Built by{' '}
        <span className="font-bold text-[#2DD4BF]">~ Mohammad Ali</span>
        <span className="hidden sm:inline text-slate-400"> · Healthcare Web &amp; EMR Showcase</span>
      </div>
      <Navbar
        onOpenAdmin={handleOpenAdmin}
        onOpenPatientPortal={() => handleOpenPatientPortal(null)}
      />
      <main className="flex-1">
        <HeroSection clinicStatusOverride={db.clinicStatusOverride} />
        <TreatmentsGrid onSelectTreatment={handleSelectTreatment} />
        <BeforeAfterSection onSelectTreatment={handleSelectTreatment} />
        <WhyChooseUs />
        <BookingSection
          preselectedTreatment={selectedTreatment}
          onBookingSubmitted={handleWebsiteBookingSubmitted}
          onTrackAppointment={(patientId) => handleOpenPatientPortal(patientId)}
        />
      </main>
      <LocationFooter
        onOpenAdmin={handleOpenAdmin}
        onOpenPatientPortal={() => handleOpenPatientPortal(null)}
      />
      <MobileStickyBar />

      {showAdminLogin && (
        <AdminLoginModal
          onSuccess={handleLoginSuccess}
          onClose={() => setShowAdminLogin(false)}
        />
      )}

      {showPatientPortal && (
        <PatientPortalModal
          patients={db.patients}
          appointments={db.appointments}
          invoices={db.invoices}
          initialPatientId={portalInitialPatientId}
          onClose={() => setShowPatientPortal(false)}
          onBookNew={() => {
            const target = document.getElementById('book-appointment');
            if (target) {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }}
        />
      )}
    </div>
  );
}
