import { round, today, uid } from "./engine.js";

export function monthBounds(month) {
  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    +month.slice(0, 4) < 1900 ||
    +month.slice(0, 4) > 9998
  )
    throw new Error("Choose a valid month.");
  const [y, m] = month.split("-").map(Number);
  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`,
  };
}
export function shiftMonth(month, step) {
  monthBounds(month);
  const [y, m] = month.split("-").map(Number),
    d = new Date(Date.UTC(y, m - 1 + step, 1));
  const next = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  monthBounds(next);
  return next;
}
export const monthLabel = (month) =>
  new Date(`${month}-15T12:00:00`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
export function nextAnniversary(monthDay, asOf = today()) {
  if (
    !/^\d{2}-\d{2}$/.test(monthDay) ||
    new Date(`2000-${monthDay}T12:00:00Z`).toISOString().slice(5, 10) !==
      monthDay
  )
    throw new Error("Use a valid anniversary in MM-DD format.");
  const forYear = (year) => {
    const month = `${year}-${monthDay.slice(0, 2)}`;
    return `${month}-${String(Math.min(+monthDay.slice(3), +monthBounds(month).endDate.slice(8))).padStart(2, "0")}`;
  };
  const year = +asOf.slice(0, 4),
    date = forYear(year);
  return date >= asOf ? date : forYear(year + 1);
}
export function renewMonthlyBenefits(state, asOf = today()) {
  const next = structuredClone(state),
    until = asOf.slice(0, 7),
    groups = new Map();
  monthBounds(until);
  for (const b of next.benefits.filter((b) => b.cadence === "monthly")) {
    const previous = groups.get(b.seriesId);
    if (!previous || b.month > previous.month) groups.set(b.seriesId, b);
  }
  for (const latest of groups.values()) {
    if (!latest.renew || latest.month >= until) continue;
    let month = shiftMonth(latest.month, 1),
      count = 0;
    while (month <= until) {
      if (++count > 1200 || next.benefits.length >= 10000)
        throw new Error(
          "Too many benefit periods. Stop old repeating benefits before continuing.",
        );
      next.benefits.push({
        ...latest,
        id: `monthly-${latest.seriesId}-${month}`,
        month,
        ...monthBounds(month),
        period: monthLabel(month),
        used: 0,
        credits: [],
      });
      month = shiftMonth(month, 1);
    }
  }
  return next;
}
export function addBenefitCredit(
  state,
  id,
  { amount, date, note = "" },
  asOf = today(),
) {
  const next = structuredClone(state),
    b = next.benefits.find((b) => b.id === id);
  if (!b) throw new Error("Benefit not found.");
  if (
    !Number.isFinite(amount) ||
    round(amount) <= 0 ||
    round(amount) > round(b.amount - b.used)
  )
    throw new Error("Enter an amount within the remaining allowance.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    isNaN(Date.parse(date)) ||
    new Date(date + "T12:00:00Z").toISOString().slice(0, 10) !== date ||
    date > asOf ||
    (b.startDate && date < b.startDate)
  )
    throw new Error(
      "Use a real credit date between the benefit start and today.",
    );
  b.credits = [
    ...(b.credits || []),
    { id: uid(), amount: round(amount), date, note: note.slice(0, 300) },
  ];
  b.used = round(b.used + amount);
  return next;
}
export function undoBenefitCredit(state, id, creditId) {
  const next = structuredClone(state),
    b = next.benefits.find((b) => b.id === id),
    c = b?.credits?.find((c) => c.id === creditId);
  if (!c) throw new Error("Credit not found.");
  b.used = round(Math.max(0, b.used - c.amount));
  b.credits = b.credits.filter((c) => c.id !== creditId);
  return next;
}
export function stopBenefitRenewal(state, id) {
  const next = structuredClone(state),
    b = next.benefits.find((b) => b.id === id);
  if (b?.seriesId)
    for (const record of next.benefits)
      if (record.seriesId === b.seriesId) record.renew = false;
  return next;
}
export function monthlyTotals(state, month, ownerId = "") {
  const ids = new Set(
    state.cards
      .filter((c) => !ownerId || c.ownerId === ownerId)
      .map((c) => c.id),
  );
  const items = state.benefits.filter(
    (b) => b.cadence === "monthly" && b.month === month && ids.has(b.cardId),
  );
  return {
    items,
    allowance: round(items.reduce((n, b) => n + b.amount, 0)),
    used: round(items.reduce((n, b) => n + b.used, 0)),
    remaining: round(items.reduce((n, b) => n + b.amount - b.used, 0)),
  };
}
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function matchCards(text, cards) {
  const hay = ` ${normalize(text)} `;
  const distinctive = new Set([
    "platinum",
    "sapphire",
    "freedom",
    "double",
    "costco",
    "discover",
    "hilton",
    "delta",
    "marriott",
    "ihg",
    "alaska",
    "quest",
    "gold",
    "preferred",
    "flex",
  ]);
  const scored = cards
    .map((card) => {
      const tokens = normalize(card.name)
        .split(" ")
        .filter((t) => distinctive.has(t));
      const hits = tokens.filter((t) => hay.includes(` ${t} `));
      const score =
        hits.length && hits.length === tokens.length ? hits.length * 10 : 0;
      return { card, score };
    })
    .filter((x) => x.score > 0);
  const max = Math.max(0, ...scored.map((x) => x.score));
  return scored.filter((x) => x.score === max).map((x) => x.card);
}
export function parseBenefitText(text, cards) {
  const clean = String(text)
    .slice(0, 20000)
    .replace(/\b(?:\d[ -]?){13,19}\b/g, "[card number removed]");
  const lines = clean
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const monthly =
    /(?:\bmonthly\b|\beach month\b|\bper month\b|\/month\b)/i.test(clean);
  const candidates = matchCards(clean, cards);
  const nearMonth =
    clean.match(
      /\$\s*([\d,]+(?:\.\d{1,2})?)[^\n$]{0,60}\b(?:monthly|each month|per month)\b/i,
    ) ||
    clean.match(
      /\b(?:monthly|each month|per month)\b[^\n$]{0,45}\$\s*([\d,]+(?:\.\d{1,2})?)/i,
    );
  const dollars = [...clean.matchAll(/\$\s*([\d,]+(?:\.\d{1,2})?)/g)].map((m) =>
    Number(m[1].replaceAll(",", "")),
  );
  const amount = nearMonth
    ? Number(nearMonth[1].replaceAll(",", ""))
    : dollars.length === 1
      ? dollars[0]
      : "";
  const title =
    lines.find(
      (l) =>
        /\b(credit|benefit|uber cash|dining|streaming)\b/i.test(l) &&
        l.length < 120 &&
        !/\b(?:terms|conditions|credit card)\b/i.test(l),
    ) || "";
  return {
    cardId: candidates.length === 1 ? candidates[0].id : "",
    candidates,
    amount,
    title: title.replace(/^[•\-*\s]+/, "").slice(0, 200),
    cadence: monthly ? "monthly" : "once",
    notes: clean.slice(0, 5000),
    needsReview: true,
  };
}

export function nextChargeDate(subscription) {
  const step = { monthly: 1, semiannual: 6, annual: 12 }[
    subscription.frequency
  ];
  if (!step) throw new Error("Choose a supported billing schedule.");
  const month = shiftMonth(subscription.nextDate.slice(0, 7), step),
    bounds = monthBounds(month);
  return `${month}-${String(Math.min(subscription.anchorDay || +subscription.nextDate.slice(8), +bounds.endDate.slice(8))).padStart(2, "0")}`;
}
export function recordSubscriptionPayment(state, id, date, asOf = today()) {
  const next = structuredClone(state),
    s = next.subscriptions?.find((s) => s.id === id);
  if (!s) throw new Error("Subscription not found.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    isNaN(Date.parse(date)) ||
    new Date(date + "T12:00:00Z").toISOString().slice(0, 10) !== date ||
    date > asOf
  )
    throw new Error("Enter a valid payment date no later than today.");
  s.payments = [
    ...(s.payments || []),
    { id: uid(), date, scheduledDate: s.nextDate, amount: s.amount },
  ];
  s.anchorDay = s.anchorDay || +s.nextDate.slice(8);
  s.nextDate = nextChargeDate(s);
  return next;
}
export function undoSubscriptionPayment(state, id) {
  const next = structuredClone(state),
    s = next.subscriptions?.find((s) => s.id === id),
    last = s?.payments?.at(-1);
  if (!last) throw new Error("No payment to undo.");
  s.nextDate = last.scheduledDate;
  s.payments.pop();
  return next;
}
export function parsePurchaseRequest(text, savedMerchants = []) {
  const t = text.toLowerCase(),
    amountMatch =
      t.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/) ||
      t.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:dollars?|usd)/) ||
      t.match(/\b(?:spend|spending|costs?|for|about)\s+([\d,]+(?:\.\d{1,2})?)/);
  const amount = amountMatch
    ? Number(amountMatch[1].replaceAll(",", ""))
    : null;
  let category = "other",
    merchant = "",
    channel = /reload|gift card|top.?up/.test(t) ? "reload" : "direct";
  const known = [
    ["walmart", "Walmart", "other"],
    ["target", "Target", "other"],
    ["starbucks", "Starbucks", "dining"],
    ["netflix", "Netflix", "other"],
    ["youtube", "YouTube", "other"],
    ["amazon", "Amazon", "shopping"],
    ["costco", "Costco", "other"],
    ["nike", "Nike", "shopping"],
    ["marriott", "Marriott", "travel"],
    ["hilton", "Hilton", "travel"],
    ["united", "United", "travel"],
    ["delta", "Delta", "travel"],
  ];
  if (/\btravel\s*bank\b/.test(t)) {
    merchant = "United TravelBank";
    category = "travel";
    channel = "reload";
  }
  if (/walmart.*(?:membership|plus)|walmart\s*\+/i.test(text))
    merchant = "Walmart+ membership";
  if (!merchant)
    for (const [key, name, cat] of known)
      if (new RegExp(`\\b${key}\\b`).test(t)) {
        merchant = name;
        category = cat;
        break;
      }
  if (!merchant) {
    const hay = ` ${normalize(text)} `;
    merchant =
      [...new Set(savedMerchants)]
        .sort((a, b) => b.length - a.length)
        .find((name) => hay.includes(` ${normalize(name)} `)) || "";
  }
  if (!merchant) {
    if (/flight|airfare|ticket|hotel|travel|booking/.test(t)) {
      category = "travel";
      merchant = "Travel purchase";
    } else if (/coffee|dining|restaurant|dinner|lunch/.test(t)) {
      category = "dining";
      merchant = "Dining purchase";
    } else if (/grocery|groceries|supermarket/.test(t)) {
      category = "grocery";
      merchant = "Grocery purchase";
    } else if (/gas|charging|fuel/.test(t)) {
      category = "gas";
      merchant = "Gas purchase";
    }
  }
  if (
    channel !== "reload" &&
    /online|walmart\.com|target\.com|costco\.com/.test(t)
  )
    channel = "online";
  return {
    merchant,
    category,
    amount,
    channel,
    needsMerchant: !merchant || merchant.endsWith("purchase"),
  };
}

export function welcomeOfferStage(bonus, asOf = today()) {
  if (bonus.receivedDate) return "received";
  if (bonus.closedDate) return "closed";
  if (bonus.spent >= bonus.target) return "awaiting";
  return bonus.deadline < asOf ? "overdue" : "active";
}
export function closeWelcomeOffer(state, id, { date, reason }, asOf = today()) {
  if (!["expired", "cancelled"].includes(reason))
    throw new Error(
      "Choose why this offer ended. Use Mark reward received for a successful reward.",
    );
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    isNaN(Date.parse(date)) ||
    new Date(date + "T12:00:00Z").toISOString().slice(0, 10) !== date ||
    date > asOf
  )
    throw new Error("Choose a real closing date no later than today.");
  const next = structuredClone(state),
    b = next.bonuses.find((b) => b.id === id);
  if (!b) throw new Error("Welcome offer not found.");
  if (b.receivedDate)
    throw new Error("This reward is already recorded as received.");
  if (b.openedDate && date < b.openedDate)
    throw new Error("The closing date cannot precede the opening date.");
  b.closedDate = date;
  b.closureReason = reason;
  return next;
}

export function reopenWelcomeOffer(state, id) {
  const next = structuredClone(state);
  const bonus = next.bonuses.find((b) => b.id === id);
  if (!bonus?.closedDate || bonus.receivedDate)
    throw new Error("Only a closed, unreceived welcome offer can be reopened.");
  if (
    next.bonuses.some(
      (b) =>
        b.id !== id &&
        b.cardId === bonus.cardId &&
        !b.closedDate &&
        !b.receivedDate,
    )
  )
    throw new Error(
      "Finish or close this card’s other welcome offer before reopening this one.",
    );
  bonus.closedDate = "";
  bonus.closureReason = "";
  return next;
}
