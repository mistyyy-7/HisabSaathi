import {
  CheckSquare,
  LayoutDashboard,
  MessageSquareText,
  Mic,
  Store,
  Users,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'add', label: 'Add Transaction', shortLabel: 'Add', icon: Mic },
  { id: 'confirm', label: 'Confirmation', shortLabel: 'Confirm', icon: CheckSquare },
  { id: 'customers', label: 'Customers', shortLabel: 'Customers', icon: Users },
  { id: 'reminders', label: 'Reminders', shortLabel: 'Reminders', icon: MessageSquareText },
];

export default function Layout({
  activePage,
  onNavigate,
  pendingCustomerCount,
  shopName,
  children,
}) {
  return (
    <div className="min-h-screen bg-[#f5f8f6] text-slate-900 lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-68 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#e2ebe5] lg:bg-white">
        <div className="flex items-center gap-3 border-b border-[#edf2ee] px-6 py-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Store className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold tracking-tight text-emerald-950">
              HisabSaathi
            </h1>
            <p className="truncate text-xs font-medium text-emerald-700">
              Bolo. Hisaab ho gaya.
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'customers' && pendingCustomerCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingCustomerCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#edf2ee] p-4">
          <div className="rounded-xl bg-emerald-50 p-3.5">
            <p className="text-xs font-bold text-emerald-900">UI Preview Mode</p>
            <p className="mt-1 text-xs leading-relaxed text-emerald-800/90">
              Showing sample data in browser memory. Backend, database, voice & AI are not connected yet.
            </p>
          </div>
          <p className="mt-3 truncate px-1 text-xs font-medium text-slate-500">
            {shopName}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#e2ebe5] bg-white/95 px-4 py-3 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-extrabold leading-tight text-emerald-950">
                HisabSaathi
              </p>
              <p className="text-[11px] font-medium text-emerald-700">
                Bolo. Hisaab ho gaya.
              </p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
            Sample UI
          </span>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e2ebe5] bg-white/95 px-1.5 py-1.5 shadow-[0_-2px_10px_rgba(6,78,59,0.06)] backdrop-blur-sm lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center rounded-xl py-2 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-500 hover:text-emerald-700'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="relative inline-flex">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.id === 'customers' && pendingCustomerCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white tabular-nums">
                      {pendingCustomerCount}
                    </span>
                  )}
                </span>
                <span className="mt-1 truncate">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
