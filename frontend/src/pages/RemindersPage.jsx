import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquareText,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import NoticeBanner from '../components/NoticeBanner';
import { formatINR } from '../utils/format';
import { buildReminderDraft } from '../utils/reminders';

const LANGUAGE_OPTIONS = [
  { id: 'hinglish', label: 'Hinglish' },
  { id: 'hindi', label: 'हिन्दी (Hindi)' },
  { id: 'english', label: 'English' },
];

export default function RemindersPage({
  customers,
  shopProfile,
  initialCustomerId,
}) {
  const pendingCustomers = customers.filter((c) => c.pendingBalance > 0);
  const defaultId =
    pendingCustomers.find((c) => c.id === initialCustomerId)?.id ||
    pendingCustomers[0]?.id ||
    '';

  const [selectedCustomerId, setSelectedCustomerId] = useState(defaultId);
  const [language, setLanguage] = useState('hinglish');
  const [dueNote, setDueNote] = useState('');
  const [draftText, setDraftText] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  const selectedCustomer = pendingCustomers.find((c) => c.id === selectedCustomerId) || null;

  useEffect(() => {
    if (!selectedCustomer) {
      setDraftText('');
      return;
    }
    const generated = buildReminderDraft({
      customerName: selectedCustomer.name,
      pendingAmount: selectedCustomer.pendingBalance,
      shopName: shopProfile.shopName,
      language,
      dueNote,
    });
    setDraftText(generated);
    setCopied(false);
  }, [selectedCustomerId, language, dueNote, shopProfile.shopName, selectedCustomer]);

  const handleRegenerate = () => {
    if (!selectedCustomer) return;
    setDraftText(
      buildReminderDraft({
        customerName: selectedCustomer.name,
        pendingAmount: selectedCustomer.pendingBalance,
        shopName: shopProfile.shopName,
        language,
        dueNote,
      })
    );
    setCopied(false);
    setCopyError('');
  };

  const handleCopy = async () => {
    if (!draftText) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
      setCopyError('Could not copy automatically. Please select the text above and press Ctrl+C.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          WhatsApp Reminders
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Prepare polite payment reminder drafts using simple templates. Review and copy them to send manually.
        </p>
      </div>

      <NoticeBanner tone="amber" title="Drafts Only — No Automatic Sending">
        Messages are created from plain text templates (not AI) and are <strong>never sent automatically</strong>. Copy the draft below and paste it into WhatsApp yourself.
      </NoticeBanner>

      {pendingCustomers.length === 0 ? (
        <section className="card-surface p-10 text-center">
          <p className="text-base font-bold text-slate-900">No pending udhaar balances</p>
          <p className="mt-1 text-sm text-slate-500">
            All sample customer accounts are currently settled.
          </p>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Controls */}
          <section className="card-surface space-y-5 p-5 sm:p-6 lg:col-span-5">
            <div>
              <label
                htmlFor="reminder-customer"
                className="text-sm font-bold text-slate-800"
              >
                Select customer with pending balance
              </label>
              <select
                id="reminder-customer"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              >
                {pendingCustomers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} — {formatINR(customer.pendingBalance)} due
                  </option>
                ))}
              </select>
            </div>

            {selectedCustomer && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-800">
                    Pending Udhaar
                  </span>
                  <span className="text-lg font-extrabold text-amber-800 tabular-nums">
                    {formatINR(selectedCustomer.pendingBalance)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-amber-900/80">
                  Phone: {selectedCustomer.phone} • {selectedCustomer.area}
                </p>
              </div>
            )}

            <div>
              <p className="text-sm font-bold text-slate-800">Template Language</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {LANGUAGE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setLanguage(option.id)}
                    className={`h-11 rounded-xl border text-xs font-bold transition-colors ${
                      language === option.id
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="reminder-note"
                className="text-sm font-bold text-slate-800"
              >
                Optional extra line
              </label>
              <input
                id="reminder-note"
                type="text"
                value={dueNote}
                onChange={(e) => setDueNote(e.target.value)}
                placeholder="e.g. UPI ya cash se pay kar sakte hain."
                className="mt-2 h-12 w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Draft to Template
            </button>
          </section>

          {/* Draft Preview & Copy */}
          <section className="card-surface flex flex-col overflow-hidden lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#edf2ee] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2">
                <MessageSquareText className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    WhatsApp Message Draft
                  </h3>
                  <p className="text-xs text-slate-500">
                    Editable preview • Plain template
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                Draft Only
              </span>
            </div>

            {/* Subtle WhatsApp-inspired preview backdrop */}
            <div className="flex-1 bg-[#edf5ef] p-5 sm:p-6">
              <div className="rounded-2xl rounded-tl-sm border border-emerald-200/80 bg-white p-4 shadow-xs">
                <textarea
                  value={draftText}
                  onChange={(e) => {
                    setDraftText(e.target.value);
                    setCopied(false);
                  }}
                  rows={9}
                  aria-label="Editable WhatsApp reminder draft"
                  className="w-full resize-none border-0 bg-transparent text-sm leading-relaxed text-slate-800 focus:outline-none"
                />
              </div>

              <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-900/80">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                You stay in control: copy this draft and send it manually from your own WhatsApp.
              </p>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#edf2ee] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <span className="text-xs text-slate-500">
                {copyError ? (
                  <span className="font-medium text-amber-700">{copyError}</span>
                ) : (
                  'Tip: Edit any word directly inside the preview bubble.'
                )}
              </span>

              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-sm transition-colors ${
                  copied
                    ? 'bg-emerald-700'
                    : 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied Draft
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Draft
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
