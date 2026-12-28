import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import {
  db,
  openLocalLedger,
  newDraft,
  saveDraft,
  post,
} from "../frontend/src/ledger";
it("keeps entries, drafts, and customers separate when switching saved workspaces", async () => {
  openLocalLedger("HisabSaathi-account-a");
  const draft = newDraft();
  draft.form.total = "200";
  draft.form.received = "100";
  draft.form.customerId = "new";
  draft.form.name = "Customer A";
  await post(await saveDraft(draft));
  openLocalLedger("HisabSaathi-account-b");
  expect(await db.entries.count()).toBe(0);
  expect(await db.customers.count()).toBe(0);
  expect(await db.drafts.count()).toBe(0);
  openLocalLedger("HisabSaathi-account-a");
  expect(await db.entries.count()).toBe(1);
  expect((await db.customers.toArray())[0].name).toBe("Customer A");
  await db.delete();
  openLocalLedger("HisabSaathi-account-b");
  await db.delete();
});
