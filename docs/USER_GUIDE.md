# Using Cardwise

## Start your wallet

Choose **Create my wallet**, or open **Data & settings → Start an empty wallet**. This replaces the demo after confirmation. In Data & settings, name the cardholders. Profiles organize cards locally; they do not grant access to another person’s device.

Under **My wallet → Add a card**, select a template or enter a custom card. Use the exact product version. You do not need a card number. Enter the annual fee and next renewal if useful.

Reward fields take cash-equivalent percentages. A rate of 4 points per dollar at your assumed 0.8 cents per point means `3.2`. Leave categories blank to use the base rate. Confirm the rates before enabling them. Starter templates include only selected standard categories, not every possible issuer promotion.

If you received a private starter JSON, use **Data & settings → Import backup**. Review the card versions and rate assumptions. Unknown products start with unconfirmed rates and do not invent rewards.

## Add personalized offers

In your bank’s app, inspect an offer and activate it there. In **Offers & benefits → Merchant offers**, record:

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

## Welcome bonuses and benefits

Enter the welcome offer you actually received, including its exact spending deadline. The tracker shows remaining spend and pace. **Update spend** replaces the total, including logged purchases; it does not add a second copy of that spending. The bonus itself is never counted as an immediate reward on a single purchase.

Benefits are tracked per period. Record a credit after it posts. Create a new benefit record for the next month, quarter or year. Benefit credits are tracked separately from the purchase-reward total to avoid automatic double counting.

## Keep a backup

Export JSON under Data & settings. Import restores a complete wallet and replaces the existing one after confirmation; it does not merge two wallets. Store backups privately. A malformed backup is rejected without replacing the current wallet.

Only one tab should edit at a time. If another tab changes your wallet, Cardwise blocks stale writes and asks you to reload. If stored data cannot be parsed, it remains untouched and can be downloaded for recovery from settings.

## What is not automatic

Cardwise does not access your banks, discover new offers, enroll cards, make payments, guarantee reimbursements, reset benefit periods or send background reminders. All deadlines appear inside the app. Confirm terms, rate valuations and merchant eligibility before relying on an estimate.
