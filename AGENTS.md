# Cowboy Disco Party

Event website for the Cowboy Disco Party. Static multi-page site (plain HTML/CSS/vanilla JS)
plus a small set of Vercel serverless functions in `api/` backed by Vercel Blob storage.
See `README.md` for the product overview, page list, and standard commands.

## Cursor Cloud specific instructions

### What runs, and what needs secrets

- **Everything runs without secrets:** `npm run dev` serves the pages and `/api/*` at
  `http://localhost:3000` with in-memory storage. The host code is `host`, which opens
  `admin.html`, `poll-results.html` and `plan.html`.
- Large uploads (over 4 MB) go straight from the browser to Vercel Blob, so those need a
  real `BLOB_READ_WRITE_TOKEN` and cannot be tried locally.
- When storage fails, the API answers 503. It never answers with empty results.

### Test

- `npm test` runs the API and site checks (Node's own test runner, no browser). CI runs the
  same. There is no linter and no build step, and there is no `vercel.json`.
- `scripts/smoke-test.py` reads the live site. Set `SITE_URL` to point it elsewhere.

### Optional Python asset toolchain

- `scripts/*.py` that regenerate committed assets (poster, QR codes, signs, planning
  workbook) need `Pillow`, `qrcode`, `openpyxl`, and optionally `fpdf`. These are **not
  installed by default and are not needed to run or develop the site** — the generated assets
  are already committed under `assets/`. Install them only if you need to regenerate assets.
