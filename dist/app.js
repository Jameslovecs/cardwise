import { selectOffers, offerState } from "./workspace.js";
import { parseOfferText } from "./offer-scan.js";
import {
  merchantGuide,
  merchantIdentity,
  KNOWLEDGE_SOURCES,
  effectiveCategory,
  matchingKnowledge,
  knowledgeStatus,
  upsertKnowledge,
} from "./knowledge.js";
import {
  nextAnniversary,
  monthBounds,
  shiftMonth,
  monthLabel,
  renewMonthlyBenefits,
  addBenefitCredit,
  undoBenefitCredit,
  stopBenefitRenewal,
  monthlyTotals,
  parseBenefitText,
  recordSubscriptionPayment,
  undoSubscriptionPayment,
  parsePurchaseRequest,
  welcomeOfferStage,
  closeWelcomeOffer,
  reopenWelcomeOffer,
} from "./tracking.js";
import { readScreenshot } from "./ocr.js";
import {
  CATEGORIES,
  CHANNELS,
  round,
  today,
  uid,
  daysLeft,
  recommend,
  offerIssues,
  recordPurchase,
  undoPurchase,
  removeCard,
  validateState,
} from "./engine.js";
import {
  PRESETS,
  SOURCES,
  demoState,
  emptyState,
  STORAGE_KEY,
  dateAfter,
} from "./data.js";

const $ = (s) => document.querySelector(s);
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(n || 0);
const shortMoney = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n || 0);
const fmtDate = (d) =>
  d
    ? new Date(d + "T12:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not set";
const pct = (v, t) => Math.max(0, Math.min(100, t ? (v / t) * 100 : 0));
const safeURL = (value) => {
  try {
    const u = new URL(value);
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};
const iconPaths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  spark:
    '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  wallet:
    '<path d="M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h14v10H6a3 3 0 0 1-3-3V7"/><path d="M20 12h-5v5h5"/><path d="M17 14.5h.01"/>',
  tag: '<path d="M20 13 11 22 2 13V3h10l8 8a1.4 1.4 0 0 1 0 2Z"/><circle cx="7" cy="8" r="1.5"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8H7.5A2.5 2.5 0 1 1 10 5.5L12 8Zm0 0h4.5A2.5 2.5 0 1 0 14 5.5L12 8Z"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  settings:
    '<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="3" fill="currentColor"/><circle cx="16" cy="17" r="3" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  shield:
    '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.01"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 4v2"/>',
  external: '<path d="M14 3h7v7M21 3l-11 11M10 3H3v18h18v-7"/>',
  coffee:
    '<path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM16 9h2a3 3 0 1 1 0 6h-2M7 2v3M12 2v3M3 23h15"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',
};
const icon = (name, cls = "") =>
  `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.wallet}</svg>`;
let state,
  lastRaw = null,
  storageWarning = "",
  conflict = false;
try {
  lastRaw = localStorage.getItem(STORAGE_KEY);
  state = renewMonthlyBenefits(
    lastRaw ? validateState(JSON.parse(lastRaw)) : demoState(),
  );
} catch (e) {
  state = demoState();
  storageWarning =
    "Your saved wallet could not be read. It has not been overwritten. Export or recover it in Data & settings.";
  conflict = true;
}
let route = location.hash.slice(1) || "overview",
  ownerFilter = "",
  offerTab = "offers",
  offerSearch = "",
  offerStatus = "all",
  offerCard = "",
  offerSort = "expiry",
  benefitMonth = today().slice(0, 7),
  benefitTab = "monthly",
  bonusTab = "active";
let scanController = null,
  assistantText = "",
  assistantAnswer = null,
  voiceRecognition = null;
let purchase = {
  merchant: state.mode === "demo" ? "Starbucks" : "",
  amount: 100,
  category: "dining",
  channel: "direct",
  date: today(),
  ownerId: "",
};
let dialogContext = null,
  toastTimer,
  lastFocus;
const ownerName = (id) =>
  state.owners.find((o) => o.id === id)?.name || "Unknown";
const cardName = (id) =>
  state.cards.find((c) => c.id === id)?.name || "Removed card";
const cardFor = (id) => state.cards.find((c) => c.id === id);
const visibleCards = () =>
  state.cards.filter((c) => !ownerFilter || c.ownerId === ownerFilter);
const belongs = (x) =>
  !ownerFilter || cardFor(x.cardId)?.ownerId === ownerFilter;
const availableOffers = () =>
  state.offers.filter(
    (o) => belongs(o) && o.status === "available" && o.endDate >= today(),
  );
const remainingBenefits = () =>
  state.benefits
    .filter(
      (b) =>
        belongs(b) &&
        (!b.startDate || b.startDate <= today()) &&
        b.endDate >= today(),
    )
    .reduce((n, b) => n + Math.max(0, b.amount - b.used), 0);
const badge = (text, kind = "") =>
  `<span class="badge ${kind}">${esc(text)}</span>`;
function commit(next, message) {
  try {
    next = renewMonthlyBenefits(next);
    validateState(next);
    if (conflict || localStorage.getItem(STORAGE_KEY) !== lastRaw) {
      conflict = true;
      storageWarning =
        "This wallet changed in another tab, or its saved data needs recovery. Export your current view, then reload before making changes.";
      render();
      toast("Changes were not saved. Resolve the storage conflict first.");
      return false;
    }
    const raw = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, raw);
    lastRaw = raw;
    state = next;
    storageWarning = "";
  } catch (e) {
    toast(`Could not save: ${e.message}`);
    return false;
  }
  if (message) toast(message);
  render();
  return true;
}
function toast(text) {
  clearTimeout(toastTimer);
  $("#toast").textContent = text;
  $("#toast").classList.add("visible");
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 4500);
}
const go = (name) => {
  if (location.hash === `#${name}`) {
    route = name;
    render();
  } else location.hash = name;
};
const sourceLink = (url) =>
  safeURL(url)
    ? `<a class="text-link" href="${esc(safeURL(url))}" target="_blank" rel="noopener noreferrer">View source ${icon("external")}</a>`
    : "";
const empty = (title, body, action, label) =>
  `<div class="empty-state">${icon("wallet")}<h3>${esc(title)}</h3><p>${esc(body)}</p>${action ? `<button class="btn primary" data-action="${action}">${icon("plus")}${esc(label)}</button>` : ""}</div>`;
function dueItems() {
  return [
    ...state.offers
      .filter((o) => belongs(o) && o.status === "available")
      .map((o) => ({
        date: o.endDate,
        title: o.merchant,
        detail: `${cardName(o.cardId)} · ${offerLabel(o)}`,
        type: "offer",
        id: o.id,
      })),
    ...state.bonuses
      .filter(
        (b) =>
          belongs(b) && !b.receivedDate && !b.closedDate && b.spent < b.target,
      )
      .map((b) => ({
        date: b.deadline,
        title: "Welcome bonus",
        detail: `${cardName(b.cardId)} · ${money(Math.max(0, b.target - b.spent))} to go`,
        type: "bonus",
        id: b.id,
      })),
    ...state.benefits
      .filter(
        (b) =>
          belongs(b) &&
          (!b.startDate || b.startDate <= today()) &&
          b.used < b.amount,
      )
      .map((b) => ({
        date: b.endDate,
        title: b.title,
        detail: `${money(b.amount - b.used)} remaining`,
        type: "benefit",
        id: b.id,
      })),
    ...(state.subscriptions || [])
      .filter((s) => belongs(s) && s.active)
      .map((s) => ({
        date: s.nextDate,
        title: s.name,
        detail: `${cardName(s.cardId)} · ${money(s.amount)} scheduled`,
        type: "subscription",
        id: s.id,
      })),
    ...visibleCards()
      .filter((c) => c.anniversary)
      .map((c) => ({
        date: nextAnniversary(c.anniversary),
        title: "Card anniversary",
        detail: `${ownerName(c.ownerId)} · ${c.name}`,
        type: "card",
        id: c.id,
      })),
    ...visibleCards()
      .filter((c) => c.renewalDate)
      .map((c) => ({
        date: c.renewalDate,
        title: "Card renewal",
        detail: c.name,
        type: "card",
        id: c.id,
      })),
  ]
    .filter((x) => daysLeft(x.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}
function render() {
  if (
    ![
      "overview",
      "compare",
      "wallet",
      "offers",
      "benefits",
      "assistant",
      "bonuses",
      "activity",
      "settings",
    ].includes(route)
  )
    route = "overview";
  const nav = [
    ["overview", "grid", "Today"],
    ["compare", "search", "Choose a card"],
    ["offers", "tag", "Offers"],
    ["benefits", "gift", "Benefits"],
    ["wallet", "wallet", "Cards"],
    ["bonuses", "gift", "Welcome offers"],
    ["activity", "activity", "Activity"],
    ["assistant", "activity", "Voice & text"],
  ];
  $("#app").innerHTML =
    `<aside class="sidebar"><a href="#overview" class="brand"><img src="./icon.svg" alt="" width="36" height="36"><span>Cardwise</span></a><div class="workspace-label">Personal wallet</div><nav aria-label="Main navigation">${nav.map(([id, i, l]) => `<a href="#${id}" class="nav-link ${route === id ? "active" : ""}" ${route === id ? 'aria-current="page"' : ""}>${icon(i)}<span>${l}</span>${id === "offers" && availableOffers().length ? `<span class="nav-count">${availableOffers().length}</span>` : ""}</a>`).join("")}</nav><div class="sidebar-bottom"><div class="storage-note"><span class="status-dot"></span> Saved in this browser</div><a href="#settings" class="nav-link ${route === "settings" ? "active" : ""}">${icon("settings")}<span>Data & settings</span></a><button class="nav-link" data-action="help">${icon("info")}<span>How Cardwise works</span></button></div></aside>
  <div class="page-shell"><header class="topbar"><div class="breadcrumb"><span class="desktop-only">Wallet /</span> <strong>${esc(nav.find((x) => x[0] === route)?.[2] || "Data & settings")}</strong></div><div class="topbar-right"><button class="text-button backup-button" data-action="export">${icon("download")} Backup</button><button class="icon-button mobile-settings" data-action="settings" aria-label="Data and settings">${icon("settings")}</button><button class="icon-button" data-action="reminders" aria-label="View upcoming deadlines">${icon("bell")}${dueItems().length ? '<span class="notification-dot"></span>' : ""}</button><div class="owner-control">${icon("users")}<label class="sr-only" for="owner-filter">Filter by cardholder</label><select id="owner-filter"><option value="">All cardholders</option>${state.owners.map((o) => `<option value="${esc(o.id)}" ${ownerFilter === o.id ? "selected" : ""}>${esc(o.name)}</option>`).join("")}</select></div></div></header>
  <main id="main" tabindex="-1">${storageWarning ? `<div class="notice warning">${icon("info")}<span>${esc(storageWarning)}</span><button class="text-button" data-action="reload">Reload</button></div>` : ""}${state.mode === "demo" ? `<div class="demo-banner"><span><strong>Demo wallet</strong><span class="demo-detail"> · Sample cards and offers</span></span><button class="text-button" data-action="start-wallet">Create my wallet</button></div>` : ""}${{ overview: overviewView, compare: compareView, wallet: walletView, offers: offersView, benefits: benefitsView, assistant: assistantView, bonuses: bonusesView, activity: activityView, settings: settingsView }[route]()}</main><footer class="page-footer"><span>Cardwise · Stored on this device</span><span>USD estimates · Verify issuer terms before spending <button data-action="help" class="text-button">About</button></span></footer></div><nav class="mobile-nav" aria-label="Mobile navigation">${[
    ["overview", "grid", "Today"],
    ["compare", "search", "Choose card"],
    ["benefits", "gift", "Benefits"],
    ["offers", "tag", "Offers"],
  ]
    .map(
      ([id, i, label]) =>
        `<a href="#${id}" class="${route === id ? "active" : ""}" ${route === id ? 'aria-current="page"' : ""}>${icon(i)}<span>${label}</span></a>`,
    )
    .join(
      "",
    )}<button data-action="navigation" class="${["wallet", "bonuses", "activity", "assistant", "settings"].includes(route) ? "active" : ""}">${icon("settings")}<span>More</span></button></nav>`;
}
function heading(kicker, title, description, action = "") {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${action}</div>`;
}
function purchaseForm(compact = false) {
  return `<form id="purchase-form" class="purchase-form"><div class="purchase-fields"><label class="merchant-field">Merchant<div class="input-icon">${icon("search")}<input name="merchant" id="merchant-input" placeholder="e.g. Walmart" maxlength="120" required value="${esc(purchase.merchant)}" autocomplete="off" list="merchants"></div></label><label>Purchase amount<div class="amount-input"><span>$</span><input name="amount" aria-label="Purchase amount in USD" type="number" step="0.01" min="0.01" max="10000000" required value="${purchase.amount}"></div></label><label>Category<select name="category">${Object.entries(
    CATEGORIES,
  )
    .map(
      ([k, v]) =>
        `<option value="${k}" ${purchase.category === k ? "selected" : ""}>${v}</option>`,
    )
    .join(
      "",
    )}</select></label><button type="submit" class="btn primary purchase-submit">Compare cards</button></div><div class="purchase-options"><label>Payment method<select name="channel">${Object.entries(
    CHANNELS,
  )
    .map(
      ([k, v]) =>
        `<option value="${k}" ${purchase.channel === k ? "selected" : ""}>${v}</option>`,
    )
    .join(
      "",
    )}</select></label><label>Purchase date<input type="date" name="date" value="${purchase.date}" required></label><span class="form-hint">${icon("info")} ${compact ? "Your offers + reward rates, compared in one place." : "Category is your assumption. The issuer’s merchant classification determines eligibility."}</span></div><datalist id="merchants">${[...new Set(["Walmart", "Walmart.com", "Walmart+ membership", "Starbucks", "Amazon", "Nike", "Marriott", "Costco", ...[...state.offers.map((o) => o.merchant), ...(state.merchantKnowledge || []).map((k) => k.merchant)], ...(state.merchantKnowledge || []).map((k) => k.merchant)])].map((m) => `<option value="${esc(m)}"></option>`).join("")}</datalist></form>`;
}
function overviewView() {
  const date = today();
  const ready = selectOffers(state, {
    date,
    ownerId: ownerFilter,
    status: "ready",
  });
  const review = selectOffers(state, {
    date,
    ownerId: ownerFilter,
    status: "attention",
  });
  const bonuses = state.bonuses.filter(
    (b) => belongs(b) && !b.receivedDate && !b.closedDate,
  );
  const dues = dueItems()
    .filter((x) => daysLeft(x.date) <= 30)
    .slice(0, 6);
  const benefits = state.benefits
    .filter(
      (b) =>
        belongs(b) &&
        b.endDate >= date &&
        (!b.startDate || b.startDate <= date) &&
        b.used < b.amount,
    )
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
  const overdue = bonuses.filter(
    (b) => b.deadline < date && b.spent < b.target,
  );
  return `${heading("", "Today", new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }), `<div class="button-row"><button class="btn secondary" data-action="add-card">${icon("plus")} Add card</button><button class="btn primary" data-action="scan-offer">${icon("upload")} Scan offer</button></div>`)}
  <div class="summary-strip" aria-label="Wallet summary">
    <a href="#wallet"><span>Cards</span><strong>${visibleCards().length}</strong><small>${ownerFilter ? esc(ownerName(ownerFilter)) : `${state.owners.length} cardholders`}</small></a>
    <button data-action="open-offers" data-id="ready"><span>Ready offers</span><strong>${ready.length}</strong><small>Activated & confirmed</small></button>
    <a href="#benefits"><span>Benefits remaining</span><strong>${money(remainingBenefits())}</strong><small>Current periods</small></a>
    <a href="#bonuses"><span>Welcome offers</span><strong>${bonuses.length}</strong><small>${overdue.length ? `${overdue.length} past deadline` : "In progress"}</small></a>
  </div>
  ${overdue.length ? `<div class="notice warning"><span>${overdue.length} welcome ${overdue.length === 1 ? "offer is" : "offers are"} past the spending deadline.</span><a href="#bonuses" class="text-link">Review outcome</a></div>` : ""}
  <section class="purchase-panel"><div class="section-heading-inline"><h2>Which card should I use?</h2><a href="#assistant" class="text-link">Use voice or text</a></div>${purchaseForm(true)}${shoppingShortcuts()}</section>
  <div class="overview-columns">
    <section class="section-card"><div class="section-header"><div><h2>Next 30 days</h2><p>Expirations and scheduled dates</p></div><button class="text-button" data-action="reminders">View all</button></div>
    ${dues.length ? `<div class="deadline-list">${dues.map((x) => `<button class="deadline-row" data-action="edit-${x.type}" data-id="${x.id}"><time class="date-tile" datetime="${x.date}"><strong>${new Date(x.date + "T12:00:00").getDate()}</strong><span>${new Date(x.date + "T12:00:00").toLocaleDateString("en-US", { month: "short" })}</span></time><div class="deadline-copy"><strong>${esc(x.title)}</strong><span>${esc(x.detail)}</span></div><span class="due-label ${daysLeft(x.date) <= 7 ? "soon" : ""}">${daysLeft(x.date) === 0 ? "Today" : `${daysLeft(x.date)} days`}</span>${icon("chevron")}</button>`).join("")}</div>` : `<div class="quiet-empty">No deadlines in the next 30 days.<br><a href="#offers">Add an offer</a> or <a href="#benefits">track a benefit</a>.</div>`}</section>
    <section class="section-card"><div class="section-header"><div><h2>Benefits to use</h2><p>${benefits.length} with an allowance remaining</p></div><a href="#benefits" class="text-link">View all</a></div>
    ${
      benefits.length
        ? `<div class="benefit-queue">${benefits
            .slice(0, 4)
            .map(
              (b) =>
                `<div class="queue-row"><div><strong>${esc(b.title)}</strong><span>${esc(cardName(b.cardId))} · ${esc(ownerName(cardFor(b.cardId)?.ownerId))}</span><small>Ends ${fmtDate(b.endDate)}</small></div><div class="queue-action"><strong>${money(b.amount - b.used)}</strong><button class="text-button" data-action="use-benefit" data-id="${b.id}">Record credit</button></div></div>`,
            )
            .join("")}</div>`
        : `<div class="quiet-empty">No unused benefits recorded.<br><button class="text-button" data-action="scan-benefit">Add a benefit screenshot</button></div>`
    }
    ${review.length ? `<button class="review-row" data-action="open-offers" data-id="attention">${icon("info")} <span>${review.length} ${review.length === 1 ? "offer needs" : "offers need"} activation or review</span>${icon("chevron")}</button>` : ""}</section>
  </div>
  <section class="section-card bonus-overview"><div class="section-header"><div><h2>Welcome-offer progress</h2><p>Qualifying spend only</p></div><a href="#bonuses" class="text-link">Manage</a></div>${
    bonuses.length
      ? bonuses
          .slice(0, 3)
          .map(
            (b) =>
              `<div class="bonus-summary-row"><div><strong>${esc(cardName(b.cardId))}</strong><span>${esc(ownerName(cardFor(b.cardId)?.ownerId))} · ${esc(b.reward)}</span></div><div><div class="progress"><div style="width:${pct(b.spent, b.target)}%"></div></div><span>${money(b.spent)} of ${money(b.target)}</span></div><div><strong>${b.spent >= b.target ? "Awaiting reward" : `${money(b.target - b.spent)} to go`}</strong><span>Due ${fmtDate(b.deadline)}</span></div><button class="btn secondary" data-action="${b.spent >= b.target ? "receive-bonus" : "add-spend"}" data-id="${b.id}">${b.spent >= b.target ? "Record reward" : "Update spend"}</button></div>`,
          )
          .join("")
      : `<div class="quiet-empty">No welcome offers in progress. <button class="text-button" data-action="add-bonus">Track an offer</button></div>`
  }</section>`;
}

function compareView() {
  const p = { ...purchase, ownerId: ownerFilter },
    results = recommend(state, p),
    top = results[0];
  return `${heading("A BETTER WAY TO PAY", "Choose a card", "Compare the cards you already own for this purchase.")}<section class="purchase-panel">${purchaseForm()}${shoppingShortcuts()}</section>${merchantContextView(p)}${
    !state.cards.length
      ? empty(
          "Let’s give you something to compare",
          "Add your first card, then enter any offers you see in your issuer’s app.",
          "add-card",
          "Add a card",
        )
      : !purchase.merchant
        ? empty(
            "Where are you headed?",
            "Enter a merchant and purchase amount to compare your cards.",
          )
        : !top
          ? empty(
              "No cards for this cardholder",
              "Switch cardholders or add a card to this wallet.",
              "add-card",
              "Add a card",
            )
          : `
 <div class="result-heading"><div><h2>Your options for ${esc(p.merchant)}</h2><p>${money(p.amount)} · ${CATEGORIES[p.category]} · ${CHANNELS[p.channel]} · ${fmtDate(p.date)}</p></div>${badge(state.mode === "demo" ? "Demo estimates" : "Saved terms", "neutral")}</div>
 ${p.channel === "reload" ? `<div class="notice warning">${icon("info")}<span>Reloads and gift cards need explicit eligibility. Unconfirmed reload offers and category bonuses are excluded. The base rate assumes an eligible purchase; verify this with your issuer. Only preload what you intend to spend.</span></div>` : ""}
 <div class="comparison-layout"><section class="results-list">${results.map((r, i) => resultCard(r, i, p)).join("")}</section><aside class="comparison-aside"><div class="section-card explain-card"><div class="round-icon">${icon("info")}</div><h3>Behind the recommendation</h3><p>Cards are ranked by estimated rewards on this purchase.</p><dl><dt>Card rewards</dt><dd>Purchase × your cash-equivalent rate, with category spending caps applied.</dd><dt>Merchant offer</dt><dd>The single best eligible, activated offer. No automatic stacking between offers.</dd><dt>Welcome bonus</dt><dd>Shown as progress, never counted as instant cash back.</dd></dl><p class="muted small">Benefits are tracked separately. Points are estimates using your entered valuation. Interest, fees and taxes are not deducted.</p></div><div class="aside-tip">${icon("shield")}<p><strong>You’re in control.</strong> Nothing is charged or enrolled automatically. “Log purchase” only updates your tracker.</p></div></aside></div>`
  }`;
}
function resultCard(r, i, p) {
  const c = r.card,
    rateText = r.rule
      ? `${r.rule.rate}% on ${money(r.ruleSpend)}${r.ruleSpend < p.amount ? `, then ${r.rate}%` : ""}`
      : `${r.rate}% estimated rate`;
  return `<article class="result-card ${i === 0 ? "best" : ""}">${i === 0 ? `<div class="best-ribbon">${icon("check")} ${r.total > 0 ? "Best estimate" : "Confirm rates"}</div>` : ""}<div class="result-main"><div class="tiny-card ${esc(c.color)}">${esc(c.issuer.slice(0, 10))}${icon("wallet")}</div><div class="result-card-name"><h3>${esc(c.name)}</h3><span>${esc(ownerName(c.ownerId))}’s card ${r.unknownRate ? "· Rate not confirmed" : ""}</span></div><div class="return-value"><strong>${money(r.total)}</strong><span>estimated rewards · ${round((r.total / p.amount) * 100)}%</span></div></div><div class="reward-breakdown"><div><span>Card rewards</span><strong>${money(r.baseReward)}</strong><small>${esc(rateText)}</small></div><div class="breakdown-plus">+</div><div><span>${r.offer ? "Merchant offer" : "No eligible offer"}</span><strong>${money(r.offerReward)}</strong><small>${r.offer ? esc(offerLabel(r.offer)) : "Based on saved offers"}</small></div></div>${r.rule ? `<p class="result-note">${icon("check")} ${esc(r.rule.title)} · activated and confirmed</p>` : ""}${r.learnedRule ? `<p class="result-note">${icon("check")} Uses your confirmed merchant rule · checked ${fmtDate(r.learnedRule.checkedDate)} <button class="text-button" data-action="edit-knowledge" data-id="${r.learnedRule.id}">Review</button></p>` : ""}${r.categoryAdjusted ? `<p class="result-note caution">${icon("info")} Grocery category excluded for this merchant; using ${r.learnedRule ? "your merchant rule" : "base rewards"}.</p>` : ""}${r.offer?.notes ? `<details class="eligibility"><summary>Read saved offer terms</summary><p class="knowledge-note">${esc(r.offer.notes)}</p></details>` : ""}${r.unknownRate ? `<p class="result-note caution">${icon("info")} Base rewards excluded until you confirm this card’s rates.</p>` : ""}${r.bonus ? `<p class="bonus-note">${icon("gift")} Also moves you ${money(Math.min(p.amount, Math.max(0, r.bonus.target - r.bonus.spent)))} closer to ${esc(r.bonus.reward)} if eligible.</p>` : ""}${r.excluded.length ? `<details class="eligibility"><summary>${r.excluded.length} matching ${r.excluded.length === 1 ? "offer needs" : "offers need"} attention</summary>${r.excluded.map((x) => `<div><strong>${esc(x.offer.title)}</strong><p>${x.issues.map(esc).join(" · ")}</p><button class="text-button" data-action="edit-offer" data-id="${x.offer.id}">Review offer</button></div>`).join("")}</details>` : ""}${r.competingOffers ? '<p class="small muted">Other eligible offers exist. Only the highest-value one is included.</p>' : ""}<div class="result-actions"><button class="text-button" data-action="learn-card" data-id="${c.id}">Remember this card’s terms</button><button class="text-button" data-action="edit-card" data-id="${c.id}">Review card & rates</button><button class="btn ${i === 0 ? "primary" : "secondary"}" data-action="log-purchase" data-id="${c.id}">Log purchase</button></div></article>`;
}
function walletView() {
  const cards = visibleCards();
  const fees = cards.reduce((sum, card) => sum + (card.annualFee || 0), 0);
  return `${heading("", "Cards", "Rates, fees and dates for each cardholder.", `<button class="btn primary" data-action="add-card">${icon("plus")} Add card</button>`)}<div class="inline-summary"><span><strong>${cards.length}</strong> cards</span><span><strong>${money(fees)}</strong> recorded annual fees</span><span>${cards.filter((c) => !c.rateConfirmed).length} need rate confirmation</span></div>${
    cards.length
      ? `<div class="card-directory">${cards
          .map(
            (c) =>
              `<article class="directory-card"><div class="directory-card-header"><span class="card-mark ${esc(c.color)}">${icon("wallet")}</span><div><h2>${esc(c.name)}</h2><p>${esc(c.issuer)} · ${esc(ownerName(c.ownerId))}</p></div><button class="icon-button" aria-label="Edit ${esc(c.name)} for ${esc(ownerName(c.ownerId))}" data-action="edit-card" data-id="${c.id}">${icon("edit")}</button></div><dl class="card-facts"><div><dt>Base reward</dt><dd>${c.rateConfirmed ? `${c.baseRate}%` : "Unconfirmed"}</dd></div><div><dt>Annual fee</dt><dd>${c.annualFee === null ? "Not entered" : money(c.annualFee)}</dd></div><div><dt>Next renewal</dt><dd>${c.renewalDate ? fmtDate(c.renewalDate) : "Not entered"}</dd></div>${c.anniversary ? `<div><dt>Anniversary</dt><dd>${new Date(`2000-${c.anniversary}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</dd></div>` : ""}</dl><div class="wallet-tags">${Object.entries(
                c.rates,
              )
                .slice(0, 3)
                .map(([cat, rate]) =>
                  badge(`${rate}% ${CATEGORIES[cat]}`, "neutral"),
                )
                .join(
                  "",
                )}${!c.rateConfirmed ? badge("Confirm rates", "amber") : ""}</div><div class="directory-card-footer"><button class="text-button" data-action="card-offers" data-id="${c.id}">View offers (${state.offers.filter((o) => o.cardId === c.id && o.status === "available" && o.endDate >= today()).length})</button><button class="text-button" data-action="edit-card" data-id="${c.id}">Edit details</button></div></article>`,
          )
          .join("")}</div>`
      : empty(
          "No cards added",
          "Add a card by name. No card number or bank login is needed.",
          "add-card",
          "Add card",
        )
  }<p class="bottom-note">Rates are cash-equivalent estimates. Confirm the values and terms for your account.</p>`;
}
const offerLabel = (o) =>
  o.kind === "fixed"
    ? `${money(o.value)} back`
    : `${o.value}% back${o.cap !== null ? ` · up to ${money(o.cap)}` : ""}`;
function offerBadge(o) {
  if (o.status === "redeemed") return badge("Redeemed", "neutral");
  if (o.status === "pending") return badge("Credit pending", "blue");
  if (o.endDate < today()) return badge("Expired", "neutral");
  if (o.startDate > today()) return badge("Starts soon", "blue");
  if (!o.verified) return badge("Confirm terms", "amber");
  if (!o.activated) return badge("Activate first", "amber");
  return badge("Ready to use", "green");
}
function shoppingShortcuts() {
  return `<div class="quick-prompts shopping-shortcuts"><span class="small muted">Quick picks</span><button class="prompt-chip" data-action="shop-example" data-id="walmart-store">Walmart in store</button><button class="prompt-chip" data-action="shop-example" data-id="walmart-online">Walmart.com</button><button class="prompt-chip" data-action="shop-example" data-id="walmart-membership">Walmart+ membership</button></div>`;
}
function guideSources(keys) {
  return keys
    .map((key) => {
      const source = KNOWLEDGE_SOURCES[key];
      return `<a class="text-link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`;
    })
    .join(" · ");
}
function knowledgeCard(k) {
  const status = knowledgeStatus(k, today());
  return `<article class="knowledge-card"><div class="section-header"><div><strong>${esc(k.merchant)}</strong><p>${esc(ownerName(cardFor(k.cardId)?.ownerId))} · ${esc(cardName(k.cardId))}</p></div>${badge(status, status === "Used in estimate" ? "green" : status === "Review needed" ? "amber" : "neutral")}</div><p><strong>${k.kind === "rate" ? `${k.rate}% cash-equivalent rate` : k.kind === "base" ? "Use base rewards only" : "Eligibility note"}</strong> · ${CHANNELS[k.channel]}</p><p class="knowledge-note">${esc(k.notes)}</p><p class="small muted">Checked ${fmtDate(k.checkedDate)} · review after ${fmtDate(k.endDate)}</p>${sourceLink(k.source)}<button class="text-button" data-action="edit-knowledge" data-id="${k.id}">Edit saved knowledge</button></article>`;
}
function merchantContextView(p) {
  if (!p.merchant) return "";
  const guide = merchantGuide(p.merchant),
    saved = matchingKnowledge(state, p).filter(belongs),
    related = state.benefits.filter(
      (b) =>
        belongs(b) &&
        b.endDate >= p.date &&
        (!b.startDate || b.startDate <= p.date) &&
        b.used < b.amount &&
        merchantIdentity(p.merchant).startsWith("walmart") &&
        /walmart/i.test(b.title),
    );
  return `<details class="section-card merchant-context"><summary class="merchant-context-toggle">Eligibility & saved details for ${esc(p.merchant)}<span>${saved.length} remembered</span></summary><div class="merchant-context-body"><div class="section-header"><div><div class="eyebrow">CHECK BEFORE YOU PAY</div><h2>${esc(guide?.title || `What we know about ${p.merchant}`)}</h2></div><button class="btn secondary" data-action="add-knowledge" data-merchant="${esc(p.merchant)}" data-channel="${esc(p.channel)}">${icon("plus")} Remember a detail</button></div>${guide ? `<p>${esc(guide.summary)}</p><p class="small muted">Sources checked ${fmtDate(guide.checkedDate)}${daysLeft(today(), guide.checkedDate) > 90 ? " · Recheck before relying on these terms" : ""}. ${guideSources(guide.sources)}</p><details class="merchant-guidance" ${merchantIdentity(p.merchant) === "walmartmembership" ? "open" : ""}><summary>Eligibility and benefit details</summary><div class="merchant-tips">${guide.tips.map((t) => `<div><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p><p class="small">${guideSources(t.sources)}</p></div>`).join("")}</div>${guide.membership ? '<button class="text-button" data-action="track-walmart-benefit">Track the monthly membership credit</button>' : ""}</details>` : '<p class="muted">No curated merchant guide yet. Save confirmed details from your account or a posted purchase. Notes stay in this browser; verified reward rules can change future estimates.</p>'}${effectiveCategory(p) !== p.category ? '<p class="notice compact">Grocery bonuses are excluded from this estimate. Confirmed merchant-specific rules can override the base-rate assumption.</p>' : ""}${related.length ? `<div class="related-benefits"><strong>Related benefits in your wallet</strong>${related.map((b) => `<p>${esc(cardName(b.cardId))} · ${esc(b.title)} · ${money(b.amount - b.used)} tracked remaining <button class="text-button" data-action="edit-benefit" data-id="${b.id}">Review</button></p>`).join("")}<p class="small muted">These amounts are not added to shopping rewards. A membership credit does not reimburse merchandise.</p></div>` : ""}<details class="saved-knowledge" ${saved.length ? "open" : ""}><summary>Your saved knowledge for this payment method (${saved.length})</summary>${saved.length ? saved.map(knowledgeCard).join("") : '<p class="muted">Nothing saved yet. Each card and checkout method keeps its own rules.</p>'}</details></div></details>`;
}
function knowledgeView() {
  const records = (state.merchantKnowledge || []).filter(belongs);
  return `<p class="muted">Keep what you learn from issuer terms and posted rewards. Verified rules apply only to the saved card, merchant and payment method until their review date. Notes never change reward totals.</p>${records.length ? `<div class="feature-grid">${records.map(knowledgeCard).join("")}</div>` : empty("Build your wallet’s memory", "Save a merchant detail after checking an offer or a posted purchase. It will be available next time you shop.", "add-knowledge", "Remember a detail")}`;
}
function editKnowledge(id, draft = {}) {
  if (!requireCard()) return;
  const k = (state.merchantKnowledge || []).find((k) => k.id === id) || {
    cardId: visibleCards()[0]?.id || state.cards[0].id,
    merchant: purchase.merchant,
    channel: purchase.channel,
    kind: "note",
    rate: null,
    checkedDate: today(),
    endDate: dateAfter(90),
    verified: false,
    source: "",
    notes: "",
    ...draft,
  };
  modal(
    id ? "Edit merchant knowledge" : "Remember a merchant detail",
    `<form id="knowledge-form">${cardSelect(k.cardId)}${field("Merchant", "merchant", k.merchant, "text", 'required maxlength="120"')}${select("Payment method", "channel", Object.entries(CHANNELS), k.channel)}${select(
      "What did you learn?",
      "kind",
      [
        ["note", "Save an eligibility note"],
        ["rate", "Use a confirmed reward rate"],
        ["base", "Use base rewards only"],
      ],
      k.kind,
    )}<div id="knowledge-rate" ${k.kind === "rate" ? "" : "hidden"}>${numField("Cash-equivalent rate (%)", "rate", k.rate ?? "", 'max="100" ' + (k.kind === "rate" ? "required" : "disabled"))}</div><div class="form-grid">${field("Checked on", "checkedDate", k.checkedDate, "date", 'required max="' + today() + '"')}${field("Review after", "endDate", k.endDate, "date", "required")}</div>${field("Evidence URL (optional)", "source", k.source, "url", 'maxlength="2000"')}${textArea("What you checked / exclusions", "notes", k.notes)}${check("I verified this detail for this card and payment method.", "verified", k.verified)}<p class="field-help">Only a confirmed, current rate/base rule changes estimates. A merchant rate replaces category rewards; it does not stack with them. Use this for an uncapped rate. Track capped promotions under Category rewards, and store one-time credits as Offers.</p>${formFooter("Save knowledge", id, "knowledge")}</form>`,
    { id },
  );
}
function trackWalmartBenefit() {
  if (!requireCard()) return;
  const cards = visibleCards().filter(
    (c) =>
      /platinum/i.test(c.name) &&
      !/business/i.test(c.name) &&
      /amex|american express/i.test(c.issuer),
  );
  if (!cards.length) {
    toast("Add your eligible U.S. Consumer Platinum Card to the wallet first.");
    go("wallet");
    return;
  }
  const existing = state.benefits.find(
    (b) =>
      cards.some((c) => c.id === b.cardId) &&
      /walmart/i.test(b.title) &&
      b.cadence === "monthly" &&
      b.month === today().slice(0, 7),
  );
  if (existing) {
    editBenefit(existing.id);
    return;
  }
  editBenefit(null, {
    cardId: cards.length === 1 ? cards[0].id : "",
    candidates: cards,
    title: "Walmart+ monthly membership credit",
    amount: 12.95,
    cadence: "monthly",
    source: KNOWLEDGE_SOURCES.membership.url,
    notes:
      "Check eligibility for your U.S. Consumer Platinum account. Base monthly Walmart+ membership only; this is not a shopping credit. Published allowance is $12.95 plus applicable taxes. Adjust the allowance for actual eligible tax after verifying your statement. Source checked 2026-12-08.",
  });
}

function offersView() {
  const tabs = [
    ["offers", "Merchant offers", state.offers.filter(belongs).length],
    ["rules", "Category rewards", state.rules.filter(belongs).length],
    [
      "knowledge",
      "Saved knowledge",
      (state.merchantKnowledge || []).filter(belongs).length,
    ],
  ];
  return `${heading("LITTLE PERKS. REAL POSSIBILITIES.", "Offers", "Find an offer, check its terms, then choose how to pay.", `<div class="button-row">${offerTab === "offers" ? `<button class="btn secondary" data-action="scan-offer">${icon("upload")} Scan an offer</button>` : ""}<button class="btn primary" data-action="add-${offerTab === "offers" ? "offer" : offerTab === "rules" ? "rule" : "knowledge"}">${icon("plus")} Add ${offerTab === "offers" ? "an offer" : offerTab === "rules" ? "a category" : "knowledge"}</button></div>`)}<div class="tabs" role="tablist" aria-label="Offer types">${tabs.map(([id, l, n]) => `<button role="tab" aria-selected="${offerTab === id}" class="${offerTab === id ? "selected" : ""}" data-action="offer-tab" data-id="${id}">${l}<span>${n}</span></button>`).join("")}</div>${offerTab === "offers" ? merchantOffersView() : offerTab === "rules" ? rulesView() : knowledgeView()}`;
}
function merchantOffersView() {
  const options = {
    date: today(),
    ownerId: ownerFilter,
    query: offerSearch,
    cardId: offerCard,
    status: offerStatus,
    sort: offerSort,
  };
  const items = selectOffers(state, options);
  const filters = [
    ["all", "All"],
    ["ready", "Ready"],
    ["expiring", "Expiring soon"],
    ["attention", "Needs review"],
    ["pending", "Credit pending"],
    ["redeemed", "Redeemed"],
    ["expired", "Expired"],
  ];
  return `<div class="offer-tools"><form id="offer-filter" class="filter-bar"><label class="offer-search"><span class="sr-only">Search offers</span><div class="input-icon">${icon("search")}<input name="search" aria-label="Search offers" type="search" placeholder="Merchant, card or cardholder" value="${esc(offerSearch)}" autocomplete="off"></div></label><label><span class="sr-only">Filter by card</span><select name="card" aria-label="Filter by card"><option value="">All cards</option>${visibleCards()
    .map(
      (c) =>
        `<option value="${c.id}" ${offerCard === c.id ? "selected" : ""}>${esc(ownerName(c.ownerId))} · ${esc(c.name)}</option>`,
    )
    .join(
      "",
    )}</select></label><label><span class="sr-only">Sort offers</span><select name="sort" aria-label="Sort offers">${[
    ["expiry", "Expiration date"],
    ["merchant", "Merchant A–Z"],
    ["card", "Card name"],
  ]
    .map(
      ([k, v]) =>
        `<option value="${k}" ${offerSort === k ? "selected" : ""}>${v}</option>`,
    )
    .join(
      "",
    )}</select></label><button class="btn secondary" type="submit">Search</button></form><div class="offer-status-filters" aria-label="Offer status">${filters.map(([id, label]) => `<button data-action="offer-status" data-id="${id}" aria-pressed="${offerStatus === id}" class="${offerStatus === id ? "selected" : ""}">${label}<span>${selectOffers(state, { ...options, status: id }).length}</span></button>`).join("")}</div></div><div id="offer-results" aria-live="polite">${offerResultsView(items)}</div><p class="bottom-note">Offers are account-specific. Save the terms here after activating with your issuer.</p>`;
}
function offerResultsView(items) {
  return `<p class="result-count">${items.length} ${items.length === 1 ? "offer" : "offers"}${offerSearch ? ` matching “${esc(offerSearch)}”` : ""}</p>${items.length ? `<div class="offer-table-wrap"><table class="offer-table"><thead><tr><th>Merchant / offer</th><th>Card</th><th>Minimum spend</th><th>Expires</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${items.map((o) => `<tr><td class="offer-cell-merchant"><strong>${esc(o.merchant)}</strong><span>${esc(offerLabel(o))}</span></td><td class="offer-cell-card"><strong>${esc(cardName(o.cardId))}</strong><span>${esc(ownerName(cardFor(o.cardId)?.ownerId))}</span></td><td class="offer-cell-minimum" data-label="Minimum">${o.minSpend ? money(o.minSpend) : "None"}</td><td class="offer-cell-date" data-label="Expires"><span class="${offerState(o, today()) !== "expired" && daysLeft(o.endDate) <= 7 ? "soon" : ""}">${fmtDate(o.endDate)}</span></td><td class="offer-cell-status">${offerBadge(o)}</td><td class="offer-cell-action"><button class="text-button" data-action="edit-offer" data-id="${o.id}" aria-label="Review ${esc(o.merchant)} offer on ${esc(cardName(o.cardId))} for ${esc(ownerName(cardFor(o.cardId)?.ownerId))}">Review ${icon("chevron")}</button></td></tr>`).join("")}</tbody></table></div>` : empty("No matching offers", "Try another filter, clear the search, or add an offer.", "clear-offer-filters", "Clear filters")}`;
}

function rulesView() {
  const items = state.rules.filter(belongs);
  return `<div class="notice">${icon("info")}<span>Enter the <strong>total</strong> reward rate, including base rewards. Categories are not fetched automatically. The remaining spend cap is shared across any categories represented by a single rule; use “All categories” only when truly eligible.</span></div>${items.length ? `<div class="feature-grid">${items.map((r) => `<article class="section-card feature-card"><div class="section-header"><div class="round-icon">${icon("spark")}</div>${badge(r.endDate < today() ? "Expired" : !r.activated ? "Activate first" : !r.verified ? "Confirm terms" : "Active", r.endDate < today() ? "neutral" : !r.activated || !r.verified ? "amber" : "green")}</div><h2>${esc(r.title)}</h2><p>${esc(cardName(r.cardId))} · ${esc(ownerName(cardFor(r.cardId)?.ownerId))}</p><div class="big-number">${r.rate}%<span> total reward rate</span></div><p>${r.category === "all" ? "All categories" : CATEGORIES[r.category]}</p>${r.limit !== null ? `<div class="progress"><div style="width:${pct(r.spent, r.limit)}%"></div></div><div class="progress-caption"><span>${money(Math.max(0, r.limit - r.spent))} spend remaining</span><span>${money(r.limit)} cap</span></div>` : '<p class="muted">No spending cap entered</p>'}<p class="small muted">Ends ${fmtDate(r.endDate)} · ${r.channels.map((c) => CHANNELS[c]).join(", ")}</p><button class="btn secondary full" data-action="edit-rule" data-id="${r.id}">Manage category</button></article>`).join("")}</div>` : empty("Put your rotating categories to work", "Track an activated category, its total rate, expiration and remaining spending cap.", "add-rule", "Add a category")}`;
}
function benefitCard(b) {
  const credits = b.credits || [],
    baseline = round(b.used - credits.reduce((n, c) => n + c.amount, 0));
  return `<article class="section-card feature-card benefit-record"><div class="section-header"><div><span class="eyebrow">${esc(ownerName(cardFor(b.cardId)?.ownerId))} · ${esc(cardName(b.cardId))}</span><h2>${esc(b.title)}</h2></div>${badge(b.used >= b.amount ? "Used" : b.endDate < today() ? "Period ended" : "Available", b.used >= b.amount ? "green" : b.endDate < today() ? "neutral" : "blue")}</div><div class="benefit-values"><div><span>Allowance</span><strong>${money(b.amount)}</strong></div><div><span>Used</span><strong>${money(b.used)}</strong></div><div><span>Remaining</span><strong>${money(b.amount - b.used)}</strong></div></div><div class="progress"><div style="width:${pct(b.used, b.amount)}%"></div></div><p class="small muted">${esc(b.period)} · ends ${fmtDate(b.endDate)}${b.cadence === "monthly" ? ` · ${b.renew ? "Repeats monthly" : "Repeating stopped"}` : ""}</p><div class="button-row"><button class="btn secondary" data-action="edit-benefit" data-id="${b.id}">Edit</button><button class="btn primary" data-action="use-benefit" data-id="${b.id}" ${b.used >= b.amount ? "disabled" : ""}>Record credit</button></div>${credits.length || baseline ? `<details class="credit-history"><summary>Credit history (${credits.length}${baseline ? " + opening balance" : ""})</summary>${baseline ? `<p class="small muted">Previously recorded: ${money(baseline)}</p>` : ""}${credits.map((c) => `<div class="credit-row"><div><strong>${money(c.amount)}</strong><span>${fmtDate(c.date)}${c.note ? ` · ${esc(c.note)}` : ""}</span></div><button class="text-button" data-action="undo-benefit-credit" data-id="${b.id}" data-credit="${c.id}">Undo</button></div>`).join("")}</details>` : ""}</article>`;
}
function benefitsView() {
  const totals = monthlyTotals(state, benefitMonth, ownerFilter),
    other = state.benefits.filter((b) => belongs(b) && b.cadence !== "monthly");
  return `${heading("LESS TO REMEMBER", "Benefits", "Track allowances, posted credits and recurring bills.", `<div class="button-row"><button class="btn secondary" data-action="add-benefit">${icon("plus")} Add manually</button><button class="btn primary" data-action="scan-benefit">${icon("upload")} Add screenshot</button></div>`)}<div class="tabs" role="tablist" aria-label="Tracking type">${[
    ["monthly", "Monthly benefits"],
    ["other", "Other benefits"],
    ["subscriptions", "Subscriptions"],
  ]
    .map(
      ([id, label]) =>
        `<button role="tab" aria-selected="${benefitTab === id}" class="${benefitTab === id ? "selected" : ""}" data-action="benefit-tab" data-id="${id}">${label}</button>`,
    )
    .join(
      "",
    )}</div>${benefitTab === "subscriptions" ? subscriptionsView() : benefitTab === "other" ? `<p class="muted">Annual, one-time and existing custom periods stay here.</p>${other.length ? `<div class="feature-grid">${other.map(benefitCard).join("")}</div>` : empty("No other benefits yet", "Add a benefit and choose “One-time / custom period”.", "add-benefit", "Add a benefit")}` : `<div class="month-toolbar"><button class="btn secondary" data-action="previous-month" aria-label="Previous month">Previous</button><label><span class="sr-only">Benefit month</span><input type="month" id="benefit-month" value="${benefitMonth}" max="${today().slice(0, 7)}" min="1900-01" aria-label="Benefit month"></label><button class="btn secondary" data-action="next-month" ${benefitMonth >= today().slice(0, 7) ? "disabled" : ""} aria-label="Next month">Next</button><button class="text-button" data-action="current-month">This month</button></div><div class="stats-grid three"><div class="stat-card"><span class="stat-label">${esc(monthLabel(benefitMonth))} allowance</span><strong>${money(totals.allowance)}</strong></div><div class="stat-card"><span class="stat-label">Credits received</span><strong>${money(totals.used)}</strong></div><div class="stat-card"><span class="stat-label">${benefitMonth < today().slice(0, 7) ? "Unrecorded allowance" : "Still available"}</span><strong>${money(totals.remaining)}</strong></div></div>${totals.items.length ? `<div class="feature-grid">${totals.items.map(benefitCard).join("")}</div>` : empty("Nothing tracked for this month yet", "Add a monthly benefit once. New months start with a fresh allowance; past months keep their history.", "scan-benefit", "Add a screenshot")}<div class="bottom-note">${icon("info")} Monthly allowances refresh when you open the app. Unused amounts do not roll over. Record only credits actually received.</div>`}`;
}
function subscriptionsView() {
  const items = (state.subscriptions || [])
    .filter(belongs)
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  return `<div class="section-heading-inline"><p>Keep the billing date and card together. Nothing is charged automatically.</p><button class="btn primary" data-action="add-subscription">${icon("plus")} Add subscription</button></div>${
    items.length
      ? `<div class="feature-grid">${items
          .map(
            (s) =>
              `<article class="section-card feature-card"><div class="section-header"><h2>${esc(s.name)}</h2>${badge(!s.active ? "Paused" : s.nextDate < today() ? "Check payment" : daysLeft(s.nextDate) <= 7 ? "Due soon" : "Scheduled", s.active && daysLeft(s.nextDate) <= 7 ? "amber" : "neutral")}</div><p>${esc(cardName(s.cardId))} · ${esc(ownerName(cardFor(s.cardId)?.ownerId))}</p><div class="big-number">${money(s.amount)}<span> / ${{ monthly: "month", semiannual: "6 months", annual: "year" }[s.frequency]}</span></div><p>Next charge: <strong>${fmtDate(s.nextDate)}</strong></p><div class="button-row"><button class="btn secondary" data-action="edit-subscription" data-id="${s.id}">Edit</button><button class="btn primary" data-action="pay-subscription" data-id="${s.id}" ${!s.active ? "disabled" : ""}>Record payment</button></div>${
                s.payments.length
                  ? `<details class="credit-history"><summary>Payment history (${s.payments.length})</summary>${[
                      ...s.payments,
                    ]
                      .reverse()
                      .map(
                        (p) =>
                          `<p class="small">${fmtDate(p.date)} · ${money(p.amount)}</p>`,
                      )
                      .join(
                        "",
                      )}<button class="text-button" data-action="undo-subscription" data-id="${s.id}">Undo last payment</button></details>`
                  : ""
              }</article>`,
          )
          .join("")}</div>`
      : empty(
          "No subscriptions recorded",
          "Track YouTube, Netflix or any recurring bill. Choose monthly, every six months, or yearly.",
          "add-subscription",
          "Add a subscription",
        )
  }`;
}
function bonusesView() {
  const all = state.bonuses.filter(belongs),
    finished = (b) => !!(b.receivedDate || b.closedDate),
    items = all.filter((b) =>
      bonusTab === "finished" ? finished(b) : !finished(b),
    );
  return `${heading("FROM OPENING DAY TO REWARD", "Welcome offers", "Opening dates, qualifying spend and reward status.", `<div class="button-row"><button class="btn secondary" data-action="add-card">Add a new card</button><button class="btn primary" data-action="add-bonus">${icon("plus")} Track a welcome offer</button></div>`)}<div class="tabs" role="tablist" aria-label="Welcome offer status">${[
    ["active", "In progress"],
    ["finished", "Finished"],
  ]
    .map(
      ([id, label]) =>
        `<button role="tab" aria-selected="${bonusTab === id}" class="${bonusTab === id ? "selected" : ""}" data-action="bonus-tab" data-id="${id}">${label} <span>${all.filter((b) => (id === "finished" ? finished(b) : !finished(b))).length}</span></button>`,
    )
    .join("")}</div>${
    items.length
      ? `<div class="feature-grid">${items
          .map((b) => {
            const remaining = Math.max(0, b.target - b.spent),
              days = daysLeft(b.deadline),
              stage = welcomeOfferStage(b);
            return `<article class="section-card feature-card bonus-card"><div class="section-header"><div class="round-icon">${icon("gift")}</div>${badge(stage === "received" ? "Reward received" : stage === "closed" ? "Closed" : stage === "awaiting" ? "Awaiting reward" : stage === "overdue" ? "Deadline passed" : `${days} days left`, stage === "received" ? "green" : stage === "closed" ? "neutral" : stage === "awaiting" ? "blue" : days <= 14 ? "amber" : "neutral")}</div><div class="eyebrow">${esc(ownerName(cardFor(b.cardId)?.ownerId))} · ${esc(cardName(b.cardId))}</div><h2>${esc(b.reward)}</h2><p>${b.openedDate ? `Opened ${fmtDate(b.openedDate)} · ` : ""}${money(b.target)} qualifying spend by ${fmtDate(b.deadline)}</p><div class="bonus-progress-value"><strong>${money(b.spent)}</strong><span> / ${money(b.target)}</span></div><div class="progress"><div style="width:${pct(b.spent, b.target)}%"></div></div><div class="progress-caption"><strong>${money(remaining)} to go</strong><span>${Math.floor(pct(b.spent, b.target))}% complete</span></div><div class="bonus-guidance">${stage === "received" ? `Reward received on ${fmtDate(b.receivedDate)}.` : stage === "closed" ? `${b.closureReason === "expired" ? "Ended without a reward" : "Tracking stopped"} on ${fmtDate(b.closedDate)}. History preserved.` : stage === "awaiting" ? "Spend target met. Confirm qualification and reward posting with your issuer." : stage === "overdue" ? "Deadline passed. Record the final outcome, or correct the dates." : `About ${money(remaining / Math.max(1, Math.ceil((days + 1) / 7)))} per week. Count only purchases you already planned.`}</div><div class="button-row"><button class="btn secondary" data-action="edit-bonus" data-id="${b.id}">Edit offer</button>${finished(b) ? '<button class="btn primary" data-action="add-bonus">Start next offer</button>' : `<button class="btn primary" data-action="${stage === "awaiting" ? "receive-bonus" : "add-spend"}" data-id="${b.id}">${stage === "awaiting" ? "Mark reward received" : "Update spend"}</button>`}</div>${!finished(b) ? `<button class="text-button" data-action="close-bonus" data-id="${b.id}">Close this offer</button>` : b.closedDate ? `<button class="text-button" data-action="reopen-bonus" data-id="${b.id}">Reopen tracking</button>` : ""}</article>`;
          })
          .join("")}</div>`
      : empty(
          bonusTab === "finished"
            ? "Your finished offers will stay here"
            : "Start with your actual welcome offer",
          bonusTab === "finished"
            ? "Received and closed offers keep their original dates, spend and outcome."
            : "Add the new card to your wallet, then enter its opening date, required spend, reward and exact deadline.",
          "add-bonus",
          "Track a welcome offer",
        )
  }`;
}
function assistantView() {
  const a = assistantAnswer,
    results =
      a?.amount > 0
        ? recommend(state, { ...a, date: today(), ownerId: ownerFilter })
        : [],
    top = results[0];
  return `${heading("YOUR WALLET, IN PLAIN ENGLISH", "Voice & text", "Describe a purchase to compare your saved cards.")}<section class="section-card assistant-panel"><form id="assistant-form"><label for="assistant-request">Your purchase</label><textarea id="assistant-request" name="request" rows="3" maxlength="1000" required placeholder="I’m booking a $500 flight with United.">${esc(assistantText)}</textarea><div class="button-row"><button type="button" class="btn secondary" data-action="voice-input">${icon("activity")} Speak</button><button class="btn primary">Compare my cards</button></div><p id="voice-status" class="small muted" role="status"></p></form><div class="quick-prompts">${["Spend $100 at Walmart", "A $500 United flight", "Spend $100 at Starbucks"].map((t) => `<button class="prompt-chip" data-action="assistant-example" data-text="${esc(t)}">${t}</button>`).join("")}</div></section>${a ? merchantContextView({ ...a, date: today(), ownerId: ownerFilter }) : ""}${a ? (!a.amount ? `<div class="notice">${icon("info")} Include the amount, such as “a $500 flight”, so the comparison is meaningful.</div>` : !top ? empty("Add your cards first", "Confirm the reward rates in your wallet, then compare a purchase.", "add-card", "Add a card") : `<section class="section-card assistant-answer"><div class="eyebrow">BASED ON YOUR SAVED WALLET</div><h2>For ${esc(a.merchant || "this purchase")}, consider ${esc(top.card.name)}.</h2><p>${esc(ownerName(top.card.ownerId))}’s card has the highest recorded estimate: <strong>${money(top.total)}</strong> on ${money(a.amount)}. That includes ${money(top.baseReward)} in card rewards${top.offer ? ` and ${money(top.offerReward)} from an eligible saved offer` : ""}.</p>${top.bonus ? `<p>It can also move you toward ${esc(top.bonus.reward)} if this purchase qualifies.</p>` : ""}${a.needsMerchant ? '<p class="small muted">Name the airline or merchant to check merchant-specific offers. The broad category alone may miss a better match.</p>' : ""}<p class="small muted">Assumed category: ${CATEGORIES[a.category]}. Method: ${CHANNELS[a.channel]}. Airline-specific and portal rates must be saved in your wallet; this is not live fare or benefit research.</p><div class="button-row"><button class="btn primary" data-action="assistant-details">Review all cards & assumptions</button><button class="btn secondary" data-action="speak-answer">Read answer aloud</button></div></section>`) : ""}<div class="bottom-note">${icon("shield")} Free wallet-based recommendations, not ChatGPT or a multi-model answer. Your browser may process voice online; your wallet is not sent to a model.</div>`;
}
function activityView() {
  const items = state.transactions.filter(belongs),
    total = items.reduce((s, t) => s + t.amount, 0),
    expected = items.reduce((s, t) => s + t.estimatedReward, 0),
    confirmed = items.reduce((s, t) => s + (t.confirmedReward ?? 0), 0);
  return `${heading("THE LITTLE WINS ADD UP", "Activity", "Purchases and rewards you have recorded.")}<div class="stats-grid three"><div class="stat-card"><span class="stat-label">Logged spending</span><strong>${money(total)}</strong></div><div class="stat-card"><span class="stat-label">Estimated rewards</span><strong>${money(expected)}</strong></div><div class="stat-card"><span class="stat-label">Confirmed rewards</span><strong>${money(confirmed)}</strong></div></div>${items.length ? `<div class="section-card table-wrap"><table><thead><tr><th>Purchase</th><th>Card</th><th>Spent</th><th>Estimated</th><th>Confirmed</th><th>Actions</th></tr></thead><tbody>${items.map((t) => `<tr><td><strong>${esc(t.merchant)}</strong><span>${fmtDate(t.date)} · ${CHANNELS[t.channel]}</span></td><td>${esc(cardName(t.cardId))}<span>${esc(ownerName(cardFor(t.cardId)?.ownerId))}</span></td><td>${money(t.amount)}</td><td>${money(t.estimatedReward)}</td><td>${t.confirmedReward === null ? badge("Pending", "amber") : money(t.confirmedReward)}</td><td><div class="table-actions"><button class="text-button" data-action="confirm-reward" data-id="${t.id}">${t.confirmedReward === null ? "Confirm" : "Edit"}</button>${t.confirmedReward !== null ? `<button class="text-button" data-action="learn-purchase" data-id="${t.id}">Remember terms</button>` : ""}<button class="text-button muted" data-action="undo-purchase" data-id="${t.id}">Undo</button></div></td></tr>`).join("")}</tbody></table></div>` : empty("No purchases recorded", "Compare a purchase, then choose “Log purchase” to start your history.")}<div class="bottom-note">${icon("info")} Undoing a purchase also reverses its linked welcome-bonus progress, category spend and offer usage.</div>`;
}
function settingsView() {
  return `${heading("A PLACE FOR THE PRACTICAL THINGS", "Data & settings", "Cardholders, backups and local storage.")}<div class="settings-grid"><section class="section-card settings-card"><div class="round-icon">${icon("users")}</div><h2>Your cardholders</h2><p>Profiles organize cards on this device. They do not create shared accounts or sync between devices.</p><form id="owners-form">${state.owners.map((o) => `<label>Cardholder name<input name="owner-${esc(o.id)}" value="${esc(o.name)}" required maxlength="80"></label>`).join("")}<div class="button-row"><button class="btn primary">Save names</button><button type="button" class="btn secondary" data-action="add-owner">${icon("plus")} Add cardholder</button></div></form></section><section class="section-card settings-card"><div class="round-icon">${icon("download")}</div><h2>Backups</h2><p>Your wallet lives in this browser’s local storage. Clearing browser data removes it. Export a JSON backup to restore it here or transfer it to another device.</p><div class="button-row"><button class="btn primary" data-action="export">${icon("download")} Export backup</button><button class="btn secondary" data-action="import">${icon("upload")} Import backup</button></div>${conflict ? '<button class="btn secondary" data-action="raw-backup">Download saved data for recovery</button>' : ""}<div class="notice compact">${icon("shield")} Backups contain your financial tracking data. Keep them somewhere private.</div></section><section class="section-card settings-card"><div class="round-icon">${icon("spark")}</div><h2>Reset wallet</h2><p>You are using ${state.mode === "demo" ? "the fictional demo wallet" : "your personal wallet"}. You can start a fresh wallet or explore sample data. Replacing your wallet requires confirmation.</p><div class="button-row"><button class="btn secondary" data-action="start-wallet">Start an empty wallet</button><button class="btn secondary" data-action="reset-demo">Load demo wallet</button></div><button class="text-button danger" data-action="clear-data">Delete wallet data</button></section><section class="section-card settings-card"><div class="round-icon">${icon("info")}</div><h2>Sources & privacy</h2><p>No bank login. No analytics. No automatic transactions. Cardwise compares the terms you enter and calculates estimates in your browser.</p><p>Starter standard reward rates were reviewed on December 1, 2026. Issuer terms can change. Confirm your specific card before enabling its rates.</p><div class="source-list">${Object.entries(
    SOURCES,
  )
    .map(
      ([k, u]) =>
        `<a class="text-link" href="${u}" target="_blank" rel="noopener noreferrer">${{ cff: "Chase Freedom Flex", csp: "Chase Sapphire Preferred", citi: "Citi Double Cash" }[k]} ${icon("external")}</a>`,
    )
    .join(
      "",
    )}</div><a class="text-link" href="https://github.com/Jameslovecs/cardwise" target="_blank" rel="noopener noreferrer">Open source on GitHub ${icon("external")}</a></section></div>`;
}

function modal(title, body, context = null) {
  lastFocus = document.activeElement;
  dialogContext = context;
  $("#modal").innerHTML =
    `<div class="modal-header"><h2 id="modal-title">${esc(title)}</h2><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button></div><div class="modal-body">${body}</div>`;
  if (!$("#modal").open) $("#modal").showModal();
}
function closeModal() {
  scanController?.abort();
  scanController = null;
  $("#modal").close();
  dialogContext = null;
  lastFocus?.focus?.();
}
const field = (label, name, value = "", type = "text", attrs = "") =>
  `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`;
const numField = (label, name, value = "", attrs = "") =>
  field(
    label,
    name,
    value,
    "number",
    `${attrs.includes("min=") ? "" : 'min="0"'} ${attrs.includes("max=") ? "" : 'max="1000000000"'} step="0.01" ${attrs}`,
  );
const check = (label, name, checked = false) =>
  `<label class="checkbox"><input type="checkbox" name="${name}" ${checked ? "checked" : ""}><span>${label}</span></label>`;
const select = (label, name, items, value) =>
  `<label>${label}<select name="${name}">${items.map(([k, v]) => `<option value="${esc(k)}" ${k === value ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
const textArea = (label, name, value = "") =>
  `<label>${label}<textarea name="${name}" maxlength="5000" rows="3">${esc(value)}</textarea></label>`;
const cardSelect = (id) =>
  select(
    "Card",
    "cardId",
    state.cards.map((c) => [c.id, `${ownerName(c.ownerId)} · ${c.name}`]),
    id,
  );
const channelChecks = (values) =>
  `<fieldset><legend>Eligible payment methods</legend><div class="check-row">${Object.entries(
    CHANNELS,
  )
    .map(([k, v]) => check(v, `channel-${k}`, values.includes(k)))
    .join(
      "",
    )}</div><p class="field-help">Select only methods explicitly allowed by the terms.</p></fieldset>`;
const formFooter = (label, id, type) =>
  `<div id="form-error" role="alert" class="form-error"></div><div class="modal-footer">${id ? `<button type="button" class="text-button danger" data-action="delete-record" data-id="${id}" data-kind="${type}">Delete ${type}</button>` : "<span></span>"}<div class="button-row"><button type="button" class="btn secondary" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">${label}</button></div></div>`;
const commonNotes = (x) =>
  textArea("Notes & exclusions", "notes", x.notes || "");
function editCard(id, presetId) {
  const existing = state.cards.find((c) => c.id === id),
    p = PRESETS.find((p) => p.id === presetId) || PRESETS[0],
    c = existing || {
      ...p,
      ownerId: ownerFilter || state.owners[0].id,
      renewalDate: "",
      rateConfirmed: false,
    };
  modal(
    existing ? "Manage card" : "Add a card",
    `<form id="card-form">${
      !existing
        ? select(
            "Start with a template",
            "preset",
            PRESETS.map((p) => [p.id, p.name]),
            p.id,
          )
        : ""
    }<div class="form-grid">${field("Card name", "name", c.name === "Custom card" ? "" : c.name, "text", 'required maxlength="120" placeholder="e.g. Amex Platinum"')}${field("Issuer", "issuer", c.issuer, "text", 'maxlength="80" placeholder="e.g. American Express"')}${select(
      "Cardholder",
      "ownerId",
      state.owners.map((o) => [o.id, o.name]),
      c.ownerId,
    )}${select(
      "Card color",
      "color",
      [
        ["navy", "Midnight"],
        ["blue", "Ocean"],
        ["mint", "Sage"],
        ["orange", "Copper"],
        ["plum", "Plum"],
        ["silver", "Silver"],
      ],
      c.color,
    )}${numField("Annual fee ($, optional)", "annualFee", c.annualFee ?? "")}${field("Next renewal (optional)", "renewalDate", c.renewalDate, "date")}${field("Card anniversary (MM-DD, optional)", "anniversary", c.anniversary || "", "text", 'placeholder="04-16" pattern="[0-9]{2}-[0-9]{2}"')}</div><h3 class="form-section-title">Reward assumptions</h3><p class="field-help">Enter cash-equivalent percentages, not point multipliers. Example: 3 points per dollar × 1 cent per point = 3%. Leave a category blank to use the base rate. Only standard direct/online purchases use these category rates; reloads use the base rate.</p><div class="form-grid">${numField("Base reward rate (%)", "baseRate", c.baseRate, 'required max="100"')}${Object.entries(
      CATEGORIES,
    )
      .filter(([k]) => k !== "other")
      .map(([k, v]) =>
        numField(`${v} (%)`, `rate-${k}`, c.rates[k] ?? "", 'max="100"'),
      )
      .join(
        "",
      )}</div>${check("I reviewed these rates and their cash-equivalent valuation. Use them in recommendations.", "rateConfirmed", c.rateConfirmed)}${field("Source URL (optional)", "source", c.source, "url", 'maxlength="2000" placeholder="https://…"')}${sourceLink(c.source)}${commonNotes(c)}${formFooter("Save card", id, "card")}</form>`,
    { type: "card", id },
  );
}
function requireCard() {
  if (!state.cards.length) {
    modal(
      "Add a card first",
      `<p>Every offer, benefit and bonus belongs to a specific cardholder’s card.</p><button class="btn primary" data-action="add-card">${icon("plus")} Add a card</button>`,
    );
    return false;
  }
  return true;
}
function editOffer(id, draft = null) {
  if (!requireCard()) return;
  const o = state.offers.find((o) => o.id === id) || {
    cardId: visibleCards()[0]?.id || state.cards[0].id,
    merchant: "",
    title: "",
    kind: "percent",
    value: "",
    minSpend: 0,
    cap: null,
    startDate: "",
    endDate: dateAfter(30),
    channels: ["direct"],
    activated: false,
    verified: false,
    status: "available",
    notes: "",
    source: "",
    ...draft,
  };
  modal(
    id ? "Offer details" : "Add a merchant offer",
    `<form id="offer-form">${draft ? `<div class="notice">Review the scan before saving. ${draft.cardId ? "Confirm the matched cardholder." : "Choose the cardholder’s card."} Unclear fields stay blank; choose eligible payment methods from the actual terms.</div>` : ""}<div class="notice compact">${icon("info")} Adding an offer here does not enroll it with your bank. This tracker treats each offer as single-use and a single qualifying purchase.</div>${cardSelect(o.cardId)}<div class="form-grid">${field("Merchant (exact name)", "merchant", o.merchant, "text", 'required maxlength="120" placeholder="e.g. Starbucks"')}${field("Offer title", "title", o.title, "text", 'required maxlength="200" placeholder="e.g. Spend $100, get $15 back"')}${select(
      "Reward type",
      "kind",
      [
        ["percent", "Percentage back"],
        ["fixed", "Fixed dollar credit"],
      ],
      o.kind,
    )}${numField("Reward value (% or $)", "value", o.value, "required")}${numField("Minimum spend ($)", "minSpend", o.minSpend, "required")}${numField("Maximum credit ($, optional)", "cap", o.cap ?? "")}${field("Starts (optional)", "startDate", o.startDate, "date")}${field("Expires", "endDate", o.endDate, "date", "required")}</div>${channelChecks(o.channels)}${check("Activated in my issuer account", "activated", o.activated)}${check("I checked the dates, spending threshold and eligible payment methods.", "verified", o.verified)}${select(
      "Usage status",
      "status",
      [
        ["available", "Not used"],
        ["pending", "Used · credit pending"],
        ["redeemed", "Credit received"],
      ],
      o.status,
    )}${field("Source URL (optional)", "source", o.source, "url", 'maxlength="2000"')}${sourceLink(o.source)}${commonNotes(o)}${o.scanText ? `<details class="scan-context"><summary>Original extracted text${o.capturedAt ? ` · ${fmtDate(o.capturedAt)}` : ""}</summary><pre>${esc(o.scanText)}</pre></details>` : ""}${draft ? check("I reviewed the extracted cardholder, amounts, dates and restrictions.", "confirmScreenshot", false) : ""}${formFooter("Save offer", id, "offer")}</form>`,
    {
      type: "offer",
      id,
      screenshot: !!draft,
      scanText: o.scanText || "",
      capturedAt: o.capturedAt || (draft ? today() : ""),
    },
  );
  if (draft && !draft.cardId) {
    const sel = $("#offer-form select[name=cardId]");
    sel.insertAdjacentHTML(
      "afterbegin",
      '<option value="" selected>Select the cardholder’s card</option>',
    );
    sel.required = true;
  }
}
function editRule(id) {
  if (!requireCard()) return;
  const r = state.rules.find((x) => x.id === id) || {
    cardId: visibleCards()[0]?.id || state.cards[0].id,
    title: "",
    category: "dining",
    rate: 5,
    limit: 1500,
    spent: 0,
    startDate: "",
    endDate: dateAfter(30),
    channels: ["direct", "online"],
    activated: false,
    verified: false,
    notes: "",
  };
  modal(
    id ? "Manage category reward" : "Add a category reward",
    `<form id="rule-form"><p class="field-help">Enter the TOTAL rate, including base rewards, and the spend already used against the issuer’s cap. If a cap is shared across categories, keep the used-spend values synchronized manually.</p>${cardSelect(r.cardId)}${field("Category reward name", "title", r.title, "text", 'required maxlength="200" placeholder="e.g. Q4 dining"')}<div class="form-grid">${select("Eligible category", "category", [...Object.entries(CATEGORIES), ["all", "All categories"]], r.category)}${numField("Total cash-equivalent rate (%)", "rate", r.rate, 'required max="100"')}${numField("Spending cap ($, blank = unlimited)", "limit", r.limit ?? "")}${numField("Qualifying spend used ($)", "spent", r.spent, "required")}${field("Starts (optional)", "startDate", r.startDate, "date")}${field("Ends", "endDate", r.endDate, "date", "required")}</div>${channelChecks(r.channels)}${check("Activated with my issuer", "activated", r.activated)}${check("I confirmed the total rate, cap and eligible payment methods.", "verified", r.verified)}${commonNotes(r)}${formFooter("Save category", id, "rule")}</form>`,
    { type: "rule", id },
  );
}
function editBonus(id) {
  if (!requireCard()) return;
  const b = state.bonuses.find((x) => x.id === id) || {
    cardId: visibleCards()[0]?.id || state.cards[0].id,
    target: "",
    spent: 0,
    reward: "",
    deadline: "",
    notes: "",
  };
  modal(
    id ? "Manage welcome bonus" : "Track a welcome bonus",
    `<form id="bonus-form">${cardSelect(b.cardId)}${field("Reward you were offered", "reward", b.reward, "text", 'required maxlength="200" placeholder="e.g. 60,000 points or $200"')}<div class="form-grid">${numField("Qualifying spend required ($)", "target", b.target, 'required min="0.01"')}${numField("Qualifying spend so far ($)", "spent", b.spent, "required")}${field("Spending deadline", "deadline", b.deadline, "date", "required")}${field("Account opened", "openedDate", b.openedDate || "", "date", (id ? "" : "required ") + 'max="' + today() + '"')}${field("Reward received (optional)", "receivedDate", b.receivedDate || "", "date", 'max="' + today() + '"')}</div><p class="field-help">Use the exact deadline and offer from your account. Log eligible purchases to update progress, or update the total manually. One unfinished bonus per card is supported.</p>${commonNotes(b)}${formFooter("Save bonus", id, "bonus")}</form>`,
    { type: "bonus", id },
  );
}
function editBenefit(id, draft = null) {
  if (!requireCard()) return;
  const b = state.benefits.find((x) => x.id === id) || {
    cardId: draft?.cardId || visibleCards()[0]?.id || state.cards[0].id,
    title: "",
    amount: "",
    used: 0,
    cadence: benefitTab === "other" ? "once" : "monthly",
    month: benefitMonth,
    ...monthBounds(benefitMonth),
    period: monthLabel(benefitMonth),
    notes: "",
    source: "",
    ...draft,
  };
  const monthly = b.cadence === "monthly";
  modal(
    id ? "Manage benefit" : "Save a benefit",
    `<form id="benefit-form">${draft ? `<div class="notice compact">${icon("info")} Review the extracted text. ${draft.cardId ? "A matching card was found; confirm the cardholder." : draft.candidates?.length > 1 ? "Both cardholders may have this card. Choose the correct owner." : "No unique card match. Choose the card below."} Nothing is saved until you confirm.</div>` : ""}${cardSelect(b.cardId)}${field("Benefit name", "title", b.title, "text", 'required maxlength="200" placeholder="e.g. Monthly dining credit"')}<div class="form-grid">${numField("Allowance ($)", "amount", b.amount, 'required min="0.01"')}${numField("Already used ($)", "used", b.used, "required")}${select(
      "Frequency",
      "cadence",
      [
        ["monthly", "Every calendar month"],
        ["once", "One-time / custom period"],
      ],
      monthly ? "monthly" : "once",
    )}${`<div id="benefit-month-field" ${monthly ? "" : "hidden"}>${field("Benefit month", "month", b.month || benefitMonth, "month", (monthly ? "required" : "disabled") + ' max="' + today().slice(0, 7) + '"')}</div>`}</div><div id="custom-benefit-period" ${monthly ? "hidden" : ""}>${field("Period label", "period", b.period, "text", 'maxlength="80"')}${field("Period ends", "endDate", b.endDate, "date")}</div>${monthly && id ? `<p class="field-help">Editing this month does not change previous months. Future months copy the latest month’s allowance. ${b.renew ? "" : "Repeating is stopped; add a new benefit to restart."}</p>` : ""}<details><summary>Notes & source</summary>${field("Source URL (optional)", "source", b.source, "url", 'maxlength="2000"')}${commonNotes(b)}</details>${draft ? check("I checked the cardholder, amount, frequency and terms.", "confirmScreenshot", false) : ""}${formFooter("Save benefit", id, "benefit")}${id && monthly && b.renew ? `<button type="button" class="text-button danger" data-action="stop-renewal" data-id="${b.id}">Stop repeating after this month</button>` : ""}</form>`,
    { type: "benefit", id, screenshot: !!draft },
  );
  if (draft && !draft.cardId) {
    const sel = $('#benefit-form select[name="cardId"]');
    sel.insertAdjacentHTML(
      "afterbegin",
      '<option value="" selected>Select the cardholder’s card</option>',
    );
    sel.required = true;
  }
}
function editSubscription(id) {
  if (!requireCard()) return;
  const s = (state.subscriptions || []).find((x) => x.id === id) || {
    cardId: visibleCards()[0]?.id || state.cards[0].id,
    name: "",
    amount: "",
    frequency: "semiannual",
    nextDate: today(),
    active: true,
    notes: "",
  };
  modal(
    id ? "Edit subscription" : "Track a subscription",
    `<form id="subscription-form">${field("Service", "name", s.name, "text", 'required maxlength="120" placeholder="e.g. YouTube or Netflix"')}${cardSelect(s.cardId)}<div class="form-grid">${numField("Charge amount ($)", "amount", s.amount, "required")}${select(
      "Billing frequency",
      "frequency",
      [
        ["monthly", "Every month"],
        ["semiannual", "Every six months"],
        ["annual", "Every year"],
      ],
      s.frequency,
    )}${field("Next billing date", "nextDate", s.nextDate, "date", "required")}</div>${check("Subscription is active", "active", s.active)}${commonNotes(s)}<p class="field-help">Use the billing date on your actual subscription. Recording a payment moves this date forward by one billing period.</p>${formFooter("Save subscription", id, "subscription")}</form>`,
    { id },
  );
}
function openScanDraft(text, kind) {
  if (kind === "offer") editOffer(null, parseOfferText(text, state.cards));
  else editBenefit(null, parseBenefitText(text, state.cards));
}
function screenshotImport(kind = "benefit") {
  if (!requireCard()) return;
  modal(
    kind === "offer" ? "Scan a merchant offer" : "Add a benefit screenshot",
    `<div class="scan-intro"><div class="round-icon">${icon("upload")}</div><h3>Import from a screenshot</h3><p>${kind === "offer" ? "Choose an offer screenshot, such as United/UA. Include the card name, spending requirement, reward and expiry." : "Choose a clear screenshot of one benefit, with the card name visible if possible."}</p></div><label class="file-drop">Choose screenshot<input id="benefit-screenshot" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose ${kind} screenshot"></label><p id="scan-status" role="status" class="small muted">PNG, JPG or WebP · English text · up to 12 MB</p><p class="field-help">Use a screenshot from your phone’s Photos or Files. Text recognition runs on this device. The image is not uploaded or stored. After review, the extracted terms stay in your wallet for future comparisons.</p><details><summary>Paste text instead</summary><form id="screenshot-text-form">${textArea(kind === "offer" ? "Offer text" : "Benefit text", "text", "")}<button class="btn secondary">Review extracted details</button></form></details>`,
    { scanKind: kind },
  );
}
function logPurchase(id) {
  const p = { ...purchase, ownerId: ownerFilter },
    r = recommend(state, p).find((r) => r.card.id === id);
  if (!r) return;
  modal(
    "Log this purchase",
    `<form id="log-form"><div class="purchase-receipt"><span>${esc(p.merchant)}</span><strong>${money(p.amount)}</strong><p>${esc(r.card.name)} · ${esc(ownerName(r.card.ownerId))}</p></div><div class="receipt-line"><span>Estimated rewards</span><strong>${money(r.total)}</strong></div>${r.offer ? `<p class="field-help">${esc(r.offer.merchant)} offer will be marked “credit pending” and excluded from future recommendations.</p>` : ""}${r.rule ? `<p class="field-help">${money(r.ruleSpend)} will count against your ${esc(r.rule.title)} spending cap.</p>` : ""}${r.bonus ? check(`Count ${money(p.amount)} toward the welcome bonus. I confirm this is qualifying spend.`, "countBonus", false) : '<p class="field-help">No unfinished, unexpired welcome bonus on this card.</p>'}<div class="notice compact">${icon("info")} This records a purchase in your tracker. It does not charge your card or guarantee rewards.</div>${formFooter("Save purchase")}</form>`,
    { type: "log", cardId: id, purchase: p },
  );
}
function confirmAction(title, body, callback, label = "Confirm") {
  modal(
    title,
    `<p>${body}</p><div class="modal-footer"><span></span><div class="button-row"><button class="btn secondary" data-action="close-modal">Cancel</button><button class="btn primary" data-action="confirm-action">${label}</button></div></div>`,
    { callback },
  );
}
function download(filename, text, type = "application/json") {
  const blob = new Blob([text], { type }),
    url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function replaceWallet(next) {
  try {
    lastRaw = localStorage.getItem(STORAGE_KEY);
    conflict = false;
  } catch (e) {
    toast(
      "Browser storage is unavailable. Enable site storage before restoring a wallet.",
    );
    return;
  }
  ownerFilter = "";
  purchase = {
    merchant: next.mode === "demo" ? "Starbucks" : "",
    amount: 100,
    category: "dining",
    channel: "direct",
    date: today(),
    ownerId: "",
  };
  if (commit(next, "Wallet is ready.")) {
    closeModal();
    go("overview");
  }
}
function showHelp() {
  modal(
    "Using Cardwise",
    `<div class="help-content"><p>Cardwise helps you decide which of your existing cards to use. It’s free, runs in your browser, and needs no bank login.</p><ol><li><strong>Add your cards.</strong> Start an empty wallet and add cards for each cardholder. Confirm cash-equivalent reward rates.</li><li><strong>Record offers.</strong> Copy personalized offers from the issuer’s app, activate them there, then record their exact terms here.</li><li><strong>Compare before paying.</strong> Enter the merchant, amount, category, method and date. Review the breakdown, then pay outside Cardwise.</li><li><strong>Track results.</strong> Log your purchase, track welcome-bonus progress, and confirm rewards when they arrive.</li></ol><h3>What the estimate includes</h3><p>The best applicable card/category rate plus one eligible merchant offer. A capped category falls back to your standard rate when the cap is reached. No automatic offer stacking, welcome-bonus cash valuation or benefit reimbursement is assumed.</p><h3>Limitations</h3><p>Merchant names match exactly, ignoring punctuation and spacing. Issuer classification and exclusions still apply. Offers are single-use, single-purchase records; split purchases, cumulative thresholds and shared category caps need manual handling. Refunds can be handled by undoing and re-logging the net eligible purchase.</p><h3>Private on this device</h3><p>There is no cloud sync or bank sync. Each browser has its own wallet. Export a backup before clearing browser data or switching devices. Reminders appear inside the app; no email or push notifications are sent.</p><p>Rewards are estimates, not financial advice. Only log purchases you planned to make. Interest and fees may exceed the value of rewards.</p></div>`,
  );
}
function showReminders() {
  const items = dueItems();
  modal(
    "Upcoming deadlines",
    `<p class="muted">In-app reminders for the selected cardholder. No email or push notifications.</p>${items.length ? items.map((x) => `<button class="deadline-row" data-action="edit-${x.type}" data-id="${x.id}"><div class="deadline-icon">${icon("clock")}</div><div><strong>${esc(x.title)}</strong><span>${esc(x.detail)}</span></div><div class="deadline-date"><strong>${daysLeft(x.date)} days</strong><span>${fmtDate(x.date)}</span></div></button>`).join("") : empty("No deadlines yet", "Add an offer, benefit, renewal date or welcome bonus.")}`,
  );
}

window.addEventListener("hashchange", () => {
  voiceRecognition?.stop();
  window.speechSynthesis?.cancel();
  route = location.hash.slice(1) || "overview";
  render();
  window.scrollTo({ top: 0 });
  $("#main").focus({ preventScroll: true });
});
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY && e.newValue !== lastRaw) {
    conflict = true;
    storageWarning =
      "Your wallet changed in another tab. Reload to use the latest data; unsaved edits will not overwrite it.";
    render();
  }
});
document.addEventListener("input", (e) => {
  if (!e.target.matches('#offer-filter input[name="search"]')) return;
  offerSearch = e.target.value;
  const options = {
    date: today(),
    ownerId: ownerFilter,
    query: offerSearch,
    cardId: offerCard,
    status: offerStatus,
    sort: offerSort,
  };
  $("#offer-results").innerHTML = offerResultsView(
    selectOffers(state, options),
  );
  document
    .querySelectorAll('[data-action="offer-status"]')
    .forEach((button) => {
      button.querySelector("span").textContent = selectOffers(state, {
        ...options,
        status: button.dataset.id,
      }).length;
    });
});

document.addEventListener("change", async (e) => {
  if (e.target.id === "benefit-month") {
    const value = e.target.value;
    if (value && value <= today().slice(0, 7)) {
      benefitMonth = value;
      render();
    }
    return;
  }
  if (e.target.name === "cadence" && $("#benefit-form")) {
    const monthly = e.target.value === "monthly";
    $("#custom-benefit-period").hidden = monthly;
    $("#benefit-month-field").hidden = !monthly;
    const monthInput = $('#benefit-form input[name="month"]');
    monthInput.disabled = !monthly;
    monthInput.required = monthly;
  }
  if (e.target.id === "benefit-screenshot") {
    const kind = dialogContext?.scanKind || "benefit";
    const file = e.target.files[0];
    if (!file) return;
    scanController?.abort();
    const controller = new AbortController();
    scanController = controller;
    e.target.disabled = true;
    $("#scan-status").textContent = "Reading on this device…";
    try {
      const text = await readScreenshot(
        file,
        (message) => {
          if (!controller.signal.aborted && $("#scan-status"))
            $("#scan-status").textContent = message;
        },
        controller.signal,
      );
      if (!controller.signal.aborted) {
        if (!text.trim())
          throw new Error(
            "No readable text. Try a clearer screenshot or paste the text.",
          );
        scanController = null;
        openScanDraft(text, kind);
      }
    } catch (error) {
      if (!controller.signal.aborted && $("#scan-status")) {
        $("#scan-status").textContent = error.message;
        $("#benefit-screenshot").disabled = false;
      }
    }
    return;
  }

  if (
    e.target.closest("#offer-filter") &&
    ["card", "sort"].includes(e.target.name)
  ) {
    const form = $("#offer-filter");
    offerSearch = form.elements.search.value;
    offerCard = form.elements.card.value;
    offerSort = form.elements.sort.value;
    render();
    return;
  }

  if (e.target.name === "kind" && $("#knowledge-form")) {
    const rate = e.target.value === "rate";
    $("#knowledge-rate").hidden = !rate;
    const input = $("#knowledge-form input[name=rate]");
    input.disabled = !rate;
    input.required = rate;
  }
  if (e.target.id === "owner-filter") {
    ownerFilter = e.target.value;
    offerCard = "";
    render();
  }
  if (e.target.name === "preset" && $("#card-form"))
    editCard(null, e.target.value);
  if (e.target.id === "merchant-input") {
    const m = e.target.value.trim().toLowerCase(),
      f = $("#purchase-form");
    const map = {
      starbucks: "dining",
      nike: "shopping",
      amazon: "shopping",
      marriott: "travel",
      costco: "other",
      walmart: "other",
      target: "other",
      "walmart.com": "other",
      "walmart+ membership": "other",
    };
    if (map[m]) f.elements.category.value = map[m];
    if (/^(walmart|target|costco)\.com$/.test(m))
      f.elements.channel.value = "online";
  }
});
$("#modal").addEventListener("click", (e) => {
  if (e.target === $("#modal")) {
    const r = $("#modal").getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closeModal();
  }
});
$("#modal").addEventListener("cancel", () => {
  scanController?.abort();
  scanController = null;
  dialogContext = null;
});
document.addEventListener("click", async (e) => {
  if (e.target.closest(".skip-link")) {
    e.preventDefault();
    $("#main").focus();
    return;
  }
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action,
    id = button.dataset.id;
  if (action !== "view-benefits") e.preventDefault();
  if (action === "close-modal") return closeModal();
  if (action === "confirm-action") {
    const fn = dialogContext?.callback;
    closeModal();
    return fn?.();
  }
  if (action === "navigation") {
    modal(
      "More",
      `<div class="mobile-menu">${[
        ["wallet", "Cards"],
        ["bonuses", "Welcome offers"],
        ["activity", "Activity"],
        ["assistant", "Voice & text"],
        ["settings", "Data & settings"],
      ]
        .map(
          ([id, label]) =>
            `<button data-action="navigate" data-id="${id}">${label}${icon("chevron")}</button>`,
        )
        .join("")}</div>`,
    );
    return;
  }
  if (action === "navigate") {
    closeModal();
    go(id);
    return;
  }
  if (action === "offer-status") {
    offerSearch = $("#offer-filter input[name=search]")?.value || "";
    offerStatus = id;
    render();
    return;
  }
  if (action === "clear-offer-filters") {
    offerSearch = "";
    offerStatus = "all";
    offerCard = "";
    offerSort = "expiry";
    render();
    return;
  }
  if (action === "open-offers" || action === "card-offers") {
    offerTab = "offers";
    offerSearch = "";
    offerStatus = action === "open-offers" ? id : "all";
    offerCard = action === "card-offers" ? id : "";
    go("offers");
    return;
  }
  if (action === "shop-example") {
    const choices = {
      "walmart-store": { merchant: "Walmart", channel: "direct", amount: 100 },
      "walmart-online": { merchant: "Walmart", channel: "online", amount: 100 },
      "walmart-membership": {
        merchant: "Walmart+ membership",
        channel: "online",
        amount: 12.95,
      },
    };
    purchase = {
      ...choices[id],
      category: "other",
      date: today(),
      ownerId: ownerFilter,
    };
    go("compare");
    return;
  }
  if (action === "add-knowledge" || action === "edit-knowledge")
    return editKnowledge(
      id,
      button.dataset.merchant
        ? { merchant: button.dataset.merchant, channel: button.dataset.channel }
        : null,
    );
  if (action === "learn-card") return editKnowledge(null, { cardId: id });
  if (action === "track-walmart-benefit") return trackWalmartBenefit();
  if (action === "learn-purchase") {
    const t = state.transactions.find((t) => t.id === id);
    return editKnowledge(null, {
      cardId: t.cardId,
      merchant: t.merchant,
      channel: t.channel,
      notes: `Posted purchase on ${t.date}: ${money(t.amount)}. Confirmed combined rewards: ${money(t.confirmedReward)}. Separate merchant offer credits before entering a reusable card reward rate.`,
    });
  }
  if (action === "add-card" || action === "edit-card") return editCard(id);
  if (action === "add-offer" || action === "edit-offer") return editOffer(id);
  if (action === "add-rule" || action === "edit-rule") return editRule(id);
  if (action === "add-bonus" || action === "edit-bonus") return editBonus(id);
  if (action === "bonus-tab") {
    bonusTab = id;
    render();
    return;
  }
  if (action === "close-bonus")
    return modal(
      "Close a welcome offer",
      `<form id="close-bonus-form"><p>Keep this offer in Finished with its dates and spending history. If you received the reward, use Mark reward received instead.</p>${select(
        "Outcome",
        "reason",
        [
          ["expired", "Ended without a reward"],
          ["cancelled", "Stop tracking this offer"],
        ],
        "expired",
      )}${field("Closed on", "date", today(), "date", 'required max="' + today() + '"')}${formFooter("Close offer")}</form>`,
      { id },
    );
  if (action === "reopen-bonus") {
    try {
      const next = reopenWelcomeOffer(state, id);
      bonusTab = "active";
      commit(next, "Tracking reopened.");
    } catch (error) {
      toast(error.message);
    }
    return;
  }

  if (action === "add-benefit" || action === "edit-benefit")
    return editBenefit(id);
  if (action === "offer-tab") {
    offerTab = id;
    return render();
  }
  if (action === "view-benefits") return go("benefits");
  if (action === "scan-benefit") return screenshotImport("benefit");
  if (action === "scan-offer") return screenshotImport("offer");
  if (action === "benefit-tab") {
    benefitTab = id;
    render();
    return;
  }
  if (["previous-month", "next-month", "current-month"].includes(action)) {
    benefitMonth =
      action === "current-month"
        ? today().slice(0, 7)
        : shiftMonth(benefitMonth, action === "previous-month" ? -1 : 1);
    render();
    return;
  }
  if (action === "stop-renewal")
    return confirmAction(
      "Stop monthly renewal?",
      "Existing months and credits stay intact. No more monthly allowances will be created for this benefit.",
      () => commit(stopBenefitRenewal(state, id), "Repeating stopped."),
      "Stop repeating",
    );
  if (action === "undo-benefit-credit")
    return confirmAction(
      "Undo this credit?",
      "This restores the amount to this month’s remaining allowance.",
      () =>
        commit(
          undoBenefitCredit(state, id, button.dataset.credit),
          "Credit undone.",
        ),
      "Undo credit",
    );
  if (action === "add-subscription" || action === "edit-subscription")
    return editSubscription(id);
  if (action === "pay-subscription")
    return modal(
      "Record subscription payment",
      `<form id="subscription-payment-form">${field("Payment date", "date", today(), "date", 'required max="' + today() + '"')}<p class="field-help">This only records a payment you already made. It does not charge your card.</p>${formFooter("Record payment")}</form>`,
      { id },
    );
  if (action === "undo-subscription")
    return confirmAction(
      "Undo last payment?",
      "This restores the previous scheduled billing date.",
      () => commit(undoSubscriptionPayment(state, id), "Payment undone."),
      "Undo payment",
    );
  if (action === "receive-bonus")
    return modal(
      "Mark reward received",
      `<form id="bonus-received-form">${field("Reward received date", "date", today(), "date", 'required max="' + today() + '"')}${formFooter("Save received date")}</form>`,
      { id },
    );
  if (action === "assistant-example") {
    assistantText = button.dataset.text;
    assistantAnswer = parsePurchaseRequest(assistantText, [
      ...state.offers.map((o) => o.merchant),
      ...(state.merchantKnowledge || []).map((k) => k.merchant),
    ]);
    render();
    return;
  }
  if (action === "assistant-details") {
    purchase = {
      ...assistantAnswer,
      merchant: assistantAnswer.merchant || "Purchase",
      date: today(),
      ownerId: ownerFilter,
    };
    go("compare");
    return;
  }
  if (action === "voice-input") return startVoice();
  if (action === "speak-answer") {
    if (!("speechSynthesis" in window))
      return toast("Read-aloud is unavailable in this browser.");
    speechSynthesis.cancel();
    const text = $(".assistant-answer")?.innerText || "";
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-US";
    speechSynthesis.speak(speech);
    return;
  }
  if (action === "log-purchase") return logPurchase(id);
  if (action === "help") return showHelp();
  if (action === "settings") return go("settings");
  if (action === "reminders") return showReminders();
  if (action === "reload") return location.reload();
  if (action === "export")
    return download(
      `cardwise-backup-${today()}.json`,
      JSON.stringify(state, null, 2),
    );
  if (action === "raw-backup")
    return download(
      `cardwise-recovery-${today()}.txt`,
      lastRaw || "No saved wallet found.",
      "text/plain",
    );
  if (action === "start-wallet")
    return confirmAction(
      "Make room for your wallet",
      "This replaces the current wallet with an empty personal wallet. Export a backup first if you want to keep the existing data. Your cards and offers will stay in this browser.",
      () => replaceWallet(emptyState()),
      "Create my wallet",
    );
  if (action === "reset-demo")
    return confirmAction(
      "Load the sample wallet?",
      "This replaces your current wallet with fictional cards, offers and bonuses. Export a backup first to preserve your data.",
      () => replaceWallet(demoState()),
      "Load demo",
    );
  if (action === "clear-data")
    return confirmAction(
      "Delete this wallet?",
      "All cards, offers, bonuses, benefits and purchase history in this browser will be replaced by an empty wallet. This cannot be undone without a backup.",
      () => replaceWallet(emptyState()),
      "Delete wallet",
    );
  if (action === "add-owner")
    return modal(
      "Add a cardholder",
      `<form id="add-owner-form">${field("Name", "name", "", "text", 'required maxlength="80" placeholder="e.g. Partner"')}${formFooter("Add cardholder")}</form>`,
      { type: "owner" },
    );
  if (action === "add-spend") {
    const b = state.bonuses.find((x) => x.id === id);
    return modal(
      "Update qualifying spend",
      `<form id="spend-form"><p>${esc(cardName(b.cardId))} · ${esc(b.reward)}</p>${numField("Total qualifying spend to date ($)", "spent", b.spent, "required")}<p class="field-help">This replaces the current total. Purchases already logged are included; do not count them again.</p>${formFooter("Update spend")}</form>`,
      { id },
    );
  }
  if (action === "use-benefit") {
    const b = state.benefits.find((x) => x.id === id);
    return modal(
      "Record a benefit credit",
      `<form id="benefit-credit-form"><p>${esc(b.title)} · ${esc(b.period)} · ${money(b.amount - b.used)} remaining</p>${numField("Credit received ($)", "amount", "", 'required min="0.01"')}${field("Credit posted date", "date", today(), "date", 'required max="' + today() + '"')}${field("Note (optional)", "note", "", "text", 'maxlength="300" placeholder="e.g. Statement credit"')}<p class="field-help">This credit belongs to the selected benefit period, even if it posted later.</p>${formFooter("Record credit")}</form>`,
      { id },
    );
  }
  if (action === "confirm-reward") {
    const t = state.transactions.find((x) => x.id === id);
    return modal(
      "Confirm received rewards",
      `<form id="reward-form"><p>${esc(t.merchant)} · ${money(t.amount)} purchase</p>${numField("Total rewards actually received ($)", "amount", t.confirmedReward ?? t.estimatedReward, "required")}<p class="field-help">Include base rewards and any merchant offer credit, valued in dollars.</p>${t.offerId ? check("The merchant offer credit has posted. Mark the offer as redeemed.", "offerPosted", state.offers.find((o) => o.id === t.offerId)?.status === "redeemed") : ""}${formFooter("Save confirmed rewards")}</form>`,
      { id },
    );
  }
  if (action === "undo-purchase")
    return confirmAction(
      "Undo this purchase?",
      "This removes the purchase and reverses its linked offer usage, category spend and welcome-bonus progress.",
      () => commit(undoPurchase(state, id), "Purchase undone."),
      "Undo purchase",
    );
  if (action === "delete-record") {
    const type = button.dataset.kind;
    if (
      type !== "card" &&
      state.transactions.some((t) => t[`${type}Id`] === id)
    )
      return toast(
        "This record has linked purchases. Undo those purchases before deleting it.",
      );
    return confirmAction(
      `Delete this ${type}?`,
      type === "card"
        ? "This also deletes this card’s offers, category rules, benefits, bonuses and purchase history. Export a backup first if you need them."
        : type === "benefit" &&
            state.benefits.find((b) => b.id === id)?.seriesId
          ? "This deletes this repeating benefit and all its monthly history. Use Stop repeating to preserve past records instead."
          : "This removes the record from your wallet.",
      () => {
        const next =
          type === "card" ? removeCard(state, id) : structuredClone(state);
        if (type !== "card") {
          const key = {
            offer: "offers",
            rule: "rules",
            bonus: "bonuses",
            benefit: "benefits",
            subscription: "subscriptions",
            knowledge: "merchantKnowledge",
          }[type];
          if (type === "benefit") {
            const record = next.benefits.find((b) => b.id === id);
            if (record?.seriesId)
              next.benefits = next.benefits.filter(
                (b) => b.seriesId !== record.seriesId,
              );
            else next.benefits = next.benefits.filter((b) => b.id !== id);
          } else next[key] = next[key].filter((x) => x.id !== id);
        }
        commit(next, `${type[0].toUpperCase() + type.slice(1)} deleted.`);
      },
      "Delete",
    );
  }
  if (action === "import") {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      try {
        const file = input.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024)
          throw new Error("Choose a backup smaller than 5 MB.");
        const imported = validateState(JSON.parse(await file.text()));
        confirmAction(
          "Restore this backup?",
          `Replace your wallet with ${imported.cards.length} cards, ${imported.offers.length} offers and ${imported.transactions.length} purchases? Export your current wallet first if you need to keep it.`,
          () => replaceWallet(imported),
          "Restore backup",
        );
      } catch (err) {
        toast(`Import failed: ${err.message}`);
      }
    };
    input.click();
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target,
    d = new FormData(f),
    s = (name) => String(d.get(name) || "").trim(),
    n = (name) => Number(s(name)),
    nullable = (name) => (s(name) === "" ? null : n(name)),
    checked = (name) => d.has(name),
    channels = () =>
      Object.keys(CHANNELS).filter((k) => checked(`channel-${k}`));
  try {
    if (f.id === "assistant-form") {
      assistantText = s("request");
      assistantAnswer = parsePurchaseRequest(assistantText, [
        ...state.offers.map((o) => o.merchant),
        ...(state.merchantKnowledge || []).map((k) => k.merchant),
      ]);
      render();
      return;
    }
    if (f.id === "screenshot-text-form") {
      if (!s("text")) throw new Error("Paste some benefit text first.");
      openScanDraft(s("text"), dialogContext?.scanKind || "benefit");
      return;
    }
    if (f.id === "purchase-form") {
      if (n("amount") <= 0 || !Number.isFinite(n("amount")))
        throw new Error("Enter a positive purchase amount.");
      purchase = {
        merchant: s("merchant"),
        amount: round(n("amount")),
        category: s("category"),
        channel: s("channel"),
        date: s("date"),
        ownerId: ownerFilter,
      };
      go("compare");
      return;
    }
    if (f.id === "offer-filter") {
      offerSearch = s("search");
      offerCard = s("card");
      offerSort = s("sort");
      render();
      return;
    }
    const next = structuredClone(state),
      id = dialogContext?.id;
    if (f.id === "owners-form") {
      next.owners = next.owners.map((o) => ({
        ...o,
        name: s(`owner-${o.id}`),
      }));
      commit(next, "Cardholder names saved.");
      return;
    }
    if (f.id === "close-bonus-form") {
      const closed = closeWelcomeOffer(state, id, {
        date: s("date"),
        reason: s("reason"),
      });
      bonusTab = "finished";
      if (commit(closed, "Offer closed. History kept in Finished."))
        closeModal();
      return;
    }
    if (f.id === "knowledge-form") {
      if (s("checkedDate") > today())
        throw new Error("Use today or an earlier verification date.");
      if (!s("notes"))
        throw new Error("Record what you checked, including any exclusions.");
      const record = {
        id: id || uid(),
        cardId: s("cardId"),
        merchant: s("merchant"),
        channel: s("channel"),
        kind: s("kind"),
        rate: s("kind") === "rate" ? n("rate") : null,
        checkedDate: s("checkedDate"),
        endDate: s("endDate"),
        verified: checked("verified"),
        source: s("source"),
        notes: s("notes"),
      };
      if (
        commit(
          upsertKnowledge(state, record),
          "Saved. This wallet will remember these terms.",
        )
      )
        closeModal();
      return;
    }
    if (f.id === "subscription-form") {
      const old = (next.subscriptions || []).find((x) => x.id === id);
      const item = {
        id: id || uid(),
        name: s("name"),
        cardId: s("cardId"),
        amount: n("amount"),
        frequency: s("frequency"),
        nextDate: s("nextDate"),
        anchorDay:
          old?.nextDate === s("nextDate")
            ? old.anchorDay
            : +s("nextDate").slice(8),
        active: checked("active"),
        notes: s("notes"),
        payments: old?.payments || [],
      };
      next.subscriptions = old
        ? next.subscriptions.map((x) => (x.id === id ? item : x))
        : [...(next.subscriptions || []), item];
    } else if (f.id === "subscription-payment-form") {
      if (
        commit(
          recordSubscriptionPayment(state, id, s("date")),
          "Payment recorded. Next billing date updated.",
        )
      )
        closeModal();
      return;
    } else if (f.id === "bonus-received-form") {
      if (s("date") > today())
        throw new Error("The received date cannot be in the future.");
      next.bonuses.find((b) => b.id === id).receivedDate = s("date");
      bonusTab = "finished";
    } else if (f.id === "add-owner-form") {
      if (next.owners.length >= 20)
        throw new Error("A wallet supports up to 20 cardholders.");
      next.owners.push({ id: uid(), name: s("name") });
    } else if (f.id === "card-form") {
      const rates = {};
      for (const cat of Object.keys(CATEGORIES))
        if (s(`rate-${cat}`) !== "") rates[cat] = n(`rate-${cat}`);
      const card = {
        id: id || uid(),
        name: s("name"),
        issuer: s("issuer"),
        ownerId: s("ownerId"),
        color: s("color"),
        baseRate: n("baseRate"),
        rates,
        annualFee: nullable("annualFee"),
        renewalDate: s("renewalDate"),
        anniversary: s("anniversary"),
        rateConfirmed: checked("rateConfirmed"),
        source: s("source"),
        notes: s("notes"),
      };
      if (id) next.cards = next.cards.map((c) => (c.id === id ? card : c));
      else next.cards.push(card);
    } else if (
      ["offer-form", "rule-form", "bonus-form", "benefit-form"].includes(f.id)
    ) {
      const type = f.id.split("-")[0],
        key = {
          offer: "offers",
          rule: "rules",
          bonus: "bonuses",
          benefit: "benefits",
        }[type];
      let item = { id: id || uid(), cardId: s("cardId"), notes: s("notes") };
      if (type === "offer")
        item = {
          ...item,
          title: s("title"),
          merchant: s("merchant"),
          kind: s("kind"),
          value: n("value"),
          minSpend: n("minSpend"),
          cap: nullable("cap"),
          startDate: s("startDate"),
          endDate: s("endDate"),
          channels: channels(),
          activated: checked("activated"),
          verified: checked("verified"),
          status: s("status"),
          source: s("source"),
          ...(dialogContext.scanText
            ? {
                scanText: dialogContext.scanText,
                capturedAt: dialogContext.capturedAt,
              }
            : {}),
        };
      if (
        type === "offer" &&
        dialogContext.screenshot &&
        !checked("confirmScreenshot")
      )
        throw new Error("Review the extracted details before saving.");
      if (type === "rule")
        item = {
          ...item,
          title: s("title"),
          category: s("category"),
          rate: n("rate"),
          limit: nullable("limit"),
          spent: n("spent"),
          startDate: s("startDate"),
          endDate: s("endDate"),
          channels: channels(),
          activated: checked("activated"),
          verified: checked("verified"),
        };
      if (type === "bonus") {
        item = {
          ...item,
          target: n("target"),
          spent: n("spent"),
          reward: s("reward"),
          deadline: s("deadline"),
          openedDate: s("openedDate"),
          receivedDate: s("receivedDate"),
          closedDate: next.bonuses.find((b) => b.id === id)?.closedDate || "",
          closureReason:
            next.bonuses.find((b) => b.id === id)?.closureReason || "",
        };
        if (
          !item.receivedDate &&
          !item.closedDate &&
          next.bonuses.some(
            (b) =>
              b.id !== id &&
              b.cardId === item.cardId &&
              !b.receivedDate &&
              !b.closedDate,
          )
        )
          throw new Error(
            "This card already has an unfinished bonus. Edit that bonus or choose another card.",
          );
      }
      if (type === "benefit") {
        const old = state.benefits.find((b) => b.id === id),
          monthly = s("cadence") === "monthly";
        if (dialogContext.screenshot && !checked("confirmScreenshot"))
          throw new Error("Confirm the extracted details before saving.");
        if (
          old?.seriesId &&
          (!monthly || old.month !== s("month") || old.cardId !== s("cardId"))
        )
          throw new Error(
            "Keep this monthly record’s card and month unchanged. Add a separate benefit to change its schedule.",
          );
        if (old?.credits?.length && old.cardId !== s("cardId"))
          throw new Error("Undo recorded credits before changing this card.");
        if (monthly && s("month") > today().slice(0, 7))
          throw new Error("Choose this month or an earlier month.");
        item = {
          ...item,
          title: s("title"),
          amount: n("amount"),
          used: n("used"),
          source: s("source"),
          cadence: s("cadence"),
          credits: old?.credits || [],
          ...(monthly
            ? {
                month: s("month"),
                seriesId: old?.seriesId || item.id,
                renew: old?.renew ?? true,
                ...monthBounds(s("month")),
                period: monthLabel(s("month")),
              }
            : {
                period: s("period") || "Custom period",
                endDate: s("endDate"),
              }),
        };
        benefitMonth = monthly ? s("month") : benefitMonth;
      }
      if (item.source && !safeURL(item.source))
        throw new Error("Use an http or https source URL.");
      if (item.channels && !item.channels.length)
        throw new Error("Select at least one eligible payment method.");
      if (item.startDate && item.endDate < item.startDate)
        throw new Error("The end date must be on or after the start date.");
      const previous = next[key].find((x) => x.id === id);
      if (
        previous &&
        previous.cardId !== item.cardId &&
        next.transactions.some((t) => t[`${type}Id`] === id)
      )
        throw new Error(
          "Undo linked purchases before moving this record to another card.",
        );
      if (
        type === "offer" &&
        item.status === "available" &&
        next.transactions.some((t) => t.offerId === id)
      )
        throw new Error(
          "This offer is linked to a purchase. Undo the purchase before making it available again.",
        );
      if (type === "bonus")
        bonusTab = item.receivedDate || item.closedDate ? "finished" : "active";
      if (id) next[key] = next[key].map((x) => (x.id === id ? item : x));
      else next[key].push(item);
    } else if (f.id === "log-form") {
      if (
        commit(
          recordPurchase(
            state,
            dialogContext.purchase,
            dialogContext.cardId,
            checked("countBonus"),
          ),
          "Purchase logged. Rewards are pending confirmation.",
        )
      ) {
        closeModal();
        go("activity");
      }
      return;
    } else if (f.id === "spend-form")
      next.bonuses.find((b) => b.id === id).spent = round(n("spent"));
    else if (f.id === "benefit-credit-form") {
      if (
        commit(
          addBenefitCredit(state, id, {
            amount: n("amount"),
            date: s("date"),
            note: s("note"),
          }),
          "Credit recorded.",
        )
      )
        closeModal();
      return;
    } else if (f.id === "reward-form") {
      const t = next.transactions.find((t) => t.id === id);
      t.confirmedReward = round(n("amount"));
      if (t.offerId) {
        const o = next.offers.find((o) => o.id === t.offerId);
        if (o) o.status = checked("offerPosted") ? "redeemed" : "pending";
      }
    } else return;
    validateState(next);
    if (commit(next, "Saved to this browser.")) closeModal();
  } catch (err) {
    const error = $("#form-error");
    if (error) error.textContent = err.message;
    else toast(err.message);
  }
});
render();

function startVoice() {
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition)
    return toast(
      "Voice input is unavailable here. Type your purchase, or use your iPhone keyboard’s microphone.",
    );
  if (voiceRecognition) {
    voiceRecognition.stop();
    voiceRecognition = null;
    return;
  }
  const request = $("#assistant-request"),
    status = $("#voice-status");
  const r = new Recognition();
  voiceRecognition = r;
  r.lang = "en-US";
  r.interimResults = false;
  r.maxAlternatives = 1;
  status.textContent =
    "Listening… Say a merchant and amount. Tap Speak again to stop.";
  r.onresult = (e) => {
    assistantText = e.results[0][0].transcript;
    if (request.isConnected) request.value = assistantText;
    if (status.isConnected)
      status.textContent = "Review your words, then tap Compare my cards.";
  };
  r.onerror = (e) => {
    if (status.isConnected)
      status.textContent =
        e.error === "not-allowed"
          ? "Microphone permission was declined. You can type instead."
          : "Could not hear that. Try again or type your purchase.";
  };
  r.onend = () => {
    voiceRecognition = null;
    if (status.isConnected && status.textContent.startsWith("Listening"))
      status.textContent = "Listening stopped. You can type instead.";
  };
  try {
    r.start();
  } catch {
    voiceRecognition = null;
    status.textContent =
      "Voice input is unavailable. Use your keyboard microphone or type instead.";
  }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    const next = renewMonthlyBenefits(state);
    if (next.benefits.length !== state.benefits.length) {
      state = next;
      if (!$("#modal").open) render();
    }
  } else {
    voiceRecognition?.stop();
    window.speechSynthesis?.cancel();
  }
});
