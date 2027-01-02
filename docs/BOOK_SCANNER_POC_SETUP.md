# Task 020.2 — OpenAI scanner POC

The production app remains demo-only. Real recognition is available only in explicitly enabled non-production environments; the server also rejects Vercel production requests. No books/photos/results are persisted in the POC.

## Preview setup (manual)

1. Review and execute [008_book_scanner_poc_quota.sql](database/migration/008_book_scanner_poc_quota.sql) in Supabase SQL Editor. It creates a new RLS-protected counter and a narrowly scoped RPC only; it does not modify books, users or existing records. No counter is reset when re-running the migration. Confirm the table has no grants for anon/authenticated and the RPC can execute only as authenticated. Missing migration or a quota failure blocks calls.
2. On the OpenAI API platform, check the API balance and create a restricted project API key for the Responses endpoint. Do not share the key in chat or commit it.
3. In Vercel project settings add **Preview only** `OPENAI_API_KEY` and `BOOK_SCANNER_LIVE_ENABLED=true`. No NEXT_PUBLIC_ prefix. Redeploy the PR Preview. Do not set these variables for Production.
4. Sign in, open Books → Book scanner → AI recognition (test), choose a photo, consent to the transfer, and explicitly start recognition. Verify OpenAI usage on the dashboard.
5. Turn off the flag and redeploy after the test if desired. The demo remains available at all times.

## Limits and expected cost

Fixed model `gpt-5.4-mini-2026-03-17`, current official standard list price $0.75 per 1M input and $4.50 per 1M output tokens (verify before activation). High detail, 2048-pixel longest edge, 2 MiB JPEG, one image/request, no tools, at most 2,000 output tokens and 24 candidates (one in single mode). Browser re-encoding strips original EXIF. The server validates JPEG envelope and frame dimensions, not full pixel integrity.

For the high-detail patch budget of at most 2,500 × 1.2 image tokens, image input is estimated at up to $0.00225, plus prompt/schema input and up to $0.009 output. Twenty attempts should be comfortably below the planned $1 test budget under these standard prices, but this is an estimate, not a provider-side hard dollar cap. Taxes, price changes, project settings or other API usage are not included. The database hard caps this app globally at 10 attempts per UTC day and 20 total, atomically, shared across sessions and deployments using the same database. No auto retries or refunds on timeout/provider failure. No authenticated client can reset the counter. An authenticated user could exhaust the quota by calling the reservation RPC directly, but this does not contact OpenAI. To run more than 20 tests, review usage and approve a new limit explicitly; do not auto-reset. Use a project with an appropriate spend alert and monitor actual usage.

OpenAI Responses uses `store: false`; this opts out of application-state storage but is not a zero-retention guarantee. Standard abuse-monitoring retention may apply. Photos are sent only after explicit consent, never saved by Apus and never logged by the scanner. Model output is a draft, not guaranteed correct. No data other than the optimized image and static extraction instructions is sent to OpenAI.

Official documentation checked: [model](https://developers.openai.com/api/docs/models/gpt-5.4-mini), [vision](https://developers.openai.com/api/docs/guides/images-vision), [structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [data controls](https://developers.openai.com/api/docs/guides/your-data), [Vercel request limits](https://vercel.com/docs/functions/limitations).

## Manual acceptance

- Preview without key/flag: demo works, direct API request blocked. Production never enables live scan.
- With migration and Preview-only env vars: sign in, select AI mode, choose one image; no request before consent.
- Try one modern readable Hungarian book, then a small shelf section. Verify accents, unknown values, editability and no automatic saving.
- Try unreadable image, provider error and invalid file, verify helpful errors and no retries. Real scans consume reservations even on provider failure.
- Verify direct unauthenticated and cross-origin requests cannot call the provider; check RPC limits separately in a non-production DB or inspect counters in SQL Editor. Do not intentionally exhaust the live quota just to test it.
- Record actual model usage and recognition quality; evaluation on a larger representative sample belongs to 021.1. Do not activate production recognition or start batch saving in this task.
