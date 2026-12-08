# Using Cardwise

## Start your wallet

Choose **Create my wallet**, or open **Data & settings → Start an empty wallet**. This replaces the demo after confirmation. In Data & settings, name the cardholders. Profiles organize cards locally; they do not grant access to another person’s device.

Under **My wallet → Add a card**, select a template or enter a custom card. Use the exact product version. You do not need a card number. Enter the annual fee and next renewal if useful. **Card anniversary** takes month/day, for example `04-16`. Set it separately for each cardholder; the app does not assume their opening dates match. Anniversaries appear on wallet cards and in upcoming reminders.

Reward fields take cash-equivalent percentages. A rate of 4 points per dollar at your assumed 0.8 cents per point means `3.2`. Leave categories blank to use the base rate. Confirm the rates before enabling them. Starter templates include only selected standard categories, not every possible issuer promotion.

If you received a private starter JSON, use **Data & settings → Import backup**. Review the card versions and rate assumptions. Unknown products start with unconfirmed rates and do not invent rewards.

## Add personalized offers

In your bank’s app, inspect an offer and activate it there. In **Offers → Merchant offers**, record:

- The card and its owner, exact merchant, title, fixed credit or percentage.
- Minimum spend, maximum credit, dates and permitted payment methods.
- Activation state and your confirmation of the terms.
- A source URL or notes with exclusions.

“Verified” means you have reviewed your account’s terms; Cardwise does not independently verify the offer. Each record represents one qualifying purchase and one redemption. For repeated offers, create a separate record after you verify another redemption is permitted.

## Add a rotating category

Under **Category rewards**, enter the total rate (not just the increment over base), eligible category, start/end date, spend cap and used spend. Enable it only after activation with the issuer. The app uses the highest eligible total return, not the sum of multiple rules.

If the issuer shares one cap across several categories, update those used-spend totals together manually. The current release does not synchronize separate rules with a shared cap.

## Compare and log

Enter the merchant, amount, category, method and purchase date. The category is an explicit assumption; actual merchant classification is controlled by the issuer. Cardholder filtering limits the recommendation to cards that person can use.

Review the winning card’s breakdown and any excluded offers. Reloading an app is a separate method, with its own exclusions. Do not assume a dining offer covers a stored-value reload.

After paying outside Cardwise, select **Log purchase**. Check the welcome-bonus box only when you know the spend qualifies. Future-dated purchases can be compared but cannot be logged as already completed.

Logging reserves the used offer, updates applicable category spend, and optionally advances a welcome bonus. In **Activity**, confirm the actual rewards when they post. Mark the merchant credit posted separately. **Undo** removes the purchase and reverses its linked updates. For a partial refund, undo and re-log the eligible net purchase after checking the issuer’s treatment.

## Monthly benefits and screenshots

Open **Benefits → Monthly benefits**. Add a benefit manually or choose **Add screenshot**. For screenshot import:

1. Choose one clear English PNG, JPG or WebP image, up to 12 MB. Crop out private information and unrelated benefits first.
2. Wait for local text recognition. The first scan loads about 7 MB of OCR assets from this site; no image is sent to a server.
3. Check the suggested cardholder, benefit name, amount, frequency and notes. If both cardholders own the same card, select the correct one. Missing or unclear details must be supplied manually.
4. Confirm that you reviewed the terms, then save. The image is discarded. You can also use **Paste text instead**.

Choose **Every calendar month** for a monthly allowance. New months get fresh allowances when you open the app, including any months you missed. Earlier amounts and credit history remain intact; unused amounts do not roll over. Use the month selector to review history.

Use **Record credit** only after a credit posts. A credit can post after its benefit period; select the month it belongs to and record the actual posting date. **Credit history → Undo** reverses a mistake. **Already used** records an opening balance and cannot be lower than the dated credit history.

Editing the latest month changes the allowance copied into future months; earlier months remain unchanged. **Stop repeating** keeps existing history and prevents new months. Deleting a repeating benefit removes its entire series after a confirmation.

**Other benefits** holds one-time, annual and custom periods, including existing records from older versions. Those periods do not renew automatically. Benefit credits are separate from purchase rewards and are not added to recommendations automatically.

## Subscriptions

Use **Benefits → Subscriptions → Add subscription** for YouTube, Netflix or other bills. Enter the actual amount, paying card and next billing date. Choose monthly, **every six months**, or yearly. Each subscription has its own schedule; the app does not assume a service always bills twice a year.

After a real payment, **Record payment** stores the receipt and advances the scheduled date one billing period. A six-month bill on April 16 advances to October 16. Month-end schedules retain their original day, with shorter months clamped to the last day. Payment history supports undo. The app never charges your card.

## Welcome offers

Enter the offer you actually received, including the exact spending deadline and optional account opening date. The tracker shows remaining spend and pace. **Update spend** replaces the total, including logged purchases; it does not add a second copy of that spending.

Once the spending target is met, the card shows **Awaiting reward**. Use **Mark reward received** after the issuer posts it. The received date is saved separately from spending completion. Edit the offer to correct a date or total. The bonus itself is never counted as an immediate reward on a single purchase.

## Ask Cardwise

Type a simple request such as “I’m booking a $500 flight with United,” or tap **Speak** in a supported browser. Review the transcript and choose **Compare my cards**. The assistant uses saved card rates, applicable merchant offers, category rules and welcome-offer context. It recognizes common merchants and names already saved in your offers.

Use the cardholder filter to compare only that person’s cards. **Review all cards & assumptions** opens the full comparison so you can correct the category, merchant or payment method. Reloads are handled separately. Airline-specific rates, portal requirements and travel protections are not researched automatically.

**Read answer aloud** uses the browser’s speech synthesis. Speech input may be unavailable or may use your browser vendor’s online service; typing or your phone keyboard’s dictation also works. This entirely free release has no ChatGPT or multi-model API connection and sends no wallet data to an AI service.

## Keep a backup

Export JSON under Data & settings. Import restores a complete wallet and replaces the existing one after confirmation; it does not merge two wallets. Store backups privately. A malformed backup is rejected without replacing the current wallet.

Only one tab should edit at a time. If another tab changes your wallet, Cardwise blocks stale writes and asks you to reload. If stored data cannot be parsed, it remains untouched and can be downloaded for recovery from settings.

## What is not automatic

Cardwise does not access your banks, discover new offers, enroll cards, make payments, guarantee reimbursements, renew custom benefit periods or send background reminders. All deadlines appear inside the app. Confirm terms, rate valuations and merchant eligibility before relying on an estimate.
