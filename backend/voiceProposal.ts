import type { Proposal } from "../shared/proposal";
const numbers: Record<string, number> = {
  one: 1,
  ek: 1,
  एक: 1,
  two: 2,
  do: 2,
  दो: 2,
  three: 3,
  teen: 3,
  तीन: 3,
  four: 4,
  chaar: 4,
  char: 4,
  चार: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  पाँच: 5,
  पांच: 5,
  पाच: 5,
  पाछ: 5,
  six: 6,
  chhe: 6,
  छह: 6,
  seven: 7,
  saat: 7,
  सात: 7,
  eight: 8,
  aath: 8,
  आठ: 8,
  nine: 9,
  nau: 9,
  नौ: 9,
  ten: 10,
  das: 10,
  दस: 10,
  twenty: 20,
  बीस: 20,
  fifty: 50,
  पचास: 50,
  dedh: 1.5,
  डेढ़: 1.5,
  dhai: 2.5,
  ढाई: 2.5,
};
const numeric = "(?:\\d+(?:\\.\\d+)?|" + Object.keys(numbers).join("|") + ")";
const scale = "(?:hazaar|hazar|thousand|हज़ार|हजार|sau|hundred|सौ)";
const amount = "(" + numeric + "(?:\\s*" + scale + ")?)";
const currency =
  "(?:\\s*(?:rupees?|rupaye|रुपये|रुप्ये|रूपये|रुपए|रुपएँ|रुपया))?";
const left = "(?<![\\p{L}\\p{M}\\d.])";
const right = "(?![\\p{L}\\p{M}\\d])";
function value(raw: string) {
  const parts = raw.match(
    new RegExp("^(" + numeric + ")\\s*(" + scale + ")?$", "iu"),
  );
  if (!parts) return null;
  const base = numbers[parts[1].toLowerCase()] ?? Number(parts[1]);
  return (
    base * (parts[2] ? (/sau|hundred|सौ/i.test(parts[2]) ? 100 : 1000) : 1)
  );
}
function amountAt(text: string, patterns: string[]) {
  const matches = new Set<number>();
  for (const pattern of patterns)
    for (const match of text.matchAll(
      new RegExp(left + pattern + right, "giu"),
    )) {
      const n = value(match[1]);
      if (n !== null) matches.add(n);
    }
  return matches.size === 1 ? [...matches][0] : null;
}
const name = "[\\p{L}\\p{M}]+(?:[ -][\\p{L}\\p{M}]+)?";
export function voiceProposal(raw: string): Proposal {
  const text = raw
    .normalize("NFC")
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x966))
    .replace(/(?<=\d),(?=\d)/g, "")
    .replace(/₹\s*/g, "")
    .trim();
  const result: Proposal = {
    type: null,
    customer: null,
    items: null,
    total: null,
    received: null,
    due: null,
    unclear: [],
  };
  // A short local grammar should leave qualified or compound amounts to the seller.
  if (
    /(?:\b(?:not|never|nahi|nahin|minus|negative)\b|नहीं|नही|माइनस|[-−]\s*\d)/iu.test(
      text,
    )
  )
    return result;
  const compound = new RegExp(
    left +
      numeric +
      "\\s*" +
      scale +
      "\\s+(?:and\\s+|aur\\s+|और\\s+)?" +
      numeric +
      right,
    "iu",
  );
  if (compound.test(text)) return result;
  const sale =
    /(?:\bsold\b|\bsale\b|\bbech(?:a|i|e|ii)\b|बेच[ाीे]|भेच[ाीे]|बिक्री)/iu.test(
      text,
    );
  const payment =
    /(?:\bpaid\b|\bpayment\b|\breceived\b|\bdiye\b|\bdiya\b|दिए|दिये|दिया|भुगतान)/iu.test(
      text,
    );
  result.type = sale ? "sale" : payment ? "payment" : null;
  const who = text.match(
    new RegExp("^(" + name + ")\\s+(?:ne|ko|ने|को|paid)" + right, "iu"),
  );
  if (who) result.customer = who[1];
  const due = "(?:baaki|baki|बाकी|बाखी|बकाया|outstanding|due)";
  result.due = amountAt(text, [
    amount + currency + "\\s*" + due,
    due + "\\s+(?:is\\s+)?" + amount + currency,
  ]);
  const paidAfter = "(?:diye|diya|mile|दिए|दिये|दिया|मिले|received)";
  result.received = amountAt(text, [
    amount + currency + "\\s+" + paidAfter,
    "(?:paid|received|payment of)\\s+" + amount + currency,
  ]);
  if (sale) {
    result.total = amountAt(text, [
      amount + currency + "\\s+(?:mein|me|में|मे)",
      "(?:for|total(?: of)?)\\s+" + amount + currency,
    ]);
    if (
      result.total !== null &&
      /(?:paid in full|fully paid|पूरे पैसे मिले|poore paise mile)/iu.test(text)
    )
      result.received = result.total;
    const item = text.match(
      new RegExp(
        "(?:ko|को|sold)\\s+(" + numeric + ")\\s+([\\p{L}\\p{M}]+)",
        "iu",
      ),
    );
    if (item) result.items = (value(item[1]) ?? item[1]) + " " + item[2];
  }
  return result;
}
