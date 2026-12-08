import test from "node:test";
import assert from "node:assert/strict";
import { demoState, emptyState } from "../dist/data.js";
import { validateState, removeCard, recommend } from "../dist/engine.js";
import {
  nextAnniversary,
  monthBounds,
  shiftMonth,
  renewMonthlyBenefits,
  addBenefitCredit,
  undoBenefitCredit,
  stopBenefitRenewal,
  monthlyTotals,
  parseBenefitText,
  nextChargeDate,
  recordSubscriptionPayment,
  undoSubscriptionPayment,
  parsePurchaseRequest,
} from "../dist/tracking.js";
const make = () => {
  const s = demoState();
  s.benefits = [
    {
      id: "monthly-first",
      cardId: s.cards[0].id,
      title: "Test credit",
      amount: 15,
      used: 5,
      cadence: "monthly",
      month: "2026-12",
      seriesId: "series-test",
      renew: true,
      ...monthBounds("2026-12"),
      period: "December 2026",
      credits: [],
      notes: "",
      source: "",
    },
  ];
  return s;
};
test("calendar months handle year boundaries and leap years", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(monthBounds("2028-02").endDate, "2028-02-29");
  assert.equal(monthBounds("2027-02").endDate, "2027-02-28");
  assert.throws(() => monthBounds("2026-13"));
});
test("new months get a fresh allowance without changing history", () => {
  const old = make(),
    s = renewMonthlyBenefits(old, "2027-02-04");
  assert.equal(s.benefits.length, 3);
  assert.equal(s.benefits[0].used, 5);
  assert.equal(s.benefits[1].used, 0);
  assert.equal(s.benefits[1].amount, 15);
  assert.equal(old.benefits.length, 1);
  validateState(s);
});
test("renewal is idempotent across reloads and does not create future months", () => {
  const s = renewMonthlyBenefits(make(), "2027-01-04");
  assert.deepEqual(renewMonthlyBenefits(s, "2027-01-31"), s);
  assert.equal(s.benefits.at(-1).month, "2027-01");
});
test("stopping a series preserves history and prevents new records", () => {
  const s = stopBenefitRenewal(make(), "monthly-first");
  assert.equal(renewMonthlyBenefits(s, "2027-02-01").benefits.length, 1);
  assert.equal(s.benefits[0].used, 5);
});
test("newest monthly amount is copied while prior months remain intact", () => {
  const s = renewMonthlyBenefits(make(), "2027-01-01");
  s.benefits[1].amount = 20;
  const n = renewMonthlyBenefits(s, "2027-02-01");
  assert.equal(n.benefits[0].amount, 15);
  assert.equal(n.benefits[2].amount, 20);
});
test("credit posting can be later than the benefit period", () => {
  const s = addBenefitCredit(
    make(),
    "monthly-first",
    { amount: 7, date: "2027-01-05", note: "Late posting" },
    "2027-01-06",
  );
  assert.equal(s.benefits[0].used, 12);
  validateState(s);
  assert.deepEqual(
    undoBenefitCredit(s, "monthly-first", s.benefits[0].credits[0].id),
    make(),
  );
});
test("credits reject overuse, invalid dates, future dates and dates before the period", () => {
  for (const c of [
    { amount: 11, date: "2026-12-05" },
    { amount: 0, date: "2026-12-05" },
    { amount: 1, date: "2026-02-31" },
    { amount: 1, date: "2027-01-01" },
    { amount: 1, date: "2026-11-01" },
  ])
    assert.throws(() =>
      addBenefitCredit(make(), "monthly-first", c, "2026-12-08"),
    );
});
test("monthly totals respect month and cardholder", () => {
  const s = renewMonthlyBenefits(make(), "2027-01-04");
  assert.equal(monthlyTotals(s, "2026-12").used, 5);
  assert.equal(monthlyTotals(s, "2027-01").used, 0);
  assert.equal(monthlyTotals(s, "2026-12", "owner-sam").allowance, 0);
});
test("old benefit backups retain custom periods without automatic conversion", () => {
  const s = demoState();
  s.benefits = s.benefits.filter((b) => !b.cadence);
  assert.deepEqual(renewMonthlyBenefits(validateState(s), "2027-02-01"), s);
});
test("invalid or duplicate monthly records are rejected on import", () => {
  const s = make();
  s.benefits.push({ ...s.benefits[0], id: "duplicate" });
  assert.throws(() => validateState(s), /Duplicate/);
  s.benefits.pop();
  s.benefits[0].endDate = "2027-01-01";
  assert.throws(() => validateState(s), /calendar/);
});
test("credit ledger cannot exceed the reported used amount", () => {
  const s = addBenefitCredit(
    make(),
    "monthly-first",
    { amount: 7, date: "2026-12-08" },
    "2026-12-08",
  );
  s.benefits[0].used = 1;
  assert.throws(() => validateState(s), /recorded credits/);
});
test("screenshot parser suggests a unique card and monthly amount", () => {
  const p = parseBenefitText(
    "Chase Freedom Flex\nMonthly dining credit\nGet up to $15 each month.",
    demoState().cards,
  );
  assert.equal(p.cardId, "card-flex");
  assert.equal(p.amount, 15);
  assert.equal(p.cadence, "monthly");
  assert.equal(p.title, "Monthly dining credit");
});
test("two owners with the same card require a choice", () => {
  const cards = demoState().cards;
  cards.push({ ...cards[0], id: "partner-flex", ownerId: "owner-sam" });
  const p = parseBenefitText("Freedom Flex\n$15 monthly dining credit", cards);
  assert.equal(p.cardId, "");
  assert.equal(p.candidates.length, 2);
});
test("unclear screenshot amounts remain blank and card numbers are redacted", () => {
  const p = parseBenefitText(
    "Credit Card\nSpend $100 and get $10\n4111 1111 1111 1111",
    demoState().cards,
  );
  assert.equal(p.amount, "");
  assert.equal(p.cardId, "");
  assert.ok(!p.notes.includes("4111"));
});
const subscription = () => {
  const s = emptyState();
  s.cards = [demoState().cards[0]];
  s.owners = demoState().owners;
  s.subscriptions = [
    {
      id: "subscription",
      cardId: s.cards[0].id,
      name: "Example video service",
      amount: 60,
      frequency: "semiannual",
      nextDate: "2026-04-16",
      anchorDay: 16,
      active: true,
      notes: "",
      payments: [],
    },
  ];
  return s;
};
test("semiannual billing follows the individual anchor date", () => {
  assert.equal(nextChargeDate(subscription().subscriptions[0]), "2026-10-16");
});
test("end-of-month subscriptions keep their original day across February", () => {
  const s = subscription();
  Object.assign(s.subscriptions[0], {
    frequency: "monthly",
    nextDate: "2027-01-31",
    anchorDay: 31,
  });
  const a = recordSubscriptionPayment(
    s,
    "subscription",
    "2027-01-31",
    "2027-01-31",
  );
  assert.equal(a.subscriptions[0].nextDate, "2027-02-28");
  assert.equal(
    recordSubscriptionPayment(a, "subscription", "2027-02-28", "2027-02-28")
      .subscriptions[0].nextDate,
    "2027-03-31",
  );
});
test("payment logging is reversible and backup-safe", () => {
  const s = subscription(),
    n = recordSubscriptionPayment(
      s,
      "subscription",
      "2026-04-16",
      "2026-04-16",
    );
  validateState(n);
  assert.deepEqual(undoSubscriptionPayment(n, "subscription"), s);
  assert.equal(removeCard(n, n.cards[0].id).subscriptions.length, 0);
});
test("card anniversaries store month/day without guessing a year", () => {
  const s = demoState();
  s.cards[0].anniversary = "04-16";
  validateState(s);
  s.cards[0].anniversary = "04-31";
  assert.throws(() => validateState(s), /anniversary/);
});
test("free assistant extracts flight amount and merchant from a voice transcript", () => {
  const p = parsePurchaseRequest(
    "I am booking a 500 dollar flight with United",
  );
  assert.equal(p.amount, 500);
  assert.equal(p.category, "travel");
  assert.equal(p.merchant, "United");
  assert.equal(parsePurchaseRequest("I need a flight").amount, null);
});
test("free assistant separates app reloads and avoids guessing an amount", () => {
  assert.equal(
    parsePurchaseRequest("Reload $100 at Starbucks").channel,
    "reload",
  );
  assert.equal(parsePurchaseRequest("I want coffee").amount, null);
});
test("received welcome rewards no longer count as an active bonus", () => {
  const s = demoState();
  s.bonuses[0].receivedDate = "2026-12-01";
  const r = recommend(s, {
    merchant: "Starbucks",
    amount: 100,
    category: "dining",
    channel: "direct",
    date: "2026-12-08",
    ownerId: "",
  });
  assert.equal(r.find((r) => r.card.id === "card-flex").bonus, undefined);
});

test("anniversaries recur independently and handle leap day", () => {
  assert.equal(nextAnniversary("04-16", "2026-12-08"), "2027-04-16");
  assert.equal(nextAnniversary("04-16", "2026-04-16"), "2026-04-16");
  assert.equal(nextAnniversary("02-29", "2026-01-01"), "2026-02-28");
  assert.equal(nextAnniversary("02-29", "2028-01-01"), "2028-02-29");
});

test("assistant matches saved merchants and avoids wholesale grocery assumptions", () => {
  assert.equal(
    parsePurchaseRequest("Spend $40 at Target", ["Target"]).merchant,
    "Target",
  );
  assert.equal(parsePurchaseRequest("Spend $100 at Costco").category, "other");
});
