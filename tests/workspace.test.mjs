import test from "node:test";
import assert from "node:assert/strict";
import { selectOffers, offerState } from "../dist/workspace.js";

const date = "2026-12-09";
const offer = (id, extra = {}) => ({
  id,
  cardId: "a",
  merchant: id,
  title: "Account offer",
  status: "available",
  activated: true,
  verified: true,
  startDate: "",
  endDate: "2026-12-20",
  ...extra,
});
const wallet = () => ({
  owners: [
    { id: "alex", name: "Alex" },
    { id: "sam", name: "Sam" },
  ],
  cards: [
    { id: "a", ownerId: "alex", name: "Freedom Flex", issuer: "Chase" },
    { id: "b", ownerId: "sam", name: "Sapphire Preferred", issuer: "Chase" },
  ],
  offers: [
    offer("Starbucks"),
    offer("Amazon", { cardId: "b", endDate: "2026-12-14" }),
    offer("Nike", { activated: false }),
    offer("Marriott", { cardId: "b", verified: false }),
  ],
});

test("ready offers require activation, confirmation and current dates", () => {
  const state = wallet();
  state.offers.push(
    offer("future", { startDate: "2026-12-10" }),
    offer("past", { endDate: "2026-12-08" }),
  );
  assert.deepEqual(
    selectOffers(state, { date, status: "ready" }).map((o) => o.id),
    ["Amazon", "Starbucks"],
  );
  assert.equal(offerState(state.offers.at(-2), date), "upcoming");
});
test("offer search combines merchant, card and owner words without crossing households", () => {
  const state = wallet();
  assert.equal(
    selectOffers(state, { date, query: "sam CHASE amazon" })[0].id,
    "Amazon",
  );
  assert.equal(
    selectOffers(state, { date, query: "sam amazon", ownerId: "alex" }).length,
    0,
  );
  assert.equal(
    selectOffers(state, { date, query: "freedom nike" })[0].id,
    "Nike",
  );
});
test("card and owner filters intersect", () => {
  assert.equal(
    selectOffers(wallet(), { date, cardId: "b", ownerId: "sam" }).length,
    2,
  );
  assert.equal(
    selectOffers(wallet(), { date, cardId: "b", ownerId: "alex" }).length,
    0,
  );
});
test("expiring soon includes today and day 30, excludes expired, upcoming and used", () => {
  const state = wallet();
  state.offers = [
    offer("today", { endDate: date }),
    offer("30days", { endDate: "2027-01-08" }),
    offer("31days", { endDate: "2027-01-09" }),
    offer("expired", { endDate: "2026-12-08" }),
    offer("pending", { status: "pending" }),
    offer("future", { startDate: "2026-12-10" }),
  ];
  assert.deepEqual(
    selectOffers(state, { date, status: "expiring" }).map((o) => o.id),
    ["today", "30days"],
  );
});
test("pending credits remain pending after an offer expiry", () => {
  assert.equal(
    offerState(
      offer("used", { status: "pending", endDate: "2026-12-01" }),
      date,
    ),
    "pending",
  );
  assert.equal(
    offerState(
      offer("used", { status: "redeemed", endDate: "2026-12-01" }),
      date,
    ),
    "redeemed",
  );
});
test("expiration sorting puts actionable records ahead of archived records", () => {
  const state = wallet();
  state.offers.push(offer("old", { endDate: "2026-11-01" }));
  const original = structuredClone(state);
  assert.equal(selectOffers(state, { date })[0].id, "Amazon");
  assert.equal(selectOffers(state, { date }).at(-1).id, "old");
  assert.deepEqual(state, original);
});
test("merchant sort and empty search results are deterministic", () => {
  assert.deepEqual(
    selectOffers(wallet(), { date, sort: "merchant" }).map((o) => o.id),
    ["Amazon", "Marriott", "Nike", "Starbucks"],
  );
  assert.equal(
    selectOffers(wallet(), { date, query: "no such merchant" }).length,
    0,
  );
  assert.equal(selectOffers(wallet(), { date, status: "attention" }).length, 2);
});
