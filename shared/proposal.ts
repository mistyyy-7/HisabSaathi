import { z } from "zod";
const amount = z.number().nonnegative().max(99999999999).nullable();
export const proposal = z
  .object({
    type: z.enum(["sale", "payment"]).nullable(),
    customer: z.string().nullable(),
    items: z.string().nullable(),
    date: z.iso.date().nullable().optional(),
    total: amount,
    received: amount,
    due: amount,
    unclear: z.array(z.string()),
  })
  .strict();
export type Proposal = z.infer<typeof proposal>;
export const saleText =
  "Pooja ko paanch saree chaar hazaar mein bechi, ek hazaar baaki hai.";
export const paymentText = "Pooja ne paanch sau diye.";
export const billText = "Cash memo · 2 cotton bags · ₹600 · Paid ₹600";
export function spokenNumber(text: string): number | undefined {
  const words: Record<string, number> = {
    ek: 1,
    एक: 1,
    paanch: 5,
    पाँच: 5,
    पांच: 5,
    chaar: 4,
    चार: 4,
    dedh: 1.5,
    डेढ़: 1.5,
    dhai: 2.5,
    ढाई: 2.5,
    do: 2,
    दो: 2,
  };
  const [n, unit] = text.toLowerCase().trim().split(/\s+/);
  const base = words[n] ?? Number(n);
  const multiplier = unit
    ? (
        {
          hazaar: 1000,
          hazar: 1000,
          हज़ार: 1000,
          हजार: 1000,
          sau: 100,
          सौ: 100,
        } as Record<string, number>
      )[unit]
    : 1;
  return Number.isFinite(base) && multiplier ? base * multiplier : undefined;
}
export function fixture(text: string): Proposal | undefined {
  const common = { customer: "Pooja", unclear: [] };
  if (text === saleText)
    return {
      ...common,
      type: "sale",
      items: "5 sarees",
      total: spokenNumber("chaar hazaar")!,
      due: spokenNumber("ek hazaar")!,
      received: null,
    };
  if (text === paymentText)
    return {
      ...common,
      type: "payment",
      items: null,
      total: null,
      received: spokenNumber("paanch sau")!,
      due: null,
    };
  if (text === billText)
    return {
      type: "sale",
      customer: null,
      items: "2 cotton bags",
      total: 600,
      received: 600,
      due: null,
      unclear: [],
    };
}
