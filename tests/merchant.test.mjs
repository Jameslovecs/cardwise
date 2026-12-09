import test from "node:test";
import assert from "node:assert/strict";
import { demoState } from "../dist/data.js";
import {
  recommend,
  validateState,
  removeCard,
  recordPurchase,
  undoPurchase,
  merchantMatch,
} from "../dist/engine.js";
import {
  merchantIdentity,
  merchantGuide,
  effectiveCategory,
  knowledgeStatus,
  upsertKnowledge,
} from "../dist/knowledge.js";
import {
  parsePurchaseRequest,
  closeWelcomeOffer,
  reopenWelcomeOffer,
  welcomeOfferStage,
} from "../dist/tracking.js";
import { parseOfferText } from "../dist/offer-scan.js";
const purchase = (extra = {}) => ({
  merchant: "Walmart",
  category: "grocery",
  channel: "direct",
  date: "2026-12-08",
  amount: 100,
  ownerId: "",
  ...extra,
});
const rule = (extra = {}) => ({
  id: "merchant-rule-1",
  cardId: "card-flex",
  merchant: "Walmart",
  channel: "direct",
  kind: "rate",
  rate: 4,
  checkedDate: "2026-12-01",
  endDate: "2026-12-31",
  verified: true,
  source: "https://example.com/terms",
  notes: "Fictional verified uncapped rate for tests.",
  ...extra,
});
const fixture =
  "FICTIONAL TEST OFFER\nChase Freedom Flex\nUnited Airlines\nSpend $200 or more, get $25 back.\nOffer expires 2027-01-31.\nDirect airfare only. Gift cards and TravelBank excluded.";
test("TravelBank requests cannot inherit a United airfare offer", () => {
  const request = parsePurchaseRequest(
    "Spend $200 on United TravelBank online",
  );
  assert.equal(request.merchant, "United TravelBank");
  assert.equal(request.channel, "reload");
  const state = demoState();
  state.offers.push({
    ...parseOfferText(fixture, state.cards),
    id: "ua-airfare",
    cardId: "card-flex",
    activated: true,
    verified: true,
    channels: ["direct", "online", "reload"],
  });
  assert.equal(
    recommend(state, purchase({ ...request })).find(
      (r) => r.card.id === "card-flex",
    ).offerReward,
    0,
  );
});
test("reopening preserves history and rejects overlapping unfinished bonuses", () => {
  const state = demoState();
  const id = state.bonuses[0].id;
  const closed = closeWelcomeOffer(
    state,
    id,
    { date: "2026-12-08", reason: "expired" },
    "2026-12-08",
  );
  const reopened = reopenWelcomeOffer(closed, id);
  assert.equal(reopened.bonuses[0].spent, state.bonuses[0].spent);
  assert.equal(reopened.bonuses[0].closedDate, "");
  assert.equal(closed.bonuses[0].closedDate, "2026-12-08");
  assert.throws(() => reopenWelcomeOffer(state, id));
  closed.bonuses.push({ ...state.bonuses[0], id: "next-bonus" });
  assert.throws(() => reopenWelcomeOffer(closed, id), /other welcome offer/);
  closed.bonuses.at(-1).spent = closed.bonuses.at(-1).target;
  assert.throws(() => reopenWelcomeOffer(closed, id), /other welcome offer/);
  closed.bonuses.at(-1).receivedDate = "2026-12-08";
  assert.doesNotThrow(() => reopenWelcomeOffer(closed, id));
});
test("merchant aliases preserve membership and TravelBank distinctions", () => {
  assert.ok(merchantMatch("Walmart.com", "Wal-mart"));
  assert.ok(merchantMatch("United Airlines", "UA"));
  assert.notEqual(
    merchantIdentity("Walmart"),
    merchantIdentity("Walmart+ membership"),
  );
  assert.notEqual(
    merchantIdentity("United"),
    merchantIdentity("United TravelBank"),
  );
  assert.notEqual(
    merchantIdentity("Walmart"),
    merchantIdentity("Walmart Neighborhood Market"),
  );
});
test("Walmart, Target and Costco grocery estimates use conservative base rewards", () => {
  const s = demoState();
  s.cards[0].rates.grocery = 10;
  s.rules[0].category = "grocery";
  s.rules[0].rate = 12;
  for (const merchant of ["Walmart", "Target", "Costco"]) {
    const r = recommend(s, purchase({ merchant })).find(
      (r) => r.card.id === "card-flex",
    );
    assert.equal(r.baseReward, 1);
    assert.equal(r.rule, null);
    assert.equal(r.categoryAdjusted, true);
  }
  assert.equal(
    effectiveCategory(purchase({ merchant: "Trader Joe’s" })),
    "grocery",
  );
});
test("a confirmed merchant rule changes ranking and replaces category rewards", () => {
  const s = upsertKnowledge(demoState(), rule());
  const r = recommend(s, purchase());
  assert.equal(r[0].card.id, "card-flex");
  assert.equal(r[0].baseReward, 4);
  assert.equal(r[0].rule, null);
  assert.equal(r[0].learnedRule.id, "merchant-rule-1");
  validateState(s);
});
test("merchant rate is isolated by card, owner and payment method", () => {
  const s = upsertKnowledge(demoState(), rule());
  assert.equal(
    recommend(s, purchase({ channel: "online" })).find(
      (r) => r.card.id === "card-flex",
    ).baseReward,
    1,
  );
  assert.equal(
    recommend(s, purchase()).find((r) => r.card.id === "card-double")
      .baseReward,
    2,
  );
  assert.ok(
    recommend(s, purchase({ ownerId: "owner-sam" })).every(
      (r) => !r.learnedRule,
    ),
  );
});
test("expired, unconfirmed and future knowledge cannot inflate rewards", () => {
  for (const change of [
    { verified: false },
    { endDate: "2026-12-07" },
    { checkedDate: "2026-12-09" },
  ]) {
    const s = upsertKnowledge(demoState(), rule(change));
    assert.equal(
      recommend(s, purchase()).find((r) => r.card.id === "card-flex")
        .baseReward,
      1,
    );
  }
  assert.equal(
    knowledgeStatus(rule({ endDate: "2026-12-07" }), "2026-12-08"),
    "Review needed",
  );
});
test("eligibility notes never alter reward math", () => {
  const s = upsertKnowledge(
    demoState(),
    rule({
      kind: "note",
      rate: null,
      notes: "Do not guess eligibility from this text: 50% cash back.",
    }),
  );
  assert.equal(
    recommend(s, purchase()).find((r) => r.card.id === "card-flex").baseReward,
    1,
  );
});
test("base-only knowledge suppresses a category but preserves a valid merchant offer", () => {
  const s = upsertKnowledge(
    demoState(),
    rule({ merchant: "Starbucks", kind: "base", rate: null }),
  );
  const r = recommend(
    s,
    purchase({ merchant: "Starbucks", category: "dining" }),
  ).find((r) => r.card.id === "card-flex");
  assert.equal(r.baseReward, 1);
  assert.equal(r.offerReward, 10);
  assert.equal(r.total, 11);
});
test("explicit merchant rate can work when general card rates remain unconfirmed", () => {
  const s = upsertKnowledge(demoState(), rule());
  s.cards[0].rateConfirmed = false;
  const r = recommend(s, purchase()).find((r) => r.card.id === "card-flex");
  assert.equal(r.baseReward, 4);
  assert.equal(r.unknownRate, false);
});
test("duplicate merchant rules require editing, including aliases", () => {
  const s = upsertKnowledge(demoState(), rule());
  assert.throws(
    () => upsertKnowledge(s, rule({ id: "another", merchant: "Walmart.com" })),
    /already exists/,
  );
  s.merchantKnowledge.push(rule({ id: "another", merchant: "Walmart.com" }));
  assert.throws(() => validateState(s), /Duplicate merchant/);
});
test("merchant knowledge validates references, source URLs, amounts and dates", () => {
  for (const change of [
    { cardId: "missing" },
    { source: "javascript:alert(1)" },
    { rate: 101 },
    { checkedDate: "2026-02-31" },
    { endDate: "2026-11-01" },
    { notes: "" },
  ])
    assert.throws(() =>
      validateState(upsertKnowledge(demoState(), rule(change))),
    );
});
test("old backups remain valid and new knowledge survives backup and card removal", () => {
  const old = demoState();
  assert.deepEqual(validateState(old), old);
  const s = upsertKnowledge(old, rule());
  assert.deepEqual(
    validateState(JSON.parse(JSON.stringify(s))).merchantKnowledge,
    s.merchantKnowledge,
  );
  assert.equal(removeCard(s, "card-flex").merchantKnowledge.length, 0);
});
test("purchase log and undo preserve merchant knowledge", () => {
  const s = upsertKnowledge(demoState(), rule());
  const logged = recordPurchase(s, purchase(), "card-flex");
  assert.equal(logged.transactions[0].estimatedReward, 4);
  assert.deepEqual(undoPurchase(logged, logged.transactions[0].id), s);
});
test("assistant distinguishes Walmart shopping, online orders and membership", () => {
  assert.equal(
    parsePurchaseRequest("Spend $100 at Walmart").merchant,
    "Walmart",
  );
  assert.equal(
    parsePurchaseRequest("Spend $100 at Walmart.com online").channel,
    "online",
  );
  assert.equal(
    parsePurchaseRequest("Pay $12.95 for Walmart+ membership").merchant,
    "Walmart+ membership",
  );
  assert.ok(
    merchantGuide("Walmart").tips.some((t) => t.sources.includes("membership")),
  );
});
test("UA screenshot extracts a reviewable offer without activating it", () => {
  const p = parseOfferText(fixture, demoState().cards);
  assert.equal(p.cardId, "card-flex");
  assert.equal(p.merchant, "United");
  assert.equal(p.minSpend, 200);
  assert.equal(p.value, 25);
  assert.equal(p.endDate, "2027-01-31");
  assert.equal(p.kind, "fixed");
  assert.deepEqual(p.channels, []);
  assert.equal(p.activated, false);
  assert.equal(p.verified, false);
  assert.ok(p.scanText.includes("TravelBank excluded"));
});
test("offer parser extracts percentage caps and explicit US date formats", () => {
  const p = parseOfferText(
    "Starbucks\nSpend $50, get 10% back, up to $8.\nExpires 01/31/2027",
    [],
  );
  assert.equal(p.value, 10);
  assert.equal(p.cap, 8);
  assert.equal(p.endDate, "2027-01-31");
  assert.equal(
    parseOfferText("Offer ends January 31, 2027", []).endDate,
    "2027-01-31",
  );
});
test("ambiguous owners, missing prices and yearless dates stay unresolved", () => {
  const cards = demoState().cards;
  cards.push({ ...cards[0], id: "second-flex", ownerId: "owner-sam" });
  const p = parseOfferText(
    "Chase Freedom Flex\nUnited\nExpires January 31",
    cards,
  );
  assert.equal(p.cardId, "");
  assert.equal(p.value, "");
  assert.equal(p.minSpend, "");
  assert.equal(p.endDate, "");
  assert.equal(parseOfferText("Expires 2027-02-31", []).endDate, "");
});
test("captured source text is redacted, backup-safe, and never activates rewards", () => {
  const p = parseOfferText(
    fixture + "\n4111 1111 1111 1111",
    demoState().cards,
  );
  assert.ok(!p.scanText.includes("4111"));
  const s = demoState();
  s.offers.push({
    id: "scan-ua",
    cardId: p.cardId,
    title: p.title,
    merchant: p.merchant,
    kind: p.kind,
    value: p.value,
    minSpend: p.minSpend,
    cap: p.cap,
    startDate: p.startDate,
    endDate: p.endDate,
    channels: ["direct"],
    activated: false,
    verified: false,
    status: "available",
    notes: p.notes,
    source: "",
    scanText: p.scanText,
    capturedAt: "2026-12-08",
  });
  const restored = validateState(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.offers.at(-1).scanText, p.scanText);
  assert.equal(
    recommend(
      restored,
      purchase({ merchant: "United", category: "travel", amount: 200 }),
    ).find((r) => r.card.id === "card-flex").offerReward,
    0,
  );
});
test("closing a welcome offer retains history and removes bonus recommendations", () => {
  const s = demoState(),
    id = s.bonuses[0].id;
  const closed = closeWelcomeOffer(
    s,
    id,
    { date: "2026-12-08", reason: "expired" },
    "2026-12-08",
  );
  validateState(closed);
  assert.equal(closed.bonuses[0].spent, s.bonuses[0].spent);
  assert.equal(welcomeOfferStage(closed.bonuses[0]), "closed");
  assert.equal(
    recommend(closed, purchase()).find((r) => r.card.id === "card-flex").bonus,
    undefined,
  );
  assert.equal(s.bonuses[0].closedDate, undefined);
});
test("closing validates outcome, dates and already-received rewards", () => {
  const s = demoState(),
    id = s.bonuses[0].id;
  for (const changes of [
    { date: "2027-01-01", reason: "expired" },
    { date: "2026-02-31", reason: "expired" },
    { date: "2026-12-08", reason: "earned" },
  ])
    assert.throws(() => closeWelcomeOffer(s, id, changes, "2026-12-08"));
  s.bonuses[0].receivedDate = "2026-12-01";
  assert.throws(() =>
    closeWelcomeOffer(
      s,
      id,
      { date: "2026-12-08", reason: "expired" },
      "2026-12-08",
    ),
  );
});
test("awaiting, received and deadline-passed welcome stages remain distinct", () => {
  const b = demoState().bonuses[0];
  assert.equal(
    welcomeOfferStage({ ...b, spent: b.target }, "2026-12-08"),
    "awaiting",
  );
  assert.equal(
    welcomeOfferStage({ ...b, receivedDate: "2026-12-08" }, "2026-12-08"),
    "received",
  );
  assert.equal(
    welcomeOfferStage({ ...b, deadline: "2026-12-01" }, "2026-12-08"),
    "overdue",
  );
});
