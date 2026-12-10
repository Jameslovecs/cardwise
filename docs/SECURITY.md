# Security and privacy notes

- No credential fields, bank integration, backend API, telemetry or analytics are present.
- Wallet state remains in the browser’s local storage. It is not encrypted. Other people with access to the same browser profile can read it. Exported backups are plaintext JSON.
- Import validates record shape, values, dates, unique IDs and card/owner relationships. A maximum 5 MB upload is accepted through the UI.
- Rendered user text is HTML-escaped. Record IDs are restricted to safe characters. Source URLs only become links when they use HTTP or HTTPS, and new windows use `noopener noreferrer`.
- Authored app code does not use `eval`. The interface uses system fonts; pinned OCR libraries are served from this site. Content Security Policy restricts scripts, workers and fetches to the same origin; WebAssembly compilation is allowed for OCR. External frames and forms are disabled.
- Screenshot pixels stay in browser memory and are discarded after OCR. Nothing is uploaded or retained as an image. Extracted text is saved only after review. Offers retain a separate original-text field and capture date, both included in plaintext backups. Saved merchant knowledge and welcome-offer outcomes use the same local-only storage. A basic card-number redaction helps, but is not a complete privacy filter; crop sensitive details before selecting an image. OCR model data may be cached in IndexedDB.
- Voice input is opt-in. Browser speech services may process audio online under the browser vendor's policies. Cardwise uses no hosted language model and never transmits wallet state to an AI API. Typing avoids microphone access.
- Screenshot size is limited to 12 MB and 40 million pixels; recognition uses a scaled image, a timeout and a terminated worker. English is the only bundled OCR language.
- Stale tabs cannot overwrite newer saves. Read failures preserve the stored data for recovery rather than overwriting it with a demo.
- `.gitignore` excludes environment files, credentials, local personal data and deployment archives. The public demo is fictitious. No private starter wallet is committed or deployed.
- Static-host access logs are controlled by the hosting provider. External issuer links have their own privacy policies.

Report a security problem privately to the repository owner through GitHub’s available reporting/contact mechanisms. Do not put private wallet data or credentials in a public issue.
