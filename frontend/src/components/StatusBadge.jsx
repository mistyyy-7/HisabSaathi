export default function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();

  const styles = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    settled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    partial: 'bg-amber-50 text-amber-700 border-amber-200',
    pending: 'bg-orange-50 text-orange-700 border-orange-200',
    payment: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  const labels = {
    paid: 'Paid',
    settled: 'Settled',
    partial: 'Partial',
    pending: 'Udhaar Due',
    payment: 'Payment',
  };

  const styleClass = styles[normalized] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = labels[normalized] || status;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styleClass}`}
    >
      {label}
    </span>
  );
}
