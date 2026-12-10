# Cardwise

A free, local-first credit card tracker for households: compare cards before a purchase, track personalized merchant offers, and keep welcome bonuses and benefits on schedule.

**[Open Cardwise](https://jameslovecs.github.io/cardwise/)** · [Sites mirror](https://cardwise-wallet.jamesbonds520.chatgpt.site) · [User guide](docs/USER_GUIDE.md) · [Deployment](docs/DEPLOYMENT.md) · [Design notes](docs/DESIGN.md)

## Try it in 30 seconds

1. Open the app. It starts with a clearly labeled fictional demo wallet.
2. Compare a **$100 Starbucks purchase**, paid directly in the dining category.
3. The sample Freedom Flex earns **$13 estimated**: $3 card rewards + $10 fictional offer credit. The sample Discover category earns $5.
4. Change the method to **App reload / gift card**. The offer and dining category are excluded; the sample Double Cash returns $2, assuming the purchase qualifies for its base rewards.
5. Log a purchase, optionally count it toward a qualifying welcome bonus, confirm rewards later, or undo it.

These are illustrative offers and categories, not claims that your bank has offered them to you.

## What works

- A practical Today dashboard with the next 30 days, unused benefits, bonus progress and direct record/update actions.
- Search offers as you type; combine cardholder, card and status filters, and sort by expiration, merchant or card.
- Phone navigation with Today, Choose card, Benefits, Offers and More; compact card records instead of decorative card mockups.

- Separate cardholder profiles with an optional household filter.
- Add, edit and delete cards; record fees, renewal dates, sources, notes and cash-equivalent reward rates.
- Compare saved cards by purchase amount, exact merchant, category, payment method and date.
- Merchant offers with fixed/percentage rewards, thresholds, caps, dates, activation, verified terms, payment restrictions and redemption status.
- Category rules with total rates, spending caps, used spend, activation and expiration.
- Welcome bonuses with qualifying-spend progress, deadlines and manual corrections.
- Monthly benefits with automatic new periods, retained history, dated credit receipts and undo.
- Screenshot import for benefits and merchant offers: on-device English OCR suggests the card, merchant, reward, spend requirement and expiry for review; ambiguous cardholders require a choice. Offer captures retain their original extracted text and capture date.
- Saved merchant knowledge: card- and checkout-specific eligibility notes or confirmed uncapped rates that improve later comparisons.
- Sourced Walmart shopping and Walmart+ membership guidance, with separate checkout methods and benefit tracking.
- Subscription billing schedules: monthly, every six months or yearly, with payment history and undo.
- Individual card anniversaries using month/day, without inventing an opening year.
- Welcome-offer opening dates, spending deadlines and reward-received dates, plus Finished history and a fresh tracker for the next offer.
- Free voice/text assistant using the saved wallet, merchant offers and reward rules, with optional read-aloud.
- Purchase history that distinguishes estimated and confirmed rewards.
- Atomic purchase logging and undo across offers, category caps and welcome bonuses.
- JSON export/import with validation, replacement confirmation and cross-tab conflict detection.
- Responsive UI, labeled forms, keyboard-operable dialogs, reduced-motion support and in-app deadline reminders.

## Run locally

Node.js 20 or newer is the only prerequisite. There is **no package installation, build step, API key, account or environment secret required**. OCR libraries and an English language model are vendored in `dist/vendor/ocr/`; no CDN is needed.

```sh
git clone https://github.com/Jameslovecs/cardwise.git
cd cardwise
npm start
```

Open `http://127.0.0.1:4173`. To choose another port: `PORT=4174 npm start`.

```sh
npm test       # recommendation, accounting and backup validation tests
npm run check  # JavaScript syntax checks plus tests
```

Any static HTTP host can serve `dist/`. Keep the relative asset paths intact; hash-based routes work on GitHub Pages subpaths.

## Privacy and data ownership

Wallet data is stored in `localStorage` under `cardwise.wallet.v1`. The app has no account system, analytics, bank API, advertising or backend database. The interface uses system fonts. Hosting providers still handle ordinary page requests and may retain normal access logs. External source links open the issuer’s website only when clicked.

Screenshot pixels are processed on the device and are not uploaded or saved. Extracted text stays in the review form until you confirm and save it. Offer imports retain the original extracted terms and capture date alongside editable notes; these are included in backups. The OCR model may be cached in IndexedDB. Browser speech recognition may send audio to your browser vendor; Cardwise does not send your wallet to a model. Typing is always available.

**Export a backup before clearing browser data or moving to another browser.** Browser storage is not encrypted and is not a substitute for a secure vault. Do not enter card numbers, security codes, credentials, account numbers or other secrets. Personal wallet files belong outside the public repo (`private/` is ignored).

The public demo uses fictional cardholders, personalized offers, bonuses and benefit records. It contains no founder wallet, account-specific financial records or credentials.

## How recommendations are calculated

`estimated reward = applicable card rewards + one eligible merchant offer`

- Card reward rates are **cash-equivalent percentages** entered by the user. For example, 3 points/$ valued at 1 cent each is 3%.
- Unconfirmed card rates contribute $0. Confirmed category rules and merchant offers can still contribute.
- The highest applicable category **total rate** wins; category rates do not add together. Spend above its remaining cap falls back to the standard rate.
- Reloads/gift cards use the base rate unless an explicitly enabled category rule covers reloads. Their eligibility is never inferred from dining.
- Only one merchant offer is counted, and only when activated, confirmed, unused, within its dates, over its minimum and eligible for the chosen payment method.
- Merchant names match after normalization, with explicit aliases for United/UA, Walmart, Target and Costco. Walmart+ membership stays distinct from merchandise, and United TravelBank stays distinct from airfare.
- Walmart, Target and Costco grocery purchases use a conservative base-rate assumption. A current, confirmed merchant-specific rule can override it.
- A saved uncapped merchant rate replaces category rewards for that card and checkout method; it never stacks with category rates. Unconfirmed, future or expired rules do not affect totals.
- Only the highest-value qualifying merchant offer is used. Benefits and welcome bonuses are not added to immediate savings.
- A logged offer becomes pending and cannot be used twice. Undo restores its availability and reverses recorded spending deltas.

Standard starter rates for Freedom Flex, Sapphire Preferred and Double Cash were checked against linked issuer sources on **December 1, 2026**. Templates still require user confirmation. No current rotating category or personalized offer is automatically assumed.

## Current limitations

- **Offer entry by screenshot or manual form; no issuer scraping, bank sync, automatic enrollment or live offer discovery.**
- Merchant knowledge grows through details you review and save. It does not continuously browse the web or learn issuer eligibility automatically. Curated source checks are dated in the app.
- **No cloud/household sync, login, email or push reminders.** Profiles are on one browser; use backups to transfer a wallet.
- Single-use, single-purchase merchant offers only. Cumulative-spend offers, repeated redemptions, overlapping shared category caps and issuer-specific exclusions need manual handling.
- Calendar-month benefits get new periods when the app opens, with previous history retained. Custom, quarterly and annual allowances still use manually entered periods. Benefit reimbursements are not included in purchase estimates.
- Screenshot recognition supports clear English PNG/JPEG/WebP images up to 12 MB. OCR can make mistakes; review is required. It does not activate issuer benefits or interpret every exclusion.
- Voice availability depends on the browser. The assistant parses simple English purchase requests; it is not ChatGPT, multi-model AI, live fare search or a travel-protection optimizer.
- One active unfinished welcome bonus per card. Rewards posting and qualifying spend require user confirmation.
- No point-transfer optimizer, TravelBank reimbursement guarantee, interest/APR calculator or advice to open new cards.
- Purchase date is local to the browser. Rates and offers can become stale. Verify issuer terms and merchant coding.

## Structure

```text
dist/                Deployable app (also the editable source; no bundler)
  app.js             UI, forms, state persistence and backups
  engine.js          Pure recommendation, accounting and schema functions
  tracking.js        Monthly history, subscriptions, OCR parsing and assistant requests
  knowledge.js       Sourced merchant guides and saved eligibility/rate rules
  offer-scan.js      Review-first offer text extraction
  ocr.js             Local screenshot recognition and cancellation
  vendor/ocr/        Pinned Tesseract.js, WebAssembly core and English model
  data.js            Templates and explicitly fictional demo data
  workspace.js       Offer browsing, status filters and sorting
  styles.css         Responsive layout and system-font typography
  fonts/             Legacy OFL-licensed fonts (not loaded by the current UI)
scripts/serve.mjs    Small local static server
tests/               Node built-in test runner
docs/                Setup, usage, security and release verification
.github/workflows/  Automated checks and free GitHub Pages deployment
.openai/hosting.json Sites deployment identity and static-directory manifest
```

MIT license for app code. Fonts carry SIL Open Font License files in `dist/fonts/`. OCR components carry their upstream licenses and provenance in `dist/vendor/ocr/README.md`.
