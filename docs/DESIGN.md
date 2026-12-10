# Cardwise 1.3 design notes

Reviewed December 9, 2026. The redesign focuses on completing recurring tasks with less scrolling and promotional language.

## References

- [CardPointers offer filtering and sorting](https://help.cardpointers.com/article/57-filtering-and-sorting-offers): visible shortcuts for common offer filters, expiration sorting and card-specific browsing. Cardwise adopts these general interaction patterns with its own interface and local data model.
- [MaxRewards product overview](https://maxrewards.com/): the published wallet screenshots put card facts and compact summaries together. Cardwise uses concise card records and a summary strip while keeping its own feature scope.

The references were inspected through their official product pages and screenshots. Their images, code, copy and branding are not bundled in Cardwise. No account was created and no paid feature was enabled.

## Decisions

- Replace slogan headings and decorative card art with plain screen names, dates and records.
- Use system typography, thin borders, modest corner radii and one restrained action color.
- Show current allowances and upcoming deadlines with direct actions. Do not display fictional aggregate savings or values inferred from welcome bonuses.
- Keep offer reward, cardholder, minimum spend, expiry and status on the same row. Smaller screens turn rows into compact records.
- Keep household filtering visible. Use a fixed phone navigation bar for four frequent tasks and a More menu for secondary screens.
- Preserve scanned offer context, original extracted text, monthly history, subscriptions, voice input, backups and all eligibility checks.

## Release boundaries

The product remains a free static website with data in the current browser. This release does not add bank connections, background offer discovery, cloud sync or a paid model API. Existing hashes and backup schema remain supported.
