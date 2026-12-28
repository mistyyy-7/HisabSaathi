import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  db,
  newDraft,
  applyProposal,
  post,
  saveDraft,
  candidate,
  totals,
  balance,
  reminder,
  localDate,
  type Entry,
} from "../frontend/src/ledger";
import {
  fixture,
  saleText,
  paymentText,
  billText,
  spokenNumber,
  proposal,
} from "../shared/proposal";
beforeEach(async () => {
  await db.transaction("rw", db.tables, () =>
    Promise.all(db.tables.map((t) => t.clear())),
  );
});
async function sale(date = localDate()) {
  const d = applyProposal(newDraft("demo-voice"), fixture(saleText)!);
  d.form.customerId = "new";
  d.form.date = date;
  const saved = await saveDraft(d);
  await post(saved);
  return saved;
}
async function payment(id: string, amount = "500") {
  const d = applyProposal(newDraft("demo-voice"), fixture(paymentText)!);
  d.form.customerId = id;
  d.form.received = amount;
  const s = await saveDraft(d);
  await post(s);
}
function edit(e: Entry) {
  const d = newDraft();
  d.before = e;
  d.editId = e.id;
  Object.assign(d.form, {
    date: e.date,
    type: e.type,
    customerId: e.customerId,
    total: String(e.total / 100),
    received: String(e.received / 100),
    items: e.items,
  });
  return d;
}
describe("khata accounting", () => {
  it("posts the exact Pooja example and reminder", async () => {
    const d = await sale();
    expect(d.form.items).toBe("5 sarees");
    expect(totals(await db.entries.toArray())).toEqual({
      sales: 400000,
      received: 300000,
      due: 100000,
    });
    await payment(d.id);
    const entries = await db.entries.where("customerId").equals(d.id).toArray();
    expect(entries).toHaveLength(2);
    expect(totals(entries)).toEqual({
      sales: 400000,
      received: 350000,
      due: 50000,
    });
    expect(
      reminder((await db.customers.get(d.id))!, balance(entries, d.id), false),
    ).toContain("₹500");
  });
  it("accepts a fully paid anonymous bill and rejects unidentified credit and payments", async () => {
    const d = applyProposal(newDraft(), fixture(billText)!);
    await post(await saveDraft(d));
    expect(await db.customers.count()).toBe(0);
    for (const text of [saleText, paymentText])
      expect(() =>
        candidate(applyProposal(newDraft(), fixture(text)!), []),
      ).toThrow(/Which customer/);
  });
  it("preserves identity for two customers with the same name", async () => {
    const a = await sale();
    const d = applyProposal(newDraft(), fixture(saleText)!);
    Object.assign(d.form, { customerId: "new", label: "Market Road" });
    await post(await saveDraft(d));
    await payment(d.id);
    const entries = await db.entries.toArray();
    expect(await db.customers.count()).toBe(2);
    expect(balance(entries, a.id)).toBe(100000);
    expect(balance(entries, d.id)).toBe(50000);
  });
  it("requires explicit received amount when only the total is given", () => {
    const p = fixture(billText)!;
    const d = applyProposal(newDraft(), { ...p, received: null, due: null });
    expect(d.form.received).toBe("");
    expect(() => candidate(d, [])).toThrow(/received/);
  });
  it("rejects conflicting and invalid amounts", async () => {
    const d = applyProposal(newDraft(), { ...fixture(billText)!, due: 100 });
    expect(d.form.received).toBe("");
    for (const amount of ["-1", "601", "1.002"]) {
      d.form.received = amount;
      expect(() => candidate(d, [])).toThrow();
    }
    const a = await sale();
    await expect(payment(a.id, "1001")).rejects.toThrow(/exceeds/);
    expect(await db.entries.count()).toBe(1);
  });
  it("cancellation leaves ledger empty", async () => {
    const s = await saveDraft(newDraft());
    await db.drafts.delete(s.id);
    expect(await db.entries.count()).toBe(0);
  });
  it("commits a retried or double confirmation once", async () => {
    const d = await saveDraft(applyProposal(newDraft(), fixture(billText)!));
    await Promise.all([post(d), post(d)]);
    expect(await db.entries.count()).toBe(1);
    expect((await db.drafts.get(d.id))?.state).toBe("posted");
  });
  it("counts today’s payment independently of an older sale", async () => {
    const d = await sale("2020-01-01");
    await payment(d.id);
    expect(totals(await db.entries.toArray())).toEqual({
      sales: 0,
      received: 50000,
      due: 50000,
    });
  });
  it("preserves edit history and rejects edits invalidating later payments atomically", async () => {
    const d = await sale("2020-01-01");
    await payment(d.id);
    const first = (await db.entries.get(d.id))!;
    const changed = edit(first);
    changed.form.total = "4200";
    await post(await saveDraft(changed));
    const history = await db.edits.toArray();
    expect(history).toHaveLength(1);
    expect(history[0].before.total).toBe(400000);
    expect(history[0].after.total).toBe(420000);
    expect(totals(await db.entries.toArray()).due).toBe(70000);
    const bad = edit((await db.entries.get(d.id))!);
    bad.form.total = "3100";
    await expect(post(await saveDraft(bad))).rejects.toThrow(/later payment/);
    expect(await db.edits.count()).toBe(1);
    expect((await db.entries.get(d.id))!.total).toBe(420000);
  });
  it("rejects late queue writes after deletion or posting", async () => {
    const d = await saveDraft(applyProposal(newDraft(), fixture(billText)!));
    await db.drafts.delete(d.id);
    await expect(saveDraft(d)).rejects.toThrow();
    expect(await db.drafts.count()).toBe(0);
  });
});
it.each([
  ["dedh hazaar", 1500],
  ["dhai hazaar", 2500],
  ["paanch sau", 500],
  ["ढाई हजार", 2500],
])("reads %s", (s, value) => expect(spokenNumber(String(s))).toBe(value));
it("rejects malformed model responses and arbitrary demo inputs", () => {
  expect(fixture("unrelated recording")).toBeUndefined();
  expect(proposal.safeParse({ total: 42 }).success).toBe(false);
});
