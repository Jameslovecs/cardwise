import {
  effectiveCategory,
  merchantRule,
  merchantIdentity,
} from "./knowledge.js";
export const CATEGORIES = {
  dining: "Dining & coffee",
  grocery: "Groceries",
  gas: "Gas & EV charging",
  travel: "Travel",
  drugstore: "Drugstores",
  shopping: "Shopping",
  other: "Everything else",
};
export const CHANNELS = {
  direct: "Pay directly",
  online: "Online checkout",
  reload: "App reload / gift card",
};
export const round = (n) =>
  Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const uid = () => globalThis.crypto.randomUUID();
export const daysLeft = (date, now = today()) =>
  Math.ceil(
    (Date.parse(date + "T12:00:00Z") - Date.parse(now + "T12:00:00Z")) /
      86400000,
  );
export const merchantKey = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export const merchantMatch = (a, b) =>
  merchantIdentity(a) === merchantIdentity(b);
const dateIssue = (item, date) =>
  item.startDate && date < item.startDate
    ? "Not started yet"
    : item.endDate && date > item.endDate
      ? "Expired"
      : null;
export function offerIssues(offer, purchase) {
  const issues = [];
  if (!offer.verified) issues.push("Confirm offer terms");
  if (!offer.activated) issues.push("Activate with your issuer first");
  if (offer.status !== "available")
    issues.push(
      offer.status === "pending"
        ? "Already used · credit pending"
        : "Already redeemed",
    );
  const dates = dateIssue(offer, purchase.date);
  if (dates) issues.push(dates);
  if (purchase.amount < offer.minSpend)
    issues.push(
      `Spend $${round(offer.minSpend - purchase.amount).toFixed(2)} more to qualify`,
    );
  if (!offer.channels.includes(purchase.channel))
    issues.push("Payment method not eligible");
  return issues;
}
export function offerValue(offer, amount) {
  return round(
    Math.min(
      amount,
      offer.kind === "fixed" ? offer.value : (amount * offer.value) / 100,
      offer.cap ?? Infinity,
    ),
  );
}
export function recommend(state, purchase) {
  if (!Number.isFinite(purchase.amount) || purchase.amount <= 0) return [];
  return state.cards
    .filter((c) => !purchase.ownerId || c.ownerId === purchase.ownerId)
    .map((card) => {
      const category = effectiveCategory(purchase);
      const learnedRule = merchantRule(state, purchase, card.id);
      const fallbackRate = card.rateConfirmed
        ? purchase.channel === "reload" || learnedRule?.kind === "base"
          ? card.baseRate
          : (card.rates[category] ?? card.baseRate)
        : 0;
      const appliedRate =
        learnedRule?.kind === "rate" ? learnedRule.rate : fallbackRate;
      let baseReward = round((purchase.amount * appliedRate) / 100);
      let rule = null,
        ruleSpend = 0;
      for (const r of state.rules.filter(
        (r) =>
          !learnedRule &&
          r.cardId === card.id &&
          (r.category === category || r.category === "all"),
      )) {
        if (
          !r.activated ||
          !r.verified ||
          dateIssue(r, purchase.date) ||
          !r.channels.includes(purchase.channel)
        )
          continue;
        const eligible = Math.min(
          purchase.amount,
          Math.max(0, r.limit == null ? Infinity : r.limit - r.spent),
        );
        const reward = round(
          (eligible * r.rate) / 100 +
            ((purchase.amount - eligible) * fallbackRate) / 100,
        );
        if (reward > baseReward) {
          baseReward = reward;
          rule = r;
          ruleSpend = eligible;
        }
      }
      const matching = state.offers.filter(
        (o) =>
          o.cardId === card.id && merchantMatch(o.merchant, purchase.merchant),
      );
      const eligible = matching
        .filter((o) => !offerIssues(o, purchase).length)
        .sort(
          (a, b) =>
            offerValue(b, purchase.amount) - offerValue(a, purchase.amount),
        );
      const offer = eligible[0] || null;
      const credit = offer ? offerValue(offer, purchase.amount) : 0;
      const bonus = state.bonuses.find(
        (b) =>
          b.cardId === card.id &&
          b.spent < b.target &&
          !b.receivedDate &&
          !b.closedDate &&
          b.deadline >= purchase.date,
      );
      return {
        card,
        baseReward,
        rate: appliedRate,
        learnedRule,
        categoryAdjusted: category !== purchase.category,
        rule,
        ruleSpend,
        offer,
        offerReward: credit,
        total: round(baseReward + credit),
        bonus,
        excluded: matching
          .filter((o) => offerIssues(o, purchase).length)
          .map((o) => ({ offer: o, issues: offerIssues(o, purchase) })),
        unknownRate: !card.rateConfirmed && learnedRule?.kind !== "rate",
        competingOffers: Math.max(0, eligible.length - 1),
      };
    })
    .sort(
      (a, b) =>
        b.total - a.total ||
        Number(a.unknownRate) - Number(b.unknownRate) ||
        a.card.name.localeCompare(b.card.name),
    );
}
export function recordPurchase(state, purchase, cardId, countBonus = false) {
  if (purchase.date > today())
    throw new Error(
      "Future purchases are estimates. Log the purchase on or after its date.",
    );
  const result = recommend(state, purchase).find((r) => r.card.id === cardId);
  if (!result) throw new Error("Choose an available card.");
  const next = structuredClone(state);
  const entry = {
    id: uid(),
    date: purchase.date,
    cardId,
    merchant: purchase.merchant.trim(),
    amount: round(purchase.amount),
    category: purchase.category,
    channel: purchase.channel,
    estimatedReward: result.total,
    confirmedReward: null,
    offerId: result.offer?.id || null,
    offerValue: result.offerReward,
    ruleId: result.rule?.id || null,
    ruleSpend: result.ruleSpend,
    bonusId: countBonus ? result.bonus?.id || null : null,
    bonusContribution: countBonus && result.bonus ? round(purchase.amount) : 0,
  };
  if (entry.offerId)
    next.offers.find((o) => o.id === entry.offerId).status = "pending";
  if (entry.ruleId)
    next.rules.find((r) => r.id === entry.ruleId).spent = round(
      next.rules.find((r) => r.id === entry.ruleId).spent + entry.ruleSpend,
    );
  if (entry.bonusId)
    next.bonuses.find((b) => b.id === entry.bonusId).spent = round(
      next.bonuses.find((b) => b.id === entry.bonusId).spent +
        entry.bonusContribution,
    );
  next.transactions.unshift(entry);
  return next;
}
export function undoPurchase(state, id) {
  const next = structuredClone(state),
    t = next.transactions.find((t) => t.id === id);
  if (!t) return next;
  const offer = next.offers.find((o) => o.id === t.offerId),
    rule = next.rules.find((r) => r.id === t.ruleId),
    bonus = next.bonuses.find((b) => b.id === t.bonusId);
  if (offer) offer.status = "available";
  if (rule) rule.spent = round(Math.max(0, rule.spent - t.ruleSpend));
  if (bonus)
    bonus.spent = round(Math.max(0, bonus.spent - t.bonusContribution));
  next.transactions = next.transactions.filter((t) => t.id !== id);
  return next;
}
export function removeCard(state, id) {
  const next = structuredClone(state);
  next.cards = next.cards.filter((c) => c.id !== id);
  for (const k of [
    "offers",
    "rules",
    "bonuses",
    "benefits",
    "transactions",
    ...(next.subscriptions ? ["subscriptions"] : []),
    ...(next.merchantKnowledge ? ["merchantKnowledge"] : []),
  ])
    next[k] = next[k].filter((x) => x.cardId !== id);
  return next;
}
export function validateState(data) {
  const fail = (message) => {
    throw new Error(message);
  };
  if (!data || typeof data !== "object" || data.version !== 1)
    fail("This is not a supported Cardwise backup (version 1).");
  for (const key of [
    "owners",
    "cards",
    "offers",
    "rules",
    "bonuses",
    "benefits",
    "transactions",
  ])
    if (!Array.isArray(data[key]) || data[key].length > 10000)
      fail(`Invalid ${key} data.`);
  const str = (s, n = 5000) => typeof s === "string" && s.length <= n;
  const num = (n, max = 1e9) =>
    typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max;
  const date = (d) =>
    str(d, 10) &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    !isNaN(Date.parse(d)) &&
    new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
  const optionalDate = (d) => d === "" || date(d);
  const bool = (b) => typeof b === "boolean";
  const channels = (c) =>
    Array.isArray(c) &&
    c.length > 0 &&
    c.every((x) => Object.hasOwn(CHANNELS, x));
  const ids = new Set();
  for (const key of [
    "owners",
    "cards",
    "offers",
    "rules",
    "bonuses",
    "benefits",
    "transactions",
  ])
    for (const item of data[key]) {
      if (
        !item ||
        !str(item.id, 100) ||
        !item.id ||
        !/^[a-zA-Z0-9_-]+$/.test(item.id) ||
        ids.has(item.id)
      )
        fail("Every record needs a unique ID.");
      ids.add(item.id);
    }
  if (!data.owners.length) fail("At least one cardholder is required.");
  const ownerIds = new Set(data.owners.map((x) => x.id)),
    cardIds = new Set(data.cards.map((x) => x.id));
  for (const o of data.owners)
    if (!str(o.name, 80) || !o.name.trim()) fail("Invalid cardholder name.");
  for (const c of data.cards) {
    if (
      !str(c.name, 120) ||
      !c.name.trim() ||
      !str(c.issuer, 80) ||
      !ownerIds.has(c.ownerId) ||
      !num(c.baseRate, 100) ||
      !bool(c.rateConfirmed) ||
      !c.rates ||
      typeof c.rates !== "object" ||
      Array.isArray(c.rates)
    )
      fail("Invalid card.");
    if (
      Object.entries(c.rates).some(
        ([k, v]) => !Object.hasOwn(CATEGORIES, k) || !num(v, 100),
      )
    )
      fail("Invalid card reward rates.");
    if (c.annualFee !== null && !num(c.annualFee)) fail("Invalid annual fee.");
    if (
      !optionalDate(c.renewalDate) ||
      !str(c.notes) ||
      !str(c.source, 2000) ||
      !str(c.color, 30)
    )
      fail("Invalid card details.");
  }
  for (const key of ["offers", "rules", "bonuses", "benefits", "transactions"])
    for (const x of data[key])
      if (!cardIds.has(x.cardId)) fail("A record points to a missing card.");
  for (const o of data.offers) {
    if (
      !str(o.title, 200) ||
      !str(o.merchant, 120) ||
      !o.merchant.trim() ||
      !["fixed", "percent"].includes(o.kind) ||
      !num(o.value, o.kind === "percent" ? 100 : 1e9) ||
      !num(o.minSpend) ||
      (o.cap !== null && !num(o.cap)) ||
      !optionalDate(o.startDate) ||
      !date(o.endDate) ||
      (o.startDate && o.startDate > o.endDate) ||
      !channels(o.channels) ||
      !bool(o.activated) ||
      !bool(o.verified) ||
      !["available", "pending", "redeemed"].includes(o.status) ||
      !str(o.notes) ||
      !str(o.source, 2000)
    )
      fail("Invalid offer details.");
  }
  for (const o of data.offers) {
    if (o.scanText !== undefined && !str(o.scanText, 5000))
      fail("Invalid extracted offer text.");
    if (o.capturedAt !== undefined && !optionalDate(o.capturedAt))
      fail("Invalid offer capture date.");
  }
  for (const r of data.rules)
    if (
      !str(r.title, 200) ||
      !["all", ...Object.keys(CATEGORIES)].includes(r.category) ||
      !num(r.rate, 100) ||
      (r.limit !== null && !num(r.limit)) ||
      !num(r.spent) ||
      !optionalDate(r.startDate) ||
      !date(r.endDate) ||
      (r.startDate && r.startDate > r.endDate) ||
      !channels(r.channels) ||
      !bool(r.activated) ||
      !bool(r.verified) ||
      !str(r.notes)
    )
      fail("Invalid category rule.");
  for (const b of data.bonuses)
    if (
      !num(b.target) ||
      b.target === 0 ||
      !num(b.spent) ||
      !str(b.reward, 200) ||
      !date(b.deadline) ||
      !str(b.notes)
    )
      fail("Invalid welcome bonus.");
  for (const b of data.benefits)
    if (
      !str(b.title, 200) ||
      !num(b.amount) ||
      !num(b.used) ||
      b.used > b.amount ||
      !date(b.endDate) ||
      !str(b.period, 80) ||
      !str(b.notes) ||
      !str(b.source, 2000)
    )
      fail("Invalid benefit.");
  const seriesMonths = new Set();
  for (const b of data.benefits) {
    if (b.cadence !== undefined && !["monthly", "once"].includes(b.cadence))
      fail("Invalid benefit frequency.");
    if (
      b.startDate !== undefined &&
      (!optionalDate(b.startDate) || (b.startDate && b.startDate > b.endDate))
    )
      fail("Invalid benefit start date.");
    if (b.cadence === "monthly") {
      if (
        !str(b.month, 7) ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(b.month) ||
        +b.month.slice(0, 4) < 1900 ||
        +b.month.slice(0, 4) > 9998 ||
        !str(b.seriesId, 70) ||
        !/^[a-zA-Z0-9_-]+$/.test(b.seriesId) ||
        !bool(b.renew)
      )
        fail("Invalid monthly benefit.");
      const [year, month] = b.month.split("-").map(Number);
      const end = `${b.month}-${String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, "0")}`;
      if (b.startDate !== `${b.month}-01` || b.endDate !== end)
        fail("Monthly dates must match the calendar month.");
      const key = `${b.seriesId}:${b.month}`;
      if (seriesMonths.has(key)) fail("Duplicate benefit month.");
      seriesMonths.add(key);
    }
    if (b.credits !== undefined) {
      if (!Array.isArray(b.credits) || b.credits.length > 10000)
        fail("Invalid benefit credit history.");
      let total = 0;
      for (const c of b.credits) {
        if (
          !c ||
          !str(c.id, 100) ||
          !/^[a-zA-Z0-9_-]+$/.test(c.id) ||
          ids.has(c.id) ||
          !num(c.amount) ||
          c.amount === 0 ||
          !date(c.date) ||
          (b.startDate && c.date < b.startDate) ||
          !str(c.note, 300)
        )
          fail("Invalid benefit credit.");
        ids.add(c.id);
        total += c.amount;
      }
      if (round(total) > b.used)
        fail("Used amount cannot be less than recorded credits.");
    }
  }
  for (const b of data.bonuses) {
    if (
      b.closedDate !== undefined &&
      (!optionalDate(b.closedDate) ||
        (b.closedDate && b.openedDate && b.closedDate < b.openedDate))
    )
      fail("Invalid welcome offer closing date.");
    if (
      b.closureReason !== undefined &&
      !["", "expired", "cancelled"].includes(b.closureReason)
    )
      fail("Invalid welcome offer outcome.");
    if (b.closedDate && !b.closureReason) fail("Choose a closing outcome.");

    if (b.receivedDate !== undefined && !optionalDate(b.receivedDate))
      fail("Invalid reward received date.");
    if (
      b.openedDate !== undefined &&
      (!optionalDate(b.openedDate) ||
        (b.openedDate && b.openedDate > b.deadline))
    )
      fail("Invalid account opening date.");
    if (b.source !== undefined && !str(b.source, 2000))
      fail("Invalid welcome offer source.");
  }
  for (const c of data.cards)
    if (
      c.anniversary !== undefined &&
      c.anniversary !== "" &&
      (!str(c.anniversary, 5) || !date(`2000-${c.anniversary}`))
    )
      fail("Invalid card anniversary. Use MM-DD.");
  if (data.subscriptions !== undefined) {
    if (!Array.isArray(data.subscriptions) || data.subscriptions.length > 10000)
      fail("Invalid subscriptions.");
    for (const s of data.subscriptions) {
      if (
        !s ||
        !str(s.id, 100) ||
        !/^[a-zA-Z0-9_-]+$/.test(s.id) ||
        ids.has(s.id) ||
        !cardIds.has(s.cardId) ||
        !str(s.name, 120) ||
        !s.name.trim() ||
        !num(s.amount) ||
        !["monthly", "semiannual", "annual"].includes(s.frequency) ||
        !date(s.nextDate) ||
        !str(s.notes) ||
        !bool(s.active) ||
        !Number.isInteger(s.anchorDay) ||
        s.anchorDay < 1 ||
        s.anchorDay > 31 ||
        !Array.isArray(s.payments) ||
        s.payments.length > 10000
      )
        fail("Invalid subscription.");
      ids.add(s.id);
      for (const p of s.payments) {
        if (
          !p ||
          !str(p.id, 100) ||
          !/^[a-zA-Z0-9_-]+$/.test(p.id) ||
          ids.has(p.id) ||
          !date(p.date) ||
          !date(p.scheduledDate) ||
          !num(p.amount)
        )
          fail("Invalid subscription payment.");
        ids.add(p.id);
      }
    }
  }
  if (data.merchantKnowledge !== undefined) {
    if (
      !Array.isArray(data.merchantKnowledge) ||
      data.merchantKnowledge.length > 10000
    )
      fail("Invalid merchant knowledge.");
    const scopes = new Set();
    for (const k of data.merchantKnowledge) {
      if (
        !k ||
        !str(k.id, 100) ||
        !/^[a-zA-Z0-9_-]+$/.test(k.id) ||
        ids.has(k.id) ||
        !cardIds.has(k.cardId) ||
        !str(k.merchant, 120) ||
        !merchantIdentity(k.merchant) ||
        !Object.hasOwn(CHANNELS, k.channel) ||
        !["rate", "base", "note"].includes(k.kind) ||
        (k.kind === "rate" ? !num(k.rate, 100) : k.rate !== null) ||
        !date(k.checkedDate) ||
        !date(k.endDate) ||
        k.endDate < k.checkedDate ||
        !bool(k.verified) ||
        !str(k.notes, 2000) ||
        !k.notes.trim() ||
        !str(k.source, 2000)
      )
        fail("Invalid merchant knowledge record.");
      if (k.source) {
        try {
          if (!["https:", "http:"].includes(new URL(k.source).protocol))
            fail("Use an http or https knowledge source.");
        } catch {
          fail("Invalid knowledge source URL.");
        }
      }
      ids.add(k.id);
      if (k.kind !== "note") {
        const key = `${k.cardId}:${merchantIdentity(k.merchant)}:${k.channel}`;
        if (scopes.has(key)) fail("Duplicate merchant reward rule.");
        scopes.add(key);
      }
    }
  }
  for (const t of data.transactions)
    if (
      !date(t.date) ||
      !str(t.merchant, 120) ||
      !num(t.amount) ||
      t.amount === 0 ||
      !Object.hasOwn(CATEGORIES, t.category) ||
      !Object.hasOwn(CHANNELS, t.channel) ||
      !num(t.estimatedReward) ||
      (t.confirmedReward !== null && !num(t.confirmedReward)) ||
      !num(t.offerValue) ||
      !num(t.ruleSpend) ||
      !num(t.bonusContribution) ||
      ["offerId", "ruleId", "bonusId"].some(
        (k) => t[k] !== null && !str(t[k], 100),
      )
    )
      fail("Invalid purchase history.");
  if (!["demo", "personal"].includes(data.mode))
    fail("Invalid workspace mode.");
  return structuredClone(data);
}
