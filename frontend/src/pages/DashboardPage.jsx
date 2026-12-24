import {
  ArrowRight,
  Clock3,
  IndianRupee,
  Mic,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import NoticeBanner from '../components/NoticeBanner';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { computeDashboardTotals, formatINR, formatShortDate } from '../utils/format';

export default function DashboardPage({
  shopProfile,
  transactions,
  payments,
  customersWithTotals,
  onNavigate,
  onSelectCustomer,
}) {
  const totals = computeDashboardTotals(transactions, payments);
  const recentTransactions = [...transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6);

  const pendingCustomers = customersWithTotals
    .filter((c) => c.pendingBalance > 0)
    .sort((a, b) => b.pendingBalance - a.pendingBalance);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-emerald-700">
            Namaste, {shopProfile.ownerName}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Business Dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {shopProfile.shopName} • {shopProfile.location}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('add')}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 active:bg-emerald-800"
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
          <span>Add Transaction</span>
        </button>
      </div>

      <NoticeBanner tone="info" title="Sample Data Preview">
        These figures are realistic sample records held in browser memory only. Backend API and SQLite database storage are not connected yet.
      </NoticeBanner>

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Summary totals">
        <StatCard
          label="Total Sales"
          value={formatINR(totals.totalSales)}
          subtitle={`Across ${totals.totalTransactions} sample entries`}
          icon={TrendingUp}
          variant="primary"
        />
        <StatCard
          label="Money Received"
          value={formatINR(totals.moneyReceived)}
          subtitle="Cash & UPI received so far"
          icon={Wallet}
          variant="default"
        />
        <StatCard
          label="Pending Udhaar"
          value={formatINR(totals.pendingUdhaar)}
          subtitle={`${pendingCustomers.length} customers with balance due`}
          icon={Clock3}
          variant="amber"
        />
      </section>

      {/* Main Content Split */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Transactions */}
        <section className="card-surface overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#edf2ee] px-5 py-4 sm:px-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Latest sales entries (sample data)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('add')}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800"
            >
              + New Entry
            </button>
          </div>

          <div className="divide-y divide-[#edf2ee]">
            {recentTransactions.map((txn) => {
              const balance = Math.max(0, Number(txn.totalAmount) - Number(txn.amountReceived));
              const status =
                balance === 0 ? 'paid' : Number(txn.amountReceived) > 0 ? 'partial' : 'pending';

              return (
                <div
                  key={txn.id}
                  className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-emerald-50/40 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-900">{txn.customerName}</p>
                      <StatusBadge status={status} />
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-600">{txn.item}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatShortDate(txn.date)} • {txn.time} • {txn.paymentMode}
                    </p>
                  </div>

                  <div className="flex items-baseline justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <p className="text-base font-extrabold text-slate-900 tabular-nums">
                      {formatINR(txn.totalAmount)}
                    </p>
                    {balance > 0 ? (
                      <p className="text-xs font-semibold text-amber-700 tabular-nums">
                        {formatINR(balance)} baaki
                      </p>
                    ) : (
                      <p className="text-xs font-semibold text-emerald-700 tabular-nums">
                        Full paid
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Pending Udhaar */}
        <section className="card-surface flex flex-col">
          <div className="flex items-center justify-between border-b border-[#edf2ee] px-5 py-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Top Pending Udhaar</h3>
              <p className="text-xs text-slate-500">Tap a customer to view ledger</p>
            </div>
            <IndianRupee className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>

          <div className="flex-1 divide-y divide-[#edf2ee]">
            {pendingCustomers.slice(0, 4).map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => onSelectCustomer(customer.id)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left transition-colors hover:bg-emerald-50/50"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-bold text-slate-900">{customer.name}</p>
                  <p className="truncate text-xs text-slate-500">{customer.area}</p>
                </div>
                <span className="text-sm font-extrabold text-amber-700 tabular-nums">
                  {formatINR(customer.pendingBalance)}
                </span>
              </button>
            ))}

            {pendingCustomers.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                All sample accounts are settled.
              </p>
            )}
          </div>

          <div className="border-t border-[#edf2ee] p-4">
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
            >
              <span>View All Customers</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
