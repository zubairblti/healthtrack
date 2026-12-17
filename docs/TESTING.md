# Verification commands

Start the dedicated MariaDB service and the loopback Next.js development server. Apply migrations, generate the client, and seed reference definitions before running application tests. Import the documented USDA starter catalog before the food catalog browser check.

```powershell
npx --no-install prisma validate
npx --no-install prisma migrate status
npx --no-install prisma generate
npx --no-install tsc --noEmit
npx --no-install eslint .
npx --no-install vitest run
npm run build
```

For the explicitly local browser workflow, use Chromium or set `PLAYWRIGHT_CHANNEL` to an installed browser channel such as `msedge`. Keep the pinned English model at `private/ocr/eng.traineddata.gz` or set `HEALTHTRACK_OCR_DATA_DIR` to its local directory. [Tesseract.js local model setup](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md)

```powershell
$env:HEALTHTRACK_E2E = "1"
$env:PLAYWRIGHT_CHANNEL = "msedge"
node --env-file=.env node_modules/@playwright/test/cli.js test
```

Playwright generates synthetic users, inputs, PNGs and PDFs. It uses only the dedicated local database and removes its test account and associated records. The reset workflow uses a synthetic one-time token and does not send email.
