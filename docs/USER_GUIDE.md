# Using Cardwise

## Start your wallet

Choose **Create my wallet**, or open **Data & settings → Start an empty wallet**. This replaces the demo after confirmation. In Data & settings, name the cardholders. Profiles organize cards locally; they do not grant access to another person’s device.

Under **Cards → Add card**, select a template or enter a custom card. Use the exact product version. You do not need a card number. Enter the annual fee and next renewal if useful. **Card anniversary** takes month/day, for example `04-16`. Set it separately for each cardholder; the app does not assume their opening dates match. Anniversaries appear on wallet cards and in upcoming reminders.

Reward fields take cash-equivalent percentages. A rate of 4 points per dollar at your assumed 0.8 cents per point means `3.2`. Leave categories blank to use the base rate. Confirm the rates before enabling them. Starter templates include only selected standard categories, not every possible issuer promotion.

If you received a private starter JSON, use **Data & settings → Import backup**. Review the card versions and rate assumptions. Unknown products start with unconfirmed rates and do not invent rewards.

## Everyday navigation

**Today** shows cards, ready offers, remaining benefit allowances and welcome-offer progress. The date list covers the next 30 days. Record posted benefit credits or update bonus spending directly from this screen. Overdue unfinished welcome offers get a separate review link.

On phones, use the bottom bar for **Today**, **Choose card**, **Benefits** and **Offers**. **More** opens Cards, Welcome offers, Activity, Voice & text, and Data & settings. The cardholder selector remains at the top.

On **Offers**, search by merchant, card or cardholder; results update as you type. Combine this with a card filter and status: Ready, Expiring soon (within 30 days), Needs review, Credit pending, Redeemed or Expired. Sort by expiration date, merchant or card name. The Ready filter requires activation, confirmation and a current date; it does not certify every possible purchase. Open **Review** to inspect restrictions. A card's **View offers** shortcut applies its card filter.

## Add personalized offers

In your bank’s app, inspect an offer and activate it there. In **Offers → Merchant offers**, record:

- The card and its owner, exact merchant, title, fixed credit or percentage.
- Minimum spend, maximum credit, dates and permitted payment methods.
- Activation state and your confirmation of the terms.
- A source URL or notes with exclusions.

“Verified” means you have reviewed your account’s terms; Cardwise does not independently verify the offer. Each record represents one qualifying purchase and one redemption. For repeated offers, create a separate record after you verify another redemption is permitted.

## Scan an offer from your phone

1. Take a screenshot in your issuer's iOS app. Include the card name, merchant, reward, spending requirement, expiry and exclusions. Crop private details first.
2. In Cardwise, open **Offers → Scan an offer → Choose screenshot**. Select the image from Photos or Files. Clear English PNG, JPEG and WebP images up to 12 MB are supported; use **Paste text instead** for another format.
3. Review the extracted fields. Cardwise recognizes simple offers such as “United Airlines — spend $200, get $25 back,” but it does not invent missing dates or choose between two cardholders with the same card.
4. Select the eligible checkout methods. Activation and confirmation start unchecked; enable them only after reviewing the issuer's terms and activating the offer with the issuer.
5. Confirm review and save. The original extracted text, capture date, card, amount, dates and editable notes stay in this browser. Reopen the offer to read **Original extracted text**. The image itself is discarded.

Saved eligible offers participate in **Choose a card** and **Voice & text**. An unactivated or unconfirmed offer stays available for review but contributes no credit. Gift cards, TravelBank, portals, cumulative spending and other exclusions still require a human check. A United airfare offer does not automatically match a United TravelBank request.

## Remember merchant eligibility

In **Choose a card**, try **Walmart in store**, **Walmart.com** or **Walmart+ membership**. Expand **Eligibility & saved details** to see dated source guidance, related benefits and what your wallet remembers. Membership credits are separate from merchandise rewards.

Choose **Remember a detail**, or go to **Offers → Saved knowledge**. Select the card, merchant and payment method, then save an eligibility note, a confirmed uncapped cash-equivalent rate, or a base-rewards-only rule. Include what you checked, exclusions, verification date and review date. A note is context only; a confirmed, current rate/base rule changes future estimates for that exact scope. A saved merchant rate replaces category rewards, rather than adding to them. Capped promotions belong in **Category rewards** and one-time credits in **Merchant offers**.

**Activity → Remember terms** can start a note from a purchase with confirmed rewards. Separate any one-time offer credit before entering a reusable card rate. Rules expire for calculation after their review date and stay available for correction. Updating evidence is manual; the app does not browse your accounts or continuously research offers.

Curated Walmart guidance was checked on December 8, 2026 using [Walmart payment methods](https://www.walmart.com/help/article/payment-methods/af059a7587894f2f831a6159cd92d933), [Chase reward categories](https://www.chase.com/personal/credit-cards/rewards-category-faq), [Amex retail eligibility](https://www.americanexpress.com/us/rewards-info/retail.html) and [Walmart+ Platinum terms](https://www.walmart.com/plus/partnerenroll/?programId=amexplatinum&programName=amexplatinum). These sources describe different eligibility questions; verify your specific card and payment method.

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

Use **Add a new card** if needed, then **Track a welcome offer**. New records require the actual account opening date, qualifying-spend amount, reward and exact spending deadline; no opening date or default deadline is invented. Existing records without an opening date remain compatible. The tracker shows remaining spend and pace. **Update spend** replaces the total, including logged purchases; it does not add a second copy of that spending.

Once the spending target is met, the card shows **Awaiting reward**. Use **Mark reward received** after the issuer posts it. The received date is saved separately from spending completion. Edit the offer to correct a date or total. The bonus itself is never counted as an immediate reward on a single purchase.

Received offers move to **Finished**. If an offer expired without a reward or you stopped tracking it, use **Close this offer** and record the outcome/date. Its spending and dates remain in Finished. **Start next offer** opens a fresh tracker without overwriting history. **Reopen tracking** corrects a mistaken closure, provided there is no other unfinished offer on the same card. This only changes the tracker; it never closes or opens a bank account.

## Voice & text

Type a simple request such as “I’m booking a $500 flight with United,” or tap **Speak** in a supported browser. Review the transcript and choose **Compare my cards**. The assistant uses saved card rates, applicable merchant offers, category rules and welcome-offer context. It recognizes common merchants and names already saved in your offers.

Use the cardholder filter to compare only that person’s cards. **Review all cards & assumptions** opens the full comparison so you can correct the category, merchant or payment method. Reloads are handled separately. Airline-specific rates, portal requirements and travel protections are not researched automatically.

**Read answer aloud** uses the browser’s speech synthesis. Speech input may be unavailable or may use your browser vendor’s online service; typing or your phone keyboard’s dictation also works. This entirely free release has no ChatGPT or multi-model API connection and sends no wallet data to an AI service.

## Keep a backup

Export JSON under Data & settings. Import restores a complete wallet and replaces the existing one after confirmation; it does not merge two wallets. Store backups privately. A malformed backup is rejected without replacing the current wallet.

Only one tab should edit at a time. If another tab changes your wallet, Cardwise blocks stale writes and asks you to reload. If stored data cannot be parsed, it remains untouched and can be downloaded for recovery from settings.

## What is not automatic

Cardwise does not access your banks, discover new offers, enroll cards, make payments, guarantee reimbursements, renew custom benefit periods or send background reminders. All deadlines appear inside the app. Confirm terms, rate valuations and merchant eligibility before relying on an estimate.
