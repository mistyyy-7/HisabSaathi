import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  FileText,
  Save,
} from 'lucide-react';
import NoticeBanner from '../components/NoticeBanner';
import StatusBadge from '../components/StatusBadge';
import { DEFAULT_CONFIRMATION_DRAFT } from '../data/sampleData';
import { formatINR } from '../utils/format';

export default function TransactionConfirmPage({
  draft,
  onUpdateDraft,
  onConfirmTransaction,
  onNavigate,
}) {
  const [isEditing, setIsEditing] = useState(!draft.customerName && !draft.item);
  const [confirmedRecord, setConfirmedRecord] = useState(null);
  const [validationError, setValidationError] = useState('');

  const totalAmount = Number(draft.totalAmount) || 0;
  const amountReceived = Number(draft.amountReceived) || 0;
  const pendingAmount = Math.max(0, totalAmount - amountReceived);

  const status =
    totalAmount === 0
      ? 'pending'
      : pendingAmount === 0
        ? 'paid'
        : amountReceived > 0
          ? 'partial'
          : 'pending';

  const handleFieldChange = (field, value) => {
    setValidationError('');
    onUpdateDraft({
      ...draft,
      [field]: value,
      isSamplePreview: false,
    });
  };

  const handleFillSample = () => {
    setValidationError('');
    onUpdateDraft({
      ...DEFAULT_CONFIRMATION_DRAFT,
      note: draft.note || DEFAULT_CONFIRMATION_DRAFT.note,
    });
    setIsEditing(false);
  };

  const handleConfirm = () => {
    if (!draft.customerName.trim()) {
      setIsEditing(true);
      setValidationError('Please enter the customer name before confirming.');
      return;
    }
    if (!draft.item.trim()) {
      setIsEditing(true);
      setValidationError('Please enter the item name before confirming.');
      return;
    }
    if (totalAmount <= 0) {
      setIsEditing(true);
      setValidationError('Total amount must be greater than ₹0.');
      return;
    }
    if (amountReceived < 0) {
      setIsEditing(true);
      setValidationError('Amount received cannot be negative.');
      return;
    }
    if (amountReceived > totalAmount) {
      setIsEditing(true);
      setValidationError('Amount received cannot be more than the total amount.');
      return;
    }

    const record = onConfirmTransaction({
      customerName: draft.customerName.trim(),
      item: draft.item.trim(),
      totalAmount,
      amountReceived,
      paymentMode: draft.paymentMode || 'Cash',
      note: draft.note?.trim() || '',
    });

    setConfirmedRecord(record);
    setIsEditing(false);
  };

  if (confirmedRecord) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="card-surface p-6 text-center sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
            Preview Entry Confirmed
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Added to the <strong>in-memory preview</strong> so you can see how the dashboard and customer ledger update. No database storage is connected yet — refreshing the page resets sample data.
          </p>

          <div className="mt-6 rounded-xl border border-[#e2ebe5] bg-[#f8fbf9] p-4 text-left text-sm">
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Customer</span>
              <span className="font-bold text-slate-900">{confirmedRecord.customerName}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Item</span>
              <span className="font-semibold text-slate-900">{confirmedRecord.item}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Total Amount</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {formatINR(confirmedRecord.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Amount Received</span>
              <span className="font-bold text-emerald-700 tabular-nums">
                {formatINR(confirmedRecord.amountReceived)}
              </span>
            </div>
            <div className="mt-1 flex justify-between border-t border-[#e2ebe5] pt-2.5">
              <span className="font-semibold text-slate-700">Pending Amount</span>
              <span className="font-extrabold text-amber-700 tabular-nums">
                {formatINR(
                  Math.max(0, confirmedRecord.totalAmount - confirmedRecord.amountReceived)
                )}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-700"
            >
              Go to Dashboard
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedRecord(null);
                onNavigate('add');
              }}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-6 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Add Another Entry
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('add')}
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Add Transaction
          </button>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Transaction Confirmation
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Review every detail before confirming. Pending amount updates automatically using simple subtraction.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFillSample}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white px-4 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
        >
          Fill Sample Preview
        </button>
      </div>

      {/* Honest Preview Banner */}
      {draft.isSamplePreview ? (
        <NoticeBanner tone="amber" title="Static Sample Preview — AI Parsing Not Connected">
          These values are sample data for UI review only — they were <strong>not</strong> extracted by AI. Click <strong>Edit</strong> to change any field.
        </NoticeBanner>
      ) : (
        <NoticeBanner tone="info" title="Manual Entry Mode — AI Parsing Not Connected">
          Gemini API extraction is planned for a future phase. Please fill in or verify the fields below manually.
        </NoticeBanner>
      )}

      {/* Raw Statement Reference (if came from Add Transaction) */}
      {draft.note && (
        <div className="flex items-start gap-3 rounded-xl border border-[#e2ebe5] bg-white px-4 py-3.5 text-sm">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Statement Note
            </p>
            <p className="mt-1 text-slate-800">&ldquo;{draft.note}&rdquo;</p>
          </div>
        </div>
      )}

      {/* Confirmation Card */}
      <section className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#edf2ee] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold text-slate-900">
              {isEditing ? 'Edit Transaction Details' : 'Entry Summary'}
            </h3>
            <StatusBadge status={status} />
          </div>
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6">
          {validationError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {validationError}
            </div>
          )}

          {isEditing ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="confirm-customer"
                  className="text-sm font-semibold text-slate-700"
                >
                  Customer Name
                </label>
                <input
                  id="confirm-customer"
                  type="text"
                  value={draft.customerName}
                  onChange={(e) => handleFieldChange('customerName', e.target.value)}
                  placeholder="e.g. Pooja Verma"
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-item"
                  className="text-sm font-semibold text-slate-700"
                >
                  Item
                </label>
                <input
                  id="confirm-item"
                  type="text"
                  value={draft.item}
                  onChange={(e) => handleFieldChange('item', e.target.value)}
                  placeholder="e.g. Saree"
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-total"
                  className="text-sm font-semibold text-slate-700"
                >
                  Total Amount (₹)
                </label>
                <input
                  id="confirm-total"
                  type="number"
                  min="0"
                  step="1"
                  value={draft.totalAmount}
                  onChange={(e) => handleFieldChange('totalAmount', e.target.value)}
                  placeholder="4000"
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-received"
                  className="text-sm font-semibold text-slate-700"
                >
                  Amount Received (₹)
                </label>
                <input
                  id="confirm-received"
                  type="number"
                  min="0"
                  step="1"
                  value={draft.amountReceived}
                  onChange={(e) => handleFieldChange('amountReceived', e.target.value)}
                  placeholder="3000"
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 px-3.5 text-base font-bold text-emerald-700 tabular-nums focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-mode"
                  className="text-sm font-semibold text-slate-700"
                >
                  Payment Mode
                </label>
                <select
                  id="confirm-mode"
                  value={draft.paymentMode}
                  onChange={(e) => handleFieldChange('paymentMode', e.target.value)}
                  className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div className="flex flex-col justify-end rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <span className="text-xs font-semibold text-amber-800">
                  {amountReceived > totalAmount && totalAmount > 0
                    ? 'Check Amount (Received > Total)'
                    : 'Pending Amount (Calculated)'}
                </span>
                <span className="mt-0.5 text-2xl font-extrabold text-amber-800 tabular-nums">
                  {formatINR(pendingAmount)}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-[#f8fbf9] p-4">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Customer Name
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {draft.customerName || '—'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#f8fbf9] p-4">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Item
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {draft.item || '—'}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[#e2ebe5] bg-white p-4">
                  <p className="text-xs font-semibold text-slate-500">Total Amount</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(totalAmount)}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-semibold text-emerald-800">Amount Received</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
                    {formatINR(amountReceived)}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-emerald-800/80">
                    via {draft.paymentMode || 'Cash'}
                  </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
                  <p className="text-xs font-semibold text-amber-800">Pending Amount</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-amber-800 tabular-nums">
                    {formatINR(pendingAmount)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="flex flex-col gap-3 border-t border-[#edf2ee] bg-[#fafcfb] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          {isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-6 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Done Editing
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              Edit
            </button>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 active:bg-emerald-800"
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            Confirm (Preview)
          </button>
        </div>
      </section>
    </div>
  );
}
