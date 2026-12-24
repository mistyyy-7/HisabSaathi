export default function StatCard({ label, value, subtitle, icon: Icon, variant = 'default' }) {
  const variantStyles = {
    default: {
      card: 'bg-white border-[#e2ebe5]',
      iconBg: 'bg-emerald-50 text-emerald-700',
      value: 'text-slate-900',
    },
    primary: {
      card: 'bg-emerald-700 border-emerald-800 text-white',
      iconBg: 'bg-white/15 text-white',
      value: 'text-white',
    },
    amber: {
      card: 'bg-white border-amber-200',
      iconBg: 'bg-amber-50 text-amber-700',
      value: 'text-amber-800',
    },
  };

  const styles = variantStyles[variant] || variantStyles.default;

  return (
    <div
      className={`rounded-2xl border p-5 shadow-xs transition-shadow hover:shadow-sm sm:p-6 ${styles.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            className={`text-sm font-medium ${
              variant === 'primary' ? 'text-emerald-100' : 'text-slate-600'
            }`}
          >
            {label}
          </p>
          <p className={`mt-2 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${styles.value}`}>
            {value}
          </p>
          {subtitle && (
            <p
              className={`mt-1.5 text-xs font-medium ${
                variant === 'primary' ? 'text-emerald-100/90' : 'text-slate-500'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${styles.iconBg}`}>
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
