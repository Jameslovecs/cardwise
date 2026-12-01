# Release verification

Verified locally on December 1, 2026. No real transactions or bank connections were used.

## Automated checks

`npm run check` passes JavaScript syntax checks and **46 Node tests** covering:

- Direct purchase versus reload, minimum spend, fixed/percentage offer caps.
- Expired, future, unactivated, unverified, pending and redeemed offers.
- Inclusive dates and household ownership filters.
- Unconfirmed card rates, partial/exhausted/unlimited category caps and competing rules.
- Single-offer selection and no welcome-bonus double counting.
- Purchase log/undo accounting, including cap and bonus deltas.
- Invalid amounts, safe merchant matching and daylight-saving date boundaries.
- Backup round trips and rejection of invalid types, dates, IDs, values and references.
- Attribute-injection IDs and attempts to log future purchases.

## Browser flows exercised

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
7. Verify the public root and assets return HTTPS 200 and open without authentication.

The automated suite does not replace testing issuer eligibility. No claim is made that example offers are available or that a specific issuer will reimburse a transaction.
