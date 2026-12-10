# Release verification

Release 1.3 verified locally on December 9, 2026; original comparison regression flows were verified on December 1, 2026. No real transactions or bank connections were used.

## Automated checks

`npm run check` passes JavaScript syntax checks and **98 Node tests** covering:

- Direct purchase versus reload, minimum spend, fixed/percentage offer caps.
- Expired, future, unactivated, unverified, pending and redeemed offers.
- Inclusive dates and household ownership filters.
- Unconfirmed card rates, partial/exhausted/unlimited category caps and competing rules.
- Single-offer selection and no welcome-bonus double counting.
- Purchase log/undo accounting, including cap and bonus deltas.
- Invalid amounts, safe merchant matching and daylight-saving date boundaries.
- Backup round trips and rejection of invalid types, dates, IDs, values and references.
- Attribute-injection IDs and attempts to log future purchases.

New automated coverage includes calendar-month rollover, leap dates, historical credit receipts and undo, repeat stopping, owner filters, old-backup compatibility, screenshot parsing and ambiguous owners/amounts, semiannual and month-end schedules, payment undo, card anniversaries, received bonuses, and assistant parsing.

## Version 1.3 redesign checks

- Offer browsing tests cover activation/confirmation/start dates, multi-word merchant/card/cardholder search, owner/card isolation, inclusive 30-day expiration filters, pending credits after expiry, archived sorting and non-mutation.
- Desktop offer list: Ready reduces the fictional demo to two offers; filtering to Sam's Sapphire Preferred and searching “sam amazon” returns only Amazon. Card-specific shortcuts preserve the owner/card scope.
- The demo Starbucks comparison still returns $13 for Freedom Flex, with the same reward breakdown.
- On a 390px viewport, the bottom navigation and More menu open Cards, offers and other screens; the card directory and responsive offer rows do not overflow horizontally.
- Record a fictional $5 dining benefit credit from Today: current remaining benefits fall from $85 to $80, and the dining allowance shows $10. Reload preserves the receipt; undo restores $15 dining and $35 monthly allowances.
- Screenshot OCR still extracts the synthetic United offer. Live search updates without losing focus; empty-result Clear filters restores the list. Log a $100 Starbucks purchase with qualifying-spend confirmation: bonus progress increases from $350 to $450, then undo restores $350 and releases the offer.
- Inspected 1440px desktop and 390px phone layouts; no page-level horizontal overflow and no browser console errors.

This release changes presentation and offer browsing. Reward eligibility/accounting and the wallet backup schema remain compatible with prior releases. Phone testing uses browser viewport emulation, not a physical iPhone.

## Version 1.2 checks

Automated additions cover merchant aliases, membership/TravelBank separation, grocery exclusions, owner/card/channel scoping, current versus stale knowledge, non-stacking merchant rates, duplicate-rule rejection, backup validation, offer parsing/redaction, retained scan text, welcome-offer closure and overlapping-reopen protection.

Browser checks on fictional records:

- Upload `tests/fixtures/ua-offer-sample.png` with the actual file chooser. Local OCR extracts Freedom Flex, United, $25 credit, $200 minimum and January 31, 2027 expiry. Payment methods, activation and confirmation initially remain unset.
- Save the reviewed capture without activation: the offer remains unconfirmed. Reload and reopen it: original extracted text and its TravelBank exclusion remain available.
- Explicitly activate and confirm the fictional offer: the assistant estimates $27 on a $200 United flight ($2 card rewards + $25 offer). A $200 United TravelBank request receives no airfare offer credit.
- Walmart baseline: the fictional Double Cash returns $2 on $100. Save a fictional verified 4% in-store Freedom Flex rule: the estimate changes to $4 and survives reload. Walmart.com remains $2 on Double Cash, with no in-store rule applied.
- Close the old Freedom Flex bonus: Finished retains $350/$500 and the closing outcome/date. Start a fictional next offer with a December 8 opening date, $3,000 target and March 8 deadline; original history remains. Reopening the old offer is blocked while the new one is unfinished.
- Assistant **Remember a detail** uses the assistant's current merchant and checkout method.
- Phone-width screenshot importer and shopping flow inspected at 390px, plus desktop layout at 1440px. No page-level horizontal overflow; browser error log empty.

Actual user-specific UA terms and the exact new card/welcome offer were not supplied. No personal offer values were fabricated. The fixture is explicitly fictional. Physical iPhone file selection and live microphone capture were not exercised.

## Version 1.1 browser checks

- Import `tests/fixtures/benefit-sample.png` through the real file chooser: local OCR identifies Freedom Flex, “Monthly dining credit”, $15 and monthly frequency. Save requires review confirmation.
- Record a $5 credit, reload, verify $10 remaining and the dated receipt; undo restores $15.
- Create a November $20 allowance with $8 used: December starts at $20 unused, while November retains $8 used and $12 unrecorded.
- Existing demo cards, offers and earlier custom benefits remain available after upgrading. Editing a custom benefit to end April 16, 2027 saves successfully.
- Save a test card anniversary as `04-16`; its wallet card displays April 16.
- Create a fictional six-month YouTube subscription; recording December 8 payment advances the next date to June 8, 2027.
- Complete a welcome-offer spend target, record the reward-received date and verify it after reload.
- Type “I am booking a 500 dollar flight with United”; the assistant extracts $500, United and travel, and returns the saved-wallet comparison.
- Inspect benefits at 390px and 1440px: no page-level horizontal overflow; browser error log empty.

Live microphone capture, audio playback quality and physical iPhone behavior were not tested. Browser support and speech permissions vary. OCR was exercised with a clear synthetic screenshot, not every issuer layout.

## Original browser flows exercised

- Demo Starbucks $100 direct purchase → $13 estimated winner.
- Log with qualifying-spend consent → $450/$500 welcome-bonus progress, offer reserved and $13 pending in Activity.
- Undo → original bonus progress and offer restored.
- Switch to app reload → $2 base-rate winner; excluded dining offer/category not counted.
- Create a custom 2% card, reload the browser and verify it persists.
- Add a $5 fixed offer with a $20 threshold → $5.40 estimate on a qualifying $20 purchase.
- Export JSON, select that file in Import, inspect replacement counts and restore it.
- Attempt a $60 credit against a $50 benefit → validation error; record $20 → $30 remaining.
- Filter to the other household member → their partner’s benefit is excluded.
- Desktop 1440px and mobile 390px layouts inspected; no page-level horizontal overflow.
- Mobile access to Data & settings verified.
- Browser error log empty after self-hosted fonts and Content Security Policy were added.

## Repeatable manual regression checklist

1. Load the demo (export your real wallet first).
2. Repeat the direct/reload comparison and log/undo sequence above.
3. Add a custom card, offer, category, benefit and bonus. Try invalid dates and limits.
4. Export/import; also try malformed JSON and confirm it does not replace the wallet.
5. In a second tab, edit a record; confirm the first tab cannot overwrite the newer wallet without a reload or explicit restore.
6. Check keyboard navigation, Escape/cancel on dialogs, and narrow/wide screens.
7. Repeat the screenshot fixture and confirm every field before saving; test pasted text and cancel.
8. Review old months, a custom future-ended benefit, card anniversaries and six-month subscription history.
9. Try a voice transcript without an amount and check that it requests one instead of inventing a price.
10. Repeat the offer screenshot, saved merchant rate, checkout isolation and welcome-offer history flows above.
11. Verify the public root and assets return HTTPS 200 and open without authentication.

The automated suite does not replace testing issuer eligibility. No claim is made that example offers are available or that a specific issuer will reimburse a transaction.
