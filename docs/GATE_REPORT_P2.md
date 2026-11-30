# Phase 2 gate report (Premium, Economy & Trust)

Date: 2026-11-26. Status: **PARTIAL. The gate `PHASE 2 PREMIUM, ECONOMY & TRUST REQUIREMENTS COMPLETE` is NOT announced.** All eight milestones are built; what is missing needs credentials or an emulator that this machine does not have. Nothing was deployed, pushed or committed.

## Gate checks

| #   | Gate check (Master Prompt P2-M8)                                                          | Status            | Evidence and what is missing                                                                                                                                                                                                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | All Phase 2 screens match the prototype and work on the emulator against the real backend | PARTIAL           | Screens exist and are covered by widget tests, dead-UI audit and goldens (flutter test 1202 passed, 0 failed, 106 skipped). **No emulator run:** `integration_test/journey_phase2_test.dart` is written and analysed, NOT RUN. Prototype match was not compared on a device. Saved "Listings" row still opens Soon P2 (owner decision). |
| 2   | Sandbox payments verified end to end with real provider callbacks                         | BLOCKED           | No Daraja credentials (consumer key and secret, shortcode, passkey, a public HTTPS callback URL). Tests run the real Daraja adapter and webhook against a fake Safaricom. Card provider: no provider chosen, Card stays behind `card-payments`.                                                                                         |
| 3   | Every premium action is denied server-side without the entitlement                        | PASS              | `entitlements-audit.spec.ts` lists every `@RequiresEntitlement` route (slots, booking, verification starts) and service gates (verification start, edit and submit; mentorship hub; learning), and `membership.int-spec.ts` replays the list over HTTP. The marketplace and CV have no premium routes by design.                        |
| 4   | Ledger totals reconcile for all test journeys                                             | PASS              | `phase2-journeys.int-spec.ts`: journeys (a) to (f) at HTTP level, ledger integrity (payments minus refunds equals ledger gross, fee plus net equals gross) asserted after each, including a 50% late-cancel refund before and after finance confirms the payout. 6/6.                                                                   |
| 5   | All tests, lint, typecheck, format and builds pass; docs and register current             | PASS (with notes) | See the run list below. Notes: gitleaks reports 2 findings, both the fake callback token constant in `test/payments.int-spec.ts` (a test fixture, not a secret). `next build` warns that the admin Next.js version has a known advisory (upgrade before production).                                                                    |

## Runs this session (all to completion)

| Check                                                                                | Result                                                                                                                     |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Migrations from an EMPTY local database (public schema dropped), timestamp order     | All 28 applied, including `20261120010000` to `20261120070000`; `check-rls` OK (so `membership_events_immutable` is fixed) |
| Backend unit                                                                         | 31 suites, 435/435                                                                                                         |
| Backend integration, every suite, in band, after the empty-database rebuild and seed | 34 suites, 519/519 (includes authz matrix, database, payments, cv, finance, journeys)                                      |
| `check-rls`, `check-rate-limits` (98 explicit limits), `check-api-coverage --final`  | OK (125 inventory: 110 present, 15 deviations, 0 missing; Dart client knows every operation)                               |
| `tsc --noEmit` backend and admin, eslint admin                                       | clean                                                                                                                      |
| Admin vitest, `next build`                                                           | 401/401; build OK (Finance routes present)                                                                                 |
| Web vitest                                                                           | 7/7                                                                                                                        |
| `flutter analyze`, `dart format`, `flutter test`                                     | clean, clean, 1202 passed / 106 skipped / 0 failed                                                                         |
| `check-colors`, `check-brand`, prettier on the whole repo                            | OK                                                                                                                         |
| gitleaks (git history)                                                               | 2 test-fixture findings as above                                                                                           |

## Known failures triaged

- Admin tsc error in `community/[id]/page.tsx`: fixed with a local type in `moderation-api.ts`. Root cause is two backend DTO classes named `AdminCaseDetailDto` (verification and community) colliding in OpenAPI: rename one in a later change.
- `account_test` activity, `profile_test` mentor and seller tools, `portfolio_test` Verify, `learning_test` gate button: stale expectations (mentorship, verification and the price on the gate button are live). Updated.
- Goldens: brand sheet (x4) and onboarding-done (x2) regenerated. Justified: the logo and splash gradient changed in the Phase 1 brand commit and these goldens were never refreshed. No other golden was changed.
- `payments.int-spec` "refuses a purpose nobody sells yet": now uses VERIFICATION. `database.int-spec` category seeding, `cv.spec` PDF test and `check-rls`: pass.
- Import-order lints in `app_router.dart` and `mentorship_test.dart`: fixed.
- M2 migration edit: the owner's brief records that 20261120020000_membership_scholarships was edited after it was first written (to fix membership_events_immutable). Its content was not re-diffed by this milestone; what was verified is that the full migration set applies cleanly to an empty database and check-rls passes. A database that applied an earlier version of that migration must be checked or rebuilt (none is hosted yet).

## Not fixed / pending owner

- Security: P2M8-06 (fresh authenticator for the old mentor payout CSV route; the console should call `/admin/finance/payouts.csv`), P2M8-08 (non-success callbacks are not confirmed by a status query), P2M8-09 (unsigned Daraja callbacks; set the IP allow-list), P2M8-10 (mentor email in payout report), P2M8-11 (no step-up for staff cancel and verification decisions). Details in `docs/SECURITY.md`.
- Owner decisions: the "Under review" pill in `skills_screen.dart` (an earlier edit was rejected; the file currently contains it and was not touched by this milestone); the Saved "Listings" tab still opens Soon P2 although the marketplace is live; a dedicated FINANCE_ADMIN role (needs an enum migration); commission placeholder 0%.
- Mobile on-device journeys and prototype comparison; live Daraja sandbox; card provider.

## Render deploy impact (informational only; nothing was deployed)

- **New environment variables:** `ATARAH_MPESA_ENV`, `ATARAH_MPESA_CONSUMER_KEY`, `ATARAH_MPESA_CONSUMER_SECRET`, `ATARAH_MPESA_SHORTCODE`, `ATARAH_MPESA_PASSKEY`, `ATARAH_MPESA_CALLBACK_TOKEN` (32+ characters), `ATARAH_MPESA_CALLBACK_BASE_URL`, `ATARAH_MPESA_CALLBACK_IPS` (when Safaricom supplies them), `ATARAH_PAYMENTS_ENCRYPTION_KEY` (base64, 32 bytes), `ATARAH_PDF_BROWSER_PATH` (optional), `ATARAH_TRUST_PROXY` (set 1 behind Render's proxy). Keep `ATARAH_MPESA_ENV=sandbox` until production go-ahead.
- **Migrations, in order:** `20261120010000_payments_foundation`, `20261120020000_membership_scholarships`, `20261120030000_marketplace_foundation`, `20261120040000_mentorship_discovery`, `20261120050000_mentorship_booking`, `20261120060000_verification`, `20261120070000_creative_cv` (after the Phase 1 migrations). Then run the seed (new permissions including `finance.*`, plans, entitlements, settings, verification requirements, marketplace categories, flags).
- **Queues and workers:** new BullMQ queues `payments`, `membership`, `mentorship`, `verification` (with the existing `analytics`, `maintenance`); the worker process must run (payment fallback queries, membership lifecycle, booking holds, completion and reminders, verification expiry and 90-day ID purge, CV PDF render `cv-pdf-render`). Worker and API both need the new variables.
- **Feature flags to set (all default off):** `payments-mpesa`, `marketplace`, `mentorship`, `verified-creative`, `skill-verification`, `creative-cv-epk`; `card-payments` stays off.
- **Chromium for PDFs:** the worker image must install Chromium (`/usr/bin/chromium`) or set `ATARAH_PDF_BROWSER_PATH`; without it CV PDF builds fail cleanly with a message.
- **Other:** Supabase Storage needs the private evidence bucket used by verification and scholarships; upgrade the admin Next.js version (advisory warning at build); callback URL must be public HTTPS with the token in the path (do not log proxy paths).
