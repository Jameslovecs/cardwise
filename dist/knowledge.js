// Curated guidance is reviewed with releases, never presented as live issuer data.
export const KNOWLEDGE_CHECKED = "2026-12-08";
export const KNOWLEDGE_SOURCES = {
  walmart: {
    title: "Walmart payment methods",
    url: "https://www.walmart.com/help/article/payment-methods/af059a7587894f2f831a6159cd92d933",
  },
  chase: {
    title: "Chase reward categories",
    url: "https://www.chase.com/personal/credit-cards/rewards-category-faq",
  },
  amex: {
    title: "Amex supermarket eligibility",
    url: "https://www.americanexpress.com/us/rewards-info/retail.html",
  },
  membership: {
    title: "Walmart+ Platinum benefit terms",
    url: "https://www.walmart.com/plus/partnerenroll/?programId=amexplatinum&programName=amexplatinum",
  },
};
const normalized = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
export function merchantIdentity(name) {
  // Membership and merchandise are deliberately different merchants.
  if (/walmart\s*\+|walmart\s+plus|walmart.*membership/i.test(name))
    return "walmartmembership";
  const key = normalized(name);
  if (["united", "unitedairlines", "ua"].includes(key)) return "united";
  if (
    ["walmart", "walmartcom", "walmartsupercenter", "walmartstore"].includes(
      key,
    )
  )
    return "walmart";
  if (["target", "targetcom"].includes(key)) return "target";
  if (["costco", "costcocom"].includes(key)) return "costco";
  return key;
}
export function merchantGuide(name) {
  const key = merchantIdentity(name);
  if (key === "walmart")
    return {
      key,
      title: "Shopping at Walmart",
      checkedDate: KNOWLEDGE_CHECKED,
      summary:
        "Walmart accepts credit cards. The best rewards still depend on your card, the checkout method and the offer terms.",
      tips: [
        {
          title: "Groceries bought here are not automatically a grocery bonus",
          text: "Chase and Amex supermarket terms exclude Walmart. Cardwise uses base rewards when a Walmart purchase is labeled groceries; a confirmed merchant-specific rate can replace that assumption.",
          sources: ["chase", "amex"],
        },
        {
          title: "Walmart+ credit covers membership",
          text: "An eligible U.S. Consumer Platinum Card can receive a credit for the base monthly Walmart+ membership, up to $12.95 plus applicable taxes. This is not a credit for merchandise or gift cards.",
          sources: ["membership"],
        },
        {
          title: "Keep checkout methods separate",
          text: "A Walmart.com order, an in-store payment, and a gift-card purchase may have different terms. Walmart Pay in a store is not automatically an online checkout.",
          sources: ["amex", "walmart"],
        },
      ],
      sources: ["walmart"],
      membership: true,
    };
  if (key === "walmartmembership")
    return {
      key,
      title: "Walmart+ membership",
      checkedDate: KNOWLEDGE_CHECKED,
      summary:
        "The Platinum benefit applies to an eligible base monthly Walmart+ membership. It does not cover ordinary Walmart shopping.",
      tips: [
        {
          title: "Use the eligible monthly plan",
          text: "The published benefit is up to $12.95 plus applicable taxes each month for an eligible U.S. Consumer Platinum Card. Review your account and plan before subscribing. The credit is tracked separately from purchase rewards.",
          sources: ["membership"],
        },
      ],
      sources: [],
      membership: true,
    };
  if (["target", "costco"].includes(key))
    return {
      key,
      title: `Shopping at ${key === "target" ? "Target" : "Costco"}`,
      checkedDate: KNOWLEDGE_CHECKED,
      summary:
        "Buying groceries at a superstore or wholesale club does not automatically qualify for a supermarket bonus.",
      tips: [
        {
          title: "Check the merchant exclusions",
          text: "Chase excludes these retailers from its grocery category. Cardwise uses a conservative base-rate estimate for grocery-labeled purchases here unless you save a confirmed merchant-specific rate.",
          sources: ["chase"],
        },
      ],
      sources: [],
      membership: false,
    };
  return null;
}
export function effectiveCategory(purchase) {
  return purchase.category === "grocery" &&
    ["walmart", "target", "costco"].includes(
      merchantIdentity(purchase.merchant),
    )
    ? "other"
    : purchase.category;
}
export function knowledgeStatus(record, date) {
  if (!record.verified) return "Not confirmed";
  if (record.checkedDate > date) return "Not started";
  if (record.endDate < date) return "Review needed";
  return record.kind === "note" ? "Saved note" : "Used in estimate";
}
export function matchingKnowledge(state, purchase, cardId) {
  return (state.merchantKnowledge || []).filter(
    (k) =>
      (!cardId || k.cardId === cardId) &&
      merchantIdentity(k.merchant) === merchantIdentity(purchase.merchant) &&
      k.channel === purchase.channel,
  );
}
export function merchantRule(state, purchase, cardId) {
  // One rate/base rule per card + merchant + method. Notes never change math.
  return (
    matchingKnowledge(state, purchase, cardId).find(
      (k) =>
        k.kind !== "note" &&
        knowledgeStatus(k, purchase.date) === "Used in estimate",
    ) || null
  );
}
export function upsertKnowledge(state, record) {
  const next = structuredClone(state),
    list = next.merchantKnowledge || [];
  const collision = list.find(
    (k) =>
      k.id !== record.id &&
      k.kind !== "note" &&
      record.kind !== "note" &&
      k.cardId === record.cardId &&
      k.channel === record.channel &&
      merchantIdentity(k.merchant) === merchantIdentity(record.merchant),
  );
  if (collision)
    throw new Error(
      "A reward rule already exists for this card, merchant and method. Edit that saved rule instead.",
    );
  next.merchantKnowledge = list.some((k) => k.id === record.id)
    ? list.map((k) => (k.id === record.id ? record : k))
    : [...list, record];
  return next;
}
