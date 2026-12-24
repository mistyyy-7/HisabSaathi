import { useRef, useState } from 'react';
import {
  ArrowDownLeft,
  MessageSquareText,
  Phone,
  Search,
  ShoppingBag,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { formatINR, formatShortDate, getInitials } from '../utils/format';

export default function CustomersPage({
  customers,
  selectedCustomerId,
  onSelectCustomer,
  onCreateReminder,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const detailRef = useRef(null);

  const filteredCustomers = customers.filter((customer) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      customer.name.toLowerCase().includes(query) ||
      customer.area.toLowerCase().includes(query) ||
      customer.phone.includes(query);

    const matchesFilter =
      filter === 'all' ||
      (filter === 'pending' && customer.pendingBalance > 0) ||
      (filter === 'settled' && customer.pendingBalance === 0);

    return matchesSearch && matchesFilter;
  });

  const activeCustomer =
    filteredCustomers.find((c) => c.id === selectedCustomerId) ||
    filteredCustomers[0] ||
    null;

  const handleSelectCustomer = (customerId) => {
    onSelectCustomer(customerId);
    if (window.innerWidth < 1024 && detailRef.current) {
      detailRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Customers
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            View pending udhaar balances and payment history (sample records).
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#e2ebe5] bg-white p-1">
          {[
            { id: 'all', label: 'All' },
            { id: 'pending', label: 'Pending' },
            { id: 'settled', label: 'Settled' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                filter === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Customer List */}
        <section className="card-surface overflow-hidden lg:col-span-5">
          <div className="border-b border-[#edf2ee] p-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customer, area, or phone..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-[#edf2ee]">
            {filteredCustomers.map((customer) => {
              const isSelected = activeCustomer?.id === customer.id;
              return (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => handleSelectCustomer(customer.id)}
                  className={`flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors sm:px-5 ${
                    isSelected
                      ? 'bg-emerald-50/90 ring-1 ring-inset ring-emerald-200'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                      customer.pendingBalance > 0
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {getInitials(customer.name)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">{customer.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {customer.area} • {customer.transactionCount}{' '}
                      {customer.transactionCount === 1 ? 'sale' : 'sales'}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-sm font-extrabold tabular-nums ${
                        customer.pendingBalance > 0
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatINR(customer.pendingBalance)}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      {customer.pendingBalance > 0 ? 'Pending' : 'Settled'}
                    </p>
                  </div>
                </button>
              );
            })}

            {filteredCustomers.length === 0 && (
              <p className="px-6 py-10 text-center text-sm text-slate-500">
                No matching customers found.
              </p>
            )}
          </div>
        </section>

        {/* Payment History & Balance Detail */}
        <section ref={detailRef} className="card-surface scroll-mt-20 lg:col-span-7">
          {activeCustomer ? (
            <div>
              <div className="border-b border-[#edf2ee] p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-xl font-extrabold text-slate-900">
                        {activeCustomer.name}
                      </h3>
                      <StatusBadge
                        status={activeCustomer.pendingBalance > 0 ? 'pending' : 'settled'}
                      />
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>{activeCustomer.phone}</span>
                      <span className="text-slate-300">•</span>
                      <span>{activeCustomer.area}</span>
                    </p>
                  </div>

                  {activeCustomer.pendingBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => onCreateReminder(activeCustomer.id)}
                      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                      Reminder Draft
                    </button>
                  )}
                </div>

                {/* Summary Strip */}
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#f8fbf9] p-3">
                    <p className="text-[11px] font-semibold text-slate-500">Total Billed</p>
                    <p className="mt-1 text-base font-extrabold text-slate-900 tabular-nums sm:text-lg">
                      {formatINR(activeCustomer.totalBilled)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 p-3">
                    <p className="text-[11px] font-semibold text-emerald-800">Total Paid</p>
                    <p className="mt-1 text-base font-extrabold text-emerald-700 tabular-nums sm:text-lg">
                      {formatINR(activeCustomer.totalPaid)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 p-3">
                    <p className="text-[11px] font-semibold text-amber-800">Pending Udhaar</p>
                    <p className="mt-1 text-base font-extrabold text-amber-800 tabular-nums sm:text-lg">
                      {formatINR(activeCustomer.pendingBalance)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment History */}
              <div className="p-5 sm:p-6">
                <h4 className="text-sm font-bold text-slate-900">Payment History</h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sales and follow-up payments sorted by newest first
                </p>

                <div className="mt-4 space-y-3">
                  {activeCustomer.history.map((entry) => {
                    const isPayment = entry.kind === 'payment';
                    return (
                      <div
                        key={entry.id}
                        className="flex items-start gap-3.5 rounded-xl border border-[#edf2ee] p-3.5 sm:p-4"
                      >
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            isPayment
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isPayment ? (
                            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-slate-900">{entry.title}</p>
                            <p
                              className={`font-extrabold tabular-nums ${
                                isPayment ? 'text-emerald-700' : 'text-slate-900'
                              }`}
                            >
                              {isPayment ? '+' : ''}
                              {formatINR(entry.amount)}
                            </p>
                          </div>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatShortDate(entry.date)} • {entry.time} • {entry.mode}
                          </p>

                          {!isPayment && (
                            <p className="mt-1.5 text-xs font-medium text-emerald-700 tabular-nums">
                              Received at sale: {formatINR(entry.received)}
                              {entry.amount - entry.received > 0 && (
                                <span className="ml-2 text-amber-700">
                                  • Added {formatINR(entry.amount - entry.received)} udhaar
                                </span>
                              )}
                            </p>
                          )}

                          {entry.note && (
                            <p className="mt-1 text-xs text-slate-500">{entry.note}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {activeCustomer.history.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No transactions recorded yet for this customer.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="p-10 text-center text-sm text-slate-500">
              Select a customer to view their payment history.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
