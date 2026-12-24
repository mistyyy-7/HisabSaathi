import { useMemo, useState } from 'react';
import Layout from './components/Layout';
import {
  DEFAULT_CONFIRMATION_DRAFT,
  INITIAL_CUSTOMERS,
  INITIAL_PAYMENTS,
  INITIAL_TRANSACTIONS,
  SHOP_PROFILE,
} from './data/sampleData';
import AddTransactionPage from './pages/AddTransactionPage';
import CustomersPage from './pages/CustomersPage';
import DashboardPage from './pages/DashboardPage';
import RemindersPage from './pages/RemindersPage';
import TransactionConfirmPage from './pages/TransactionConfirmPage';
import { computeCustomerSummaries } from './utils/format';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [payments] = useState(INITIAL_PAYMENTS);

  const [selectedCustomerId, setSelectedCustomerId] = useState(INITIAL_CUSTOMERS[0].id);
  const [reminderCustomerId, setReminderCustomerId] = useState(INITIAL_CUSTOMERS[0].id);
  const [confirmationDraft, setConfirmationDraft] = useState(DEFAULT_CONFIRMATION_DRAFT);

  const customersWithTotals = useMemo(
    () => computeCustomerSummaries(customers, transactions, payments),
    [customers, transactions, payments]
  );

  const pendingCustomerCount = useMemo(
    () => customersWithTotals.filter((c) => c.pendingBalance > 0).length,
    [customersWithTotals]
  );

  const handleProcessStatement = (rawText) => {
    // AI parsing is NOT implemented yet.
    // If the user typed the exact sample sentence, load the static sample preview (clearly labeled).
    // For any custom statement, carry the text as a reference note with empty fields for manual entry.
    const trimmed = rawText.trim();
    const isExactDefaultExample =
      trimmed.toLowerCase() === DEFAULT_CONFIRMATION_DRAFT.note.toLowerCase();

    if (isExactDefaultExample || !trimmed) {
      setConfirmationDraft({
        ...DEFAULT_CONFIRMATION_DRAFT,
        note: trimmed || DEFAULT_CONFIRMATION_DRAFT.note,
        isSamplePreview: true,
      });
    } else {
      setConfirmationDraft({
        customerName: '',
        item: '',
        totalAmount: '',
        amountReceived: '',
        paymentMode: 'Cash',
        note: trimmed,
        isSamplePreview: false,
      });
    }

    setActivePage('confirm');
  };

  const handleConfirmTransaction = (entry) => {
    // In-memory UI preview only — no backend/database persistence yet.
    const normalizedName = entry.customerName.trim().toLowerCase();
    let matchedCustomer = customers.find(
      (c) => c.name.trim().toLowerCase() === normalizedName
    );

    const today = new Date().toISOString().slice(0, 10);
    const time = new Date()
      .toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      .toUpperCase();

    if (!matchedCustomer) {
      matchedCustomer = {
        id: `cust-preview-${Date.now()}`,
        name: entry.customerName.trim(),
        phone: 'Not added yet',
        area: 'Preview entry',
        since: today,
      };
      setCustomers((prev) => [matchedCustomer, ...prev]);
    }

    const newTransaction = {
      id: `txn-preview-${Date.now()}`,
      customerId: matchedCustomer.id,
      customerName: matchedCustomer.name,
      item: entry.item,
      totalAmount: entry.totalAmount,
      amountReceived: entry.amountReceived,
      paymentMode: entry.paymentMode,
      date: today,
      time,
      type: 'sale',
      note: entry.note || 'Confirmed in UI preview mode.',
    };

    setTransactions((prev) => [newTransaction, ...prev]);
    return newTransaction;
  };

  const handleSelectCustomerFromDashboard = (customerId) => {
    setSelectedCustomerId(customerId);
    setActivePage('customers');
  };

  const handleCreateReminderForCustomer = (customerId) => {
    setReminderCustomerId(customerId);
    setActivePage('reminders');
  };

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      pendingCustomerCount={pendingCustomerCount}
      shopName={SHOP_PROFILE.shopName}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          shopProfile={SHOP_PROFILE}
          transactions={transactions}
          payments={payments}
          customersWithTotals={customersWithTotals}
          onNavigate={setActivePage}
          onSelectCustomer={handleSelectCustomerFromDashboard}
        />
      )}

      {activePage === 'add' && (
        <AddTransactionPage onProcessStatement={handleProcessStatement} />
      )}

      {activePage === 'confirm' && (
        <TransactionConfirmPage
          draft={confirmationDraft}
          onUpdateDraft={setConfirmationDraft}
          onConfirmTransaction={handleConfirmTransaction}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'customers' && (
        <CustomersPage
          customers={customersWithTotals}
          selectedCustomerId={selectedCustomerId}
          onSelectCustomer={setSelectedCustomerId}
          onCreateReminder={handleCreateReminderForCustomer}
        />
      )}

      {activePage === 'reminders' && (
        <RemindersPage
          customers={customersWithTotals}
          shopProfile={SHOP_PROFILE}
          initialCustomerId={reminderCustomerId}
        />
      )}
    </Layout>
  );
}
