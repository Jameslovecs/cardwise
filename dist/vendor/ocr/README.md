# Vendored OCR assets

Cardwise serves these pinned assets locally; screenshots never go to an OCR server. The engine and English model load only when a user chooses a screenshot.

| Files                                   | Source                                                                            | Version       | License                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------- |
| `tesseract.esm.min.js`, `worker.min.js` | [Tesseract.js](https://github.com/naptha/tesseract.js) npm distribution           | 7.0.0         | Apache-2.0, `LICENSE-tesseract.md`; bundled notices in `worker.min.js.LICENSE.txt` |
| `core/tesseract-core-lstm.wasm.js`      | [Tesseract.js core](https://github.com/naptha/tesseract.js-core) npm distribution | 7.0.0         | Apache-2.0, `LICENSE-core.txt`                                                     |
| `lang/eng.traineddata.gz`               | [`@tesseract.js-data/eng`](https://github.com/naptha/tessdata), `4.0.0_best_int`  | 1.0.0 package | Apache-2.0 upstream language data, `LICENSE-language.txt`                          |

The core includes its WebAssembly bytes, so it needs no companion `.wasm` fetch. The integer English model is about 2.8 MB. All runtime paths are set explicitly in `../../ocr.js`; no CDN URL is used. Files are unmodified upstream distribution assets. Devtools may request optional source maps that are not included.

To update, inspect upstream release notes and licenses, replace the pinned assets from npm, and repeat the real screenshot test documented in `docs/VERIFICATION.md`. Do not add external model or worker URLs without reviewing the privacy contract and Content Security Policy.
