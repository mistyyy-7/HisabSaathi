const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '₹0';
  return inrFormatter.format(numeric);
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function computeCustomerSummaries(customers, transactions, payments) {
  return customers.map((customer) => {
    const customerTxns = transactions
      .filter((t) => t.customerId === customer.id)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    const customerPayments = payments
      .filter((p) => p.customerId === customer.id)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    const totalBilled = customerTxns.reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
    const paidAtSale = customerTxns.reduce((sum, t) => sum + Number(t.amountReceived || 0), 0);
    const laterPayments = customerPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const totalPaid = paidAtSale + laterPayments;
    const pendingBalance = Math.max(0, totalBilled - totalPaid);

    // Unified chronological ledger of sales & follow-up payments
    const history = [
      ...customerTxns.map((t) => ({
        id: t.id,
        kind: 'sale',
        title: t.item,
        date: t.date,
        time: t.time,
        amount: t.totalAmount,
        received: t.amountReceived,
        mode: t.paymentMode,
        note: t.note,
      })),
      ...customerPayments.map((p) => ({
        id: p.id,
        kind: 'payment',
        title: 'Udhaar Payment Received',
        date: p.date,
        time: p.time,
        amount: p.amount,
        received: p.amount,
        mode: p.mode,
        note: p.note,
      })),
    ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    const lastActivityDate = history[0]?.date || customer.since;

    return {
      ...customer,
      totalBilled,
      totalPaid,
      pendingBalance,
      transactionCount: customerTxns.length,
      paymentCount: customerPayments.length,
      history,
      lastActivityDate,
    };
  });
}

export function computeDashboardTotals(transactions, payments) {
  const totalSales = transactions.reduce((sum, t) => sum + Number(t.totalAmount || 0), 0);
  const receivedAtSale = transactions.reduce((sum, t) => sum + Number(t.amountReceived || 0), 0);
  const laterPayments = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const moneyReceived = receivedAtSale + laterPayments;
  const pendingUdhaar = Math.max(0, totalSales - moneyReceived);

  return {
    totalSales,
    moneyReceived,
    pendingUdhaar,
    totalTransactions: transactions.length,
  };
}
