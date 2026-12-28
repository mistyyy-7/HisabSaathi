import { expect, it } from "vitest";
import { voiceProposal } from "../backend/voiceProposal";
it.each([
  [
    "Pooja ko paanch saree chaar hazaar mein bechi, ek hazaar baaki hai.",
    "Pooja",
    4000,
    1000,
  ],
  ["रीना को पाँच साड़ी ४५०० रुपये में बेची। ५०० रुपये बाकी हैं।", "रीना", 4500, 500],
  ["Sold 2 bags for 600 rupees, paid in full.", null, 600, null],
  [
    "पूजा को पाच सारी चार हजार रुप्ये में बेची एक हजार रुप्ये बाखी है",
    "पूजा",
    4000,
    1000,
  ],
  [
    "पूजा को पाछ सारी चार हजार रुपये में भेची एक हजार रुपये बाकी है",
    "पूजा",
    4000,
    1000,
  ],
])("reads an actual sale statement: %s", (text, customer, total, due) => {
  expect(voiceProposal(String(text))).toMatchObject({
    type: "sale",
    customer,
    total,
    due,
  });
});
it.each([
  ["Ravi ne dhai hazaar diye.", "Ravi", 2500],
  ["पूजा ने पाँच सौ रुपये दिए।", "पूजा", 500],
  ["Mira paid 750 rupees.", "Mira", 750],
  ["पूजा ने पाँच सौ रुप्ये दिए।", "पूजा", 500],
])("extracts payments: %s", (text, customer, received) => {
  expect(voiceProposal(String(text))).toMatchObject({
    type: "payment",
    customer,
    received,
    total: null,
  });
});
it("leaves a missing payment status and unrelated audio unresolved", () => {
  expect(voiceProposal("Sold 2 bags for 600 rupees").received).toBeNull();
  expect(voiceProposal("Hello from the shop")).toMatchObject({
    type: null,
    total: null,
    received: null,
    customer: null,
  });
});
it("does not return a partial amount for a compound or negated statement", () => {
  expect(
    voiceProposal("Mira paid one thousand five hundred").received,
  ).toBeNull();
  expect(voiceProposal("Mira ne paanch sau nahi diye").received).toBeNull();
});
