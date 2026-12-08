import { monthBounds, monthLabel } from "./tracking.js";
import { today, uid } from "./engine.js";
export const SOURCES = {
  cff: "https://www.chase.com/personal/credit-cards/freedom/flex",
  csp: "https://www.chase.com/sapphire-cards/personal/preferred",
  citi: "https://www.citi.com/credit-cards/citi-double-cash-credit-card",
};
export const PRESETS = [
  {
    id: "custom",
    name: "Custom card",
    issuer: "",
    baseRate: 0,
    rates: {},
    annualFee: null,
    color: "navy",
    source: "",
    notes:
      "Enter the exact card version and confirm its cash-equivalent reward rates.",
  },
  {
    id: "cff",
    name: "Freedom Flex",
    issuer: "Chase",
    baseRate: 1,
    rates: { dining: 3, drugstore: 3 },
    annualFee: 0,
    color: "blue",
    source: SOURCES.cff,
    notes:
      "Standard rates only. Add your activated quarterly category separately with its TOTAL rate, dates and remaining spending cap. No current quarterly category is assumed.",
  },
  {
    id: "csp",
    name: "Sapphire Preferred",
    issuer: "Chase",
    baseRate: 1,
    rates: { dining: 3, gas: 3, travel: 2 },
    annualFee: 95,
    color: "navy",
    source: SOURCES.csp,
    notes:
      "Cash-equivalent assumption: 1 cent per point. Standard direct-purchase rates only; no travel portal, online grocery, streaming, anniversary or transfer bonuses included. Confirm your account terms.",
  },
  {
    id: "citi",
    name: "Double Cash",
    issuer: "Citi",
    baseRate: 2,
    rates: {},
    annualFee: 0,
    color: "mint",
    source: SOURCES.citi,
    notes:
      "2% assumes 1% when you buy plus 1% as you pay. No travel-portal bonus included.",
  },
  {
    id: "discover",
    name: "Discover · confirm version",
    issuer: "Discover",
    baseRate: 0,
    rates: {},
    annualFee: null,
    color: "orange",
    source: "https://www.discover.com/credit-cards/",
    notes:
      "Exact product and rates are unconfirmed. Enter your base rate and add an activated category rule from your account. App reload eligibility must be confirmed separately.",
  },
];
export const dateAfter = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export function emptyState() {
  return {
    version: 1,
    mode: "personal",
    owners: [
      { id: uid(), name: "Me" },
      { id: uid(), name: "Partner" },
    ],
    cards: [],
    offers: [],
    rules: [],
    bonuses: [],
    benefits: [],
    transactions: [],
  };
}
export function demoState() {
  const card = (id, preset, ownerId, extra = {}) => {
    const p = PRESETS.find((p) => p.id === preset);
    return {
      ...p,
      id,
      ownerId,
      renewalDate: "",
      rateConfirmed: true,
      ...extra,
    };
  };
  return {
    version: 1,
    mode: "demo",
    owners: [
      { id: "owner-alex", name: "Alex" },
      { id: "owner-sam", name: "Sam" },
    ],
    cards: [
      card("card-flex", "cff", "owner-alex"),
      card("card-double", "citi", "owner-alex"),
      card("card-sapphire", "csp", "owner-sam", { renewalDate: dateAfter(42) }),
      card("card-discover", "discover", "owner-sam", {
        name: "Discover it",
        baseRate: 1,
        annualFee: 0,
        notes:
          "DEMO rate. Verify the specific product and your account terms before using this in your own wallet.",
      }),
    ],
    offers: [
      {
        id: "offer-starbucks",
        cardId: "card-flex",
        title: "Your next coffee, with a little extra",
        merchant: "Starbucks",
        kind: "percent",
        value: 10,
        minSpend: 10,
        cap: 10,
        startDate: dateAfter(-7),
        endDate: dateAfter(12),
        channels: ["direct", "online"],
        activated: true,
        verified: true,
        status: "available",
        notes:
          "FICTIONAL DEMO OFFER. One purchase. Direct card payment or online checkout only; app reloads and gift cards excluded.",
        source: "",
      },
      {
        id: "offer-nike",
        cardId: "card-double",
        title: "A fresh pair, a better deal",
        merchant: "Nike",
        kind: "percent",
        value: 15,
        minSpend: 50,
        cap: 25,
        startDate: dateAfter(-2),
        endDate: dateAfter(8),
        channels: ["direct", "online"],
        activated: false,
        verified: true,
        status: "available",
        notes:
          "FICTIONAL DEMO OFFER. Add the offer with your issuer before shopping. One purchase only.",
        source: "",
      },
      {
        id: "offer-amazon",
        cardId: "card-sapphire",
        title: "Spend $100, get $15 back",
        merchant: "Amazon",
        kind: "fixed",
        value: 15,
        minSpend: 100,
        cap: null,
        startDate: dateAfter(-5),
        endDate: dateAfter(5),
        channels: ["online"],
        activated: true,
        verified: true,
        status: "available",
        notes:
          "FICTIONAL DEMO OFFER. Online purchases only. Gift cards excluded.",
        source: "",
      },
      {
        id: "offer-marriott",
        cardId: "card-sapphire",
        title: "Make room for a weekend away",
        merchant: "Marriott",
        kind: "fixed",
        value: 40,
        minSpend: 200,
        cap: null,
        startDate: dateAfter(-5),
        endDate: dateAfter(24),
        channels: ["direct", "online"],
        activated: true,
        verified: false,
        status: "available",
        notes:
          "FICTIONAL DEMO OFFER. Verify eligible properties and booking terms before enabling.",
        source: "",
      },
    ],
    rules: [
      {
        id: "rule-dining",
        cardId: "card-discover",
        title: "Example 5% dining category",
        category: "dining",
        rate: 5,
        limit: 1500,
        spent: 1050,
        startDate: dateAfter(-30),
        endDate: dateAfter(20),
        activated: true,
        verified: true,
        channels: ["direct", "online"],
        notes:
          "FICTIONAL DEMO CATEGORY, not the current Discover calendar. 5% total rate on $450 remaining eligible spend. App reloads excluded.",
      },
    ],
    bonuses: [
      {
        id: "bonus-flex",
        cardId: "card-flex",
        target: 500,
        spent: 350,
        reward: "$200 cash back",
        deadline: dateAfter(18),
        notes:
          "Illustrative welcome bonus only. Confirm your personal offer and qualifying purchases.",
      },
      {
        id: "bonus-sapphire",
        cardId: "card-sapphire",
        target: 5000,
        spent: 3200,
        reward: "60,000 points",
        deadline: dateAfter(46),
        notes:
          "Illustrative welcome bonus only. Enter the offer you actually received.",
      },
    ],
    benefits: [
      {
        id: "demo-monthly-dining",
        cardId: "card-flex",
        title: "Example dining credit",
        amount: 15,
        used: 0,
        month: today().slice(0, 7),
        ...monthBounds(today().slice(0, 7)),
        period: monthLabel(today().slice(0, 7)),
        cadence: "monthly",
        seriesId: "demo-dining-series",
        renew: true,
        credits: [],
        notes:
          "FICTIONAL DEMO BENEFIT. This is not a claim about any issuer benefit.",
        source: "",
      },
      {
        id: "demo-monthly-streaming",
        cardId: "card-sapphire",
        title: "Example streaming credit",
        amount: 20,
        used: 0,
        month: today().slice(0, 7),
        ...monthBounds(today().slice(0, 7)),
        period: monthLabel(today().slice(0, 7)),
        cadence: "monthly",
        seriesId: "demo-streaming-series",
        renew: true,
        credits: [],
        notes: "FICTIONAL DEMO BENEFIT. Confirm your own terms.",
        source: "",
      },
      {
        id: "benefit-travel",
        cardId: "card-sapphire",
        title: "Example hotel credit",
        amount: 50,
        used: 0,
        endDate: dateAfter(30),
        period: "Current benefit period",
        notes:
          "FICTIONAL DEMO RECORD. Benefits are manually tracked and are not automatically added to purchase recommendations.",
        source: "",
      },
    ],
    transactions: [],
  };
}
export const STORAGE_KEY = "cardwise.wallet.v1";
