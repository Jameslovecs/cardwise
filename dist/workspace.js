// Offer browsing is separate from reward eligibility and never changes wallet data.
export function offerState(offer, date) {
  if (offer.status !== "available") return offer.status;
  if (offer.endDate < date) return "expired";
  if (offer.startDate && offer.startDate > date) return "upcoming";
  return offer.activated && offer.verified ? "ready" : "attention";
}

export function selectOffers(
  state,
  {
    date,
    ownerId = "",
    cardId = "",
    query = "",
    status = "all",
    sort = "expiry",
  },
) {
  const cards = new Map(state.cards.map((card) => [card.id, card]));
  const owners = new Map(state.owners.map((owner) => [owner.id, owner.name]));
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const items = state.offers.filter((offer) => {
    const card = cards.get(offer.cardId);
    if (
      !card ||
      (ownerId && card.ownerId !== ownerId) ||
      (cardId && card.id !== cardId)
    )
      return false;
    const searchable =
      `${offer.merchant} ${offer.title} ${card.name} ${card.issuer} ${owners.get(card.ownerId) || ""}`.toLowerCase();
    if (!words.every((word) => searchable.includes(word))) return false;
    const current = offerState(offer, date);
    if (status === "expiring") {
      const days = Math.round(
        (Date.parse(offer.endDate + "T12:00:00Z") -
          Date.parse(date + "T12:00:00Z")) /
          86400000,
      );
      return (
        offer.status === "available" &&
        current !== "upcoming" &&
        days >= 0 &&
        days <= 30
      );
    }
    return status === "all" || current === status;
  });
  return items.sort((a, b) => {
    if (sort === "merchant")
      return (
        a.merchant.localeCompare(b.merchant) ||
        a.endDate.localeCompare(b.endDate)
      );
    if (sort === "card")
      return (
        cards.get(a.cardId).name.localeCompare(cards.get(b.cardId).name) ||
        a.endDate.localeCompare(b.endDate)
      );
    // Put actionable offers first, followed by past or already-used records.
    const archived = (o) =>
      ["expired", "pending", "redeemed"].includes(offerState(o, date));
    return (
      Number(archived(a)) - Number(archived(b)) ||
      a.endDate.localeCompare(b.endDate) ||
      a.merchant.localeCompare(b.merchant)
    );
  });
}
