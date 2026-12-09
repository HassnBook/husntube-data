# husntube-data

Public catalogue snapshot for the HusnTube app.

- `scripts/export.mjs` reads the Supabase `mirror` table and writes `catalog.json.gz` and `meta.json`.
- `.github/workflows/export.yml` runs it every 15 minutes and publishes the result with GitHub Pages.

Secrets (never commit them):
- `SUPABASE_SERVICE_KEY` in Settings > Secrets and variables > Actions > Secrets
- `SUPABASE_URL` in Settings > Secrets and variables > Actions > Variables
