import test from "node:test";
import assert from "node:assert/strict";
import {
  recommend,
  recordPurchase,
  undoPurchase,
  validateState,
  removeCard,
  offerValue,
  merchantMatch,
  daysLeft,
  today,
} from "../dist/engine.js";
import { demoState, emptyState, dateAfter } from "../dist/data.js";
const purchase = (extra = {}) => ({
  merchant: "Starbucks",
  amount: 100,
  category: "dining",
  channel: "direct",
  date: today(),
  ownerId: "",
  ...extra,
});
const flex = (s) => s.offers.find((x) => x.id === "offer-starbucks");
test("demo and empty wallets pass schema validation", () => {
  assert.deepEqual(validateState(demoState()).cards.length, 4);
  assert.equal(validateState(emptyState()).cards.length, 0);
});
test("Starbucks: base rewards plus eligible offer beats quarterly category", () => {
  const r = recommend(demoState(), purchase());
  assert.equal(r[0].card.id, "card-flex");
  assert.equal(r[0].total, 13);
  assert.equal(r[1].total, 5);
});
test("offer credit is capped independently of card rewards", () => {
  const r = recommend(demoState(), purchase({ amount: 200 }));
  assert.equal(r[0].total, 16);
  assert.equal(r[0].offerReward, 10);
});
test("reload never inherits an unconfirmed dining category or excluded offer", () => {
  const r = recommend(demoState(), purchase({ channel: "reload" }));
  assert.equal(r[0].card.id, "card-double");
  assert.equal(r[0].total, 2);
  assert.equal(r.find((x) => x.card.id === "card-flex").offer, null);
});
test("explicit reload eligibility can be recorded", () => {
  const s = demoState();
  flex(s).channels.push("reload");
  assert.equal(recommend(s, purchase({ channel: "reload" }))[0].total, 11);
});
test("offers below minimum spend are excluded with an actionable explanation", () => {
  const r = recommend(demoState(), purchase({ amount: 5 })).find(
    (x) => x.card.id === "card-flex",
  );
  assert.equal(r.offerReward, 0);
  assert.ok(r.excluded[0].issues.some((x) => x.includes("$5.00")));
});
for (const [name, change] of [
  ["expired", (o) => (o.endDate = dateAfter(-1))],
  ["not started", (o) => (o.startDate = dateAfter(1))],
  ["not activated", (o) => (o.activated = false)],
  ["unverified", (o) => (o.verified = false)],
  ["pending", (o) => (o.status = "pending")],
  ["redeemed", (o) => (o.status = "redeemed")],
])
  test(`${name} offers do not inflate recommendations`, () => {
    const s = demoState();
    change(flex(s));
    assert.equal(
      recommend(s, purchase()).find((x) => x.card.id === "card-flex")
        .offerReward,
      0,
    );
  });
test("offer dates are inclusive", () => {
  const s = demoState();
  flex(s).startDate = today();
  flex(s).endDate = today();
  assert.equal(recommend(s, purchase())[0].total, 13);
});
test("owner filtering excludes another cardholder’s offers", () => {
  const r = recommend(demoState(), purchase({ ownerId: "owner-sam" }));
  assert.equal(r.length, 2);
  assert.equal(r[0].total, 5);
});
test("cash-equivalent base rates are excluded until confirmed", () => {
  const s = demoState();
  s.cards.find((c) => c.id === "card-flex").rateConfirmed = false;
  const r = recommend(s, purchase()).find((x) => x.card.id === "card-flex");
  assert.equal(r.baseReward, 0);
  assert.equal(r.total, 10);
});
test("category cap partially exhausted falls back to base rate", () => {
  const s = demoState();
  s.rules[0].spent = 1480;
  const r = recommend(s, purchase()).find((x) => x.card.id === "card-discover");
  assert.equal(r.baseReward, 1.8);
  assert.equal(r.ruleSpend, 20);
});
test("exhausted category cap gives only the standard rate", () => {
  const s = demoState();
  s.rules[0].spent = 1500;
  const r = recommend(s, purchase()).find((x) => x.card.id === "card-discover");
  assert.equal(r.baseReward, 1);
  assert.equal(r.rule, null);
});
test("unlimited category and expired category behavior", () => {
  const s = demoState();
  s.rules[0].limit = null;
  assert.equal(
    recommend(s, purchase({ amount: 10000 })).find(
      (x) => x.card.id === "card-discover",
    ).baseReward,
    500,
  );
  s.rules[0].endDate = dateAfter(-1);
  assert.equal(
    recommend(s, purchase()).find((x) => x.card.id === "card-discover")
      .baseReward,
    1,
  );
});
test("overlapping categories choose best total, never stack", () => {
  const s = demoState();
  s.rules.push({ ...s.rules[0], id: "rule-extra", rate: 7 });
  assert.equal(
    recommend(s, purchase()).find((x) => x.card.id === "card-discover")
      .baseReward,
    7,
  );
});
test("only one merchant offer is counted", () => {
  const s = demoState();
  s.offers.push({
    ...flex(s),
    id: "offer-extra",
    kind: "fixed",
    value: 20,
    cap: null,
  });
  const r = recommend(s, purchase())[0];
  assert.equal(r.total, 23);
  assert.equal(r.competingOffers, 1);
});
test("welcome bonus is informational and never added as instant reward", () => {
  const s = demoState();
  s.bonuses[0].spent = 499;
  assert.equal(recommend(s, purchase())[0].total, 13);
});
test("logging is atomic and undo restores offer and bonus exactly", () => {
  const s = demoState();
  const n = recordPurchase(s, purchase(), "card-flex", true);
  assert.equal(flex(s).status, "available");
  assert.equal(flex(n).status, "pending");
  assert.equal(n.bonuses[0].spent, 450);
  assert.equal(n.transactions[0].confirmedReward, null);
  assert.equal(
    recommend(n, purchase()).find((x) => x.card.id === "card-flex").total,
    3,
  );
  assert.deepEqual(undoPurchase(n, n.transactions[0].id), s);
});
test("logging without qualifying spend consent does not advance a bonus", () => {
  const s = demoState(),
    n = recordPurchase(s, purchase(), "card-flex", false);
  assert.equal(n.bonuses[0].spent, 350);
});
test("logging and undo respect remaining category spend", () => {
  const s = demoState();
  s.rules[0].spent = 1480;
  const n = recordPurchase(s, purchase(), "card-discover");
  assert.equal(n.rules[0].spent, 1500);
  assert.equal(n.transactions[0].ruleSpend, 20);
  assert.deepEqual(undoPurchase(n, n.transactions[0].id), s);
});
test("negative, zero, NaN purchase amount returns no recommendation", () => {
  for (const amount of [0, -1, NaN, Infinity])
    assert.deepEqual(recommend(demoState(), purchase({ amount })), []);
});
test("matching ignores spaces and punctuation but not unrelated merchants", () => {
  assert.ok(merchantMatch("Starbucks", "Star bucks!"));
  assert.ok(!merchantMatch("Starbucks", "Not Starbucks"));
});
test("fixed and percentage offers never exceed purchase price", () => {
  assert.equal(offerValue({ kind: "fixed", value: 25, cap: null }, 10), 10);
  assert.equal(offerValue({ kind: "percent", value: 20, cap: 8 }, 100), 8);
});
test("card removal cascades across dependent records", () => {
  const s = recordPurchase(demoState(), purchase(), "card-flex", true),
    n = removeCard(s, "card-flex");
  for (const k of ["offers", "rules", "bonuses", "benefits", "transactions"])
    assert.ok(n[k].every((x) => x.cardId !== "card-flex"));
  assert.equal(validateState(n).cards.length, 3);
});
test("date calculations do not shift with daylight saving changes", () => {
  assert.equal(daysLeft("2026-03-09", "2026-03-08"), 1);
  assert.equal(daysLeft("2026-11-02", "2026-11-01"), 1);
});
test("backup round trip preserves transaction deltas", () => {
  const n = recordPurchase(demoState(), purchase(), "card-flex", true);
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(n))), n);
});
for (const [label, change] of [
  ["unknown version", (s) => (s.version = 2)],
  ["broken card relationship", (s) => (s.offers[0].cardId = "no-card")],
  ["duplicate ID", (s) => (s.cards[1].id = s.cards[0].id)],
  ["negative reward", (s) => (s.cards[0].baseRate = -1)],
  ["invalid reward type", (s) => (s.offers[0].kind = "eval")],
  ["invalid date", (s) => (s.offers[0].endDate = "2026-02-31")],
  ["empty methods", (s) => (s.offers[0].channels = [])],
  ["invalid category", (s) => (s.rules[0].category = "fake")],
  ["overused benefit", (s) => (s.benefits[0].used = 51)],
  ["zero bonus target", (s) => (s.bonuses[0].target = 0)],
  ["missing people", (s) => (s.owners = [])],
  ["invalid status", (s) => (s.offers[0].status = "unknown")],
  ["numeric string", (s) => (s.cards[0].baseRate = "100")],
  ["reversed dates", (s) => (s.offers[0].startDate = "2099-01-01")],
])
  test(`backup rejects ${label}`, () => {
    const s = demoState();
    change(s);
    assert.throws(() => validateState(s));
  });
test("backup rejects attribute injection in IDs", () => {
  const s = demoState();
  s.owners[0].id = 'x\" onclick=\"alert(1)';
  assert.throws(() => validateState(s));
});
test("future purchases can be compared but not logged as completed", () => {
  const p = purchase({ date: dateAfter(1) });
  assert.ok(recommend(demoState(), p).length);
  assert.throws(
    () => recordPurchase(demoState(), p, "card-flex"),
    /Future purchases/,
  );
});
