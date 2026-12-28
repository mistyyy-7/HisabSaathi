import Dexie, { type Table } from "dexie";
import type { Proposal } from "../../shared/proposal";
export type Customer = {
  id: string;
  name: string;
  label: string;
  phone: string;
};
export type Entry = {
  id: string;
  type: "sale" | "payment";
  customerId: string;
  total: number;
  received: number;
  items: string;
  date: string;
  created: number;
  source: string;
};
export type Form = {
  type: "sale" | "payment" | "";
  customerId: string;
  name: string;
  label: string;
  phone: string;
  total: string;
  received: string;
  items: string;
  date: string;
};
export type Draft = {
  id: string;
  source: string;
  created: number;
  state: "waiting" | "ready" | "posted" | "unfinished";
  form: Form;
  transcript: string;
  speechLanguage?: "hi" | "en";
  notes: string[];
  extracted?: Proposal;
  media?: Blob;
  editId?: string;
  before?: Entry;
  version: number;
};
type Edit = { id: string; time: number; before: Entry; after: Entry };
class Ledger extends Dexie {
  customers!: Table<Customer, string>;
  entries!: Table<Entry, string>;
  drafts!: Table<Draft, string>;
  edits!: Table<Edit, string>;
  constructor(name = "HisabSaathi") {
    super(name);
    this.version(1).stores({
      customers: "id",
      entries: "id,date,customerId",
      drafts: "id,state",
      edits: "id",
    });
  }
}
export function isLocalLedger(name: string) {
  return name === "HisabSaathi" || name.startsWith("HisabSaathi-account-");
}
function savedLedger() {
  try {
    const name = localStorage.getItem("hs-active-ledger");
    return name && isLocalLedger(name) ? name : "HisabSaathi";
  } catch {
    return "HisabSaathi";
  }
}
export let db = new Ledger(savedLedger());
export function openLocalLedger(name: string) {
  if (!isLocalLedger(name)) throw Error("Unknown local workspace.");
  db.close();
  db = new Ledger(name);
}
export const localDate = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const money = (p: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: p % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(p / 100);
// Non-HTTPS LAN previews lack randomUUID, but still support random bytes.
const createId = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
export const newDraft = (source = "manual"): Draft => ({
  id: createId(),
  created: Date.now(),
  source,
  state: "ready",
  version: 0,
  transcript: "",
  notes: [],
  form: {
    type: "sale",
    customerId: "",
    name: "",
    label: "",
    phone: "",
    total: "",
    received: "",
    items: "",
    date: localDate(),
  },
});
export function applyProposal(d: Draft, p: Proposal): Draft {
  const total =
    p.total ??
    (p.type === "sale" && p.received !== null && p.due !== null
      ? (Math.round(p.received * 100) + Math.round(p.due * 100)) / 100
      : null);
  let received =
    p.received ??
    (total !== null && p.due !== null
      ? (Math.round(total * 100) - Math.round(p.due * 100)) / 100
      : null);
  const notes = [...p.unclear];
  if (
    total !== null &&
    received !== null &&
    p.due !== null &&
    Math.round(total * 100) - Math.round(received * 100) !==
      Math.round(p.due * 100)
  ) {
    received = null;
    notes.push("The stated amounts disagree. Check the amount received.");
  }
  return {
    ...d,
    state: "ready",
    extracted: p,
    notes,
    form: {
      ...d.form,
      type: p.type ?? "",
      date: p.date ?? d.form.date,
      customerId: "",
      name: p.customer ?? "",
      items: p.items ?? "",
      total: String(total ?? ""),
      received: String(received ?? ""),
    },
  };
}
export function paise(value: string, message: string) {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) throw Error(message);
  const n = Math.round(Number(value) * 100);
  if (!Number.isSafeInteger(n)) throw Error("Amount is too large.");
  return n;
}
export const balance = (entries: Entry[], id: string) =>
  entries
    .filter((e) => e.customerId === id)
    .reduce((sum, e) => sum + e.total - e.received, 0);
export function totals(entries: Entry[], date = localDate()) {
  return entries.reduce(
    (a, e) => ({
      sales: a.sales + (e.date === date ? e.total : 0),
      received: a.received + (e.date === date ? e.received : 0),
      due: a.due + e.total - e.received,
    }),
    { sales: 0, received: 0, due: 0 },
  );
}
export function candidate(d: Draft, customers: Customer[]): Entry {
  const f = d.form;
  if (!f.type) throw Error("Is this a sale or a customer payment?");
  const total =
    f.type === "sale" ? paise(f.total, "What was the total sale amount?") : 0;
  const received = paise(f.received, "How much money was received?");
  if (f.type === "sale" && (!total || received > total))
    throw Error(
      "Enter a positive sale total and an amount received within the total.",
    );
  if (f.type === "payment" && !received)
    throw Error("Enter a payment greater than zero.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(f.date) ||
    localDate(new Date(f.date + "T12:00:00")) !== f.date
  )
    throw Error("Choose a valid entry date.");
  if (f.customerId === "new" && !f.name.trim())
    throw Error("What is the customer’s name?");
  if (
    !f.customerId &&
    (f.name.trim() || f.type === "payment" || received < total)
  )
    throw Error(
      "Which customer is this for? Choose a customer or add a new one.",
    );
  if (
    f.customerId &&
    f.customerId !== "new" &&
    !customers.some((c) => c.id === f.customerId)
  )
    throw Error("Choose an existing customer.");
  if (
    f.customerId === "new" &&
    customers.some(
      (c) =>
        c.name.trim().toLowerCase() === f.name.trim().toLowerCase() &&
        c.label.trim().toLowerCase() === f.label.trim().toLowerCase(),
    )
  )
    throw Error("Add a different identifying label for this customer.");
  return {
    id: d.editId ?? d.id,
    customerId: f.customerId === "new" ? d.id : f.customerId,
    total,
    received,
    type: f.type,
    date: f.date,
    created: d.before?.created ?? d.created,
    items: f.items,
    source: d.before?.source ?? d.source,
  };
}
type EntryPosition = Pick<Entry, "id" | "customerId" | "date" | "created">;
function chronological(a: EntryPosition, b: EntryPosition) {
  return (
    a.date.localeCompare(b.date) ||
    a.created - b.created ||
    a.id.localeCompare(b.id)
  );
}
export function balanceBefore(entries: Entry[], next: EntryPosition) {
  return entries
    .filter(
      (e) =>
        e.id !== next.id &&
        e.customerId === next.customerId &&
        chronological(e, next) < 0,
    )
    .reduce((sum, e) => sum + e.total - e.received, 0);
}
export function validateTimeline(entries: Entry[], next: Entry) {
  const ordered = [...entries.filter((e) => e.id !== next.id), next].sort(
    chronological,
  );
  const balances = new Map<string, number>();
  for (const e of ordered) {
    const due = (balances.get(e.customerId) ?? 0) + e.total - e.received;
    if (due < 0)
      throw Error(
        e.id === next.id
          ? "Payment exceeds the customer’s outstanding balance on this date."
          : "This change would leave a later payment above the outstanding balance.",
      );
    balances.set(e.customerId, due);
  }
}
export async function saveDraft(d: Draft) {
  return db.transaction("rw", db.drafts, async () => {
    const old = await db.drafts.get(d.id);
    if (
      old?.state === "posted" ||
      (old ? old.version !== d.version : d.version !== 0)
    )
      throw Error("This draft changed. Reopen it from Drafts.");
    const saved = { ...d, version: d.version + 1 };
    await db.drafts.put(saved);
    return saved;
  });
}
export async function post(d: Draft) {
  await db.transaction("rw", db.tables, async () => {
    const stored = await db.drafts.get(d.id);
    if (stored?.state === "posted") return;
    if (!stored || stored.version !== d.version || stored.state !== "ready")
      throw Error("Reopen the latest saved draft.");
    const entry = candidate(stored, await db.customers.toArray());
    const before = await db.entries.get(entry.id);
    if (
      stored.editId &&
      JSON.stringify(before) !== JSON.stringify(stored.before)
    )
      throw Error("This entry changed. Open its latest version.");
    validateTimeline(await db.entries.toArray(), entry);
    if (stored.form.customerId === "new")
      await db.customers.add({
        id: entry.customerId,
        name: stored.form.name.trim(),
        label: stored.form.label.trim(),
        phone: stored.form.phone.trim(),
      });
    if (before)
      await db.edits.add({
        id: createId(),
        time: Date.now(),
        before,
        after: entry,
      });
    await db.entries.put(entry);
    await db.drafts.put({
      ...stored,
      state: "posted",
      media: undefined,
      version: stored.version + 1,
    });
  });
}
export const reminder = (c: Customer, p: number, hi: boolean) =>
  hi
    ? `नमस्ते ${c.name} जी, आपके खाते में ${money(p)} बाकी हैं। कृपया सुविधा अनुसार भुगतान कर दें। धन्यवाद। `
    : `Hello ${c.name}, a gentle reminder that your outstanding balance is ${money(p)}. Please pay at your convenience. Thank you!`;
