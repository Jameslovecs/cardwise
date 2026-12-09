import { matchCards } from "./tracking.js";

function explicitDate(text) {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  let value = iso?.[1] || "";
  const us = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if (!value && us)
    value = `${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`;
  if (!value) {
    const named = text.match(
      /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?[,]?\s+(20\d{2})\b/i,
    );
    if (named) {
      const month =
        [
          "jan",
          "feb",
          "mar",
          "apr",
          "may",
          "jun",
          "jul",
          "aug",
          "sep",
          "oct",
          "nov",
          "dec",
        ].indexOf(named[1].slice(0, 3).toLowerCase()) + 1;
      value = `${named[3]}-${String(month).padStart(2, "0")}-${named[2].padStart(2, "0")}`;
    }
  }
  return value &&
    !isNaN(Date.parse(value)) &&
    new Date(value + "T12:00:00Z").toISOString().slice(0, 10) === value
    ? value
    : "";
}
export function parseOfferText(text, cards) {
  const clean = String(text)
    .replace(/(?:\d[ -]?){13,19}/g, "[number redacted]")
    .trim()
    .slice(0, 5000);
  const candidates = matchCards(clean, cards);
  let merchant = "";
  if (/\bunited(?:\s+airlines)?\b|\bUA\b/i.test(clean)) merchant = "United";
  else if (/walmart\s*\+|walmart\s+plus/i.test(clean))
    merchant = "Walmart+ membership";
  else
    for (const name of [
      "Walmart",
      "Starbucks",
      "Amazon",
      "Target",
      "Marriott",
      "Hilton",
      "Delta",
      "Costco",
      "Netflix",
      "YouTube",
    ])
      if (new RegExp(`\\b${name}\\b`, "i").test(clean)) {
        merchant = name;
        break;
      }
  if (!merchant)
    merchant =
      clean
        .match(/(?:^|\n)merchant\s*:\s*([^\n]+)/i)?.[1]
        ?.trim()
        .slice(0, 120) || "";
  const amount = "([\\d,]+(?:\\.\\d{1,2})?)";
  const spend = clean.match(new RegExp("\\bspend\\s*\\$\\s*" + amount, "i"));
  const percent = clean.match(
    /\b(\d{1,2}(?:\.\d{1,2})?)\s*%\s*(?:cash\s*)?back\b/i,
  );
  const fixed =
    clean.match(
      new RegExp(
        "\\b(?:get|earn|receive)\\s+(?:a\\s+)?\\$\\s*" +
          amount +
          "\\s*(?:statement\\s*)?(?:back|credit)?",
        "i",
      ),
    ) ||
    clean.match(
      new RegExp("\\$\\s*" + amount + "\\s*(?:back|statement\\s+credit)", "i"),
    );
  const cap = percent
    ? clean.match(new RegExp("up to\\s*\\$\\s*" + amount, "i"))
    : null;
  const expiryLine =
    clean
      .split(/\n/)
      .find((line) =>
        /expir|valid (?:until|through)|offer ends|end date/i.test(line),
      ) || "";
  const value = percent
    ? Number(percent[1])
    : fixed
      ? Number(fixed[1].replaceAll(",", ""))
      : "";
  return {
    cardId: candidates.length === 1 ? candidates[0].id : "",
    candidates,
    merchant,
    title: merchant ? `${merchant} offer` : "",
    kind: percent ? "percent" : "fixed",
    value,
    minSpend: spend ? Number(spend[1].replaceAll(",", "")) : "",
    cap: cap ? Number(cap[1].replaceAll(",", "")) : null,
    startDate: "",
    endDate: explicitDate(expiryLine),
    channels: [],
    activated: false,
    verified: false,
    status: "available",
    notes: clean,
    scanText: clean,
    source: "",
    needsReview: true,
  };
}
