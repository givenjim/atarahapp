# GAPS: what is not verified, not built or only partly true

Honest register of open gaps. Statuses: NOT RUN (written, never executed) · NOT VERIFIED (built, no evidence yet) · MOCKED (a stand-in is used) · PARTIAL (works in part) · NOT BUILT · BLOCKED (needs something outside the code) · DEFERRED (deliberately later). Update this file whenever a gap closes or opens. `docs/PROGRESS.md` holds the milestone register; this file holds what is still missing inside "Done".

## Phase 1: Core member experience (P1-M1 to P1-M12)

Last updated 2026-11-26. The Phase 1 gate (`PHASE 1 CORE MEMBER EXPERIENCE REQUIREMENTS COMPLETE`) has **not** been announced and no Phase 1 gate report exists, because of the gate blockers below.

### A. Gate blockers (must close before the gate is announced)

| #   | Gap                                                                                                                                                                                                                        | Status    | To close                                                                                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------- |
| A1  | The five end-to-end journeys (`apps/mobile/integration_test/journey_*_test.dart`) were written and analysed clean but never executed. Selectors and labels will likely need fixes on the first run.                        | NOT RUN   | Run them on the Tether Pixel 6 emulator (one is now installed) against the real backend, in light and dark.  |
| A2  | Journey (d) moderation outcome is a manual two-part check (needs the admin console and its second factor).                                                                                                                 | PARTIAL   | Run with `ATARAH_MODERATION_RESOLVED=true` and `ATARAH_REPORTER_EMAIL` after a moderator decision.            |
| A3  | Performance budgets (p95 under 300 ms reads, under 600 ms writes on the 50,000-post volume seed) are not confirmed. The last full run, on a busy machine, missed `GET /community/feed` (328 ms first page, 596 ms next page), `GET /search` all kinds (614 ms) and `GET /creatives` (637 ms). A quieter earlier run met feed and people search; all-kinds search was 815 ms before the post-search fix. | NOT VERIFIED | Re-run `scripts/perf/` on an idle machine; add indexes if a miss persists. Results go in `docs/PERFORMANCE.md`. |
| A4  | Backup and restore into a scratch database: `scripts/db-backup-test.sh` is written, never executed.                                                                                                                         | NOT RUN   | Run once and record the result in `docs/DEVELOPMENT.md`.                                                      |
| A5  | Four endpoints are built under other paths than Master Prompt Appendix A lists: `PUT /learning/{id}/progress` (built on the lessons path), `/learning/lessons/{id}/playback` (built as `/video`), `GET /help/articles`, `GET /admin/courses/*`. Recorded as deviations by the audit script. | OWNER TO CONFIRM | Owner confirms each, or the paths are renamed.                                                |
| A6  | Phase 1 gate report not written.                                                                                                                                                                                           | NOT DONE  | Write after A1 to A5 close.                                                                                   |

### B. Unverified (built, no evidence yet)

| #   | Gap                                                                                                                                                              | Status       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| B1  | Every screen in light and dark on a device against the real backend, as the gate requires. Layout is checked only in widget tests and goldens at 390 x 844.        | NOT VERIFIED |
| B2  | Cold start time and list-scroll smoothness. A release build now runs on the emulator, but nothing has been measured.                                             | NOT VERIFIED |
| B3  | TalkBack (a real screen reader). Accessibility is covered by automated tests on 53 screens only.                                                                 | NOT VERIFIED |
| B4  | On-screen text contrast. Token pairs are asserted on every run; per-screen pixel sampling is opt-in (`--dart-define=A11Y_CONTRAST=true`) and the false positives were not triaged. `muted` stays at 4.44:1 (known spec value). | PARTIAL      |
| B5  | The admin console screens (dashboard, users, analytics, settings, jobs, broadcasts, help, legal, privacy log) have not been run against a live API or viewed in a browser. Response shapes come from reading the backend DTOs. | NOT VERIFIED |
| B6  | Playwright specs for the admin console (`operations-flow`, `broadcasts-help-flow` and earlier) are written and not run. Their selectors and the `SUPER_ADMIN` fixture role key are unconfirmed.                      | NOT RUN      |
| B7  | The sign-in field cursor fix (single-line text is now centred by padding) and the emulator slow-loading fixes were applied and rebuilt, but the owner has not confirmed the result on screen.                     | NOT VERIFIED |
| B8  | Analytics events are verified through the event bus and the registration database trigger, not through a real signed-in app session. The dashboard's course-completions count is checked only for the table-absent guard and the live table, not against real completions. | PARTIAL      |
| B9  | One integration test (`opportunities.int-spec.ts` link health) failed once under load and passes 21/21 alone. Treated as a flake, not investigated.                                                              | OPEN         |
| B10 | Performance numbers are local only (Windows, Docker, throttling off). They are not production latency. Post search disables nested loops inside its transaction; this is untested on a much larger members table.   | PARTIAL      |

### C. Mocked or partial because of missing external pieces

| #   | Gap                                                                                                                                                                  | Status  | Needs                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------ |
| C1  | Push notification delivery. Only the tap-routing abstraction is tested.                                                                                              | MOCKED  | Firebase (FCM) credentials from the owner.             |
| C2  | Two-step verification by phone. Tested against a fake verifier behind an interface.                                                                                 | MOCKED  | A real Supabase MFA run with a phone.                  |
| C3  | Skill Lab video and embeds (YouTube, Vimeo) never played for real. Tests use fake players. The 720p transcode needs ffmpeg, which is installed in the container image but not on the dev PC. The demo has no real video. | PARTIAL | Upload a real video and play it on a device; ffmpeg.   |
| C4  | SMS provider, production SMTP, and the staging and production Supabase projects.                                                                                     | BLOCKED | Owner to supply (P1-M6 items).                         |
| C5  | Phase 1 gate checks that depend on staging or production environments.                                                                                               | BLOCKED | C4.                                                    |

### D. Features not built or incomplete (Phase 1 scope)

| #   | Gap                                                                                                                                                                                       | Status    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| D1  | Saving a person from mobile. The API saves a creative by profile id; mobile has no way to get it. The People bookmark opens "Soon". The API should accept a handle or expose the id.        | NOT BUILT |
| D2  | The activity-visibility privacy setting is stored but nothing enforces it.                                                                                                                | NOT BUILT |
| D3  | Skill Labs: instructor self-service routes (`learning.content.manage.own`) are not built; staff assign an instructor. "New Skill Lab recommended" notifications are not sent (the hub recommends instead); the only learning notification is the certificate. | NOT BUILT |
| D4  | Premium gate shows "See Pro" with no price, because the membership endpoint is not readable yet; "See Pro" opens Soon · P2.                                                               | PARTIAL   |
| D5  | The practice box's "Add to portfolio" opens the project editor with the skill prefilled, but the editor saves a draft only after the first edit.                                           | PARTIAL   |
| D6  | My learning loads the first 50 items per tab, with no paging. The admin Help articles list loads the first 100, with no paging.                                                            | PARTIAL   |
| D7  | Offline: the cache keeps the Passport, the first page of saved opportunities, and lessons already opened. Marking complete, enrolling, applying, posting and opening external links need a connection. | PARTIAL   |
| D8  | Admin broadcasts: the details page shows recipient count, status and times only. The API has no per-channel counts (push, email, read).                                                    | NOT BUILT |
| D9  | Admin legal documents: no get-one endpoint (the detail page reads the full list), and no diff against the previous version.                                                                | PARTIAL   |
| D10 | Admin help and FAQ reorder swaps two sort orders in two requests; a failure between them can leave two entries sharing an order (the next move repairs it).                                | PARTIAL   |
| D11 | Admin: the old `suspendUserAction` in `src/app/actions.ts` is unused; the suspend call uses an untyped wrapper until the client is regenerated; the dashboard has no auto-refresh.        | CLEAN-UP  |
| D12 | Journeys, goldens and screens use the dev demo data; the welcome screen still shows placeholder prototype artwork (`p_zuri.png`, `p_amani.png`) until licensed brand imagery arrives.       | PARTIAL   |
| D13 | The "✓ Atarah Course" mark renders as a small icon-like glyph; needs a look in the app.                                                                                                   | OPEN      |

### E. Performance and quality debts (deferred)

| #   | Gap                                                                                                                                                                    | Status   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| E1  | The community feed, notifications, Explore, Search, My learning and People use eager `ListView(children: …)` over pages of about 20 rows, not lazy builders.            | DEFERRED |
| E2  | Network images use `NetworkImage` with no disk cache. Avatars cap decoding at 1024 px. The welcome PNGs (139 KB and 162 KB) are bundled unresized.                     | DEFERRED |
| E3  | The `muted` colour token is 4.44:1 against its background (spec value, just under 4.5:1).                                                                              | KNOWN    |
| E4  | Golden-test failure images (`apps/mobile/test/**/failures/*.png`, about 14 files) were committed on the `phase-2` branch. They are clutter, not secrets; add `failures/` to `.gitignore` and remove them. | CLEAN-UP |

### F. Hosting and environments

| #   | Gap                                                                                                                                                                                                                                         | Status    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| F1  | The hosted dev API runs on **Render's free plan** (`https://atarah-api.onrender.com`, Frankfurt, 512 MB). It sleeps after about 15 minutes idle (the first request then takes 30 to 50 seconds), and the background worker runs inside the same container, so queued jobs pause while it sleeps. Fix built 2026-11-30: with `ATARAH_KEEP_ALIVE_MINUTES=10` (set in `render.yaml`) the API pings its own public `/health/live` every 10 minutes, which keeps the free plan awake without another account. It takes effect once deployed; a restart or redeploy still starts with a slow first request. Free instance hours (750 a month) cover one always-on service. | PARTIAL   |
| F2  | The 512 MB limit may be too small for the API and worker together under load. If it runs out of memory, the worker has to move off or the plan has to be paid.                                                                               | WATCH     |
| F3  | Railway (the earlier host) has an expired trial and is down. The old API address in any earlier APK no longer answers; the current APK points at Render.                                                                                   | RETIRED   |
| F4  | The tester APK is a release build that is debug-signed and for sideloading only. Store signing and publishing are out of scope for the dev environment.                                                                                    | KNOWN     |
| F5  | The hosted dev database carries all 28 migrations: the five earlier Phase 2 ones (payments, marketplace, mentorship discovery, verification, CV) from 2026-11-20, and membership and mentorship booking applied 2026-11-30 at the owner's request (reference seed re-run, no demo data). The Render API only has this code after it deploys from `main`; Phase 2 feature flags are still off in the hosted database. They were built outside this Phase 1 work and have only been read, not tested, here. | PARTIAL   |
| F6  | The hosted dev environment is not staging or production. It holds demo data and a showcase account.                                                                                                                                          | KNOWN     |

### G. Security and housekeeping

| #   | Gap                                                                                                                                                                                                                              | Status |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| G1  | The showcase account password was written in chat and passed on command lines. It is not in the repo, but rotate it before the account is shared more widely.                                                                    | TO DO  |
| G2  | `apps/backend/.env.render`, `.env.cloud` and `apps/mobile/env.prod.json` hold real values. They are git-ignored; keep it that way and run the secret scan (`.gitleaks.toml`) before each push.                                   | WATCH  |
| G3  | Three Auth settings are platform limits, not matches to §5.5: recovery codes expire in 10 minutes (spec 15), there is no config key for SMS code expiry, and local auth rate limits are raised for tests. (check-auth-config: 20 pass, 3 warn, 0 fail.) | KNOWN  |
| G4  | `git` shows `main` diverged from GitHub's `main` (a different P1-M5 commit with different files exists on the remote). Phase 2 and Phase 1 work currently sit on the `phase-2` branch. Reconcile deliberately; do not force-push.   | OPEN   |

## How to close a gap

Change its status and add the evidence (test name, command and date) in the same edit. If a gap turns out to be a deliberate product decision, move it to `docs/DECISIONS.md` and delete it here.
