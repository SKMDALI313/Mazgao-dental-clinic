import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CLINIC_INFO, formatIsoDateReadable, getMumbaiNowParts } from '../../data/clinicData';
import {
  BILLING_PRESETS,
  type InvoiceLineItem,
  type InvoicePaymentStatus,
  type InvoiceRecord,
  type PatientRecord,
  type PaymentMode,
  buildPatientWhatsAppUrl,
  buildWhatsAppInvoiceText,
  findSimilarPatients,
  formatCurrency,
  formatMobileDisplay,
  getPatientLastVisit,
  normalizeMobile,
} from '../../data/clinicStore';
import { ToothLogo } from '../ToothLogo';
import { PatientPickerWithSafeguards } from './PatientPickerWithSafeguards';

interface BillingTabProps {
  patients: PatientRecord[];
  invoices: InvoiceRecord[];
  preselectedPatientId?: string;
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
}

export function BillingTab({
  patients,
  invoices,
  preselectedPatientId,
  onCreateInvoice,
  onToggleInvoiceStatus,
}: BillingTabProps) {
  const mumbaiNow = useMemo(() => getMumbaiNowParts(), []);
  const [selectionMode, setSelectionMode] = useState<'existing' | 'walkin'>('existing');

  // Strict binding: empty until explicitly clicked (or preselected from EMR)
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    preselectedPatientId || ''
  );

  // Option B: New / Walk-in patient state
  const [walkInName, setWalkInName] = useState('');
  const [walkInMobile, setWalkInMobile] = useState('');
  const [dismissedSignature, setDismissedSignature] = useState('');

  // Pre-submit confirmation modal when user didn't dismiss "Did you mean?"
  const [pendingActionAfterConfirm, setPendingActionAfterConfirm] = useState<
    'print' | 'whatsapp' | null
  >(null);

  // Line items & totals
  const [items, setItems] = useState<InvoiceLineItem[]>([
    { id: 'row-init-1', name: 'Consultation', amount: 65 },
  ]);
  const [discountInput, setDiscountInput] = useState('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Card');
  const [paymentStatus, setPaymentStatus] = useState<InvoicePaymentStatus>('Paid');
  const [formError, setFormError] = useState('');
  const [receiptInvoice, setReceiptInvoice] = useState<InvoiceRecord | null>(null);
  const [lastSavedNotice, setLastSavedNotice] = useState('');
  const [readyWhatsAppInvoice, setReadyWhatsAppInvoice] = useState<InvoiceRecord | null>(null);

  useEffect(() => {
    if (preselectedPatientId) {
      setSelectionMode('existing');
      setSelectedPatientId(preselectedPatientId);
    }
  }, [preselectedPatientId]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) ?? null,
    [patients, selectedPatientId]
  );

  const walkInDuplicateCheck = useMemo(() => {
    if (selectionMode !== 'walkin') {
      return {
        exactMobileMatch: null as PatientRecord | null,
        nameCandidates: [] as PatientRecord[],
        hasUnresolvedWarning: false,
      };
    }
    const { exactMobileMatch, exactNameMatches, similarNameMatches } =
      findSimilarPatients(patients, walkInName, walkInMobile);
    const nameCandidates = [...exactNameMatches, ...similarNameMatches];
    const sig = walkInName.trim().toLowerCase();
    const isDismissed = sig.length > 0 && dismissedSignature === sig;
    return {
      exactMobileMatch,
      nameCandidates,
      hasUnresolvedWarning:
        exactMobileMatch !== null || (nameCandidates.length > 0 && !isDismissed),
    };
  }, [dismissedSignature, patients, selectionMode, walkInMobile, walkInName]);

  const activePatientName =
    selectionMode === 'existing' ? selectedPatient?.name ?? '' : walkInName.trim();
  const activePatientMobile =
    selectionMode === 'existing'
      ? selectedPatient?.mobile ?? ''
      : normalizeMobile(walkInMobile);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0), 0),
    [items]
  );
  const discountValue = useMemo(() => {
    const num = Number(discountInput);
    if (!Number.isFinite(num) || num < 0) return 0;
    return Math.min(num, subtotal);
  }, [discountInput, subtotal]);
  const netTotal = Math.max(0, subtotal - discountValue);

  const isDraftSafeForDirectWhatsApp = useMemo(() => {
    const validItems = items.filter((i) => i.name.trim().length > 0 && i.amount > 0);
    if (validItems.length === 0) return false;
    if (selectionMode === 'existing') {
      return selectedPatient !== null;
    }
    return (
      walkInName.trim().length >= 2 &&
      activePatientMobile.length === 10 &&
      !walkInDuplicateCheck.hasUnresolvedWarning
    );
  }, [
    activePatientMobile.length,
    items,
    selectedPatient,
    selectionMode,
    walkInDuplicateCheck.hasUnresolvedWarning,
    walkInName,
  ]);

  const previewWhatsAppHref = useMemo(() => {
    if (!isDraftSafeForDirectWhatsApp) return '#';
    const cleanItems = items.filter((i) => i.name.trim().length > 0 && i.amount > 0);
    const draftInvoice: InvoiceRecord = {
      id: 'preview',
      invoiceNumber: `CDC-${mumbaiNow.year}-${101 + invoices.length}`,
      patientId: selectedPatient?.id ?? '',
      patientName: activePatientName,
      mobile: activePatientMobile,
      dateIso: mumbaiNow.todayIso,
      items: cleanItems,
      subtotal,
      discount: discountValue,
      total: netTotal,
      paymentMode,
      paymentStatus,
      createdAtIso: mumbaiNow.todayIso,
    };
    return buildPatientWhatsAppUrl(
      activePatientMobile,
      buildWhatsAppInvoiceText(draftInvoice)
    );
  }, [
    activePatientMobile,
    activePatientName,
    discountValue,
    invoices.length,
    isDraftSafeForDirectWhatsApp,
    items,
    mumbaiNow.todayIso,
    mumbaiNow.year,
    netTotal,
    paymentMode,
    paymentStatus,
    selectedPatient?.id,
    subtotal,
  ]);

  function addPresetItem(name: string, amount: number) {
    setItems((prev) => [
      ...prev,
      { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name, amount },
    ]);
    setFormError('');
  }

  function addBlankItem() {
    setItems((prev) => [
      ...prev,
      { id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: '', amount: 0 },
    ]);
  }

  function updateItem(id: string, field: 'name' | 'amount', value: string) {
    setItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        if (field === 'name') return { ...row, name: value };
        const parsed = Number(value.replace(/[^\d]/g, ''));
        return { ...row, amount: Number.isFinite(parsed) ? parsed : 0 };
      })
    );
    setFormError('');
  }

  function removeItem(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
  }

  function commitInvoice(
    overrideMode?: 'existing' | 'walkin',
    overridePatient?: PatientRecord
  ): InvoiceRecord | null {
    const modeToUse = overrideMode ?? selectionMode;
    const patientToUse = overridePatient ?? selectedPatient;
    const cleanItems = items.filter((i) => i.name.trim().length > 0 && i.amount > 0);

    if (cleanItems.length === 0) {
      setFormError('Add at least one treatment/service with a valid $ amount.');
      return null;
    }

    if (modeToUse === 'existing') {
      if (!patientToUse) {
        setFormError(
          'Please click and select a verified patient from the dropdown (or switch to New / Walk-In Patient).'
        );
        return null;
      }
    } else {
      if (walkInName.trim().length < 2) {
        setFormError('Please enter the new patient’s full name.');
        return null;
      }
      if (activePatientMobile.length !== 10) {
        setFormError('Please enter a valid 10-digit mobile number for the new patient.');
        return null;
      }
      if (walkInDuplicateCheck.exactMobileMatch) {
        setFormError(
          `Mobile ${formatMobileDisplay(
            walkInDuplicateCheck.exactMobileMatch.mobile
          )} already belongs to ${walkInDuplicateCheck.exactMobileMatch.name}. Select their existing profile instead.`
        );
        return null;
      }
    }

    setFormError('');
    const created = onCreateInvoice({
      mode: modeToUse,
      patientId: modeToUse === 'existing' ? patientToUse?.id : undefined,
      name: modeToUse === 'existing' ? patientToUse!.name : walkInName.trim(),
      mobile: modeToUse === 'existing' ? patientToUse!.mobile : activePatientMobile,
      items: cleanItems,
      discount: discountValue,
      paymentMode,
      paymentStatus,
    });

    setLastSavedNotice(
      `Invoice ${created.invoiceNumber} saved for ${created.patientName} (${formatMobileDisplay(
        created.mobile
      )}).`
    );
    window.setTimeout(() => setLastSavedNotice(''), 5000);
    return created;
  }

  function handleSaveAndPrint() {
    const cleanItems = items.filter((i) => i.name.trim().length > 0 && i.amount > 0);
    if (cleanItems.length === 0) {
      setFormError('Add at least one treatment/service with a valid $ amount.');
      return;
    }
    if (
      selectionMode === 'walkin' &&
      walkInName.trim().length >= 2 &&
      activePatientMobile.length === 10 &&
      walkInDuplicateCheck.hasUnresolvedWarning
    ) {
      setPendingActionAfterConfirm('print');
      return;
    }
    const created = commitInvoice();
    if (created) {
      setReceiptInvoice(created);
    }
  }

  function handleWhatsAppGuardClick() {
    const cleanItems = items.filter((i) => i.name.trim().length > 0 && i.amount > 0);
    if (cleanItems.length === 0) {
      setFormError('Add at least one treatment/service with a valid $ amount.');
      return;
    }
    if (selectionMode === 'existing' && !selectedPatient) {
      setFormError(
        'Please select a verified patient from the list before sending a WhatsApp invoice.'
      );
      return;
    }
    if (selectionMode === 'walkin') {
      if (walkInName.trim().length < 2 || activePatientMobile.length !== 10) {
        setFormError('Please enter both Full Name and a 10-digit Mobile Number.');
        return;
      }
      if (walkInDuplicateCheck.hasUnresolvedWarning) {
        setPendingActionAfterConfirm('whatsapp');
        return;
      }
    }
    commitInvoice();
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-3.5 sm:p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Billing &amp; WhatsApp Invoice Generator
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Strict patient verification prevents wrong-patient billing. Select an existing
              profile or create a verified new walk-in record.
            </p>
          </div>
        </div>

        <div className="p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          {/* Patient Picker with Strict ID Binding & Duplicate Safeguards */}
          <PatientPickerWithSafeguards
            patients={patients}
            mode={selectionMode}
            onModeChange={(nextMode) => {
              setSelectionMode(nextMode);
              setFormError('');
              setReadyWhatsAppInvoice(null);
            }}
            selectedPatientId={selectedPatientId}
            onSelectPatientId={(id) => {
              setSelectedPatientId(id);
              setFormError('');
              setReadyWhatsAppInvoice(null);
            }}
            walkInName={walkInName}
            onWalkInNameChange={(val) => {
              setWalkInName(val);
              setFormError('');
              setReadyWhatsAppInvoice(null);
            }}
            walkInMobile={walkInMobile}
            onWalkInMobileChange={(val) => {
              setWalkInMobile(val);
              setFormError('');
              setReadyWhatsAppInvoice(null);
            }}
            dismissedSignature={dismissedSignature}
            onDismissWarning={(sig) => setDismissedSignature(sig)}
            contextLabel="bill"
          />

          {/* Itemized Bill Builder */}
          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-[#0F172A]">
                Treatments &amp; Services ($ USD)
              </h3>
              <span className="text-[11px] sm:text-xs text-slate-500">Quick-add charges:</span>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {BILLING_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => addPresetItem(preset.name, preset.amount)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg border border-teal-200 bg-[#F0FDFA] hover:bg-teal-100/70 text-[11px] sm:text-xs font-semibold text-[#0F766E] transition-colors cursor-pointer tabular-nums"
                >
                  <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {preset.name} – {formatCurrency(preset.amount)}
                  </span>
                </button>
              ))}
            </div>

            {/* Line Item Rows */}
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-2.5 sm:p-4 bg-white grid grid-cols-12 gap-2 sm:gap-3 items-center"
                >
                  <div className="col-span-12 sm:col-span-7">
                    <label className="sr-only" htmlFor={`item-name-${item.id}`}>
                      Treatment or service #{idx + 1}
                    </label>
                    <input
                      id={`item-name-${item.id}`}
                      type="text"
                      placeholder="Treatment / Service description"
                      value={item.name}
                      onChange={(e) => updateItem(item.id, 'name', e.target.value)}
                      className="w-full px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>

                  <div className="col-span-10 sm:col-span-4 flex items-center rounded-lg border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-[#0D9488]">
                    <span className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-slate-50 border-r border-slate-200 text-xs sm:text-sm font-semibold text-slate-600">
                      $
                    </span>
                    <input
                      aria-label={`Amount in USD for item ${idx + 1}`}
                      type="text"
                      inputMode="numeric"
                      value={item.amount === 0 ? '' : String(item.amount)}
                      placeholder="0"
                      onChange={(e) => updateItem(item.id, 'amount', e.target.value)}
                      className="w-full px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-semibold text-[#0F172A] tabular-nums focus:outline-none text-right"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={items.length === 1}
                      aria-label="Remove item row"
                      className="p-1.5 sm:p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="p-2.5 sm:p-3 bg-slate-50/70">
                <button
                  type="button"
                  onClick={addBlankItem}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] cursor-pointer px-1.5 py-0.5 sm:px-2 sm:py-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Custom Treatment Row</span>
                </button>
              </div>
            </div>
          </div>

          {/* Discount, Payment Mode, Status & Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start pt-1 sm:pt-2">
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
              <div>
                <label
                  htmlFor="bill-discount"
                  className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
                >
                  Discount ($)
                </label>
                <input
                  id="bill-discount"
                  type="text"
                  inputMode="numeric"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value.replace(/\D/g, '') || '0')}
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                />
              </div>

              <div>
                <label
                  htmlFor="bill-mode"
                  className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
                >
                  Payment Mode
                </label>
                <select
                  id="bill-mode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full px-2.5 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="Card">Card</option>
                  <option value="Apple Pay / Zelle">Apple Pay / Zelle</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label
                  htmlFor="bill-status"
                  className="block text-[11px] sm:text-xs font-semibold text-[#0F172A] mb-1 sm:mb-1.5"
                >
                  Payment Status
                </label>
                <select
                  id="bill-status"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as InvoicePaymentStatus)}
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-teal-200 bg-[#F0FDFA] p-3 sm:p-4 space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 tabular-nums">
                <span>Subtotal</span>
                <span className="font-semibold text-[#0F172A]">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 tabular-nums">
                <span>Discount</span>
                <span className="font-semibold text-[#0F172A]">-{formatCurrency(discountValue)}</span>
              </div>
              <div className="pt-1.5 sm:pt-2 border-t border-teal-200 flex items-center justify-between tabular-nums">
                <span className="text-xs sm:text-sm font-bold text-[#0F172A]">Total Payable</span>
                <span className="text-lg sm:text-xl font-bold text-[#0D9488]">{formatCurrency(netTotal)}</span>
              </div>
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {formError}
            </p>
          )}
          {lastSavedNotice && (
            <div
              role="status"
              className="rounded-xl bg-[#F0FDFA] border border-teal-200 px-3 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-semibold text-[#0F766E]"
            >
              <span>{lastSavedNotice}</span>
              {readyWhatsAppInvoice && (
                <a
                  href={buildPatientWhatsAppUrl(
                    readyWhatsAppInvoice.mobile,
                    buildWhatsAppInvoiceText(readyWhatsAppInvoice)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#0D9488] text-white px-3 py-1.5 rounded-lg whitespace-nowrap self-start sm:self-auto"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open WhatsApp Invoice Now</span>
                </a>
              )}
            </div>
          )}

          {/* One-Click Actions */}
          <div className="grid grid-cols-2 sm:flex sm:items-center justify-end gap-2 sm:gap-3 pt-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={handleSaveAndPrint}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 font-semibold text-xs sm:text-sm px-3 py-2 sm:px-5 sm:py-3 rounded-xl transition-colors cursor-pointer min-h-[40px] sm:min-h-[46px]"
            >
              <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Print Receipt</span>
              <span className="hidden sm:inline">Save &amp; Print Receipt</span>
            </button>

            {isDraftSafeForDirectWhatsApp ? (
              <a
                href={previewWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  commitInvoice();
                }}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-xs sm:text-sm px-3 py-2 sm:px-5 sm:py-3 rounded-xl transition-colors min-h-[40px] sm:min-h-[46px]"
              >
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">WhatsApp Bill</span>
                <span className="hidden sm:inline">Send Bill on WhatsApp (1-Click)</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={handleWhatsAppGuardClick}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white font-semibold text-xs sm:text-sm px-3 py-2 sm:px-5 sm:py-3 rounded-xl transition-colors cursor-pointer min-h-[40px] sm:min-h-[46px]"
              >
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">WhatsApp Bill</span>
                <span className="hidden sm:inline">Send Bill on WhatsApp (1-Click)</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Recent Invoices (Stacked Cards on Mobile, Table on Desktop) */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-3.5 sm:p-6 border-b border-slate-200 flex items-center justify-between gap-3 sm:gap-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">Recent Clinic Invoices</h3>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Reprint receipts, update payment status, or resend itemized bills on WhatsApp.
            </p>
          </div>
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500 tabular-nums shrink-0">
            {invoices.length} invoices
          </span>
        </div>

        {/* Mobile Stacked Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-200">
          {invoices.map((inv) => {
            const resendHref = buildPatientWhatsAppUrl(
              inv.mobile,
              buildWhatsAppInvoiceText(inv)
            );
            return (
              <div key={inv.id} className="p-3 sm:p-4 space-y-2.5 bg-white">
                <div className="flex items-start justify-between gap-2.5">
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">{inv.patientName}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {inv.invoiceNumber} · {formatIsoDateReadable(inv.dateIso)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                      {formatCurrency(inv.total)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onToggleInvoiceStatus(inv.id)}
                      className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer ${
                        inv.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {inv.paymentStatus} · {inv.paymentMode}
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
                  {inv.items.map((i) => i.name).join(', ')}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReceiptInvoice(inv)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-[#0F172A] cursor-pointer min-h-[36px]"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>Print Receipt</span>
                  </button>

                  <a
                    href={resendHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#0D9488] text-white text-[11px] font-semibold min-h-[36px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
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
                <th className="py-3 px-5">Invoice #</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Treatments</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {invoices.map((inv) => {
                const resendHref = buildPatientWhatsAppUrl(
                  inv.mobile,
                  buildWhatsAppInvoiceText(inv)
                );

                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 tabular-nums">
                      <div className="font-semibold text-[#0F172A]">{inv.invoiceNumber}</div>
                      <div className="text-xs text-slate-500">
                        {formatIsoDateReadable(inv.dateIso)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0F172A]">{inv.patientName}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {formatMobileDisplay(inv.mobile)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      {inv.items.map((i) => i.name).join(', ')}
                      <div className="text-[11px] text-slate-400 mt-0.5">{inv.paymentMode}</div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatCurrency(inv.total)}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleInvoiceStatus(inv.id)}
                        title="Click to toggle Paid / Pending"
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border cursor-pointer ${
                          inv.paymentStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {inv.paymentStatus === 'Paid' && (
                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        )}
                        <span>{inv.paymentStatus}</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptInvoice(inv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F172A] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                          <span>Receipt</span>
                        </button>

                        <a
                          href={resendHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F0FDFA] hover:bg-teal-100/70 border border-teal-200 text-xs font-semibold text-[#0F766E]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                          <span>Resend on WhatsApp</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* "Did You Mean This Patient?" Pre-Submit Confirmation Modal */}
      {pendingActionAfterConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="did-you-mean-billing-title"
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <h3 id="did-you-mean-billing-title" className="text-sm sm:text-base font-bold text-[#0F172A]">
                  Did you mean an existing patient?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingActionAfterConfirm(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
              {walkInDuplicateCheck.exactMobileMatch ? (
                <>
                  <p className="text-xs sm:text-sm text-slate-700">
                    The 10-digit mobile number{' '}
                    <strong className="tabular-nums">
                      {formatMobileDisplay(walkInDuplicateCheck.exactMobileMatch.mobile)}
                    </strong>{' '}
                    is already registered to{' '}
                    <strong>{walkInDuplicateCheck.exactMobileMatch.name}</strong>. We cannot create
                    a duplicate record with the same mobile number.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-2.5 pt-1 sm:pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const matched = walkInDuplicateCheck.exactMobileMatch!;
                        setSelectionMode('existing');
                        setSelectedPatientId(matched.id);
                        const action = pendingActionAfterConfirm;
                        setPendingActionAfterConfirm(null);
                        const created = commitInvoice('existing', matched);
                        if (created && action === 'print') setReceiptInvoice(created);
                        if (created && action === 'whatsapp') setReadyWhatsAppInvoice(created);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 sm:py-3 rounded-xl cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Yes, Use Existing ({walkInDuplicateCheck.exactMobileMatch.name})
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingActionAfterConfirm(null)}
                      className="px-4 py-2.5 sm:py-3 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
                    >
                      Edit Mobile Number
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs sm:text-sm text-slate-600">
                    You entered <strong>{walkInName.trim()}</strong> (
                    <span className="tabular-nums">{formatMobileDisplay(activePatientMobile)}</span>
                    ). Please confirm whether this bill belongs to one of these existing records:
                  </p>

                  <div className="space-y-2 sm:space-y-2.5">
                    {walkInDuplicateCheck.nameCandidates.slice(0, 3).map((candidate) => {
                      const lv = getPatientLastVisit(candidate);
                      return (
                        <div
                          key={candidate.id}
                          className="rounded-xl border border-slate-200 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                        >
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-[#0F172A]">{candidate.name}</p>
                            <p className="text-[11px] sm:text-xs text-slate-600 tabular-nums mt-0.5">
                              {formatMobileDisplay(candidate.mobile)} &bull; Last Visit:{' '}
                              {lv ? formatIsoDateReadable(lv.visitDateIso) : 'No prior visits'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectionMode('existing');
                              setSelectedPatientId(candidate.id);
                              const action = pendingActionAfterConfirm;
                              setPendingActionAfterConfirm(null);
                              const created = commitInvoice('existing', candidate);
                              if (created && action === 'print') setReceiptInvoice(created);
                              if (created && action === 'whatsapp') setReadyWhatsAppInvoice(created);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl cursor-pointer whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Yes, Use This Existing Patient</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPendingActionAfterConfirm(null)}
                      className="px-4 py-2 sm:py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      Go Back
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDismissedSignature(walkInName.trim().toLowerCase());
                        const action = pendingActionAfterConfirm;
                        setPendingActionAfterConfirm(null);
                        const created = commitInvoice('walkin');
                        if (created && action === 'print') setReceiptInvoice(created);
                        if (created && action === 'whatsapp') setReadyWhatsAppInvoice(created);
                      }}
                      className="px-4 py-2 sm:py-2.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      No, Continue as New Patient
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Clinic Receipt Modal */}
      {receiptInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl sm:rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="no-print px-4 py-3 sm:px-6 sm:py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between sticky top-0">
              <h3 id="receipt-modal-title" className="text-xs sm:text-sm font-bold text-[#0F172A]">
                Clinic Receipt Preview
              </h3>
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                aria-label="Close receipt preview"
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="printable-receipt" className="p-4 sm:p-8 space-y-4 sm:space-y-5 bg-white">
              <div className="flex items-start justify-between gap-3 sm:gap-4 pb-3 sm:pb-4 border-b border-slate-200">
                <div className="flex items-start gap-2 sm:gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#F0FDFA] border border-teal-200 text-[#0D9488] shrink-0">
                    <ToothLogo className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-[#0F172A]">{CLINIC_INFO.name}</h4>
                    <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5 max-w-xs">
                      {CLINIC_INFO.fullAddress}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-600 tabular-nums mt-0.5">
                      Ph: {CLINIC_INFO.phoneDisplay}
                    </p>
                  </div>
                </div>

                <div className="text-right tabular-nums shrink-0">
                  <p className="text-[10px] sm:text-xs font-semibold text-[#0D9488]">CLINIC RECEIPT</p>
                  <p className="text-xs sm:text-sm font-bold text-[#0F172A] mt-0.5">
                    {receiptInvoice.invoiceNumber}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                    {formatIsoDateReadable(receiptInvoice.dateIso)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm bg-slate-50 rounded-xl p-2.5 sm:p-3.5 border border-slate-200">
                <div>
                  <span className="text-slate-500">Patient:</span>{' '}
                  <strong className="text-[#0F172A]">{receiptInvoice.patientName}</strong>
                </div>
                <div className="tabular-nums text-slate-700">
                  {formatMobileDisplay(receiptInvoice.mobile)}
                </div>
              </div>

              <table className="w-full text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] sm:text-xs text-slate-500">
                    <th className="py-2 text-left font-semibold">Treatment / Service</th>
                    <th className="py-2 text-right font-semibold">Amount ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receiptInvoice.items.map((line) => (
                    <tr key={line.id}>
                      <td className="py-2 sm:py-2.5 text-[#0F172A]">{line.name}</td>
                      <td className="py-2 sm:py-2.5 text-right font-medium text-[#0F172A] tabular-nums">
                        {formatCurrency(line.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-2.5 sm:pt-3 border-t border-slate-200 space-y-1.5 text-xs sm:text-sm tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(receiptInvoice.subtotal)}</span>
                </div>
                {receiptInvoice.discount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(receiptInvoice.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm sm:text-base font-bold text-[#0F172A] pt-1.5 border-t border-slate-100">
                  <span>
                    Total {receiptInvoice.paymentStatus === 'Paid' ? 'Paid' : 'Due'} (
                    {receiptInvoice.paymentMode})
                  </span>
                  <span className="text-[#0D9488]">{formatCurrency(receiptInvoice.total)}</span>
                </div>
              </div>

              <p className="text-center text-[11px] sm:text-xs text-slate-500 pt-2 border-t border-slate-100">
                Thank you for visiting {CLINIC_INFO.name}. Wishing you a healthy smile!
              </p>
            </div>

            <div className="no-print px-4 py-3 sm:px-6 sm:py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 sticky bottom-0">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
