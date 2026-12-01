# Security and privacy notes

- No credential fields, bank integration, backend API, telemetry or analytics are present.
- Wallet state remains in the browser’s local storage. It is not encrypted. Other people with access to the same browser profile can read it. Exported backups are plaintext JSON.
- Import validates record shape, values, dates, unique IDs and card/owner relationships. A maximum 5 MB upload is accepted through the UI.
- Rendered user text is HTML-escaped. Record IDs are restricted to safe characters. Source URLs only become links when they use HTTP or HTTPS, and new windows use `noopener noreferrer`.
- JavaScript never uses `eval`, dynamic code execution or third-party runtime scripts. Fonts are served from this site. A meta Content Security Policy disables network connections from application JavaScript and external forms/frames.
- Stale tabs cannot overwrite newer saves. Read failures preserve the stored data for recovery rather than overwriting it with a demo.
- `.gitignore` excludes environment files, credentials, local personal data and deployment archives. The public demo is fictitious. No private starter wallet is committed or deployed.
- Static-host access logs are controlled by the hosting provider. External issuer links have their own privacy policies.

Report a security problem privately to the repository owner through GitHub’s available reporting/contact mechanisms. Do not put private wallet data or credentials in a public issue.
