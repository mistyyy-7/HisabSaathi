import { AlertCircle, Info } from 'lucide-react';

export default function NoticeBanner({ tone = 'info', title, children, className = '' }) {
  const isAmber = tone === 'amber';
  const Icon = isAmber ? AlertCircle : Info;

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${
        isAmber
          ? 'border-amber-200 bg-amber-50/90 text-amber-900'
          : 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
      } ${className}`}
      role="status"
    >
      <Icon
        className={`mt-0.5 h-4 w-4 shrink-0 ${isAmber ? 'text-amber-600' : 'text-emerald-600'}`}
        aria-hidden="true"
      />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-0.5 text-[13px] opacity-90' : 'text-[13px]'}>{children}</p>
      </div>
    </div>
  );
}
