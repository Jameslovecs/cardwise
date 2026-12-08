# Setup and deployment

## Free hosting on GitHub Pages

This project is static and requires no paid hosting, database or APIs. GitHub Pages is available for public repositories on GitHub Free. See [GitHub’s documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages).

1. Push the repository to your GitHub account.
2. In **Settings → Pages**, choose **GitHub Actions** as the source.
3. Run the **Deploy Cardwise** workflow, or push to `main`.
4. The workflow tests the source, uploads `dist/`, and deploys it using GitHub’s built-in `GITHUB_TOKEN`. Do not create a personal access token or put credentials into files.

For this repository, the public URL is `https://jameslovecs.github.io/cardwise/`. HTTPS is provided by GitHub. Each origin keeps its own browser wallet; export/import when switching between hosting origins.

The workflow grants `contents: read`, `pages: write` and `id-token: write` only. It uses GitHub-hosted Ubuntu and does not install paid services. Public-repository standard Actions runners and Pages do not require a paid plan for this setup, subject to GitHub’s usage policies.

## Sites mirror

The project also has a Sites deployment. `.openai/hosting.json` contains its public project ID and points to `dist/`; the ID is not a secret. Source changes must be synchronized, packaged and published through the Sites workflow. A GitHub push updates GitHub Pages; it does **not** update the Sites mirror automatically.

For a fork intended to create a separate Site, remove the existing project identity and register a new Site rather than publishing into the original project. Keep any short-lived deployment credential in memory only; never commit it.

## Other static hosts

Upload the contents of `dist/` as the web root. There is no build command. Relative asset URLs and hash routes support either a root domain or a subdirectory. Include all of `vendor/ocr/`, including the compressed English model and embedded WebAssembly core. Keep the app on HTTPS for browser voice features; localhost is acceptable for development. A local server is necessary for ES modules; do not open `index.html` using `file://`.

## Local development

```sh
npm start
npm run check
```

The local server binds only to `127.0.0.1`, defaults to port 4173 and serves `dist/`. Set `PORT` if needed. No package installation is required.

## Updates and rollback

1. Edit the files in `dist/`.
2. Run `npm run check` and the manual flows in `docs/VERIFICATION.md`.
3. Commit and push to `main`.
4. Inspect the Deploy Cardwise workflow for completion.

Revert the source commit and push to roll back. Data schema version 1 is stable; schema changes must include an explicit migration and tests before deployment. Never silently reset a wallet during an update.
