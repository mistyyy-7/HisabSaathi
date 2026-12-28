import { expect, it } from "vitest";
import {
  balanceBefore,
  validateTimeline,
  type Entry,
} from "../frontend/src/ledger";
const sale: Entry = {
  id: "sale",
  customerId: "a",
  type: "sale",
  date: "2026-12-20",
  created: 10,
  total: 100000,
  received: 20000,
  items: "",
  source: "manual",
};
const payment: Entry = {
  ...sale,
  id: "payment",
  type: "payment",
  date: "2026-12-21",
  created: 20,
  total: 0,
  received: 30000,
};
it("excludes future sales and other customers from the payment balance", () => {
  const next = { ...payment, date: "2026-12-19" };
  expect(
    balanceBefore(
      [sale, { ...sale, customerId: "b", date: "2026-12-18" }],
      next,
    ),
  ).toBe(0);
  expect(() => validateTimeline([sale], next)).toThrow(/exceeds/);
});
it("excludes the original payment and later payments when editing", () => {
  const later = { ...payment, id: "later", created: 30, received: 20000 };
  expect(balanceBefore([sale, payment, later], payment)).toBe(80000);
  expect(() =>
    validateTimeline([sale, payment, later], { ...payment, received: 70000 }),
  ).toThrow(/later payment/);
});
it("matches same-day ordering including tied timestamps", () => {
  const next = {
    ...payment,
    date: sale.date,
    created: sale.created,
    id: "z-payment",
  };
  expect(balanceBefore([sale], next)).toBe(80000);
  expect(() => validateTimeline([sale], next)).not.toThrow();
  const earlier = { ...next, id: "a-payment" };
  expect(balanceBefore([sale], earlier)).toBe(0);
  expect(() => validateTimeline([sale], earlier)).toThrow(/exceeds/);
});
it("accepts exact settlement and rejects one paise above the available balance", () => {
  expect(balanceBefore([sale], payment)).toBe(80000);
  expect(() =>
    validateTimeline([sale], { ...payment, received: 80000 }),
  ).not.toThrow();
  expect(() =>
    validateTimeline([sale], { ...payment, received: 80001 }),
  ).toThrow(/exceeds/);
});
