# Atarah — Decisions Log

Dated, numbered entries (Master Prompt §9.2). Format: decision, context, options, choice, reason, impact.

## DEC-001 — Start from an empty workspace; no repository assessment

- **Date:** 2026-10-17
- **Context:** P0-M1 asks for `docs/REPO_ASSESSMENT.md` only when a CREA-8 repository already exists. The working directory contained only the design zip.
- **Options:** (a) write an empty assessment; (b) skip it and say why.
- **Choice:** Skip; this entry is the record.
- **Impact:** None. No existing code to reuse or migrate.

## DEC-002 — `just` instead of `make` on the Windows host

- **Date:** 2026-10-17
- **Context:** P0-M1 asks for a root `Makefile` or `justfile`. The development machine is Windows 11 without `make`.
- **Options:** Install GNU make (via Chocolatey/Scoop), or use `just`.
- **Choice:** `justfile` (installed with `winget install Casey.Just`). Recipe names use hyphens (`db-migrate`, `gen-api`) because `just` does not allow `:` in recipe names. The `pnpm` root scripts (`pnpm db:migrate`, `pnpm gen:api`) keep the colon names from the Master Prompt.
- **Impact:** Anywhere the prompt says `make setup` read `just setup`.

## DEC-003 — Brand check implemented in Node, with a shell wrapper

- **Date:** 2026-10-17
- **Context:** §P0-M2 names `scripts/check-brand.sh`. The host is Windows PowerShell.
- **Choice:** Implementation in `scripts/check-brand.mjs` (runs everywhere); `scripts/check-brand.sh` is a two-line wrapper for Linux CI.
- **Impact:** CI calls `scripts/check-brand.sh` on Linux; developers can run `pnpm check:brand`.

## DEC-004 — Dart workspace tooling: no Melos until a second Dart package exists

- **Date:** 2026-10-17
- **Context:** P0-M1 says "Melos (or a documented script) for Dart". At P0-M1 there is exactly one Dart package (`apps/mobile`); the generated Dart API client arrives with P0-M3/P0-M7.
- **Choice:** Use documented `just` recipes that run `flutter` commands in `apps/mobile`. Revisit adding Melos when `packages/api-contracts` ships a Dart client package.
- **Impact:** None functionally.

## DEC-005 — Package manager version

- **Date:** 2026-10-17
- **Context:** `npm i -g pnpm` installed pnpm 12.14.0 on this machine (Node 26.5.0).
- **Choice:** Pin `packageManager: pnpm@12.14.0` and `engines.node >= 22` in the root `package.json`; `.nvmrc` says 22 (the LTS line the backend will target). Record any incompatibility found with Node 26 here.
- **Impact:** Contributors need pnpm 12 and Node 22 or newer.

## DEC-006 — Master Prompt stored verbatim

- **Date:** 2026-10-17
- **Choice:** `docs/MASTER_PROMPT.md` is a byte-for-byte copy of `ATARAH_MASTER_PROMPT.md` supplied by the product owner. It is excluded from Prettier and from the brand check (it names "CREA-8" as history).

## DEC-007 — Product identifiers assumed (owner decisions #1 in Master Prompt §12)

- **Date:** 2026-10-17
- **Context:** Production domain and app IDs are owner decision #1; the prompt names defaults.
- **Choice:** Domain `atarah.app`; Android `applicationId` `app.atarah.mobile` (flavours `.dev`, `.staging`); iOS bundle ID `app.atarah.mobile`; Dart package `atarah`; npm scope `@atarah`. Applied when each project is scaffolded (mobile in P0-M7).
- **Impact:** Flagged in every gate report until the owner confirms.

## DEC-008 — P0-M2 rename scope

- **Date:** 2026-10-17
- **Context:** No legacy code exists (DEC-001), so there is nothing to rename in source. The retired working name survives only in the owner-supplied specification documents under `design/prototype/uploads/` and in this log's history notes.
- **Choice:** Enforce the new name from the first file: every identifier is created as Atarah, and `scripts/check-brand.mjs` guards against regressions. P0-M2 is therefore "convention + guard", not a bulk rename.

## DEC-009 — Dev object storage: S3-compatible server instead of MinIO

- **Date:** 2026-10-17
- **Context:** §5.1 and P0-M9 name MinIO for local storage. On the dev host, `minio/minio` and `minio/mc` are not pullable from Docker Hub, and `quay.io/minio/*` returned 401 / no manifest.
- **Options:** Keep trying MinIO tags; use another S3-compatible server; skip local storage.
- **Choice:** `zenko/cloudserver` (Scality, S3-compatible) in `infrastructure/docker-compose.yml`. Bucket creation moves from a compose init container to the backend storage module (idempotent `ensureBuckets` on startup in non-production).
- **Impact:** The backend only uses the S3 API (path-style addressing, signed URLs), so MinIO or any S3 service remains a valid drop-in for staging and production. Revisit if the owner wants MinIO specifically.

## DEC-010 — Offset host ports for local services

- **Date:** 2026-10-17
- **Context:** Other local projects on the dev host (including earlier-named containers) already bind 5432 and 6379.
- **Choice:** Atarah uses PostgreSQL 55432, Redis 56379, S3 59000, Mailpit SMTP 51025 / UI 58025. Existing containers are left untouched.
- **Impact:** `.env.example` and the compose file use these ports; Testcontainers (P0-M3) picks random ports and is unaffected.

## DEC-011 — Health probes live outside `/api/v1`

- **Date:** 2026-10-17
- **Context:** P0-M3 lists `/health/live` and `/health/ready` and separately says the API is under `/api/v1`.
- **Choice:** Probes are served at `/health/live` and `/health/ready` (excluded from the global prefix, hidden from Swagger, exempt from throttling) so orchestrators and uptime checks do not depend on the API version. Responses still use the `{ data }` envelope; a failed readiness check returns 503 with an `EXTERNAL_SERVICE_ERROR` envelope whose `details.checks` names the failing dependency.

## DEC-012 — Backend lint: `consistent-type-imports` disabled for the NestJS app

- **Date:** 2026-10-17
- **Context:** The shared ESLint base enforces `import type` for type-only imports. In NestJS, constructor-injected classes are only used as types in source but are read at runtime through decorator metadata; converting them to `import type` silently breaks dependency injection.
- **Choice:** Rule stays on in the shared base (web and admin), turned off in `apps/backend/eslint.config.mjs`.

## DEC-013 — Build and tooling notes (backend)

- **Date:** 2026-10-17
- `tsconfig.build.json` sets `incremental: false`. With `deleteOutDir`, a stale `.tsbuildinfo` made `nest build` skip emitting files, producing a broken `dist/` (found when the worker failed to start).
- Prisma is pinned to 6.x and configured through `prisma.config.ts` (the `package.json#prisma` key is deprecated). Multi-file schema in `prisma/schema/`.
- pnpm 12 blocks dependency install scripts; the allow-list is `allowBuilds` in `pnpm-workspace.yaml`.
- BullMQ connection options are cast (`as unknown as ConnectionOptions`) because BullMQ bundles its own ioredis typings; the object is structurally identical.
- Integration tests stub only the S3 storage adapter (PostgreSQL and Redis are real Testcontainers). The real S3 adapter is exercised against a real S3 server in P0-M9.

## DEC-014 — Enum names that collide with entity names get a `Key` suffix

- **Date:** 2026-10-17
- **Context:** Master Prompt §6.1 names enums `Role`, `MembershipPlan` and `Entitlement`, while P0-M4 also lists entities `Role`, `MembershipPlan` and `Entitlement`. Prisma cannot have an enum and a model with the same name.
- **Choice:** Models keep the entity names; enums are `RoleKey`, `MembershipPlanKey`, `EntitlementKey`. Values are exactly the prompt's. API and UI vocabulary is unaffected.

## DEC-015 — Permissions seed: member defaults, role grants, and where `payment.manage` sits

- **Date:** 2026-10-17
- **Context:** The Roles & Permissions Matrix (specification document) and §6.1 differ: the matrix lets content admins manage opportunities and treats "Admin" as one column; §6.1 says content admins do not manage opportunities or decide verification, platform admins need a separate `payment.manage`, and members are implicit rather than a stored role. §6.1 wins (precedence order).
- **Choice:** `Permission.isMemberDefault` marks what every ACTIVE account holds without a role. Roles carry only additional capabilities. `PLATFORM_ADMIN` has `payment.view` but not `payment.manage`; `SUPER_ADMIN` holds every permission including `payment.manage`. Seeded permission keys are `resource.action`; the exact set is in `prisma/seed/data/access.ts` and is asserted by tests.
- **Impact:** A way to grant `payment.manage` to a specific non-super admin (per-user permission grants) is not modelled yet; revisit in P2-M1 when payments land and the owner confirms who handles finance.

## DEC-016 — Taxonomy seed scope

- **Date:** 2026-10-17
- **Choice:** Skills, interests and development areas are seeded exactly as the prototype lists them (general skills, `disciplineId` null); per-discipline skill lists are left to admins, as the prompt says. Towns are not seeded. County codes are Atarah-assigned three-letter identifiers (e.g. NBI, MSA, KSM, NKR) and are permanent once used in a Passport number.
- Learning and marketplace category tables, and `LegalDocument`, are created in the baseline (earlier than the milestones that use them) so the reference seed can include them as P0-M4 requires. Help-article placeholders are seeded in P1-M9 with `HelpArticle`.
- Settings values for owner decisions (#7 commission 0 %, #8 marketplace fee 0 %, #9 Pro price, #10 scholarship 6 months, #11 SLA 5 days, #15 support email) are the prompt's stated defaults and remain flagged for the owner.

## DEC-017 — Backend tests run Jest with `--experimental-vm-modules`

- **Date:** 2026-10-17
- **Context:** `otplib` v13 depends on ESM-only crypto packages. Jest's CommonJS module system cannot load them without ESM support. `ts-jest` still compiles our TypeScript to CommonJS.
- **Choice:** `pnpm test`, `test:unit` and `test:integration` invoke `node --experimental-vm-modules node_modules/jest/bin/jest.js`. Running plain `npx jest` fails on suites that import `otplib`.
- **Alternative rejected:** a hand-written TOTP implementation (more code to get wrong in a security path).

## DEC-018 — API is bearer-token only; cookies live in the Next.js servers

- **Date:** 2026-10-17
- **Context:** §5.5 says web and admin use `httpOnly`/`Secure`/`SameSite=Lax` cookies with CSRF protection.
- **Choice:** The NestJS API never sets cookies. The web and admin Next.js servers (BFF) call the API with the bearer token and keep the access and refresh tokens in `httpOnly` cookies themselves, adding CSRF protection on their own mutating routes (P0-M8). This keeps one authentication mechanism in the API for mobile, web and admin.

## DEC-019 — Auth behaviour details the prompt leaves open

- **Date:** 2026-10-17
- Sign-up returns `409 CONFLICT` with `details.reason = ACCOUNT_EXISTS` and a per-field message (the prototype shows "An account with this email already exists. Sign in instead?"). This is the one place existence is revealed; sign-in, resend, verify and forgot-password never reveal it.
- Signing in to an unverified account with the right password sends a fresh code (cooldown permitting) and returns `403 VERIFICATION_REQUIRED` (`details.reason = ACCOUNT_NOT_VERIFIED`) so the app can open the verify screen.
- Refresh tokens get a 10 second reuse grace window so a client retrying a refresh does not destroy its own session (DEC-020 describes the attack path).
- `Session.approxLocation` stays empty until a GeoIP source is chosen (P1-M9, Security screen). IP and user agent are stored.
- Admin refresh tokens live 12 hours; the 30 minute idle timeout applies on top.
- Access tokens carry a unique `jti`.
- Registration records consent against the latest `LegalDocument` version for Terms and Privacy (`0.0-draft` until the owner supplies legal text).
- `FORBIDDEN` for a suspended/deactivated account and `VERIFICATION_REQUIRED` for a pending one are returned on every authenticated route, including mid-session.

## DEC-020 — Findings from the first auth test run (fixed)

- `@ValidateNested()` accepts `undefined`, so omitting `consent` created an account without consent. Fixed with `@IsDefined()`; covered by a test.
- Access tokens issued in the same second were byte-identical. Fixed with a `jti`.

## DEC-021 — Text colours darkened to meet 4.5:1 (accessibility over exact prototype hex)

- **Date:** 2026-10-17
- **Context:** §8.1 lists the prototype's exact colours; §7.5 requires 4.5:1 contrast for body text. Several prototype text colours measure below 4.5:1 on their backgrounds (muted `#77758f` on white is 4.44; warning `#c76a10` on its tint is about 3.5; amber `#c78a10` about 2.8; info and purple about 4.1 and 3.9; the Pro pill text 4.18).
- **Choice:** Fills, borders and icon colours keep the prototype hex values. Only **text** colours change, by the smallest amount that passes: `muted` `#77758f`→`#6f6d85`; warning strong `#c76a10`→`#a95a0e`; amber strong `#c78a10`→`#97690c`; info strong `#2f6fe0`→`#2d69d5`; purple strong `#8b5cf6`→`#7c52db`; Pro text `#8a5a00`→`#805400`. Placeholder text now uses `muted` (the prototype's `faint` is 2.5:1). `faint` is used only for icons and disabled states.
- **Impact:** Visible difference is slight (a few percent darker). `contrast_test.dart` asserts every text/background pair the components use, so a future token edit that breaks contrast fails CI. Revisit with the product owner if exact prototype colours are preferred over AA compliance.

## DEC-022 — Fonts, icons and test fidelity

- **Date:** 2026-10-17
- Plus Jakarta Sans 400/500/600/700/800 (SIL OFL 1.1, from the font's official repository) is bundled in `apps/mobile/assets/fonts/` with its licence file. Icons use the `lucide_icons_flutter` package (same names as the prototype).
- Flutter tests replace all fonts with block glyphs unless real fonts are loaded, which made the first goldens meaningless. `test/flutter_test_config.dart` now loads both fonts for every test.
- Flutter's pixel-sampling `textContrastGuideline` is unreliable on anti-aliased small text with real fonts (reported 1.3:1 for dark text on white). Contrast is verified from the token pairs instead (`contrast_test.dart`). Tap-target and label guidelines still run against every gallery entry, plus a 200 % text-scale overflow check.
- Goldens use a comparator that tolerates 0.5 % differing pixels (`tolerant_golden_comparator.dart`) because text anti-aliasing differs slightly between machines. They were generated on the Windows dev host; if CI runs on Linux, regenerate them there once with `flutter test --update-goldens`.

## DEC-023 — Scope of the P0-M6 component set

- **Date:** 2026-10-17
- All 32 `At*` components in §8.2 and the 12 domain widgets (`CreativeCard` … `SavedItemRow`) are built now as **presentational** widgets: every string, number and image is a parameter; they embed no sample data and never fetch. Domain-specific view models are introduced by the feature milestones that supply the data.
- Strings that belong to components are in `lib/core/l10n/app_en.arb` (generated `AppLocalizations`). A handful of labels in domain widgets that carry data (for example the type label on a card) are passed in by the caller.
- The gallery (`ComponentGalleryScreen`) uses neutral "Sample …" placeholders and is not routed yet; it is added to the dev-flavour router in P0-M7. `lib/main.dart` temporarily opens it.
- Findings the tests forced into the components: text fields were 57px high instead of 52, prefix text could overflow at 200 % text, a segmented control's tap area was 40px, a media tile's remove button was clipped to a 36px tap area, and two cards overflowed at large text. All fixed.

## DEC-024 — Typed API contract end to end (OpenAPI → Dart client)

- **Date:** 2026-10-17
- **Context:** §7.2 makes OpenAPI the contract for generated Dart and TypeScript clients. The first export had request schema names with no properties and no response shapes, so a generated client would have been untyped.
- **Choice:** Every request and response model carries explicit `@ApiProperty` decorators (the Nest Swagger CLI plugin is not used because the export script and Jest run through ts-node, where the plugin does not apply). `ApiEnvelope(Model)` documents the `{ data, meta }` wrapper. Operation ids are plain method names, so the client reads `auth.login(...)`. The user-agent header is read by a param decorator so it is not listed as an API parameter.
- **Mobile:** `swagger_parser` (config `apps/mobile/swagger_parser.yaml`) generates Retrofit clients and `json_serializable` models into `lib/core/api/generated/`. Regenerate with `pnpm gen:api` then `dart run swagger_parser && dart run build_runner build`.

## DEC-025 — Mobile architecture choices for the shell

- **Date:** 2026-10-17
- **Router:** `go_router` with a `StatefulShellRoute.indexedStack` for the five tabs. Detail, placeholder and auth screens are top-level routes, so the tab bar hides on them (the prototype's `NO_TABS` behaviour). Redirect rules are a pure function (`computeRedirect`) with its own tests. A deep link that arrives before the session check finishes, or while signed out, is remembered in `?from=` and honoured after sign-in. Only in-app absolute paths are accepted as a destination (no open redirects).
- **Deep links:** `https://atarah.app/<path>` (verified App Links once `assetlinks.json` is published, P3-M4) and `atarah://app/<path>` (the host is fixed to `app` so the URI path maps straight onto routes).
- **Riverpod 3 retries failed providers automatically.** The session check opts out (`noAutomaticRetry`) so an offline launch shows "Can't reach Atarah" with a Try again button instead of an endless splash.
- **Token storage:** `flutter_secure_storage` (Android Keystore / iOS Keychain). The access token is short-lived; the refresh token is rotated on every use by the backend. Concurrent 401s share **one** refresh (`SessionRefresher`), otherwise parallel refreshes would replay a rotated token and the backend would end the session. A terminal reason (`TOKEN_REUSED`, `SESSION_IDLE`) ends the session without trying to refresh. Safe GETs retry twice on connection errors; writes are never retried automatically.
- **Developer sign-in** (dev flavour only) signs in to the real API with an existing account. It exists so the app shell can be reached and tested until the real sign-in screens ship in P1-M1. It is compiled out of the route table in staging and production.
- **Welcome buttons:** "Create account" and "Sign in" open their labelled Phase 1 placeholder until P1-M1 (no dead buttons).
- **Firebase:** not initialised yet. Real Firebase configs are not committed (§1) and push is wired with the notifications module (P0-M9, P1-M9). Sentry initialises only when `ATARAH_SENTRY_DSN` is provided.
- **iOS:** the bundle id is `app.atarah.mobile`. iOS flavours (schemes and xcconfig) are not configured and no iOS build was produced: this host is Windows. Reported as not verifiable here.
- **Android signing:** release builds use the debug key locally. Release keystores live outside the repository and are supplied by CI (P3-M8).
- **Staging and production API hosts** (`api.staging.atarah.app`, `api.atarah.app`) are assumptions until the owner confirms the domain (DEC-007); override with `--dart-define ATARAH_API_BASE_URL`.

## DEC-026 — Android minSdk 26 and sentry_flutter 10

- **Date:** 2026-10-17
- **Context:** `sentry_flutter` 8.x pins Kotlin language version 1.6, which the Kotlin 2.4 toolchain rejects, so the Android build failed. Version 10 builds but declares `minSdk 26`.
- **Choice:** Upgrade to `sentry_flutter ^10.1.0` and set the app `minSdk` to 26 (Android 8.0). Devices below Android 8.0 are a very small share and are not supported. Owner can revisit if a wider reach is required (it would mean dropping or swapping the crash-reporting SDK).

## DEC-027 — Admin console session handling (BFF) and navigation phases

- **Date:** 2026-10-17
- **Context:** DEC-018 puts cookies and CSRF in the Next server. P0-M8 needed the concrete design and a phase label for every unbuilt section.
- **Choice:** The admin app is a backend-for-frontend. Tokens live only in `httpOnly`, `SameSite=Lax`, `Secure` (production) cookies set by the Next server; the browser never sees a token. All mutations are Server Actions, which Next protects with an Origin check, so no separate CSRF token is needed. `src/proxy.ts` rotates an expired access token with the refresh cookie and forwards the new cookies to the page being rendered; no session means a redirect to `/login`. The password step stores the challenge token in a five-minute cookie. First-time recovery codes travel to their own page in a two-minute `httpOnly` cookie (a Server Action that sets cookies re-renders its own route, which would otherwise wipe them).
- **Sidebar:** all 18 sections of the Admin Platform spec, each tied to the permission that grants it (`apps/admin/src/lib/nav.ts`); hiding is a convenience, the backend enforces the same permission. Phases shown on unbuilt sections: Dashboard, Roles & Permissions, Content, Learning, Opportunities, Community & Reports, Notifications, Analytics, Settings = **P1** (P1-M10 and the module milestones); Memberships, Verification, Mentorship, Marketplace, Payments = **P2**; Creative Economy, AI = **P3**. Users and Audit Logs are live. The phase mapping is my reading of the milestone list, flagged for the owner to confirm.
- **Account actions:** an administrator cannot suspend or reactivate their own account; only a super admin can change a PLATFORM_ADMIN or SUPER_ADMIN account. Suspension ends every live session immediately. Both actions need recent re-authentication and are audited with before/after state and the reason.

## DEC-028 — Generated TypeScript client and e2e fixtures

- **Date:** 2026-10-17
- **Choice:** `@atarah/api-contracts` ships `src/schema.d.ts` (generated with `openapi-typescript` from `openapi.json`) and a small typed `openapi-fetch` client (`createApiClient`). `pnpm gen:api` exports the contract and regenerates the types. Web and admin import it; paths include the `/api/v1` prefix because that is how the contract names them.
- **E2E:** the Playwright flow runs against the real backend and creates a fresh administrator and member through `apps/backend/scripts/e2e-fixtures.ts` (dev only, refuses any other `ATARAH_ENV`, records flagged `isDemo`). The test enrols TOTP through the real UI and reads the secret from the page, so no secret is seeded or shared between runs. A code from the next 30-second step is used for re-authentication to avoid the replay guard.

## DEC-029 — Media pipeline rules

- **Date:** 2026-10-17
- **Context:** §5.5/§7.4 require signed uploads, MIME sniffing, size limits, EXIF stripping and private-by-default buckets.
- **Choice:** Clients upload straight to storage with a signed `PUT` whose content type and exact length are signed, then confirm. A queue job (`media`) reads the first 4 KB, identifies the real type from the bytes (JPEG, PNG, WebP, WAV, PDF, MP4/MOV/M4A, WebM, Ogg, MP3), and rejects anything that is not on the allow-list or does not match the declared type. Images are decoded and re-encoded, which removes all metadata (EXIF, GPS), with a 50-megapixel decode limit against decompression bombs, and get 200/600/1200 px WebP renditions. Other kinds are marked ready after sniffing. Rejected objects are deleted and audited as `media.reject`. Allowed types: images JPEG/PNG/WebP, video MP4/MOV/WebM, audio MP3/M4A/WAV/Ogg, documents PDF only (a CV in Word format is an owner question, not assumed). The member endpoint offers only `PUBLIC` and `PRIVATE`; the `EVIDENCE` bucket is reserved for the verification module (P2-M6). Every download is a short-lived signed URL (private 15 min, public 1 h), so a bare object key never works. The lookup answers "not found" for another member's file. A member may hold at most 50 unfinished uploads per day.
- **Not built yet:** clean-up of abandoned `PENDING_UPLOAD` rows and orphan objects; scheduled with the maintenance jobs in P3-M5.

## DEC-030 — Notification fan-out, push provider and preferences

- **Date:** 2026-10-17
- **Choice:** `NotificationsService.notify()` is the only way a module messages a member. It always stores the in-app notification, then queues delivery per channel: push when the member has push on for the category and an active device token, email when email is on and the address is verified, SMS only when the caller asks and the phone is verified. Missing preference rows mean "on". Notices marked `critical` (password changed, suspension, payment failure) ignore push and email preferences. Deep links must be in-app paths (`/...`), never URLs, to rule out open redirects; email links are built from `ATARAH_APP_LINK_BASE_URL` (assumed `https://atarah.app`, DEC-007). Delivery re-checks the member's state (suspended or deleted members get nothing) and revokes device tokens that FCM reports as invalid. Failed jobs are retried by BullMQ with exponential backoff. A member keeps at most ten active device tokens; a token that appears under another member's sign-in is reassigned, never shared.
- **Providers:** push goes through `PushProvider`. With Firebase credentials it uses FCM (`firebase-admin`); without them, development and test use a recording sink and any deployed environment fails the job loudly. **FCM delivery is not verified:** request building, batching and invalid-token handling are tested against a fake client only, because no Firebase project credentials exist yet (owner decision). Email uses the SMTP provider (Mailpit locally); the production email and SMS providers are owner decisions (§12 #2 and #3).
- **Not built yet:** notification list, mark-read and unread count (P1-M9); broadcast to audiences (P1-M9).

## DEC-031 — Secret scanning with gitleaks

- **Date:** 2026-10-17
- **Choice:** `.gitleaks.toml` extends the default ruleset and skips dependencies and build output. The gate runs `gitleaks dir . --config .gitleaks.toml` over the working tree (this workspace is not a git repository). CI downloads the pinned release binary instead of using the licensed GitHub Action. The one finding during M9 was the Playwright fixture file holding a random throwaway password; the test now deletes it on teardown.

## DEC-032 — P1-M1 entry and authentication screens

- **Date:** 2026-10-17
- **Developer sign-in removed.** The real sign-in screen replaces it, so the dev-only screen and its route are gone. The dev flavour keeps only the component gallery.
- **Onboarding entry.** A new member who verifies is sent to `/onboarding`, which is a labelled "Soon · P1" placeholder (Creative profile setup) whose back button goes Home, until P1-M2 builds the real steps. Splash routing for "signed in but onboarding incomplete" needs the profile model from P1-M2, so Phase 1 splash currently sends every signed-in member Home. Nothing else is hidden behind this.
- **Verify screen:** the Verify button is the only way to submit (no auto-submit on the sixth digit), because the milestone says the button is disabled until six digits and an accidental auto-submit would burn one of the limited attempts. The countdown is driven by the server's `resendAvailableAt`; the app never invents its own cooldown. A sign-in with the right password on an unverified account opens the verify screen, because the API has already sent a fresh code.
- **Forgot and reset:** requesting a code opens the reset screen with the "Code sent. It expires in 15 minutes." banner. A successful reset signs the member in with the new password and shows a dismissible banner at the top of the app: "Password updated. You were signed out of your other devices." (a snackbar covered the tab bar and blocked taps on a real screen).
- **Server messages are shown as the server wrote them** (wrong password, lock-out, unverified, code invalid), so the wording lives in one place. The lock-out message gets one extra line pointing at resetting the password.
- **Continue with Google:** shown only when `GET /config/public` says `googleSignIn` is on (default off; an unreachable server counts as off). The Google SDK and OAuth credentials are an owner decision (Master Prompt section 12); with the flag on but no SDK wired, the button opens a labelled "Soon · Later" screen instead of doing nothing.
- **New public endpoints:** `GET /config/public` and `GET /legal/{TERMS|PRIVACY}`. Until the owner publishes reviewed text, the seeded draft is returned with `isDraft: true` and shown under a "draft, not reviewed" banner. Legal text is never written by me.
- **Phone numbers** are normalised on the device the same way the API does it (Kenyan local formats to +254, E.164), so the form can show the right error first; the server stays the authority.
- **Artwork:** the splash ribbon and welcome collage use the design prototype's images as placeholders (`apps/mobile/assets/images`). The prototype's "1,280 creatives" counter was left out because it is sample data; a real count comes with the community features.
- **Analytics:** `user_registered`, `verification_completed` and `sign_in` are emitted through the analytics interface. The sink is still the no-op one until an analytics provider is chosen, so no event leaves the device yet.

## DEC-033 — Emulator runs at the end of each phase

- **Date:** 2026-10-17 (owner instruction, replaces "emulator at P1-M5")
- The Android emulator and on-device integration tests run **only at the end of each phase**, or when the owner asks for them in between. Anything not implemented or wrong is fixed from that pass.
- Until then every milestone is verified with `flutter analyze`, widget and golden tests, backend tests and (admin) Playwright. `integration_test` journeys are still written and analysed, but not executed. Milestone reports say "emulator not run (deferred to the end of the phase by the owner)" and never claim device evidence.
- The phase-end emulator pass becomes part of the phase gate checklist.

## DEC-034 — P1-M2 profile model, completion engine and Passport

- **Date:** 2026-10-17
- **One profile row per member** (`CreativeProfile`), created on first use with the sign-up name as display name. Skipped steps stay null; nothing is invented.
- **Discipline** is stored twice on purpose: `primaryDisciplineId` on the profile (fast joins, foreign key) and `CreativeDiscipline` (all disciplines, `isPrimary`, one primary per member by a partial unique index) for when members can add more later. Both are written in one transaction. Changing the primary discipline clears specialisations and discipline-specific skills.
- **Resume point:** `onboardingStep` (INTRO ... PHOTO, DONE) is the step to show next. Saving an earlier step again never moves it back. Skip saves nothing and still advances it.
- **Caps** (abuse guards, not product rules): 20 skills, 10 specialisations, 10 interests, 10 areas to develop. Bio 160 characters (the prototype's counter). Display name 2 to 60.
- **Completion engine** (`apps/backend/src/creative/completion.ts`, weights in `docs/DOMAIN.md`): one pure function, cached in `CreativeProfile.completionPercent` on every write. Projects and experience are counted from P1-M4; until then they are 0, so the highest reachable score today is 75%. That is honest rather than hiding the items; the next-items list tells the member what is missing.
- **Passport number** `ATR-{COUNTY CODE}-{sequence}` is issued once at completion from a per-county atomic counter (`passport_counters`, INSERT ... ON CONFLICT ... RETURNING inside the completion transaction). Concurrent completions never share a number, and a double tap on Finish wastes none (the losing transaction rolls back its increment). **A member who never set a county gets the code `GEN`** (not a county code, so it cannot collide). The number never changes, so such a member keeps `GEN` even if they add a county later. **Owner to confirm** this fallback, or to require a county.
- **Completion without a handle:** a member who skipped the basics step gets a handle made from their name (first free of `name`, `name2`, ...), so a profile link always exists once setup is finished.
- **Setup is closed once finished** (`PATCH /me/onboarding` then answers 409). Editing the profile arrives in P1-M3.

## DEC-035 — Profile links (handles)

- **Date:** 2026-10-17
- 3 to 30 lower-case letters, digits and underscores, stored in a `citext` unique column with a CHECK constraint. Input is trimmed, lower-cased and a leading `@` dropped. A reserved list (admin, atarah, support, route names ...) is refused. Uniqueness is decided by the database: two simultaneous claims give one winner and one 409 with up to three free alternatives.
- `GET /handles/{handle}/availability` needs a signed-in member and is throttled (40 per minute). A member's own handle counts as available. The app checks 400 ms after typing and ignores outdated answers; if the check cannot run (offline, throttled) typing is not blocked, because the save validates again.
- Handles are not changeable in setup after finishing; the change flow (with limits) belongs to P1-M3.

## DEC-036 — Profile photo

- **Date:** 2026-10-17
- Picker: `image_picker` (gallery or camera, bounded to 1600 px before cropping). Crop: `crop_your_image` (pure Dart, square result with a circular guide, because photos are shown in circles). Upload: the existing media pipeline (signed PUT to the PUBLIC bucket, confirm, wait for the validation and resize job, then `POST /me/avatar`). The server accepts only a READY image the member owns in the PUBLIC bucket, and replacing a photo deletes the old file.
- The app polls the media record for up to 45 seconds. If the worker is not running the upload times out with a clear message (the API alone does not process media).
- **PARTIAL until the phase-end device pass:** the picker, camera permission prompt and crop gestures have not run on a device. The cropper and picker sit behind small seams, so widget tests cover everything around them.

## DEC-037 — Location

- **Date:** 2026-10-17
- Country and county come from the database (Kenya seeded, 47 counties). "Use my current location" asks for **coarse location only**, once, on tap; the phone's own geocoder (no third party, no API key) turns it into place names, and the server matches the name to a county (`GET /locations/counties/match`: "Nairobi City County" matches Nairobi; no clear match returns null and the member chooses). Coordinates never leave the device.
- If the geocoder is missing on a device (some phones without Google services) the member sees "We couldn't get your location. Choose your county from the list." **PARTIAL until the phase-end device pass** (permission prompt and real geocoding untested).
- Town is free text for now (the `towns` table is admin-managed and empty). Visibility defaults to Members only, as in the Master Prompt, and is stored on the profile; enforcement in profile responses comes with P1-M3.

## DEC-038 — Setup routing and the profile-setup gate

- **Date:** 2026-10-17
- After sign-in (splash, welcome, verify, sign-in) a member with unfinished setup is sent to `/onboarding`, which resumes at the saved step; a finished member goes Home or to the remembered destination. While the setup state loads, the splash keeps showing. If the state cannot be loaded the member is **not** trapped: they go Home, and `/onboarding` still works from a link.
- Setup does not block other routes, so a member can leave it (Back on the first step goes Home) and return. Home will offer to finish it when P1-M5 builds Home.
- Taxonomy lists, locations and handle checks need a signed-in member; none of them are public.

## DEC-039 — Specialisation suggestions and admin taxonomy

- **Date:** 2026-10-17
- A member can have 5 pending suggestions, asking again for the same name returns the open one, and a name already in the list is refused with a pointer to it.
- Admin approve creates the specialisation (optionally under a corrected name), merge points the suggestion at an existing one of the **same discipline**, reject keeps an optional note. Decisions are atomic (two admins at once: one wins, the other gets 409), audited, and the suggester gets a PROFILE notification. If the suggester still practises that discipline, the approved or merged specialisation is also added to their profile (a small courtesy; easy to remove).
- Taxonomy admin: create, rename, archive and restore, reorder, with usage counts. Slugs never change. Archived entries leave new selections but stay on profiles that already have them. Nothing is deleted. Permission `taxonomy.manage` (CONTENT_ADMIN, PLATFORM_ADMIN, SUPER_ADMIN). The admin e2e signs in as the existing PLATFORM_ADMIN fixture, so a CONTENT_ADMIN-only login is covered by the backend integration tests but not by Playwright.
- **API naming:** controller method names become OpenAPI operation ids, which must be unique or the generated clients break. `list` and `complete` collided, so the admin list is `listTaxonomy` and onboarding completion is `completeOnboarding`.
- Swagger tag names must be plain ASCII ("Admin Taxonomy"): a "·" in a tag produced a directory name that broke the Dart generator.

## DEC-040 — Profile visibility model (P1-M3)

- **Date:** 2026-10-18
- **Always shown** on a profile that can be seen: name, photo, headline, discipline and specialisations, handle, "open to commissions", member-since. A member cannot hide their identity card (that is what makes them findable and connectable).
- **Sections with their own audience** (`ProfileSection`): bio, location, portfolio, skills, experience, services, links, contact. Defaults follow Master Prompt 6.2 (bio, portfolio, skills, services, links public; experience and location members; contact private). One row per changed section (`profile_section_visibility`); no row means the default. **Location keeps living on the profile** (`locationVisibility`, chosen in onboarding) so there is a single source of truth; the Passport reads and writes that column for the LOCATION row.
- **Viewer relations:** owner, connection, member, anonymous. The three visibility levels give connections the same view as members, with one real difference: **contact details**. A member can tick "My connections can see my contact details", which shows email and phone (as chosen by the show-email and show-phone preferences) to accepted connections even while the section is private. Nobody else ever sees a private section.
- **A profile that cannot be seen does not exist:** unknown handle, setup unfinished, suspended or deleted account all answer 404 (the owner still sees their own). Blocking arrives with the community milestone and will hide profiles the same way.
- **The connection count** is shown to signed-in members, not to anonymous visitors.
- **Owner preview** (`previewAs=PUBLIC|MEMBERS`) lets the owner see exactly what the server would send to the public or to other members. Only the owner may use it (403 otherwise).
- **Passport and "Public view" share the same server filter**, so what the owner previews is what others get; there is no second code path in the app.
- Links must be `https://`, at most 8, duplicates collapse. The handle cannot be changed here.

## DEC-041 — Connections

- **Date:** 2026-10-18
- One `connections` row per pair of members (unique index on the unordered pair, CHECK against self). Status PENDING, ACCEPTED, DECLINED, REMOVED; declining, removing and asking again reuse the row, so a pair never has two.
- Asking someone who already asked you accepts their request. Two members pressing Connect at the same moment end up connected (the unique index decides, the loser answers the winner's request).
- **Declined requests cool down for 30 days** for the requester (anti-harassment; constant `DECLINE_COOLDOWN_DAYS`, easy to move to settings). Removing a connection has no cooldown. A member can switch off "Accept connection requests" (`acceptConnections`), which disables Connect for everyone.
- Notifications (COMMUNITY): request received, request accepted. A notification failure never undoes the connection.
- Only accepted connections between active members who finished setup count and are listed. The list and incoming-requests endpoints exist now (`GET /me/connections?listState=`); the screens arrive with P1-M6.
- **Message opens "Soon · Later":** member-to-member messaging is out of scope (Master Prompt decision 14); enquiry threads come with the marketplace in P2-M3.

## DEC-042 — Growth is computed live

- **Date:** 2026-10-18
- The six growth bars (formulas in `docs/DOMAIN.md`) are computed from real data on every request. The optional `GrowthSnapshot` cache was not built: the inputs are a handful of indexed counts, so there is nothing to cache yet. Revisit if the Passport becomes slow.
- Inputs that belong to later milestones (projects, experience, achievements, services, courses, verification) are 0 until those features exist. The bars stay low rather than being hidden or invented.

## DEC-043 — Optional authentication on public reads

- **Date:** 2026-10-18
- `@OptionalAuth()` marks a route that works signed out and signed in. No token means anonymous; a token is verified exactly as everywhere else, and a bad or expired token is a **401** (so the app can refresh it) rather than silently downgrading the caller to anonymous. `@Viewer()` reads the caller. `GET /creatives/{handle}` is the first user. The anonymous web profile page is not built in this milestone.

## DEC-044 — Sharing and external links

- **Date:** 2026-10-18
- The share link is `ATARAH_APP_LINK_BASE_URL` (default `https://atarah.app`) plus the handle, pending the domain decision (DEC-007). The app shares text and link through the system share sheet (`share_plus`) and copies the link from the Passport.
- Links on a profile open through the existing "You're leaving Atarah" modal, then the browser (`url_launcher`). **The modal's body copy says Atarah "doesn't receive or process this application"**, which is written for opportunity applications and reads oddly for a profile link. Owner: please supply copy for the general case.
- Every profile has a public share link. There is no profile-level "private profile" switch in Phase 1; sections are the control.

## DEC-045 — Query parameter names that generate safe Dart enums

- **Date:** 2026-10-18
- The Dart generator names an enum after the query parameter. `state` and `preview` produced types called `State` and `Preview`, which clash with Flutter's `State`. The parameters are `listState` and `previewAs`, and the same rule applies to future endpoints (avoid `state`, `status`, `connectionState`, `key`, `size` and other Flutter names).

## DEC-046 — Profile tab next steps

- **Date:** 2026-10-18
- The profile tab's "next best step" comes from the completion engine. Bio and headline open the edit sheet; contact opens the Passport; everything else (photo, discipline, specialisation, skills, location, project, experience) opens its labelled "Soon" screen, because editing those arrives with P1-M4. The edit sheet covers exactly what the Master Prompt lists: name, headline, bio, links and contact preferences, plus "open to commissions" and "accept connection requests".

## DEC-047 — Progress file and chat summaries replace milestone reports

- **Date:** 2026-10-19
- **Decision (owner):** no `MILESTONE_REPORT_*.md` files. `docs/PROGRESS.md` (phase and milestone tracker, with a "Where we are" block, evidence, suggested commit message and notes per milestone) replaces `docs/PROJECT_PROGRESS.md`. After every milestone it is updated and a summary is given in chat. This supersedes the report and register wording in Master Prompt §9.1 and §9.3. `GATE_REPORT_P0.md` stays as the phase gate record.

## DEC-048 — Who can see a project

- **Date:** 2026-10-19
- A project is visible to a viewer only when **both** the member's Portfolio section and the project's own audience allow it, it is published, and a moderator has not hidden it. Drafts are never visible to anyone but the owner. The owner always sees their own, including hidden ones (with the reason).
- A hidden section or project answers 404, the same as one that does not exist, so a closed door cannot be told from a missing one. The profile payload still lists `lockedSections`, so the app can say "hidden" instead of trying.
- Experience and achievements share the **Experience** section's audience; there is no separate achievements section.

## DEC-049 — Project files

- **Date:** 2026-10-19
- Up to 10 files per project: images, video and audio. Documents are refused. A file must be the member's own, in the public bucket, and not refused by the validation job. A draft may hold a file that is still processing; publishing waits until every file is ready.
- Video and audio play with the platform player from signed addresses. Only YouTube and Vimeo links play inside the page (YouTube through the no-cookie host); the page cannot navigate anywhere else. Every other link goes through the "You're leaving Atarah" modal.
- Uploading a 200 MB video streams from disk, never through memory.

## DEC-050 — Collaborators

- **Date:** 2026-10-19
- Tagging a member sends them an in-app notification and the tag stays **pending** (not shown on the public project) until they accept. They can accept, decline, or take themselves off later. A person who is not on Atarah is typed in by name and shows at once.
- A member can be tagged once per project; re-tagging after removal starts a new request. Up to 10 collaborators per project.
- Finding members to tag uses a small search (`GET /members/search`). Explore (P1-M5) will bring real discovery; this stays minimal.

## DEC-051 — Services and prices

- **Date:** 2026-10-19
- Prices are stored in **minor units** (cents) and travel on the API as **whole Kenya shillings**. `FIXED` needs a price, `RANGE` a lowest and a highest at least as high, `ON_REQUEST` none. A service stays "Profile only"; "Publish to marketplace" and "View listing" open their Phase 2 screen until the marketplace exists (P2-M3).

## DEC-052 — Unset fields are left out of requests

- **Date:** 2026-10-19
- The generated models write every unset field as `null`. For a partial update that reads as "set it to nothing". The app's network layer now drops top-level `null` fields from request bodies, so the server leaves them alone. Clearing a text field is done by sending an empty string; the API documents that per field.

## DEC-053 — Drafts save as the member types

- **Date:** 2026-10-19
- Opening "Add a project" creates nothing. The draft is created on the first change (typing or a file) and then saved about a second after each change, and when the member leaves. A save that cannot reach the server says so and keeps the form. "Save draft" saves and leaves. "Help me describe this" opens its labelled Phase 3 screen.
- Sharing a project shares its title and the member's profile link, because projects have no public address yet. **Owner: confirm, or tell me the address you want for a project.**

## DEC-054 — Portfolio moderation

- **Date:** 2026-10-19
- Moderators (permission `moderation.act`) can see any **published** project, hide it with a reason of 5 to 300 characters, and restore it. Each action is audited (`portfolio.project.hide`, `.restore`, entity type `project`), the owner is notified, and profile completion is recalculated (a hidden project does not count). Drafts are not shown to moderators.
- There is no appeal flow yet: the owner is told to edit the project and contact support. **Owner: say if you want an in-app appeal.**

## DEC-055 — Finding creatives and search

- **Date:** 2026-10-19
- Search uses PostgreSQL `pg_trgm` (typo tolerance) with `ILIKE`, ranked by name, handle, headline, field and skill. What someone types is matched as words, never as a pattern.
- **Visibility holds in the query:** only finished, active accounts are found; the viewer is never listed; a member's skills are matched only when their Skills section is not private; the county filter only matches people who show their county; PRIVATE fields are never returned.
- Search covers creatives and articles today. A kind that is not built (opportunities, learning, marketplace, mentors) returns **no group**, and joins when its milestone ships.
- **"Verified only"** reads a new `creative_verifications` table (status `VERIFIED`). Nothing writes to it until Phase 2 verification cases exist, so the filter honestly returns nobody until an admin seeds a row. Cards show the tick only for `VERIFIED`.
- Recent searches are saved when the member **submits** a search or opens a result, not on every keystroke. Newest first, ten at most, no duplicates, deletable one at a time or all at once.
- The filters sheet is built to be reused: Explore passes discipline, location, availability, verified and sort. Opportunities will pass its own groups in P1-M7.

## DEC-056 — Home

- **Date:** 2026-10-19
- One request, `GET /home`, returns the greeting, completion, unread count, the article card, recommendations and people to meet. A section that fails is left out and named in `unavailable`; the rest still shows.
- Recommendations are rule-based and always say why: an article's tags are matched to the member's disciplines, specialisations, interests and skills ("Because you selected Animation and Visual Art"). With no match there is nothing, not a random pick. People to meet are scored by same discipline, shared skills and same county, then newest; anyone already connected or pending is left out. Each says why ("Also works in Animation", "New on Atarah").
- Hidden until their milestone, not drawn empty: **Featured opportunity** (P1-M7), **Continue learning** (P1-M8), **From the community** (P1-M6). The profile completion card is hidden at 100%.
- Marketplace and Mentorship tiles stay, opening their labelled "Soon · P2" screens. The bell opens Notifications (labelled "Soon · P1" until P1-M9).
- The article card is the one an admin pinned, else the newest published. An archived article is un-pinned automatically.

## DEC-057 — Articles

- **Date:** 2026-10-19
- Bodies are structured blocks (paragraph, heading, callout, image, quote), never HTML. Read time is calculated (200 words a minute). Image blocks must be PUBLIC images the editor uploaded.
- Lifecycle: draft, in review, published, archived (and back to draft). Submitting needs a summary and at least one block, and Partner or External content needs a source label. **Scheduling** is a publish time in the future: the article is published but stays hidden until then. Every step is audited (`content.article.*`). One editor may take an article all the way to published; there is no separate reviewer rule yet.
- Slugs are made from the title once and never change. Articles can be read without an account (shared links work); saving needs one.
- The **related Skill Lab card** is not built: it needs courses (P1-M8). The column and card join then.
- Editors upload hero and body images through `POST /admin/media/uploads` (needs `media.manage`), because the member upload route needs a member permission that staff roles do not hold.
- Development seed adds two clearly marked demo articles (`isDemo`). Production has none, so Home shows no article until an editor publishes one.

## DEC-058 — Saved items

- **Date:** 2026-10-19
- `PUT/DELETE /me/saved/ARTICLE/{id}` and `GET /me/saved` exist now (P1-M9 builds the Saved screen). Saved rows point at an article without a foreign key; an article that is archived or unpublished drops out of the list. Other kinds join with their features.

## DEC-059 — Pagination is documented on every paged route

- **Date:** 2026-10-19
- `page` and `limit` (and `cursor` for feeds) are now in the OpenAPI contract, so the generated app and admin clients can send them. Behaviour of existing routes is unchanged.

## DEC-060 — Master Prompt v2.3 adopted

- **Date:** 2026-10-22
- **Context:** the owner supplied Master Prompt v2.3. It makes Supabase the backend platform (database, Auth, Storage, Realtime) under the existing NestJS API, adds a brand refresh with a dark appearance, and completes the Phase 1 backend scope.
- **Choice:**
  - `docs/MASTER_PROMPT.md` is now v2.3 (a copy also sits at `docs/ATARAH_MASTER_PROMPT_v2.3.md`; the owner can delete the duplicate).
  - Phase 1 has 12 milestones. New: **P1-M6** Supabase platform adoption and **P1-M7** Brand refresh and dark appearance. Old P1-M6 to P1-M10 are now **P1-M8 Community, P1-M9 Opportunities, P1-M10 Skill Labs, P1-M11 Activity/notifications/saved/settings/system states, P1-M12 Admin operations, analytics and hardening**. None of those had started.
  - **Older entries in this file keep the old numbers.** Read "P1-M6" in DEC-055 to DEC-058 as P1-M8, "P1-M7" as P1-M9, "P1-M8" as P1-M10, and "P1-M9" as P1-M11.
  - The register stays `docs/PROGRESS.md` (the prompt says `PROJECT_PROGRESS.md`; DEC-047 renamed it).
  - The prototype in `design/prototype/` was replaced in full by the new design from `Atarah mobile app design.zip` (new logo, palette, `theme-dark.js`, logo pack under `uploads/Atarah_Logo_Pack/`). The old copy remains in git history. The zip itself stays in the repo root as the owner left it.
  - Platform inspection is in `docs/SUPABASE_ADOPTION.md`: the code is on plain PostgreSQL, NestJS-issued auth and an S3-compatible server, so P1-M6 is a full adoption.
- **Conflict noted, not reopened:** v2.3 asks for an emulator walkthrough per milestone. The owner's standing rule (DEC-033: emulator only at the end of each phase) stays, because it is the later, explicit instruction from the owner about process. Each milestone report says "emulator not run". **Owner: say if v2.3 should override this.**

## DEC-061 — Supabase becomes the identity, database and storage platform

- **Date:** 2026-10-22
- **Context:** Master Prompt v2.3 (sections 5.5 and 5.7) moves Atarah onto Supabase under the existing NestJS API. The code was on plain PostgreSQL, NestJS-issued Argon2/JWT auth, an S3-compatible server and Mailpit.
- **Choice:**
  - **Auth:** Supabase Auth owns credentials, one-time codes, sessions, MFA and Google OAuth. The apps call it directly (auth only); NestJS verifies the JWT and owns roles, permissions, status and entitlements. The NestJS tables `credentials`, `sessions`, `verification_codes`, `admin_totp` and their enums are dropped (dev and staging only). **There were no production users**, so no production data was touched; confirmed from the register (no deploy has ever happened).
  - **Users:** `users.id` is `auth.users.id` (FK, cascade). A trigger creates the `users` row and consent records at sign-up and keeps contact details, verification flags and first activation in step. **Free membership is still the absence of a membership row** (as before), not a stored FREE row: a row would collide with the one-live-membership rule on upgrade.
  - **Database role:** the app connects as `atarah_backend` (BYPASSRLS) through the pooler; migrations use the direct URL as `postgres`. RLS is on for every table; the only policy is the Realtime notifications SELECT. `scripts/check-rls.sql` (run by `scripts/check-rls.mjs`, CI and the tests) enforces it.
  - **`auth` schema access:** `postgres` cannot grant on `auth` (no grant option), so the backend reads and revokes sessions and lists MFA factors through `SECURITY DEFINER` functions `atarah_auth_*` executable only by `atarah_backend`, not through table grants. This is a deliberate narrowing of the prompt's "service role reads `auth.sessions`".
  - **Storage:** Supabase Storage adapter behind the same `StorageService` interface; same API shape for clients. Supabase signed upload URLs do not bind content type or length and last two hours (the S3 URLs bound both and lasted 15 minutes), so the size check moved to `complete` and the MIME sniff in the validation job remains the real gate.
  - **Prisma:** `migrate dev` cannot introspect a database with the cross-schema FK (error P4002), so migrations are written by hand or from `migrate diff --from-schema-datamodel`, and applied with `migrate deploy`.
  - **Search:** generated `searchVector` columns with GIN on `creative_profiles` (name, handle, headline) and `articles`. The bio is not in the vector because it has its own visibility (DEC-055).
- **Impact:** `ATARAH_JWT_*`, `*_PEPPER`, `ATARAH_DATA_ENCRYPTION_KEY` and `ATARAH_S3_*` are gone; `ATARAH_SUPABASE_*`, `ATARAH_DIRECT_URL`, `ATARAH_SEND_SMS_HOOK_SECRET`, `ATARAH_STORAGE_BUCKET_*`, `ATARAH_METRICS_TOKEN` are new. Argon2, jsonwebtoken, Testcontainers and the S3 SDK left the backend runtime.

## DEC-062 — Local Supabase ports and test database

- **Date:** 2026-10-22
- Another project on this host already uses Supabase's default ports (543xx), so Atarah's stack is offset to 553xx: API 55321, database 55322, pooler 55329, Studio 55323, mail catcher 55324 (UI) and 55325 (SMTP). The local Supavisor tenant is `pooler-dev`. Redis stays on 56379. Analytics, edge runtime, vector and imgproxy are disabled locally.
- **Backend integration tests run against that local stack and reset it** (every Auth user and application table is emptied, Redis database 15 is flushed). The setup refuses any database that is not on this machine. Seed data is re-created with `just db-migrate` and `pnpm db:seed`.
- The Android emulator reaches the stack with `adb reverse tcp:55321 tcp:55321` (and `tcp:3000`), so signed storage URLs, which carry `127.0.0.1:55321`, work from the device. `ATARAH_SUPABASE_PUBLIC_URL` exists for setups that cannot use `adb reverse`.

## DEC-063 — Code lifetimes: one OTP expiry

- **Date:** 2026-10-22
- Supabase Auth has a single OTP expiry, set to the Master Prompt's 600 s. The prototype's "Code sent. It expires in 15 minutes." for password recovery would now be untrue, so that one string changed to **10 minutes**. The 60-second resend cooldown and 6-digit length are as specified. **Owner: say if recovery must stay at 15 minutes (it would then mean 15 minutes for sign-up codes too).**

## DEC-064 — Suspension also bans the account in Supabase Auth

- **Date:** 2026-10-22
- Suspending an account sets a Supabase ban (no sign-in, no token refresh) and deletes its sessions; reactivation lifts the ban. The guard still checks `users.status` on every request. A confirmed-but-pending account becomes ACTIVE on its next Auth update (sign-in), by the same trigger.

## DEC-065 — Dev data migration

- **Date:** 2026-10-22
- `apps/backend/scripts/migrate-dev-data.ts` moved the local dev database across: 50 users re-created in Supabase Auth with the same ids, every other table copied in foreign-key order, storage objects copied when a source S3 is given. **Supabase Auth did not accept the imported Argon2 hashes**, so every migrated dev account got a one-time temporary password (printed once). Reference data keeps its source ids; run the script on a freshly migrated, unseeded target.

## DEC-066 — Operations: metrics and rate limits

- **Date:** 2026-10-22
- `GET /metrics` serves Prometheus text (request latency by route pattern including refused requests, queue depth by state, Node process metrics). It is outside `/api/v1` and hidden from OpenAPI; staging and production require `ATARAH_METRICS_TOKEN` as a bearer, and the endpoint refuses to serve in a deployed environment without one.
- Rate limits: the audit found every mutating route covered by the 120 per minute default and the sensitive ones tightened; a tighter global mutation limit was tried and dropped because draft autosave (one save a second while typing) would hit it. Auth-side limits are Supabase's, documented in `docs/SECURITY.md`; local values are raised so the test suite can sign in repeatedly.

## DEC-067 — Realtime without a column filter

- **Date:** 2026-10-22
- The app subscribes to INSERTs on `notifications` with its own access token and **no `filter`**: Realtime filters did not match the camelCase `"userId"` column (tested), and the RLS policy already limits delivery to the member's own rows (also tested: another member's insert is not delivered).

## DEC-068 — Mobile authentication on Supabase

- **Date:** 2026-10-22
- `supabase_flutter` is used for **authentication only** (no `.from()`, no storage, one Realtime channel). The Supabase session and PKCE verifier are stored through `flutter_secure_storage`. `AuthGateway` isolates the SDK; `AuthRepository` maps Supabase errors to the same failures and strings the screens already show; the dio interceptor attaches the SDK's access token and, on a 401, refreshes once and retries, otherwise signs out. After every sign-in or restore the app calls `PUT /me/device` through the generated client with a random per-install id (never a hardware id).
- Sign-up sends `full_name`, `terms_version` and `privacy_version` as user metadata; the database trigger turns them into the account and its consent records. An existing account is detected by empty `identities`.
- **Two copy changes** because Supabase's rules are stricter than the old ones: recovery codes last 10 minutes (DEC-063), and the password rule is "8 characters, including a letter and a number" (Supabase's `letters_digits`), so `passwordRuleError` changed and the client checks for a letter. The strength-meter label still reads "Strong — 8+ characters with a number" as in the prototype.
- The 60-second resend cooldown is a client countdown, with Supabase's 429 shown as the cooldown message. Failure sentences that the server used to send now live as constants in `AuthMessages` (not ARB yet).
- The dev Supabase URL is `http://127.0.0.1:55321`, reached from the emulator with `adb reverse tcp:55321 tcp:55321` (DEC-062). The publishable key comes from `--dart-define` / `env.dev.json` (git-ignored), never source.
- Google sign-in uses `signInWithOAuth` with redirect `atarah://auth-callback`, hidden until the flag is on. The Home bell count lives in `unreadNotificationsProvider`, seeded from `GET /home` and incremented by Realtime inserts (DEC-067).
- **Not verified:** emulator and device runs, phone sign-up through the live SMS hook from the app, Google OAuth, `adb reverse` on a device. The app-side calls were checked with a throwaway Dart script against the real stack.
- An OpenAPI name clash (two `RegisterDeviceDto` classes, identity and notifications) made the generated client wrong; the identity one is now `RegisterSessionDeviceDto`.

## DEC-069 — Admin console authentication on Supabase

- **Date:** 2026-10-22
- The admin console signs in with Supabase Auth through `@supabase/ssr` (httpOnly cookies set by the Next server; a proxy refreshes the session). Admin accounts need a verified TOTP factor; the proxy gates every console route on AAL2 and the API enforces it (`MFA_REQUIRED`). Only `NEXT_PUBLIC_SUPABASE_URL` and the **publishable** key reach the browser. `apps/web` has the same configuration plumbing but no sign-in yet.
- **Supabase TOTP has no recovery codes.** A lost authenticator needs a super admin to remove the factor. The Users page has no "reset authenticator" action yet, so until it exists an operator does it in the Supabase dashboard. **Owner: confirm, or ask for the console action to be built next.**
- Re-authentication is a TOTP re-verify only (no password); a code entered at sign-in or enrolment counts for 5 minutes, so the first suspend after signing in does not prompt. The real prompt is covered by the opt-in `admin-reauth.spec.ts` (about six minutes, not in CI).
- `/auth/exit` is a GET that signs out (a cross-site link can sign an admin out; cookies are SameSite=Lax and nothing changes). Playwright fixtures (`apps/backend/scripts/e2e-fixtures.ts`) create their accounts through the Auth admin API.
- Idle and `ADMIN_ONLY` paths are covered by unit tests only, not end to end.

## DEC-070 — Hosted dev project (atarah-dev) and how it is run

- The hosted Supabase **dev** project `atarah-dev` (ref `jxnbhjsgiqlkhpnhbqnl`, region eu-central-2, Luxaion Group organisation, free plan) is connected. Migrations were applied with `prisma migrate deploy` over the session pooler (the direct host is IPv6-only on the free plan); the `atarah_backend` role has a generated password; reference and demo data are seeded (dev project only); `scripts/check-rls.mjs` passes against it.
- Secrets live only in `apps/backend/.env.cloud` (git-ignored by `.env.*`): project ref, URL, publishable and secret keys, session and transaction pooler strings, access token, backend role password. Run the API against it with `node --env-file=.env.cloud dist/main.js` (port 3010 here, because port 3000 is used by another project on this machine). `apps/backend/.env` stays the local stack, because the integration tests reset the local database and read its role password.
- `scripts/push-auth-config.mjs <env file>` applies the Atarah Auth settings (OTP 6 digits / 600 s, password rule, refresh rotation, MFA, redirect URLs) through the Management API. It is the hosted equivalent of `supabase/config.toml`.
- **Project options:** Data API on, "automatically expose new tables" off, "automatic RLS" on. The automatic-RLS option adds `public.rls_auto_enable()`, executable by anon through the default PUBLIC grant; migration `20261022100000_revoke_rls_auto_enable` revokes it (no-op where the function is absent). `check-rls` caught this.
- **Limits, stated plainly (BLOCKED):** on the free plan with Supabase's built-in mailer, custom email templates cannot be applied, so hosted emails carry the default link, not our 6-digit code, and are rate-limited to a few per hour: real email sign-up needs custom SMTP (decision 2). Phone sign-in and the Send SMS hook are off until the API has a public URL and an SMS provider exists (decision 19). Staging and production projects do not exist yet.
- The access token, secret key and database password were shared in chat; **rotate all three** once the setup is stable.

## DEC-071 — Theming API: `AtColors` is a ThemeExtension, read with `context.at`

- Colours are never static in screens. `AtColors` is a `ThemeExtension` instance (`AtColors.light` / `AtColors.dark`) built from the light and dark token sets, read with `context.at.x`; shadows with `context.at.shadowX`; tones with `tone.colorsOf(context)`. Static values that never change (brand ring colours, CTA/splash/AI/pro gradients, scrims, radii, spacing, text styles) stay static. `scripts/migrate-at-colors.mjs` did the mechanical rename.
- Extra roles beyond section 8, all from spec values: `primaryFill` (Indigo in both appearances, for fills carrying white text, because dark `primary` is #9A8DFF), `background`, `surface`, `raised`, `mist`, skeleton roles, and legacy-named roles remapped to spec colours. Tone names `pink`/`info`/`purple` became `coral`/`indigo`/`violet`.
- `scripts/check-colors.mjs` (CI) rejects the pre-v2.3 palette; `#1c1a4a` is exempt only in the token files because it is the new dark Mist.

## DEC-072 — Appearance preference

- `member_preferences` (RLS on, no policies) is the single source of truth for `appearance`, `locale`, `timeZone` and `marketingOptIn`; `users.locale` and `users.time_zone` were copied into it and dropped. Rows are created lazily by upsert on `GET`/`PATCH /me/preferences`; `GET /users/me` is read-only and falls back to the defaults (LIGHT).
- Mobile: the choice is stored locally and read before the first frame (no wrong-theme flash); on sign-in the account value wins unless this device has an unsent choice, which is sent instead; a toggle applies at once and syncs in the background, retrying on launch, sign-in and reconnect. Settings is a minimal screen (Account group with the Appearance row; other rows open Soon screens) until P1-M11.
- Admin follows the system setting with a manual System/Light/Dark override stored in localStorage and applied before first paint; the public web page stays light.

## DEC-073 — Design calls in the retrofit

- The Passport card is a dark card in both appearances (prototype). The crop-photo stage stays dark in both appearances. The logo is never redrawn: `AtWordmark` and the text wordmark components were deleted in favour of the pack SVGs (C2PA metadata stripped from the mobile copies only).
- Home keeps its 3-column quick-access grid (the prototype has 4): the milestone is visual identity only, no flows or layout changes. The splash and `ob_done` use the plain gradient (the prototype adds radial highlights with no token).
- Source-confirmed pill is `AtTone.primary` with `shield-check` (section 8.2). `PostCard.authorSystem` exists for P1-M8 system authors.

## DEC-074 — Contrast gaps kept as specified (owner to confirm)

- Light `muted` #77758F is 4.44:1 on white (about 4.2:1 on Mist) and dark `coralStrong` #F04478 on `coralSurface` #3A1838 is about 4.1:1: both slightly under 4.5:1 for small text. They are kept exactly as the Master Prompt gives them and the contrast test records them with a 4.0 floor. Darkening `muted` slightly would fix the first; owner to decide.

## DEC-075 — Community feed ranking and visibility

- Feed ordering is `(rankAt, id)` descending, where `rankAt` is `createdAt` plus a boost in minutes (group 360, connection 120, same discipline 180, same county 90, announcement 720); the cursor is opaque and strictly monotonic. Audience, group membership, blocks (both directions), mutes and `status = VISIBLE` are applied in SQL.
- OPEN groups are readable and joinable by any member but only reach the feed of joined members; PRIVATE groups are invisible and not joinable (admins add members); archived groups are hidden. Anything invisible, blocked or not yours answers 404.

## DEC-076 — Moderation model

- Moderators never edit content: every action is one transaction (effect, append-only log row, case and report status, audit). A new report on a closed case reopens it. Reporters are told only "took action" or "did not find a breach"; the reported author is told what happened to their content, never who reported it. Suspension goes through `AdminService.suspend` (Supabase ban and session revocation) and needs `user.suspend` and a fresh authenticator check.
- `community_restrictions` (not in the master table list) makes `RESTRICT_ACCOUNT` real: it blocks posting, commenting and connection requests until lifted or expired. Announcements need `community.announce` and, from the console, a fresh authenticator check.

## DEC-077 — Community scope calls

- Connection endpoints from P1-M3 are reused (`listState` covers incoming and outgoing requests); no new connection endpoints. Rate limits use the existing per-IP throttler (posts 10/h, comments 60/h, reactions 300/h, reports 20/day, connection requests 50/day); a per-user tracker is a later change. Events run on the in-process event bus (no outbox exists); jobs run on the existing `maintenance` queue.
- Mobile: People cards are full-width rows (the reason line needs room); saving a person opens a Soon screen because the backend only saves articles and posts; drafts are kept in the key-value store (media is not kept); the Announcement chip stays hidden until `/users/me` exposes staff permissions; Collaboration uses the success pill pair because section 8.2 has none.

## DEC-078 — Known gaps carried forward

- No mention feature (so "prevent mentions" has nothing to act on); no analytics consumer; `post_attachments` has no endpoint until P1-M9; push for the new events goes through the existing dispatcher but only in-app notifications were asserted; admin restriction state, moderator and pin pickers and appeals are not built.

## DEC-079 — Opportunities: visibility, saving and tracking

- A listing is visible to members while `PUBLISHED` and before its deadline; a rolling listing has no deadline. An expired or closed listing stays reachable (as closed) only for members who track it, so an application in Activity never turns into a 404. Drafts, pending, archived and removed listings answer 404. Starting to track needs an open listing; moving an existing record forward does not.
- Saving is the tracking row (`SAVED`), not a `saved_items` row: one source of truth for Saved, Applied and Completed. "Saved" on a card means `SAVED` or `IN_PROGRESS` (a shortlist); un-saving is allowed only from `SAVED` (as the Master Prompt says), so an `IN_PROGRESS` item answers 409 with "mark it applied or completed instead". P1-M11's Saved screen unions articles, posts and opportunities.
- The state machine is forward only and a member may skip ahead (leaving to apply straight from a card records `APPLIED`); `COMPLETED` is reachable only from `APPLIED`; an outcome belongs to `COMPLETED` (also a CHECK in the database) and defaults to `UNKNOWN`.
- `Closing soon` is computed from the deadline and the member's own status (14 days; 7 or fewer is Coral, 8 to 14 Tangerine). "Remote" filter means `REMOTE` only; a county filter also includes remote and no-county listings; a listing with no discipline is open to every discipline filter.

## DEC-080 — Profile-gap rule engine

- Rules are evaluated on the server against the signed-in member's own profile only and return `MET`, `MISSING` or `UNKNOWN` plus an in-app fix path. Age cannot be checked (Atarah collects no date of birth), `DOCUMENT` cannot be checked until Phase 2 documents exist and `CUSTOM_TEXT` is advice: all three are `UNKNOWN`, never guessed, and are not counted as missing. Counted projects are published, not deleted and not hidden. `SKILL_IN` has `any` (default) and `all`; `DISCIPLINE_IN` is any discipline of the member.
- The 5 minute per-member cache is in Redis and best effort. A member who just fixed something asks for `?refresh=true` (the app sends it when returning from a fix screen and on pull to refresh). Fix paths used: `/profile`, `/skills`, `/portfolio/new/edit`, `/soon/p2?name=…`.
- The verdict is `READY`, `MISSING`, `UNCHECKED` or `NO_RULES`; the card headline counts missing blocking rules.

## DEC-081 — Trust, review and provider boundaries

- `trust` is never accepted from a request body. A new listing starts `EXTERNAL_SOURCE`. `SOURCE_CONFIRMED` or `EXTERNAL_SOURCE` is set with `opportunity.manage` (`set-trust`, audited); `VERIFIED` only through `POST …/verify`, which needs `opportunity.verify` and a fresh authenticator check, and `set-trust` refuses `VERIFIED` outright. Removing a listing also needs a fresh authenticator check.
- Provider endpoints exist (`/provider/*`, permissions `opportunity.submit` and `opportunity.manage.own`) with no screen yet. A provider sees only organisations and listings they own, submissions land in `PENDING_REVIEW`, a published listing can only be edited by staff, and no provider route can publish or badge. Staff can send a submission back (`reject`, with a reason) and the provider is told; publishing a provider's submission tells them too.
- CSV import is stateless: preview parses, validates and resolves counties, disciplines and providers without writing; commit re-validates and creates only valid rows as `DRAFT`, with new providers unverified, and skips duplicates (same title and provider). An import never publishes or badges.

## DEC-082 — Jobs, events and scope calls (P1-M9)

- Jobs share the `maintenance` queue through the existing processor (two processors on one queue would hand each other's jobs to the wrong worker): hourly expiry at :05, 08:00 EAT reminders, Monday 03:00 EAT link health, nightly counts. Reminders count Nairobi calendar days (7 and 1), skip a member who switched both push and email off for Opportunities, and are de-duplicated by `notification_dispatches` (`opp-reminder:{user}:{opportunity}:{days}`); a failed send frees the key so the next run retries.
- Link health sends HEAD, falls back to GET, follows redirects through the same SSRF checks as link previews, and only flags: it never unpublishes. 401, 403 and 429 are not a verdict (robot-blocking), so they are recorded as OK; 404 and above, timeouts and unsafe addresses are flagged `BROKEN`.
- Events (`OpportunityPublished`, `Saved`, `Applied`, `Completed`, `Rejected`) go on the in-process bus. The only notifications are the provider ones above and the deadline reminders: members are not broadcast every new listing. The "add an achievement" offer on `AWARDED` is made by the app through the existing achievements endpoint; nothing is created automatically. No analytics consumer yet.
- Search gains an `opportunities` group (title, summary and provider, trigram and full text). Attaching an opportunity to a community post stays out of scope: the foreign key now exists but no endpoint or UI uses it (carried forward from DEC-078).
- Demo opportunities (development only) are invented organisations, flagged `isDemo`, with deadlines relative to the seed day.

## DEC-083 — Opportunities UI calls (mobile and console)

- Mobile: `MyTab` replaces the generated `Tab` enum (it clashes with Flutter's widget). Saved is `/opportunities/mine?tab=saved` (SAVED and IN_PROGRESS), tab counts are a summary line under the segments, the detail hero is a gradient with the type icon, and the "Leaving Atarah" sheet opens the browser first and records APPLIED only if the box is ticked and the launch succeeded (mailto for email listings). The profile check re-fetches with `refresh: true` after any "Add" link and on pull-to-refresh. AWARDED offers the achievements list without prefill (gap).
- Console: Remove, Verify and provider verification ask for a fresh authenticator code; Verify buttons are hidden without `opportunity.verify`. Anyone with `opportunity.manage` can lower a Verified listing to a lower source level (owner to confirm). Deadlines are entered in Nairobi time; an empty deadline is rolling. Featuring is `featuredUntil` per listing (no separate Home pin).
- The showcase tester account is created by a script that reads credentials from the environment; nothing is committed. Applying migrations or data to the hosted dev project is not done without the owner's go-ahead.

## DEC-084 — Hosted dev API on Railway (owner-authorised, 2026-10-26)

- The dev API runs on Railway (existing project `sparkling-insight`, services `api` and `Redis`; the free plan blocks a new project and a third service) from `Dockerfile.backend`, against the hosted dev Supabase project. `ATARAH_PROCESS=both` runs the worker beside the API in one container because no third service fits; split them when the plan allows. Environment values are set on the service from the git-ignored `apps/backend/.env.cloud`; nothing secret is committed. This is a dev environment with demo data, not staging or production.
- The tester APK (prod flavour, debug-signed, sideload only) is built against this URL with a git-ignored `apps/mobile/env.prod.json`. The showcase account lives in the hosted dev Supabase project.

## DEC-085 — Skill Labs rules (P1-M10)

- A course lists its lessons as Done, Current, Locked or Available, computed from progress and never stored. In a sequential course the first unfinished lesson is Current and later ones are Locked; a lesson a staff override completed out of order does not re-lock earlier ones. A locked lesson answers 409 (`details.reason` LOCKED) on read and on progress writes. A member must be enrolled to open lessons.
- Progress writes are idempotent and monotonic: the position only moves forward, a late earlier write is ignored, completion is set once, and only an explicit `restart` rewinds (it also clears completion). The row is locked (`FOR UPDATE`) so two writes cannot interleave. Time spent counts whole minutes of forward movement (at most 15 per write) and a lesson's length once when it is completed; a single item counts its duration when marked complete. A scheduled "rollup" job was not needed: the daily table is written as it happens.
- Finishing the last lesson completes the course in one transaction (certificate, achievement, skill source, enrolment) and raises `CourseCompleted`; repeating it issues nothing new. Certificates are `ATC-{year}-{sequence}`. A skill the member did not have is added as source `LEARNING` while they hold fewer than 20; a `VERIFIED` skill stays verified. An override that resets a course leaves an issued certificate in place (record of what was earned).
- Premium: `access = PREMIUM_CONTENT` answers `PREMIUM_REQUIRED` for enrolling, reading lessons, the video address and progress writes unless the member holds the `PREMIUM_CONTENT` entitlement (a live Pro membership); cards and detail carry `premiumLocked` so the app shows `AtPremiumGate`, and addresses are withheld. No premium content ships in the dev seed except one demo course.
- Embedded players: https only, host on the `learning.embed_hosts` allow-list (default YouTube, YouTube no-cookie, Vimeo player), checked when staff save and watch links converted to embed addresses. A lesson plays an uploaded video or an embed, never both. Archived courses stay open to members already learning them; a course with learners is archived, not unpublished.
- Video: re-encoding to 720p needs ffmpeg, which the container image installs; where it is missing the original uploaded MP4 plays through a signed address (not re-encoded). Not exercised locally because ffmpeg is not installed on this machine (command construction is unit-tested).
- Scope calls: instructor self-service routes (`learning.content.manage.own`) are not built (staff assign an instructor); "New Skill Lab recommended" notifications are not broadcast (the hub recommends instead); the only learning notification is the certificate. Saving learning content is a `saved_items` row, shown on the My learning Saved tab; the unified Saved screen is P1-M11.

## DEC-086 — P1-M11 and P1-M12 calls (owner to confirm)

- **Notifications and links:** deep links are whitelisted by first path segment; the offline cache is per member and fails silently; the two-step verifier sits behind an interface (phone MFA not exercised locally); pending-deletion and two-step gates live in the router redirect. Saving a person from mobile waits on the API accepting a handle; activity-visibility is stored but not enforced yet.
- **Admin console:** Notifications, Content (help, FAQ, legal), Privacy requests, Dashboard, Analytics, Roles, Settings and Failed jobs are live. Content tabs check their own permission (`help.manage`, `legal.manage`). Failed jobs and settings share `/settings`. Charts are one single-token-colour small multiple per event, with a table fallback. Times are entered and shown in Nairobi time.
- **Analytics:** monthly-partitioned `analytics_events`, daily roll-up, strict props allow-list, keyed-hash actor, 400-day retention; registration is written by a database trigger.
- **Hardening:** writes default to 60 per minute, reads to 120; oversized bodies return 4xx; feed ranks a recent-post window (same result, proved by test) and pins the generic plan only for cursor pages; post search disables nested loops inside its transaction (not tested on a much larger members table).
- **Accessibility:** tappable cards and multi-line fields are at least 48 dp; sign-up terms links are screen-reader actions; token-pair contrast is asserted every run, per-screen contrast sampling is opt-in; `muted` stays at 4.44:1 (known spec value).
- **Deferred:** eager feed lists and image disk cache; final perf re-run; backup/restore test; emulator journeys (written, never run).
- **To confirm:** four endpoints built under other paths than Appendix A (`PUT /learning/{id}/progress` vs lessons path, `/learning/lessons/{id}/playback` vs `/video`, `GET /help/articles`, `GET /admin/courses/*`).

## DEC-087 — Ascent logo replaces the ribbon logo (2026-11-16)

- The owner supplied the new "Ascent" logo as a single image with no asset files. The symbol, wordmark and brand line were redrawn as vectors from that image (colours sampled from it; wordmark and brand line matched to Plus Jakarta Sans 800/700 and outlined). File names are unchanged, so `AtLogo`, web, admin and the prototype pick up the new art without code changes.
- `primary` is now the stacked lockup as supplied (aspect 600:560); `notagline` is a new horizontal lockup (symbol left of the wordmark, aspect 897.6:233.7). The web holding page now uses `notagline` (the stacked logo is too small at 130 px).
- Mono variants use real geometry gaps instead of SVG masks (flutter_svg support).
- The native splash and the Flutter splash gradient move from Indigo to Midnight (`#17153F` to `#0F0D2B`) so the colour symbol, whose left leg is indigo, stays visible. Adaptive icon background is white.
- Launcher, adaptive icon, native splash and iOS images were generated directly at the existing sizes because Flutter is not installed on the machine used; re-running `flutter_launcher_icons` and `flutter_native_splash:create` produces the same set from `assets/launcher/`. Splash goldens need `flutter test --update-goldens`.
- Old pack and guidelines PDF archived in `docs/brand/archive/2026-ribbon/`. The app colour tokens are unchanged (the logo palette is not applied to the UI).

## DEC-088 — Placeholder pictures in development data (2026-11-16)

- Every picture slot in development data now has a placeholder: profile photos, portfolio projects (three published projects with two pictures each for every demo creative), article heroes and one inline article image, group covers, Skill Labs covers, opportunity provider logos, community post photos and the link-preview image.
- Real stock photos could not be downloaded (stock-photo hosts are not on this workspace's network allow-list), so the pictures were generated offline: Open Peeps portraits (CC0, via DiceBear) and abstract artwork in the Atarah palette with Lucide (ISC) motifs. Files and licences: `apps/backend/prisma/seed/media/README.md`.
- `seedDemoMedia` (`prisma/seed/demo-media.ts`) stores each picture as a normal READY `media_assets` row in the public bucket with the same 200/600/1200 px WebP renditions the media worker makes, one row per use, owned by the member it belongs to (so removing a photo in the app behaves as for a real upload). It only fills empty slots and is safe to repeat. `pnpm db:seed` runs it for demo records; `prisma/seed/media-cli.ts` (`pnpm db:seed:media`) also fills empty slots on non-demo records of a dev database (every profile without a photo, articles, groups, Skill Labs, providers) and refuses unless `ATARAH_ENV=dev`. Portfolios and posts are only invented for demo members.
- The mobile app now shows the provider logo the API already returned: small before the provider name on opportunity cards and in place of the initials tile on the opportunity screen (initials remain the fallback).

## DEC-160 to DEC-165: P2-M7 Creative CV / EPK and sharing (owner to confirm)

- **DEC-160 Data and visibility rule.** One `creative_documents` row per member and format (`CV`, `BIO`, `EPK`, `DECK`) stores only the member's choices: the sections included, the projects listed and `restricted`, the non-public sections the member explicitly allows into that document. Content is never copied: previews, PDFs and share pages read the profile live and pass it through one pure function (`buildCvDocument`). A section appears only when the member picked it, the format can show it, and it is `PUBLIC` or listed in `restricted`. A non-public project needs the member to pick it and to allow `PORTFOLIO`. Drafts, unpublished, moderator-hidden and deleted projects never appear, whatever the member allows. Contact shows only what the member's e-mail and phone switches allow, and only when `CONTACT` is allowed. Achievements are part of the `EXPERIENCE` section (there is no separate section). A later change of audience therefore applies to share links that already exist.
- **DEC-161 PDF rendering.** HTML templates (escaped, no scripts, a CSP that forbids every fetch, avatar inlined as a data URI) are printed to A4 by a headless Chromium-family browser started as a child process from the `maintenance` queue worker (job `cv-pdf-render`). No Puppeteer or Playwright dependency was added (no new install in a shared tree; the browser's own `--print-to-pdf` is enough). The executable is `ATARAH_PDF_BROWSER_PATH`, else the first common Chrome, Edge or chromium path. With no browser the build is marked FAILED with a plain-language message (BLOCKED path) and nothing is stored; the production image must install Chromium and set the variable. Builds are not retried automatically (the member starts another); a build still queued or running for under 10 minutes is reused; the last 3 PDFs per document are kept in the private bucket and deleted with the account. Downloads use a 5-minute signed link, requested per download.
- **DEC-162 Share links.** 32 random bytes (base64url); only the SHA-256 is stored, with the last 4 characters as a hint, so the full link is shown once at creation. Optional expiry of 1 to 365 days, revocable at any time, at most 10 active links per document. The public page is `GET /{handle}/cv/{token}` (outside `/api/v1`, excluded from the global prefix) and is server-rendered HTML with `no-store`, `noindex` and no referrer. A wrong token, a handle that does not own it, a revoked or expired link, or an inactive account all answer the same 404 page. P3-M4 replaces the page with the web rendering. Because the prefix exclusion pattern `:handle/cv/:token` would match `me/cv/:format`, the member API lives under `/api/v1/me/creative-cv/...`.
- **DEC-163 Analytics.** `cv_generated`, `cv_downloaded`, `cv_shared` and `cv_viewed`, each with `{ format }` only. `cv_viewed` is recorded with no actor at all (a visitor is anonymous); the others use the usual hashed member id. No document, link or token ever enters an event. Shown in the admin analytics chart.
- **DEC-164 Access and verified marks.** Routes need `profile.edit` (the member's own profile); no entitlement, because the CV is a Free feature in the Master Prompt. Verified marks come from a small read interface (`VERIFIED_MARKS_READER`: identity verified and the set of verified skill ids). Until P2-M6 the implementation reads `creative_verifications.status = VERIFIED` and `creative_skills.source = VERIFIED`, both empty unless an admin set them, so no mark is ever invented. P2-M6 swaps in `VerificationBadge` by providing the same token.
- **DEC-165 Mobile.** `/cv` screen with the four-format picker, the preview card exactly as the prototype (avatar, name, verified tick only if real, format subtitle, summary, selected work, skills with verified checks), a toggle per section with an explicit "allow this non-public section" checkbox, project picker, Download PDF (queue, poll, signed link, open), Share link (expiry choice, copy and share sheet, the full link is shown once) and a list of links with "Turn off". Passport "Create CV / EPK" and a new row on My profile open it; Passport "Copy link" and the profile share icon already copy and share the public profile link. Not built: data-export inclusion of CV documents, a web preview of the PDF inside the app, link view counts per link (only aggregate analytics).

## DEC-130 to DEC-137: P2-M4 Mentorship discovery and mentor onboarding (owner to confirm)

- **DEC-130 Application rules.** One open (PENDING) application per member, enforced by a partial unique index. A rejected applicant can apply again after 7 days (`REAPPLY_COOLDOWN_DAYS`); a withdrawn or approved-then-removed member can apply at once. Applying needs a finished creative profile (onboarding done) and acceptance of the Mentor Terms (the flag is stored as `termsAcceptedAt`; the legal document text itself is the owner's, so the screen shows a one-line acceptance, not the document). The Passport is copied into `passportSnapshot` for the reviewer and the form is only prefilled from it (headline, skills as expertise, achievements as credentials, bio as the statement draft, years from the earliest experience).
- **DEC-131 Approval grants the role exactly once.** Approve claims the PENDING to APPROVED change with a conditional update inside one transaction, then upserts the profile, creates the proposed session types (only when the mentor has none), grants `MENTOR` only when no live grant exists, and writes the audit row. Two concurrent approvals: one wins, the other gets 409. A reviewer cannot review their own application. Reject needs a reason, shown to the applicant. Removing a mentor sets REMOVED, switches featured off and revokes the role; they may re-apply.
- **DEC-132 Statuses.** `MentorStatus` has APPLIED, APPROVED, PAUSED, REMOVED as the spec lists, but a profile row exists only from approval (the pending application lives in `mentor_applications`), so APPLIED is reserved and unused. A pause with a reason was set by staff and only staff lift it; a pause without a reason is the mentor's own and the mentor can resume it.
- **DEC-133 Availability model and time zones.** Weekly ranges are local wall-clock minutes in the mentor's IANA zone (`weekday` ISO 1-7, several ranges per day allowed by the API; the app edits one range per day). Slots are generated per local date and converted to UTC with the zone's real offset on that date (DST-safe, Intl based, no new dependency), on a 30-minute grid, with 12 hours minimum notice and a 60-day horizon. Date exceptions are whole local dates. Changing the profile zone re-labels the weekly rows (the wall-clock hours follow the zone). Slot times are returned in UTC with a `localDate` computed in the member's zone; the app shows them in the device zone with its label (for example EAT).
- **DEC-134 Booking seam for P2-M5.** `MentorshipHooks` (exported by `MentorshipModule`) holds the registered busy-slot providers (`registerBusySlots`), the booking-requests provider and the next-session provider. P2-M5 implements `MentorBusySlotsProvider.busySlots(mentorId, from, to)` (held and confirmed bookings) and registers it from `onModuleInit`; `AvailabilityService.slots/nextAvailableAt` already subtract them, so the directory card and the booking screen cannot disagree. Until then no provider is registered and the booking-requests list and the hub next-session card are real empty states.
- **DEC-135 Gating.** Discovery (`mentor.browse`) is open to every member. `GET /mentors/{id}/slots` carries `@RequiresEntitlement('MENTORSHIP_BOOKING')`, so a Free member gets the standard PREMIUM_REQUIRED 403; the mentor detail returns a `booking` object (`allowed`, `requiresPro`, `isSelf`) so the app picks the CTA from the server's answer. A mentor cannot book themselves. The entitlement is read through the existing `AccessService` (live membership), so Pro from P2-M2 needs no change here.
- **DEC-136 Directory.** Listed means: APPROVED, active account, at least one active session type not switched off by staff. Filters (discipline, verified, video call, price under) are in the database; "available this week", search by name and sorting run in memory over at most 300 candidates (name search needs the creative profile), then page (limit 100). The "price under" chip uses KES 2,000 as a fixed control threshold. A mentor does not see themselves in the directory. Money is `priceMinor` (cents), KES only. Saving mentors (`SavedKind.MENTOR`) is not in P2-M4 and still answers "Soon".
- **DEC-137 Mobile and admin placement.** Routes: `/mentorship` (hub), `/mentorship/mentors`, `/mentorship/apply`, `/mentorship/tools` (+ `/availability`, `/sessions`, `/profile`, `/requests`), `/mentors/:id`, `/mentors/:id/pro`. "Book session" opens the "Soon · P2" screen until P2-M5 builds `book`. "Unlock mentorship with Pro" opens the shared `AtPremiumGate` (`/mentors/:id/pro`) whose "See Pro" opens the existing membership screen; P2-M2 replaces that target with `st_premium` and fills the price label. Entry points: Explore and Home mentorship tiles, the Activity tile, and My profile (Mentor tools for mentors, Become a mentor for everyone else). Admin: Mentorship section (applications queue, mentors with pause, resume, remove and feature, session type oversight), permission `mentor.manage`, remove needs a fresh authenticator code.

## DEC-100 to DEC-108: P2-M1 Payments foundation (owner to confirm)

- **DEC-100 Structure.** `payments` has a `PaymentProvider` interface (`initiate`, `queryStatus`, `refund`, `verifyWebhook`, `parseWebhook`) with two adapters: M-Pesa Daraja (STK Push) and Card (a stub that reports itself not configured, see DEC-106). The logic (state machine, idempotency, ledger, events, audit) is in `PaymentsService`, never in an adapter. `PaymentsCoreModule` (service, registries, adapters, notification listener) is imported by the API (`PaymentsModule`: controllers) and by the worker (`PaymentsWorkerModule`: the `payments` queue processor), so a payment settled in either process raises the same events. A client never sends an amount: a selling module registers a `PaymentPurposeHandler` with `PaymentPurposeRegistry` (`quote({userId, referenceId})` checks the member may pay and returns amount, description, reference, optional payee and platform fee); `POST /payments` takes `purpose`, `referenceId`, `method`, `phone`. M2 and M5 either register a handler (member-facing) or call `PaymentsService.initiate` with a price they already fixed.
- **DEC-101 State rules.** `INITIATED -> PENDING -> SUCCEEDED | FAILED | CANCELLED`, `SUCCEEDED -> PARTIALLY_REFUNDED -> REFUNDED`. Every change is a compare-and-set in one transaction with the event row, the ledger row (on success) and an audit entry; domain events are raised after commit. SUCCEEDED needs the provider's own confirmation: a success callback only triggers an STK status query, and the payment is paid only when the query says `ResultCode 0`; a callback whose amount differs (or has none) fails the payment as `AMOUNT_MISMATCH` and is never paid (finance checks it by hand; automated reconciliation is P2-M8). A failure callback is taken at its word (the worst a forged one can do is fail a payment, and the callback URL is secret). Out-of-order callbacks are recorded as `REVIEW` events and change nothing once a payment has its answer. One extra edge, `FAILED -> SUCCEEDED`, exists only for `failureCode = TIMEOUT` and only after a verified query (the money was taken after we gave up). Timing: the prompt is open 120 s (`expiresAt`, then the app offers "Try again" and a new payment is allowed), the server keeps asking for 10 more minutes before failing it as `TIMEOUT`, and a timed-out payment is re-checked for an hour. `GET /payments/{id}` asks the provider itself when the last check is over 8 s old, so the screen settles even when the callback cannot reach the server (local development). The fallback job (`payments-reconcile`, every minute, on the `payments` queue with its own processor) asks about open payments past their limit, fails prompts that never reached the provider after 5 minutes (`INITIATION_INTERRUPTED`) and rechecks recent timeouts.
- **DEC-102 Webhook.** `POST /api/v1/webhooks/payments/mpesa/{token}`: public, excluded from OpenAPI, 300 per minute. The token (`ATARAH_MPESA_CALLBACK_TOKEN`, at least 32 characters) is compared in constant time; any other token answers 404 as if the route did not exist. An optional allow-list (`ATARAH_MPESA_CALLBACK_IPS`) is checked as well when set; Safaricom's source addresses are not hard-coded because they are not in the repository's sources (ops to supply them). A callback is matched by `CheckoutRequestID`, de-duplicated by `payment + SHA-256(raw body)` in a unique `payment_events.dedupeKey`, and always answered `{ResultCode: 0}` (errors are logged; the fallback job covers them). The raw payload is stored encrypted (AES-256-GCM, `ATARAH_PAYMENTS_ENCRYPTION_KEY`, base64 of 32 bytes) and never returned by any endpoint. Development and test derive a stand-in key; a deployed environment without a key reports M-Pesa unavailable rather than storing a payload in clear. The full paying number is never stored, only its last four digits.
- **DEC-103 Refunds.** Safaricom's Transaction Reversal API needs an initiator name and a security credential that do not exist yet, and it answers asynchronously on a second callback, so the Daraja adapter returns `MANUAL_REQUIRED`: the refund is created `PENDING` (mode `MANUAL`), its amount is held back from further refunds, and finance pays it out and confirms it in the console (`complete`, or `cancel` to release the amount). The payment status, `refundedMinor`, the negative ledger row, the `PaymentRefunded` event and the member's notification all happen on completion, never earlier. The service also handles a provider that refunds at once (`COMPLETED`) or refuses (`REJECTED`): both paths are tested with the adapter's `refund` swapped for a controllable one. Refunds are limited to `SUCCEEDED` and `PARTIALLY_REFUNDED` payments, cannot exceed what is left, accumulate to `PARTIALLY_REFUNDED` then `REFUNDED`, and take an optional `Idempotency-Key`. Modules use `PaymentsService.refund({ paymentId, amountMinor?, reason, actor: {} })` (no `userId` = a system refund, audited as SYSTEM), e.g. mentor decline = full refund.
- **DEC-104 Money and ledger.** Amounts are integer minor units (KES cents) in `BigInt` columns, with database checks (positive amount, fee and refunded within range). M-Pesa takes whole shillings only, so a price with cents is refused before the prompt. The ledger (`transactions`) is append-only (trigger rejects UPDATE and DELETE), has one `PAYMENT` row per payment (partial unique index, so a repeated callback cannot credit twice) and one negative `REFUND` row per completed refund; `gross = platformFee + net` is a check constraint. With no payee the platform keeps everything (fee = gross, net = 0, `payeeId` null); with a payee (a mentor) the module supplies the fee and the rest is the payee's net. A refund returns the fee proportionally with cumulative rounding so the rows always net to zero. `Payout` exists as a table only. Payment rows are kept when a member's account is deleted: the 30-day purge re-points `payments.payerId` to the "Deleted member" placeholder (the ledger keeps only the old, now unmatched, id).
- **DEC-105 Idempotency and duplicates.** `Idempotency-Key` (8 to 128 characters) is required on `POST /payments`; `(payerId, idempotencyKey)` is unique, a repeat returns the same payment and sends no second prompt, and the same key for a different purchase answers 409. While a payment for the same `(payer, purpose, reference)` is open and inside its time limit, another start answers 409 with `details.paymentId` and the app rejoins it. The key is not expired after 24 hours (the row is the record; the Master Prompt's 24 h store applies to Redis-style keys, a longer memory only makes replays safer).
- **DEC-106 Flags, environment and card.** `payments-mpesa` switches M-Pesa on; `GET /payments/methods` lists only methods whose flag is on and whose provider has credentials, so Card is absent (not dead) until the owner chooses a provider. The card adapter implements the interface but cannot talk to a provider that has not been chosen (BLOCKED on the owner, Master Prompt section 12 item 6): it reports `isConfigured() = false`, and the app already handles a `REDIRECT` action (opens the page, then polls). No Daraja credentials exist, so the live sandbox check is BLOCKED; all tests use the real Daraja adapter against a mocked Safaricom. Settings are optional env (`ATARAH_MPESA_*`, `ATARAH_PAYMENTS_ENCRYPTION_KEY`); `ATARAH_MPESA_ENV=production` is refused unless `ATARAH_ENV=production`. A development-only purpose, `OTHER` ("sandbox check", KES 1 to 100, the one place a client chooses an amount) is registered only outside production while M-Pesa points at the sandbox, so the whole flow can be exercised before any real purchase exists.
- **DEC-107 Admin.** Reading (list, detail with events, refunds and ledger) needs `payment.view` (platform admins hold it); re-query, refund, confirm-paid-out and cancel need `payment.manage` (super admins only), a fresh authenticator code and are audited. Responses are metadata only. The list filter is `paymentMethod` because a query parameter called `method` makes the Dart generator emit a `Method` model that clashes with retrofit's. Refunds from the console send a per-dialog idempotency key so a double click or a retry after re-authentication makes one refund. The Payments sidebar section is live.
- **DEC-108 Mobile and notices.** Components (`features/payments/`): `PaymentMethodPicker`, `MpesaNumberField`, `PaymentSecureNote`, `PaymentSummaryCard`, `PaymentWaitingView`, `PaymentSuccessView`, `PaymentFailureView`, the `PaymentFlow` widget and the `/pay` screen (`Routes.pay`; open with `context.push<PaymentOutcome>(Routes.pay, extra: PaymentRequest(...))`; it pops a `PaymentOutcome` only for a payment the server reported as succeeded). The controller polls the server (`pollAfterSeconds`), treats a dropped connection as "keep waiting", and never decides success itself. Strings are in `PaymentStrings`, not the ARB file, to avoid regenerating the shared localisation files while other milestones edit them (move them in P3-M5 if a second language is added). Nothing in the app opens `/pay` yet: membership (P2-M2) and booking (P2-M5) are its entry points, so no control is dead. Payment notices are `SYSTEM` notifications marked critical (they ignore the push and email switches, like other money and security notices).

## DEC-150 to DEC-157: P2-M6 Verified Creative and skill verification (owner to confirm)

- **DEC-150 State machine and one open case.** Statuses are the section 6.2 `VerificationStatus`. Moves (`verification.rules.ts`): draft (NOT_SUBMITTED) to SUBMITTED on submit; SUBMITTED to UNDER_REVIEW when a reviewer claims it; UNDER_REVIEW to VERIFIED, REJECTED, or back to SUBMITTED on release; VERIFIED to EXPIRED (job) or REVOKED. REJECTED, EXPIRED and REVOKED are final for that case; the member starts a new case. "Request more information" keeps the case UNDER_REVIEW with `moreInfoRequestedAt` set; the member adds evidence and submits again, and the reviewer cannot decide until then. A partial unique index allows one open case (draft, submitted or under review) per applicant and subject.
- **DEC-151 Evidence storage and access.** Files go to the `verification-evidence` bucket through the existing media pipeline (`MediaService.requestUpload(..., { evidence: true })`, so size, type sniffing and EXIF stripping apply). The media API never returns a download address for an EVIDENCE asset, not even to its owner, and `imageUrl` refuses that bucket. A reviewer opens a file only when: they hold `verification.review`, they are the assigned reviewer, they are not the applicant, and the case is UNDER_REVIEW. The signed address lives 120 seconds. Images are re-encoded with a diagonal watermark (reviewer id, case id, time) burned in and stored as a throwaway copy that is deleted when the case is decided or released; PDFs get the original address plus the watermark text for the admin console to overlay. Every open is audited.
- **DEC-152 VerificationBadge is the source of truth.** An approved case creates one badge (partial unique index: one active badge per owner and subject; an older one is superseded). In the same transaction the status the other modules already read is written: `creative_verifications` (profile, Passport, Explore "Verified only"), `mentor_profiles` / `seller_profiles` / `opportunity_providers.verificationStatus` (mentor filter and tick, seller trust line, provider trust), and `creative_skills.source = VERIFIED` for skills (the previous source is kept in `subjectMeta` and restored on expiry or revocation). Expiry and revocation end the badge and write EXPIRED or REVOKED the same way, so the tick disappears everywhere at once. Readers that want "active now" use the badge (`endedAt` null and `expiresAt` in the future): the CV reads marks through `BadgeVerifiedMarksReader` (provided in `CvModule` and `CvJobsModule`), and seller trust lines add "Skill verified: ..." from skill badges. Seller, mentor and opportunity-provider cases use the same case model and reviewer workspace; only Verified Creative and skills have a member application flow in M6 (the others are decided by staff).
- **DEC-153 Reviewer rules.** Queue (oldest first, by type, assigned, overdue) and summary need `verification.review`; claim is a conditional update so two reviewers cannot both win; release returns the case. Approve, reject, request-info and revoke need `verification.decide`. Approve, reject and request-info also need the caller to be the assigned reviewer; revoke needs only the permission. Nobody can claim, view evidence for, or decide on their own case (403). Approving a Verified Creative needs all requirements met and at least one reference that has confirmed. Rejecting and revoking need written feedback (min 10 characters) that the applicant reads. Badge validity defaults to 12 months (`verification.badge_valid_months`); a reviewer may choose an earlier or later date up to 24 months. No recent-authentication prompt on revoke in M6 (admin sessions are already AAL2).
- **DEC-154 Pro gating.** The existing entitlements `CREATIVE_VERIFICATION` and `SKILL_VERIFICATION` (both in the Pro plan seed) gate `POST /verification/creative/start` and `POST /verification/skills/:skillId/start` with `@RequiresEntitlement`; the service re-checks on every later change and on submit, so a lapsed membership cannot keep editing. Reading is open to every member so a Free member sees what is required. No new entitlement was needed.
- **DEC-155 References.** Up to 3 per case, email only, never the applicant's own address. Only the SHA-256 of a one-time 32-byte token is stored; the link (14 days) is emailed when the case is submitted (or immediately when added to a submitted case) and can be resent once a day. The referee answers without signing in (JSON endpoints plus a small server-rendered page at `/api/v1/verification/references/{token}/page` until the web app, P3). The applicant sees a masked email and the status, never the referee's comment; the reviewer sees the comment.
- **DEC-156 Retention and jobs.** New queue `verification` with its own processor: `verification-expire` (hourly: expire badges, one reminder 30 days before), `verification-purge-ids` (daily 03:45 EAT) and `verification-references-expire`. Government ID files get `purgeAfter = decision + verification.id_retention_days` (90) at approve or reject; the job deletes the stored object and marks the evidence row purged, keeping the decision record. IDs in a draft untouched for 30 days are deleted the same way.
- **DEC-157 Mobile and SLA.** Routes `/verification` (screen as the prototype: intro, timeline, requirements with ticks, Next box with the SLA from `verification.sla_working_days`, default 5 working days Monday to Friday, public holidays not excluded) and `/verification/skill/:skillId`; the skills screen "Verify" opens the skill flow. The skill pill reads Self-declared, Under review (owner only), Verified. Public views only ever show Verified.

## DEC-120 to DEC-127: P2-M3 Marketplace foundation (owner to confirm)

- **DEC-120 Reports use their own table.** Reported listings are rows in `listing_reports` (reason from the existing `ReportReason`, one per member and listing, `OPEN` / `RESOLVED` / `DISMISSED`) reviewed in the admin "Reported listings" tab, instead of adding LISTING to the community moderation case system (whose `ReportTargetType`, safety service and notifications are post-shaped). Taking a listing down answers every open report on it at once; dismissing answers one. Both need `marketplace.manage`, a note, and are audited. Revisit when P2-M8 unifies the queues.
- **DEC-121 CTA note wording (recorded as required).** Under "Request booking" the app shows exactly: "You'll agree details and payment directly with the seller." (served by the API as `requestNote`, so the apps cannot drift). The same sentence is in the Help article "Using the Marketplace" (seeded by `seed/help.ts`, editable in the console), which also says Atarah does not take payment, hold money or guarantee work. After sending, the button reads "Request sent · We'll notify you". There is no checkout, escrow, fee or payout anywhere (section 4.2); `marketplace.fee_percent` stays 0 and unused.
- **DEC-122 Seller terms are a draft placeholder.** The owner's terms text (section 12) does not exist yet. `GET /marketplace/seller-terms` returns a clearly marked draft (`version: draft-1`, `isDraft: true`) and the app shows a "Draft" tag and a notice. Accepting records `termsVersion` and `termsAcceptedAt` on the `SellerProfile`, so real terms can be swapped in and re-acceptance added later without a migration. Becoming a seller: the first `POST /me/listings` (or `POST /me/services/{id}/listing`) with `acceptTerms: true` creates the `SellerProfile` and grants the `SELLER` role in one transaction (audited `seller.become`, once). Without `acceptTerms` it answers 400 with `details.code = SELLER_TERMS_REQUIRED`. A suspended seller, or one whose role staff revoked, is refused (403) and the role is not re-granted.
- **DEC-123 Trust lines only when real.** `SellerProfileDto.trustLines` is built server-side from data that exists: today only `verificationStatus === VERIFIED` ("Identity verified by Atarah"). `SellerProfile.verificationStatus` is to be written by P2-M6; `SellerCardDto.verified` and the tick follow it. No trust line or badge is invented. Extra lines ("Skill verified: ...") are added in `MarketplaceService.seller()` when P2-M6 exposes them.
- **DEC-124 Listing state machine and review policy.** Moves: owner DRAFT to UNDER_REVIEW or PUBLISHED (submit), UNDER_REVIEW to DRAFT (withdraw), REJECTED to UNDER_REVIEW (fix and resubmit), PUBLISHED to ARCHIVED ("Pause"), ARCHIVED to DRAFT (restore); staff UNDER_REVIEW to PUBLISHED (approve, only from review) or REJECTED (reason), PUBLISHED or UNDER_REVIEW to SUSPENDED, SUSPENDED to PUBLISHED. Only a DRAFT can be deleted. Submit needs title, category, a 30-character description, one picture and a price unless "On request" (400 with `details.missing`). A submit goes live directly when an admin marked the seller `canPublishDirectly`, or the setting `marketplace.first_listing_requires_review` is false, or the seller has `marketplace.direct_publish_after_approvals` (default 3; 0 turns it off) previously published listings and none rejected or suspended; otherwise UNDER_REVIEW. Editing the title, type, category, description or pictures of a live listing sends it back to review unless the seller publishes directly. Suspending a seller suspends their live listings (reason prefix "Seller suspended: ") and reinstating brings back exactly those. Pictures must be the owner's public images; portfolio examples must be the owner's own projects and are shown only while the project is published, public and not hidden.
- **DEC-125 Requests and reviews.** One open request per buyer and listing (partial unique index; a second answers 409 with the open request id), at most 20 new requests per member per day. The thread (`enquiry_messages`) is visible to the buyer and the listing's seller only; anyone else gets 404. A seller reply sets REPLIED and the first reply time (the median over the last 90 days feeds the seller stats); replying needs the SELLER role and an active seller; a block between the two ends messaging. Either party may close a request once the seller has replied (so a review cannot follow an empty request); closing counts toward "completed". Only the buyer of a CLOSED request may review it, once (unique on the request, CHECK rating 1 to 5). Staff can hide a review (reason, audited); hidden reviews leave the rating. Stats on `SellerProfile` (rating, rating count, completed, median reply minutes) are recomputed from source rows after every review, reply, close and hide, never from client input.
- **DEC-126 Money, search, saved, ranking.** Prices are whole shillings in the API and minor units in the database (CHECK per pricing type). Search gains a `marketplace` group (title, description, category, seller name; same visibility as browse); `LISTING` is now a savable kind (`/me/saved/LISTING/{id}`). "Recommended" ranks featured, then seller rating and count, then newest, over at most 300 candidates; "Top rated" sorts by the seller's rating. A listing is visible to members only when PUBLISHED, from an ACTIVE seller with an ACTIVE account, in an active category, with no block either way; the owner always sees their own (status pill and rejection reason included). Views are one row per viewer, listing and day (own views are not counted).
- **DEC-127 Permissions, admin placement and DTO names.** Member routes: browse needs `marketplace.browse`; creating needs `seller.apply` (member default); the rest of `/me/listings` needs `listing.manage.own`; threads need `marketplace.browse` plus party checks in the service, and replying also needs the SELLER role. Admin under `/admin/marketplace`: sellers (`seller.manage`; suspend and reinstate need a fresh authenticator code), listings, reports, reviews and featuring (`marketplace.manage`), categories (`category.manage`, which the seed gives to content admins and super admins, not platform admins; the Marketplace nav entry follows `marketplace.manage`, so content admins reach Categories by its URL). Marketplace DTOs that would collide with learning's (`AdminCategoryDto`, `CategoryFieldsDto`, `UpdateCategoryDto`, `AdminReportsQueryDto`) are prefixed `Marketplace` or `Listing` because the OpenAPI schema is keyed by class name. A profile service shows "On Marketplace" once it has a listing (`ServiceDto.listingId`, `listingStatus`); deleting the draft puts it back to profile only.

## DEC-140 to DEC-149: P2-M5 Mentorship booking, payment and sessions (owner to confirm)

- **DEC-140 Booking model and holds.** `mentorship_bookings` snapshots the session name, duration, price, fee and the mentee's time zone. Two database exclusion constraints (`btree_gist`, `tsrange(startsAt, endsAt)` over rows in `PENDING_PAYMENT` or `CONFIRMED`) stop two active bookings overlapping on one mentor or on one mentee; the service checks first, the constraint decides races (409 `SLOT_UNAVAILABLE` or `MENTEE_BUSY`). "Review booking" creates the booking as `PENDING_PAYMENT` with a hold of `mentorship.slot_hold_minutes` (10). Creating a booking first releases that mentor's expired holds, so a lapsed hold never blocks a slot; a member can hold at most 3 slots at once. `Idempotency-Key` is required (unique per mentee). A free session type (price 0 and fee 0) confirms at once with no payment.
- **DEC-141 Payment wiring.** `MentorshipBookingCoreModule` (shared by the API and the worker) registers the `MENTORSHIP` purpose handler (the server prices the booking and sets payee = mentor user and the platform fee; only the booking's own mentee can pay, only while it is `PENDING_PAYMENT` and the hold is live) and handles `PaymentSucceeded` (confirm), `PaymentFailed` (release the hold: `PAYMENT_FAILED`, slot free) and `PaymentRefunded`. All are compare-and-set, so repeated events are no-ops. Because the spec says failure releases the hold, a failed or cancelled payment means the member picks a time again (the pay screen's Try again gets 409 for that booking). Hold expiry never releases a hold whose payment is still in flight; the payment's own timeout does. A late success on a released hold re-confirms the booking when the slot is still free, and otherwise refunds in full and tells the member.
- **DEC-142 Cancellation and refund rules.** Values live in `PlatformSetting` (`mentorship.free_cancellation_hours` 24, `mentorship.late_cancellation_refund_percent` 50). Mentee cancel: 100% at 24 hours or more before the start, else 50% (rounded down), never after the start. Mentor cancel, mentor decline and staff cancel: 100%. Cancelling an unpaid hold refunds nothing. A refund is requested through `PaymentsService.refund` with a per-booking idempotency key; if the payment layer refuses, the cancellation still stands, the error is logged and finance sees the payment in the console. M-Pesa refunds stay `PENDING` until finance confirms them (DEC-103), so the booking records the amount owed and the ledger only gets the REFUND row on completion.
- **DEC-143 Commission and fees (owner decision #7, placeholder).** The commission is `mentorship.commission_percent` and ships as **0%** (the Master Prompt's recorded default), so the platform fee on a mentorship payment is the service fee plus 0. The service fee is `mentorship.service_fee_minor`, 0 for now; the order summary shows "KES 0 · Pro member" while it is 0. The owner must confirm both values before launch; changing them needs no code. Mentor earnings are the `Transaction` ledger rows the payments core writes (payee = mentor, platform fee, net). Payouts stay manual: the admin payout report (`GET /admin/mentorship/payouts/report` and `/report.csv`, permission `payment.view`) sums the ledger per mentor for a period (gross, refunded, platform fee, net) and holds back refunds that are still pending so a mentor is not overpaid. CSV cells that start with `= + - @` are prefixed to stop formula injection.
- **DEC-144 Jobs and reminders.** A new `mentorship` queue and `MentorshipProcessor` (worker): release expired holds (every minute), send reminders (every minute), complete finished sessions (every 5 minutes, an hour after the end). Reminders go to both people through `NotificationsService` (category MENTORSHIP, push and email per preferences). The 24 hour reminder is sent only when the slot was booked or rescheduled more than 24 hours ahead and never once the last hour has begun; the 1 hour reminder when more than an hour was left at booking. Each reminder is claimed with a conditional update first, so two workers cannot send it twice.
- **DEC-145 Reschedule.** Mentee only, `CONFIRMED` only, at least 24 hours before the start, to a slot that is free right now (same availability engine, so it cannot disagree with the booking screen). The session's own current time counts as busy, so a move to an overlapping time is refused; the exclusion constraint settles races. A reschedule resets reminders and the mentor's acceptance (the mentor acknowledges the new time) and tells the mentor.
- **DEC-146 Accept, join and meeting link.** Accept only acknowledges (`acceptedAt`, mentee notified); the booking is already `CONFIRMED`. The meeting link is copied from the mentor profile when the booking is created and the mentor can set it per booking (https only). The mentee's booking view carries the link only while the session can be joined (15 minutes before the start, `mentorship.join_window_minutes`, until it ends); the app opens it from "Join call". "Booking requests" lists the mentor's confirmed, not yet finished bookings with un-accepted ones first.
- **DEC-147 Completion, feedback and stats.** Confirmed sessions become `COMPLETED` an hour after they end. Only the mentee can rate a completed session, once (1 to 5 and an optional comment). `MentorProfile.sessionsCount` is recomputed from completed bookings and `ratingAverage` and `ratingCount` from visible feedback, so a no-show correction or a hidden review cannot make them drift. Staff hide or restore a review with a reason (audited); hidden reviews leave the rating.
- **DEC-148 Staff operations and permissions.** All under `/api/v1/admin/mentorship`, class permission `admin.access` + `mentor.manage`: bookings list (filters, `cancellations=true`) and detail (payment, refunds, ledger, review), cancel on behalf of support (100% refund, audited), no-show resolution (a mentor no-show refunds in full, a mentee no-show refunds nothing and the mentor is paid; audited), review moderation. The payout report needs `payment.view`. An extra refund needs `payment.manage` and a fresh authenticator check, exactly like the payments console, and goes through `PaymentsService.refund`.
- **DEC-149 Mobile placement.** Routes: `/mentors/:id/book?session=` (`book`), `/mentorship/bookings/:id` (order summary and hold timer, `pay_summary`), `/mentorship/bookings/:id/done` (`pay_done`), `/mentorship/sessions` (`my_mentorship`: Upcoming, Past, Payments, Your mentors). Payment uses the shared `PaymentFlow` through `Routes.pay`. "Add to calendar" builds the `.ics` on the device and opens the share sheet (the server also serves `GET /mentorship/bookings/:id/calendar`). Strings live in `BookingStrings` (like `PaymentStrings`) rather than the shared ARB file, to avoid regenerating localisations while other milestones edit it.

## P2-M2 - Atarah Pro membership, entitlements and scholarships (DEC-110 to DEC-119)

- **DEC-110 Entitlements are derived, not stored.** The existing `AccessService.entitlements` already computes entitlements from the member's newest live membership (ACTIVE until its end, CANCELLED until its end, PAST_DUE through the 3 day grace period). M2 reuses it unchanged, so granting and revoking Pro is only a change of membership state; there is no second table to drift. Free is still the absence of a row. A new `MembershipEvent` table (append-only, UPDATE refused by trigger) is the history; its unique `paymentId` makes payment handling idempotent.
- **DEC-111 Lifecycle.** Paying for `MEMBERSHIP` (reference `membership`/member id, so the payments module allows only one open prompt per member) starts one calendar month. Renewal is allowed from 3 days before the end (setting `membership.renewal_reminder_days`) and during PAST_DUE; it continues from the old end, so early renewal loses nothing. An ACTIVE paid membership past its end goes PAST_DUE (3 days of grace, `membership.grace_period_days`) then EXPIRED; non-paid Pro (scholarship, staff grant, partner) expires straight away with a reminder 3 days before. Cancel keeps Pro until the period ends and the member can resume while it runs; cancelling a PAST_DUE membership ends access at once (the period had already ended). A full refund of the payment ends the period it bought. A paid upgrade is refused while any live Pro exists (`ALREADY_PRO`, `RESUME_INSTEAD`), so a scholarship holder cannot double pay.
- **DEC-112 Time travel.** `MembershipClock` is the module's injectable `now()`; tests call `travelTo`. `MembershipService.runLifecycle(at?, {userId}?)` is the whole job: reminders, PAST_DUE, EXPIRED, each a guarded update so two runs or two workers apply a change once. It runs every 15 minutes on a new `membership` queue (`MembershipLifecycleProcessor` in the worker). The payment listeners are registered in both API and worker through `MembershipCoreModule`, because the worker can settle a payment too. `AccessService` still reads real time; tests pass `now` to it.
- **DEC-113 Premium endpoint audit.** Route level: `GET /mentors/:id/slots` and `POST /mentorship/bookings` (MENTORSHIP_BOOKING), `POST /verification/creative/start` (CREATIVE_VERIFICATION), `POST /verification/skills/:skillId/start` (SKILL_VERIFICATION). Service level: premium Skill Labs content (`PREMIUM_CONTENT`: enrol, item start, progress, lessons, video address) and the verification service re-check. `src/membership/entitlements-audit.spec.ts` reads the decorator metadata of every controller and fails if a gated route is unlisted or a listed route loses its check; `test/membership.int-spec.ts` runs the same list as Free, Pro, lapsed, grace and cancelled-in-period members. `REDUCED_MARKETPLACE_FEES` has no endpoint yet (marketplace has no fees in P2); M3 and later must read it through `AccessService`.
- **DEC-114 Price.** One setting, `membership.pro.price_minor` (KES 120000 = KES 1,200), read through `PlatformSettingsService` everywhere; the app shows `proPriceLabel` ("KES 1,200/month") and never a literal. Staff change it at `PUT /admin/membership-plan/price` (`membership.manage`, fresh authenticator code, reason, audit `membership.price.set`); whole shillings only because M-Pesa takes no cents; applies to new payments, a paid month is never repriced. Monthly only; annual plan not built (owner item 9).
- **DEC-115 Scholarships.** Application = category (student, programme participant, other), institution or programme (2-120 characters), statement (20-1000), optional evidence (photo or PDF, 10 MB, private evidence bucket, reviewers only through a 5 minute address that is audited). One open application per member (partial unique index); a member who already has Pro cannot apply. Approval grants Pro with source `SCHOLARSHIP` for the `scholarship.default_grant_months` setting (6) or a number the reviewer enters (1-24), in the same transaction as the decision; approval is refused if the member already has live Pro. Decline needs a note the member reads; the member may reapply. The criteria text is neutral and served by the API (`scholarship.criteria`) so the product owner's text replaces it without an app release (section 12 item 10 still open).
- **DEC-116 Admin.** Section `memberships` is live (`membership.manage`): report tiles (active Pro by source, MRR, started, renewed, churn over 30 days, scholarships), search by name, email or phone with status and source filters, detail with the member's whole history, grant (1-24 months, reason), extend (days, reason), end Pro now (reason and a fresh authenticator code), scholarship queue and review, plan price page. The member id for a grant is pasted from Users. Endpoints: `GET /admin/memberships`, `/memberships/report`, `/memberships/:id`, `POST /memberships/grant|:id/extend|:id/revoke`, `GET /admin/membership-plan`, `PUT /admin/membership-plan/price`, `GET /admin/scholarships[/:id[/evidence]]`, `POST /admin/scholarships/:id/approve|reject`.
- **DEC-117 Mobile.** `GET /me/membership` keeps its route and returns the extended `MembershipViewDto` (flags `canUpgrade`, `canRenew`, `canCancel`, `canResume`, `willRenew`, `inGrace`, `nextPayment`, `lastPayment`, `scholarship`, price in minor units). The label changed from "KES 1,200 a month" to "KES 1,200/month". The membership screen pushes `Routes.pay` with `PaymentRequest(purpose: membership)` and re-reads the server on return. Cancel asks first and says the date and what closes. Words are in `MembershipStrings` (not the ARB file, as with payments, DEC-108).
- **DEC-118 Premium gate.** `ProPremiumGate` (features/membership) wraps `AtPremiumGate`, reads the price from `membershipProvider` (empty while loading, so the button says "See Pro"), opens the membership screen and `Routes.scholarship` ("Check scholarship eligibility"). Mentorship and Skill Labs gates now use it (the `priceLabel` parameter is gone, which also fills the empty mentorship price label). Verification (P2-M6) and booking (P2-M5) must use `ProPremiumGate` too.
- **DEC-119 Not built / blocked.** Card auto-renewal (no card provider, owner item 6), the annual plan, partner-code redemption (the `PARTNER` source exists for staff grants only), and the live sandbox upgrade on an emulator are not done. Refunds stay manual (DEC-103); a full refund of a membership payment ends Pro automatically.

## DEC-170 to DEC-176: P2-M8 Phase 2 admin, finance operations and hardening

- **DEC-170 Finance permissions.** Three new permissions beside `payment.view` and `payment.manage`: `finance.view` (totals, membership revenue, mentorship earnings, payouts report, failed-payments queue; held by PLATFORM_ADMIN and SUPER_ADMIN), `finance.export` (ledger, payments and payout CSV; SUPER_ADMIN only, fresh authenticator code, audited, 10 a minute, `no-store`) and `finance.reconcile` (statement check; SUPER_ADMIN only, fresh code, audited). A dedicated FINANCE_ADMIN role was not added because roles are a database enum (migration plus regenerated mobile models); the three permissions can be given to such a role later. M5's `GET /admin/mentorship/payouts/report.csv` now needs `finance.export` (its JSON stays on `payment.view`); `/admin/finance/payouts(.csv)` is the canonical route and the console should move to it.
- **DEC-171 Ledger integrity check.** `FinanceService.integrity()` is the definition of "ledger totals reconcile": settled payments minus completed refunds equals the ledger gross (refund rows are negative) and every row has fee plus net equal to gross. It is computed all time, shown as a banner on the finance overview, and asserted after every journey. Refunds still PENDING (manual, DEC-103) are on neither side until finance confirms them.
- **DEC-172 Reconciliation.** Stateless: `POST /admin/finance/reconciliation` takes the provider statement as CSV text (1 MB, 5000 rows; header columns for reference or receipt, amount and date, status optional), matches by receipt number or provider reference, and returns MATCHED, MISMATCHED (amount, date beyond a 1 day tolerance or unsettled payment, duplicate line) and UNMATCHED lines plus settled M-Pesa payments the statement does not list. It never changes a payment and stores only an audit entry with counts. Unreadable lines are listed, not dropped. No table was added.
- **DEC-173 Failed-payments queue.** FAILED, CANCELLED, and INITIATED/PENDING payments more than 10 minutes past expiry ("stuck"), newest first, linking to the payment page where finance can re-query. Read-only.
- **DEC-174 Verification centre.** The existing reviewer workspace already covers all five subject types; it was extended, not duplicated, with `GET /admin/verification/sla` (per type: open, overdue, age under 24 h / 1-3 days / over 3 days, approved and rejected in 30 days, decided in 7 days, median hours to decision from the case events) shown as a panel on the Verification page.
- **DEC-175 Phase 2 analytics.** Ten events in the strict catalogue, enums only: `pro_started{source}` (PAID is a conversion), `pro_renewed`, `pro_churned{reason}`, `scholarship_granted`, `booking_created` (confirmed), `booking_completed`, `booking_cancelled{by}`, `listing_enquiry_created`, `verification_submitted{type}`, `verification_decided{type,outcome}`. Emitted after commit with the fire-and-forget `track`, rolled up by the existing nightly job, listed in the admin Analytics event picker. Churn is `pro_churned` against `pro_started` + `pro_renewed`; no amounts or names are carried.
- **DEC-176 Hardening decisions.** (1) `ATARAH_TRUST_PROXY` (default 0) must be set to the real hop count behind a load balancer, otherwise rate limits share one bucket. (2) Request logs redact the callback, referee and CV share tokens in paths. (3) Starting a payment is serialised per payer with an advisory lock. (4) Staff cannot decide their own scholarship or grant themselves Pro. (5) Not fixed, recorded in SECURITY.md: non-success callbacks are applied without a status query (P2M8-08), the payout report carries mentor email (P2M8-10), staff cancel and verification decisions have no step-up code (P2M8-11).

## DEC-177 — Keep the free hosted API awake with a self-ping (2026-11-30)

- Render's free plan sleeps after about 15 minutes without outside traffic; the first request then takes up to 70 seconds and made the app show "Can't reach Atarah". The owner asked for a fix that needs no new account.
- `KeepAliveService` (API process only) requests `ATARAH_PUBLIC_URL/health/live` every `ATARAH_KEEP_ALIVE_MINUTES` minutes (0 is off, max 14, default 0; `render.yaml` sets 10). A request to the public address passes through the host's edge, so it counts as outside traffic. It sends no data and logs failures as warnings only.
- Limits: it cannot wake a host that is already asleep, and a deploy or restart starts with a slow first request. One always-on service fits Render's 750 free instance hours a month. If the owner later moves to a paid plan, set the variable to 0.
- The mobile client also waits longer (connect 30 s, receive 45 s) and retries idempotent GETs on 502, 503 and 504 so a cold start no longer fails the session check.
- `render.yaml` now names `branch: main`. The branch of an existing Render service is changed in the dashboard (Settings, Build and Deploy, Branch); the blueprint file does not change a service that already exists.

## DEC-240 — Offline store is JSON copies in the existing key-value store, not a SQL database (P3-M5, 2026-12-03)

- **Context:** the milestone names "drift/Isar or equivalent". Neither is in `pubspec.lock`, and adding a native SQLite stack for a handful of documents is a large dependency for little gain.
- **Choice:** the device copies (Passport, saved opportunities, Home, Explore first page, Opportunities tab, in-progress learning list, opened courses and lessons, lesson positions) stay as JSON documents in the existing `KeyValueStore` (Keystore/Keychain backed), one key per document and member. `OfflineCache` now records when each copy was taken (an envelope `{at, data}`; copies written earlier still read). Nothing is queried across documents, so a table store would add nothing today.
- **Revisit when:** the app needs to search or filter offline data, or a copy grows past what the keystore handles well (about 1 MB per key); then move to drift with the same repository seams.

## DEC-241 — Offline action queue: what is queued and how conflicts end (P3-M5, 2026-12-03)

- Queued (all idempotent on the server): save/un-save an opportunity, save/un-save a Skill Lab, mark a single learning item complete, mark a lesson complete. **Never queued:** Apply, Book, Post, Pay and anything that spends money or messages another person; their buttons are disabled offline and say "Needs a connection".
- A later action replaces an earlier one of the same group on the same target (save then un-save of one item sends only the last). The queue is per member, kept on the device, capped at 200, and an action older than 14 days is dropped.
- Replay runs in order on reconnect, on start and on "Retry". Connection lost or 401: stop and keep everything. 404/410: dropped as "target gone". 400/403/409/422: dropped as "refused" with the server's own words (a repeated "complete" that answers 409 counts as done). Other failures retry on later replays up to 5 times, then are dropped as "gave up". Dropped actions are shown once on the offline screen so the member is told, not left guessing; the optimistic bookmark is reset to the server's state.

## DEC-242 — Stale-while-revalidate scope (P3-M5, 2026-12-03)

- True stale-while-revalidate (saved copy first, server copy replaces it, offline keeps the saved copy and raises no error) for Home, the Opportunities tab and Explore's unfiltered first page. Saved opportunities, the Passport and the in-progress learning list use network-first with the saved copy as the offline fallback (they are lists the member edits, so a stale first paint would show deleted saves). Filtered or searched Explore results are always fetched fresh and never saved.

## DEC-243 — Redis caching: taxonomy and the personalised Home sections (P3-M5, 2026-12-03)

- `CacheService` (read-through JSON cache, namespaced `cache:v1:`) fails open: a Redis error runs the loader. Taxonomy lists (disciplines, skills, interests, development areas, countries, counties) are cached 10 minutes and purged by prefix whenever an admin creates, edits, reorders, approves or merges a taxonomy item. Home caches only the recommended and creatives sections, per member, for 60 seconds, and only when no section failed; the unread count and first name are always fresh. A member who connects with someone or edits their profile may see old suggestions for up to a minute. Not cached: anything with member state that must be exact (balances, bookings, payments, notifications).

## DEC-244 — Response compression without a new dependency (P3-M5, 2026-12-03)

- The `compression` package is not in the lockfile. A small in-repo middleware (`common/compression.middleware.ts`) gzips or brotlis (quality 4) JSON and other text bodies of 1 KB or more when the client accepts it, adds `Vary: Accept-Encoding`, weakens the ETag, and leaves streamed responses, tiny bodies, images, 204/304 and HEAD alone. Replace with the package if the team prefers; behaviour is covered by unit tests.

## DEC-245 — Timeouts and circuit breakers around providers (P3-M5, 2026-12-03)

- `resilience/circuit-breaker.ts`: a per-process breaker (opens after 5 consecutive counted failures, one half-open trial after 30 s, time limit per call) and `retryWithBackoff`. Applied to: payment providers (M-Pesa, card: initiate, status query, refund; a provider's explicit refusal does not count as an outage), email and SMS sending, and link previews/link health (per host, opens after 3 failures for 5 minutes; a refused private address does not count). The AI layer only gets the seam (`aiBreaker()`); P3-M1 wires the adapter. Breaker state is exported as `atarah_circuit_breaker_open` on `/metrics`. State is per process; a shared state in Redis is not worth the added failure mode at this size.
- Background jobs already retry 5 times with exponential backoff (2 s base) and keep failed jobs 14 days; the admin "Background jobs" page lists them and retries with step-up. No change needed there; the jobs audit test pins it.

## DEC-246 — Abandoned upload tickets are cleaned daily (P3-M5, 2026-12-03; closes DEC-029's open item)

- Job `media-cleanup-abandoned-uploads` (media queue, 01:00 UTC): a `PENDING_UPLOAD` asset older than 24 hours (the signed URL lasts two hours) is claimed with a conditional update, marked `DELETED`, and its storage objects removed; at most 200 per run, audited once per run as `media.cleanup_abandoned`. Confirmed or processed assets are never touched.

## DEC-247 — Image caching headers (P3-M5, 2026-12-03)

- Image originals and 200/600/1200 px WebP renditions are written with `cacheControl` of one year: their keys contain the asset id and never change. Downloads use signed URLs whose query string changes, so a client or CDN cache keyed by full URL does not benefit until a CDN that keys on the object path is in front (P3-M8). Recorded as a limit, not hidden.

## DEC-248 — Indexes from the EXPLAIN review (P3-M5, 2026-12-03)

- Migration `20261203050000_performance_indexes`: trigram index on `creative_profiles.handle::text` (the member search handle-prefix condition used a sequential scan; measured below), a partial index for the upload cleanup, and foreign-key indexes on `enrolments.courseId`, `lesson_progress.lessonId`, `content_progress.contentId`, `post_media.mediaAssetId`, `group_pins.postId`, `mentorship_bookings.mentorUserId`. The first plan is in docs/PERFORMANCE.md. The feed, search and creatives queries had already been reshaped in P1-M12; the remaining over-budget numbers there are repeated and explained in docs/PERFORMANCE.md, not hidden.

## DEC-249 — Budgets that need a device are reported not measured (P3-M5, 2026-12-03)

- Cold start under 2.5 s and installed app size need a release build on a mid-range phone. The owner deferred emulator and device work to the end of the phase, so both are reported NOT MEASURED. Backend p95 is measured locally on a developer machine against the volume seed (docs/PERFORMANCE.md) and says so; it is not production latency.

## DEC-250 — Mobile hardening scope: pinning deferred, integrity advisory only (P3-M6, 2026-12-03; owner to confirm)

- Certificate pinning is **not enabled**. A pin tied to a host that does not exist yet (production hosts and their certificate lifecycle are P3-M8) would lock every member out until an app update. `network_security_config.xml` is prepared with a commented pin-set. Release builds already refuse cleartext and user-installed CAs.
- Root and jailbreak detection is a **warning shown once, never a block** (Master Prompt P3-M6). It uses simple file and build-tag heuristics. Play Integrity and App Attest are not used; the owner can add them for launch if fraud makes them worthwhile.
- Screenshot and recording protection (Android FLAG_SECURE, iOS cover view) applies only while the payment and verification screens are open, so members can still screenshot everything else.

## DEC-251 — Password policy stays at 8 characters (P3-M6, 2026-12-03; owner to confirm)

- ASVS 2.1.1 asks for 12. The Master Prompt (section 5.5) and the Supabase config say 8 with letters and digits, and the sign-in copy in the apps matches. Raising it is a one-line change in `supabase/config.toml` and the cloud project plus app copy. Recorded as an accepted deviation; recommended default for the owner: raise to 10 at the next release and rely on Supabase's breach-password check if the plan includes it.

## DEC-252 — Admin network and session controls (P3-M6, 2026-12-03)

- `security.admin_ip_allowlist` (platform setting, comma-separated IPv4, IPv6 or IPv4 CIDR) is **empty by default** because the owner's staff addresses are unknown. A non-empty list is strict. Saving a list that excludes the saver, or has a malformed entry, is refused so staff cannot lock themselves out. `ATARAH_TRUST_PROXY` must be set correctly first.
- `auth.admin_session_max_hours` (default 12) adds an absolute lifetime on top of the 30-minute idle timeout.
- The quarterly access review is a report plus an audited sign-off (`access_review.completed`); it flags staff without a verified TOTP factor, dormant over 90 days, not ACTIVE, or never active. It never changes access by itself.
- Re-authentication: a test fails if any admin write route lacks `@RequiresRecentAuth`; the exemption list is empty.

## DEC-253 — Retention periods are recommendations, not legal advice (P3-M6, 2026-12-03; owner to confirm)

- `docs/PRIVACY.md` lists each period and what enforces it. Recommended defaults the owner must confirm with counsel and the accountant: audit log 7 years for money and role changes (no deletion job exists, so nothing is lost meanwhile), payment and finance records 7 years, ID images 90 days after decision (existing), logs 30 days, backups 7 days.
- No audit or finance retention job is built; deleting records without a confirmed period would be the riskier mistake.

## DEC-254 — Abuse heuristics: block the clear cases, flag the rest (P3-M6, 2026-12-03)

- Posts and comments: BLOCK (HTTP 429, `SPAM_SUSPECTED`) for bursts, third identical text in 24 hours, and link floods from new accounts; FLAG (allow, audit, console) for softer signals. All thresholds are `abuse.*` platform settings. Audit entries hold reasons, never the text.
- Sign-up clusters and report volume only **alert** staff (once a day per subject); they never block anyone automatically. Messages and enquiries are not covered yet.

## DEC-255 — Optional consents get their own ledger table (P3-M6, 2026-12-03)

- `consent_events` (purpose, granted, source, time) records marketing opt-in and withdrawal. It is separate from `consent_records` so the `LegalDocumentType` enum (part of the public API contract) did not change. Terms and Privacy cannot be withdrawn without deleting the account.
- `GET/POST /me/consents` shows what was accepted and lets a member accept a newly published version. Consent rows are in the data export and are deleted with the account.

## DEC-256 — Dependency overrides for audit findings (P3-M6, 2026-12-03)

- `pnpm audit` found 2 critical and 9 high advisories in transitive packages. **Status: prepared, NOT applied** (the shared tool lock was unavailable for `pnpm install`; changing overrides without regenerating `pnpm-lock.yaml` would break CI). The list to add to `pnpm-workspace.yaml` is in `docs/SECURITY.md` (Scanner runs). The `overrides` would pin the patched releases: `body-parser ^2.4.0`, `multer ^2.5.0`, `cross-spawn ^7.1.2`, `effect ^3.22.6`, `websocket-driver ^0.8.3`, and `deepmerge-ts ^8.0.2` (one major up; used by the Prisma CLI and client tooling, verified by `prisma generate` and the test suite). Remove each override once the parent releases the fix.

## DEC-257 — Security scanning lives in its own workflow (P3-M6, 2026-12-03)

- `.github/workflows/security.yml` (pull requests, main, weekly, manual): `pnpm audit`, OSV-Scanner, `dart pub outdated`, Semgrep (own rules in `.semgrep/atarah.yml` plus OWASP, TypeScript and Node packs), gitleaks over full history, Trivy over the filesystem, the Dockerfile and the built image. It is a pipeline definition: not run on GitHub yet.
- Gate rule: no high or critical finding without an owner-approved, dated exception recorded in `docs/SECURITY.md` and in `.osv-scanner.toml` or `.trivyignore`.
- `.gitleaks.toml` allowlist now names git-ignored local env files, the empty-valued `.env.example` and two fake test tokens; nothing in tracked source was allowlisted to hide a real secret.

## DEC-200 — AI provider: Anthropic Claude adapter, deterministic fake when no key (P3-M1, 2026-12-03)

- **Context:** the owner has not yet chosen a provider (Master Prompt section 12 item 12).
- **Choice:** recommended default. `AiProvider` interface with an Anthropic Messages API adapter (model `claude-sonnet-5-5`, structured output via a forced tool call, plain `fetch`, no new dependency). Key only from `ATARAH_AI_API_KEY` (secret store). No key: dev and test use `FakeAiProvider` (labelled "AI preview (test mode)"); staging and production report AI unavailable and never use the fake. Features stay flagged off in production. BLOCKED until the owner supplies a key and data-processing terms: no live call has been made.
- **Revisit when:** the owner selects another provider (write another adapter; nothing else changes).

## DEC-201 — Capabilities, flags and limits (P3-M1, 2026-12-03)

- **Choice:** capability ids `ai_bio`, `ai_onboarding_bio`, `ai_project_description`, `opp_ai`, `learn_next`, mapped to the existing P0 flags (bio and onboarding bio share `ai-bio`); the master flag `ai-assist` also gates all. Limits live in `PlatformSetting` (`ai.rate_limit.user_per_minute` 5, `ai.rate_limit.global_per_minute` 120, `ai.monthly_cap.free` 20, `ai.monthly_cap.pro` 200), inserted by migration and seed; the owner can tune them in the console. Monthly cap counts calls that reached the model (answered, refused, blocked output, invalid output) per UTC calendar month; the per-minute counters use Redis with an in-process fallback.

## DEC-202 — Context policy (P3-M1, 2026-12-03)

- **Choice:** allowlist per capability, column-level selects, ownership in the query, PRIVATE-section fields withheld from publishable capabilities (bio, project) so private data cannot surface in public text, free text scrubbed of emails, phone-like numbers and URLs, other members only by display name (accepted project collaborators). Moderation: local rules (self-harm, violence, sexual content, prompt injection on input; contact details on output) plus the provider's classifier, both before and after the model call. Opportunity "gap" lists come from the backend's profile-gap result, passed in by the caller (P3-M2), never from the model.

## DEC-203 — Usage log and admin visibility (P3-M1, 2026-12-03)

- **Choice:** `ai_interactions` is metadata only; debug copies only in `dev` with `ai.debug_retention`, purged after 7 days. Deleting an account sets `userId` to null and keeps the aggregate row. The console (`/ai`, permission `ai.configure`) shows switches, limits and aggregates; there is no endpoint that returns a prompt or output. The `AI` nav entry is now live.

## DEC-220 — Who is counted in county figures, and the "Fewer than 5" rule (P3-M3, 2026-12-03)

- **Choice:** a creative counts in a county only if they finished onboarding, have a handle, an ACTIVE undeleted account, a county, and a location visibility other than PRIVATE (readers are signed-in members, so PUBLIC and MEMBERS both count). The nightly job stores raw counts; the API applies the rule in one function (`suppress`): 1 to 4 is returned as `{count: null, label: "Fewer than 5"}`, 0 and 5+ as numbers. Discipline bars never scale against a suppressed value. Organisation and opportunity counts are not personal and stay exact. Members are counted once per discipline they practise.
- **Why:** Master Prompt P3-M3 privacy rule. **Residual risk:** differencing across pages (national total minus visible counties) can still narrow small counties; accepted, and recorded for P3-M6.

## DEC-221 — Kenya county geometry (P3-M3, 2026-12-03) — PARTIAL

- **Choice:** boundaries come from geoBoundaries gbOpen KEN ADM1 (CC BY 4.0, 47 counties), further simplified by `apps/mobile/tool/build_kenya_counties.mjs` (Douglas-Peucker, about 1 km, 2 decimals, holes and specks dropped) into `apps/mobile/assets/geo/kenya_counties.json` (about 46 KB). Counties are joined to Atarah's three-letter codes by name (ISO 3166-2 numbers are alphabetical, not county numbers, so they are not used). The attribution is inside the file.
- **PARTIAL because:** it is a display aid, not a survey boundary; a few islands and specks are removed. The licence attribution still needs a place in the in-app legal/credits screen (owner).

## DEC-222 — Tap targets on the map (P3-M3, 2026-12-03)

- **Choice:** a tap inside an outline selects it; a county narrower than 48 px also claims taps within 24 px of its anchor point, so Nairobi, Mombasa, Vihiga and the like are as easy to hit as Turkana. Pins are sized by the square root of the count; a hidden count gets the smallest pin. The painted map is one labelled semantics node pointing to the county list, which carries the same information (name, code, counts) and has a search field.

## DEC-223 — Materialised stats, refresh and cadence (P3-M3, 2026-12-03)

- **Choice:** `county_ecosystem_stats` is rebuilt by the new `economy` queue at 23:30 UTC (02:30 Nairobi) and on demand from the console (audited, queued, deduplicated per minute). The first member request on an empty table builds it once so a fresh database does not show zeros. Open-opportunity counts can be a few hours stale after a deadline passes; the opportunities list itself is live.
- **Note:** "Regional opportunities" opens the existing opportunities list filtered to the county; that filter also includes remote and countrywide listings (existing product rule), so the list can be longer than the county's header count.

## DEC-224 — Organisations: always draft, publish is a separate audited step (P3-M3, 2026-12-03)

- **Choice:** new rows and CSV imports are DRAFT (`importedAt` set); publish needs a county; members see only PUBLISHED. Websites must be https without credentials and open through the Leaving Atarah modal. `verified` is a staff statement that the organisation was checked. Existing permission `creative-economy.manage` (content admins and super admins) gates all admin routes; no new permission. Foreign keys exist in SQL but the new tables have no Prisma relations, so shared schema files were not touched.

## DEC-225 — Rising talent (P3-M3, 2026-12-03)

- **Choice:** a pick needs a stated reason (10 to 280 characters, also a database check), one active pick per member (partial unique index), staff cannot feature themselves, ending needs a reason, all audited. A pick shows on a county page only when the member lives there and does not hide their county; the national list shows the card without a location for those members. Picks stop showing if the account stops being eligible.

## DEC-226 — Analytics events (P3-M3, 2026-12-03)

- **Choice:** `county_viewed {countyId}` and `organisation_viewed {organisationId}`, ids only, recorded server side when the member opens the page.

## DEC-230 — Public web reads a small set of public-only API endpoints (P3-M4, 2026-12-03)

- **Choice:** the web renders profiles, projects, articles and legal text from the existing signed-out endpoints (`/creatives/{handle}...`, `/articles`, `/legal/{type}`), and a new small module `apps/backend/src/public-web` adds read-only, rate-limited, PUBLIC-only endpoints: `GET /public-web/opportunities` and `/{slug}` (only `isPublic` and PUBLISHED; a closed public listing still answers as closed so shared links keep working), `/creatives` (landing and sitemap), `/sitemap`, `/pro` (price from `PlatformSetting`, never hard-coded), `/article-categories`, `/cv/{handle}/{token}` (JSON of the filtered CV document; same refusal rules as the old HTML page, `no-store`). They are excluded from OpenAPI (the web has its own typed reader in `apps/web/src/lib/api.ts`), so `packages/api-contracts` is unchanged. `CvService.publicDocument` was split out of `publicPage`.
- **Why:** smallest surface that serves the web without leaking member-only data; no migration.

## DEC-231 — `/{handle}` versus fixed routes (P3-M4, 2026-12-03)

- **Choice:** fixed routes win in the router; the `[handle]` route also 404s for reserved words and anything outside `[a-z0-9_]{3,30}`. The backend reserved list gained the web routes and likely future ones (articles, account, join, pro, cookies, download, contact, pricing, blog, news, sitemap, robots, rss, feed, projects, creatives, events, courses, static, public, assets, www). A web unit test keeps `apps/web/src/lib/reserved.ts`, the folders under `src/app` and the backend list in step.
- **Risk:** a member who already holds one of the newly reserved handles would be shadowed by a fixed route; none exist in dev data, check production before launch.

## DEC-232 — Legal pages and cookie notice (P3-M4, 2026-12-03)

- **Choice:** Terms and Privacy render the API legal document (seeded `0.0-draft`, DRAFT) with a visible "DRAFT — pending legal review" banner while it is not PUBLISHED. The cookie notice is static text, also marked DRAFT; its factual statements match the code (consent cookie, session cookies, no analytics before consent). Owner task: legal review and publishing of all three.

## DEC-233 — Deep links with placeholders (P3-M4, 2026-12-03)

- **Choice:** `/.well-known/assetlinks.json` (package `app.atarah.mobile`) takes SHA-256 fingerprints from `ATARAH_ANDROID_SHA256_FINGERPRINTS` (comma separated, validated); `/.well-known/apple-app-site-association` takes the team id from `ATARAH_APPLE_TEAM_ID`. Until set, assetlinks lists no fingerprint and AASA uses the marker team `PENDINGTEAM`; both send `X-Atarah-Status: placeholder-...` so nothing pretends to be verified. AASA excludes web-only paths (legal, account, sign-in, join, cookies). Owner supplies the fingerprint and team id.
- **Not verified:** the app mapping of `https://atarah.app/{handle}` and `/opportunities/{slug}` onto mobile routes (the mobile routes use `/creatives/:handle` and `/opportunities/:id`); no emulator.

## DEC-234 — Analytics only after consent; runtime configuration (P3-M4, 2026-12-03)

- **Choice:** no analytics provider is chosen. `NEXT_PUBLIC_ANALYTICS_SRC` (optional) names a script that is added to the page only after the visitor presses "Accept analytics"; "Essential only" or no choice loads nothing; "Cookie settings" in the footer reopens the choice. Site URL, store links and analytics source are read at run time (not inlined), so one build serves every environment.

## DEC-235 — Member web scope (P3-M4, 2026-12-03)

- **Choice:** email and password sign-up (with 6-digit code), sign-in and sign-out through Supabase Auth with httpOnly cookies (`@supabase/ssr`, proxy refreshes the session and guards `/account`); data goes through the API with the member token on the server. Pages: edit profile (name, headline, bio, links, open to commissions), Passport visibility per section, saved items (list and remove), notification settings. Onboarding (username, discipline), phone and Google sign-in, MFA and password reset stay in the app (later). The terms and privacy versions are stored in sign-up metadata as the app does.

## DEC-236 — Discoverable creatives, categories, JSON-LD (P3-M4, 2026-12-03)

- **Choice:** a profile is listed on the landing page and in the sitemap only when onboarding is done, the account is active, completion is at least 60% and the BIO section is public; any profile with a handle is still reachable by direct link and shows only PUBLIC sections. Article categories are the tags in use on live articles (`/articles?tag=`). Structured data: ProfilePage/Person, CreativeWork, Article, JobPosting (jobs and internships only), Organization. Shared CV pages are `noindex`, `no-store`, `no-referrer` and disallowed in robots.

## DEC-237 — Web tests and budgets (P3-M4, 2026-12-03)

- **Choice:** Playwright runs against the production build and a stub of the public API (`apps/web/e2e/stub-api.mjs`, test fixture only) so no database is needed; Lighthouse CI (`apps/web/lighthouserc.json`, mobile, simulated slow 4G) asserts LCP 2.5 s, CLS 0.1, TBT 200 ms (lab proxy for INP; real INP needs field data), accessibility and SEO at least 0.95, script size 250 KB; reports go to the filesystem, not a public service. Wired as the `web-e2e` CI job.

## DEC-270 — Hosting stack: Supabase plus AWS af-south-1 plus Cloudflare (P3-M8, 2026-12-03; owner to confirm, item 13)

- **Choice:** Supabase stays the database, Auth, Storage and Realtime provider. The API and BullMQ worker run on ECS Fargate in AWS af-south-1 (Cape Town, nearest AWS region to Kenya) behind an Application Load Balancer that accepts only Cloudflare ranges. Redis is a variable (`elasticache` or `external`, e.g. Upstash). Cloudflare does DNS, TLS, WAF and rate limiting. Everything is behind Terraform variables (`infrastructure/terraform`).
- **Status:** ARCHITECTED ONLY. Written and syntax-checked where the tool ran (see `docs/PRODUCTION_READINESS.md`, validation evidence); never planned or applied; no account exists.
- **Alternatives:** Render paid plan or Fly.io (simpler, fewer controls, less proven in Africa); Supabase Edge only (not suitable for the NestJS monolith and BullMQ workers).
- **Risk:** AWS af-south-1 has fewer services and higher prices than other regions; the Supabase region nearest Kenya may be in Europe or Asia, so database round trips can cross continents unless the owner picks the region carefully (measure on staging). Web and admin (Next.js) hosting is not decided and is not in the Terraform.

## DEC-271 — Staging mirrors production at smaller size (P3-M8, 2026-12-03)

- **Choice:** both environments use `modules/stack`. Staging: 1 API task, 1 worker, a single NAT, `cache.t4g.micro` without replica, `ATARAH_MPESA_ENV=sandbox`. Production: 2 to 8 API tasks, 2 workers, NAT per AZ, a Redis replica, `ATARAH_MPESA_ENV=production`. Only the reference seed runs in both (`ATARAH_SEED_REFERENCE_ONLY=1`; the seed already skips demo data outside `dev`).
- **Risk:** the sizes are guesses until the staging load test; tune from `docs/PERFORMANCE.md` results.

## DEC-272 — Secrets: containers in Terraform, values by hand (P3-M8, 2026-12-03)

- **Choice:** AWS Secrets Manager holds every secret `ATARAH_*` variable (`atarah/<env>/<NAME>`). Terraform creates empty containers; the owner sets values with the CLI. The only value Terraform writes is the generated ElastiCache URL (in the encrypted remote state). CI uses repository or environment secrets and OIDC to AWS (no long-lived cloud keys). Signing keys live outside the repo and are decoded in CI.
- **Risk:** Terraform state contains the ElastiCache auth token: the state bucket must be private, encrypted and restricted.

## DEC-273 — Launch feature-flag rule (P3-M8, 2026-12-03)

- **Choice:** at launch every flag in `FLAG_REGISTRY` is on except flags whose credential is absent in the environment that runs `pnpm --filter @atarah/backend db:seed:launch-flags -- --apply` (`apps/backend/src/feature-flags/launch-flags.ts`, 4 unit tests): Google sign-in, card payments, M-Pesa, push, all AI flags and app-store links. New registry flags default to on so none is forgotten. The CLI dry-runs by default, refuses to run outside staging or production without `--force`, and never prints credential values.
- **Why:** the owner's rule (everything in scope on; Google and cards only with credentials), extended to the other credential-dependent capabilities so launch cannot expose a feature that fails at its provider.
- **Risk:** `atarah-pro`, `mentorship` and `marketplace` are on while `payments-mpesa` may be off (no Daraja credentials yet): paid flows would show but could not complete. Turn them off with M-Pesa until credentials exist, or accept the "payments unavailable" state.

## DEC-274 — Release pipeline and approvals (P3-M8, 2026-12-03)

- **Choice:** `.github/workflows/release.yml` runs on a `vX.Y.Z` tag or manually: verify CI and Security scans on the commit, build and Trivy-scan the backend image once, build the signed Android bundle (keystore from secrets; the build fails if no keystore is supplied or the bundle is debug-signed), deploy to staging behind the `staging` environment approval, then production behind the `production` environment where the **owner is the only required reviewer**. The same image is promoted to production. ECS deployment circuit breakers roll back failed deploys. Sentry releases and debug symbols are uploaded.
- **Status:** ARCHITECTED ONLY: parsed as YAML, never run on GitHub; the environments, secrets and the AWS OIDC role do not exist.
- **Note:** `db-migrate.yml` (dev and staging, manual) stays for the hosted dev project; production migrations run only inside the approved production job.

## DEC-275 — Expand/contract migration policy, enforced by a script (P3-M8, 2026-12-03)

- **Choice:** normal migrations may only add. Drop, rename, type change, new NOT NULL on an existing column, enum value removal, TRUNCATE and DELETE FROM are "contract" operations that must live in a directory named `*_contract_*`, shipped one release after the code stopped using the old shape. `scripts/check-migration-policy.mjs --base origin/main` checks added or changed migrations (a line comment `-- policy-ok: reason` accepts one statement). Deploy order is always migrate, then code, so rolling back the code is safe.
- **Baseline:** 7 of 33 existing migrations contain breaking statements (for example `20261022093000_drop_nestjs_auth`); they predate any production database and are not rechecked in CI (only changed files are).

## DEC-276 — Observability split (P3-M8, 2026-12-03)

- **Choice:** infrastructure alarms, the dashboard and the public uptime check are Terraform (CloudWatch, Route 53). Application signals use `/metrics` with Prometheus rules (`promtool check rules`: 8 rules SUCCESS) and a Grafana dashboard in `infrastructure/observability/`. Payment success and the sign-up funnel come from read-only SQL because the API does not export them as metrics (adding business metrics to the API was left out to avoid touching code other milestones are changing). Log retention 30 days (`docs/PRIVACY.md`). Thresholds are starting values.
- **Risk:** no monitoring backend exists; alert delivery is untested; `alert_emails` are placeholders.

## DEC-277 — Backups: Supabase PITR in production, logical dump locally (P3-M8, 2026-12-03)

- **Choice:** production relies on Supabase point-in-time recovery (plan and add-on are the owner's decision, 7 days recommended). The local scripts `scripts/db-backup.sh`, `db-restore.sh`, `db-backup-test.sh` were repaired (restore skipped a duplicate `CREATE SCHEMA public` and now creates `btree_gist`) and the local restore test passed: 137 tables and `auth.users` with identical row counts (676 rows). Storage objects have no backup yet (GAP). RPO 5 minutes and RTO 4 hours are proposals.
- **Risk:** the hosted PITR restore is untested; restore time at production volume is unknown.

## DEC-278 — Mobile release prep (P3-M8, 2026-12-03)

- **Choice:** Android release signing reads `android/key.properties` (git-ignored; written by CI) and falls back to the debug key only when the file is absent, so a release built without secrets is detectable (the workflow verifies the certificate is not the debug key). Version name from the tag; versionCode `major*10,000,000 + minor*100,000 + patch*1,000 + run number mod 1000`. iOS camera and photo-library permission texts were rewritten because verification evidence capture and portfolio images were not described. Store text, data-safety answers and the permission review are in `docs/RELEASE.md`. Screenshots BLOCKED (no emulator run). Nothing is uploaded to any store.
- **Risk:** `apps/mobile/env.prod.json` still points at the free hosted development API; change it before any store build.

## DEC-279 — Production start-up blocker recorded, not worked around (P3-M8, 2026-12-03)

- **Choice:** the API refuses to start in `staging` or `production` while `ATARAH_SMS_PROVIDER=log`, and `log` is the only value the schema accepts. The schema was not changed and no provider was invented. This is an owner decision (items 3 and 19) plus an adapter to build once a provider is chosen; it is the first launch blocker in `docs/PRODUCTION_READINESS.md`.

## DEC-210 — Apply is a separate endpoint and records `aiAssisted` (P3-M2, 2026-12-03)

- **Choice:** drafting (`POST /ai/bio/improve`, `/ai/bio/draft`, `/ai/projects/:id/describe`, `/ai/opportunities/:id/explain`, `/ai/learn/next`) never writes member data. Writing is only `POST /ai/bio/apply` and `POST /ai/projects/:id/apply`, which re-validate the text (length, local moderation), write it for the member's own record, and set `CreativeProfile.bioAiAssisted` or `Project.descriptionAiAssisted` to true (migration `20261203020000_ai_features`, two boolean columns, default false). A manual edit that changes the text clears the mark; saving the same text again keeps it. The onboarding bio uses the same apply endpoint.
- **Why:** Master Prompt P3-M1 item 6 and P3-M2 item 1. A test proves generation leaves the bio and its `updatedAt` untouched.

## DEC-211 — Bio suggestions fit the 160-character profile bio (P3-M2, 2026-12-03)

- **Choice:** the profile bio is capped at 160 characters (`MAX_BIO`), so the `ai_bio` and `ai_onboarding_bio` output schema now allows at most 160 characters and the prompt states the limit (the template version stays `@1`: no release had used it). Apply refuses longer text with a field error.

## DEC-212 — "In plain words" and "Help me prepare" (P3-M2, 2026-12-03)

- **Choice:** the points "You likely qualify / Prepare / Timing" and the met and missing lists come from the real profile-gap result (`RuleEngineService`, refreshed), never from the model; the model supplies only the summary, key points and preparation ideas. "Help me prepare" writes `OpportunityTracking.checklist` (creating a SAVED record if the member has none and the listing is open): one item per missing requirement (stable id `gap-<ruleId>`, linked to the rule's fix route) plus any preparation ideas the member keeps (id from a hash of the text). Repeating it keeps ticked items and adds nothing twice. It makes no AI call, so it costs no allowance.
- **Deferred:** a member cannot tick checklist items in the app yet (the sheet shows the list with links); showing the checklist on the opportunity and My opportunities screens is later work.

## DEC-213 — Mobile AI sheets (P3-M2, 2026-12-03)

- **Choice:** one `AiSheetScaffold` over the design system's `AtAiSheet`: tone chips regenerate, Copy, Discard/Apply, "AI preview (test mode)" from the server's `testMode`, the monthly allowance line from `GET /ai/status`. A 429 or a moderation refusal shows the server's message; any other failure shows "AI help isn't available right now. Your work is unchanged." with Try again, and Apply stays disabled. The project editor saves the draft first (the assistant reads the saved project) and asks for a title if there is none. Copy lives in `features/ai/ai_strings.dart` (like the economy strings), with the Master Prompt disclaimers verbatim.
- **Fix found on the way:** `IntelligenceModule` was not registered in `AppModule`, so `/ai/status` and the admin AI console did not exist at run time; it is now, together with `AiFeaturesModule`.
- **BLOCKED:** no live provider key; everything above ran against the labelled fake provider.

## DEC-260 — SMS provider: Africa's Talking adapter (P3-M7, 2026-12-04; supersedes the blocker in DEC-279 once the owner confirms)

- **Choice:** the owner's recommended default for Kenya. `ATARAH_SMS_PROVIDER` accepts `africastalking` as well as `log`; `AfricasTalkingSmsProvider` (`src/messaging/africastalking-sms.provider.ts`) posts a form to `https://api.africastalking.com/version1/messaging` with plain `fetch` (no SDK), `apiKey` header, optional `from` (`AT_SENDER_ID`), and treats only status codes 100, 101 and 102 as accepted. Credentials come only from `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID` (secret store; `.env.example` lists the empty names). It is wrapped by the existing `guardSms` circuit breaker; errors carry the HTTP or status code only, never the number or text. In staging and production the schema refuses `log`, a missing `AT_USERNAME`/`AT_API_KEY`, and the `sandbox` username.
- **Status:** unit-tested with a mocked `fetch` (headers, sandbox host, refusal, no-credential, breaker opening, env validation). **A live send is BLOCKED**: no Africa's Talking account, key or approved sender id exists. DEC-279's "API will not boot in production" blocker therefore becomes "needs `AT_*` secrets and a live test send"; the owner still confirms the provider (Master Prompt section 12 items 3 and 19).
- **Found on the way:** an optional constructor parameter on the Nest provider broke dependency injection in the application (the whole integration suite failed to boot until it became a property); a unit test cannot see that, which is why the integration suites matter.

## DEC-261 — Dependency overrides applied; Next.js 16.5 (P3-M7, 2026-12-04)

- **Choice:** the six overrides of DEC-256 are in `pnpm-workspace.yaml` (`body-parser ^2.4.0`, `multer ^2.5.0`, `cross-spawn ^7.1.2`, `effect ^3.22.6`, `deepmerge-ts ^8.0.2`, `websocket-driver ^0.8.3`) and the lockfile regenerated. `pnpm audit --audit-level high` now reports no high or critical finding. Web and admin moved from Next.js `^16.4.2` to `^16.4.5` (resolved 16.5.0), which clears the five moderate Next advisories (patched in 16.4.5). Remove each override once its parent ships the fix.
- **Remaining:** low and moderate advisories (see `docs/SECURITY.md` final status); none reachable from the API's request path as far as reviewed, none accepted as an exception because none is high or critical.

## DEC-262 — Economy nightly job uses the job name as its scheduler id (P3-M7, 2026-12-04)

- **Choice:** `EconomyProcessor` registered its repeating job under the scheduler id `economy-nightly` with job name `economy-refresh-stats`, which the shared `jobs-audit` rule (every scheduled id must be a handled job name) correctly flagged. The scheduler id is now the job name, like every other processor. No deployed scheduler existed under the old id.

## DEC-265 — AtFutureScreen audit: Phase 0 to 3 features are wired, the rest say "Soon · Later" (P3-M7, 2026-12-04)

- **Choice:** Every entry point that read "Soon · P1/P2/P3" was either wired to the screen that now exists or relabelled "Soon · Later". Wired: the Activity "Marketplace" tile to `/marketplace`, Skills "Improve this skill" to Skill Labs, "Find opportunities" to the opportunity list, Profile "Connections" to `/connections`, the Profile tools fallback to Mentorship, the Saved "Listings" chip to a normal filter (listings are saved by the backend). Removed: the Saved "Mentors" chip (the backend reserves MENTOR; mentors cannot be saved yet). Relabelled "Soon · Later": compose "Attach an opportunity" (posts have no opportunity attachment field in the API) and the profile next-step actions for photo, discipline, specialisation and location after setup (no edit screens exist after onboarding).
- **Why:** Phase 3 gate: no Phase 0-3 label may remain. Pretending these two features exist, or leaving a wrong phase label, would be dishonest or dead UI.
- **Guard:** `test/audit/dead_ui_audit_test.dart` fails if any `soonPath('p0'..'p3')`, `/soon/p0..p3` literal, "Soon · P0..P3" text or `AtFuturePhase.p0..p3` use appears in `lib` (the component gallery and the label definition files are exempt).
- **Owner may want:** to schedule the two "Later" gaps (post opportunity attachment; change photo/discipline/location after setup) since they are Phase 1 expectations that were never built.

## DEC-266 — Offline queue tests follow the P3-M5 contract; the test harness keeps the queue in memory (P3-M7, 2026-12-04)

- **Choice:** The two failing P3-M5 tests were wrong, not the code. Saving an opportunity or completing a lesson while the connection fails is a safe action that is queued and shown as done (DEC-240 to DEC-249); the old expectations (bookmark rolls back, "Connect to the internet to continue") described the pre-P3-M5 behaviour. They now assert the queued outcome, plus a new test that a server refusal still rolls the bookmark back. `Harness` now overrides `actionQueueProvider` with an in-memory store (the real one needs platform storage) and accepts `extraOverrides`.
- **Why:** The product rule (Apply, Book, Post, Pay are never queued; saves and completions are) is intentional and documented.

## DEC-267 — Offline banner owns a Material ancestor (P3-M7, 2026-12-04)

- **Choice:** `AtOfflineBanner` wraps its tappable form in a transparent `Material`. The banner is built above the Navigator, so its `InkWell` threw "No Material widget found" (debug) as soon as the offline screen link was added in P3-M5. This was a real defect, found by three failing app tests.

## DEC-268 — QA method: device matrix, accessibility guidelines, goldens (P3-M7, 2026-12-04)

- **Choice:** `test/qa/` renders 17 key screens (Phases 1-3) at text scale 1.0 and 2.0 on 360x640, 411x891, 480x1000 and 390x844 through the real app, failing on any framework error and naming the offending widget. The matrix found four real overflows (opportunity facts grid, Passport card header, economy map header, Activity tile) which are fixed. Accessibility uses `labeledTapTargetGuideline` and `androidTapTargetGuideline` on every screen; `textContrastGuideline` stays behind `--dart-define=A11Y_CONTRAST=true` because Flutter's pixel sampler reports artefacts over images and gradients (as decided in P1-M12). Goldens are new for the Phase 2 and 3 screens only; Phase 1 goldens already exist.
- **Not done:** pixel comparison against the HTML prototype (it cannot be rendered headlessly here); goldens were reviewed by eye and only structural deviations are claimed. TalkBack/VoiceOver on a device: NOT RUN (deferred to the phase-end pass).

## DEC-269 — axe-core accessibility scan on the public web (P3-M7, 2026-12-04)

- **Choice:** `apps/web/e2e/a11y.spec.ts` scans six public pages with `@axe-core/playwright` (WCAG 2.0/2.1 A and AA). Serious and critical violations fail; moderate and minor are printed. It runs inside the existing web Playwright job against the stub API. See `docs/TESTING.md` for the run result.

## DEC-263 — Re-authentication policy for admin writes (P3-M7, 2026-12-04)

- **Choice:** money, trust and access decisions carry `@RequiresRecentAuth` (TOTP within 5 minutes): verification approve, reject, revoke and evidence access; Pro grant and extend (revoke and price already did); scholarship approval; plus those already marked in P2 and P3. Day-to-day editorial, catalogue and moderation controllers are exempt by name in `REAUTH_EXEMPT` (`security.int-spec.ts`) because staff are already AAL2 with an idle timeout and every action is audited and reversible. The test still fails when any new admin write route is in neither group. **To confirm (owner):** whether moderation decisions, mentor approval and marketplace direct publish should also require a fresh code.

## DEC-264 — Load test and the 300 ms budget (P3-M7, 2026-12-04)

- **Choice:** `apps/backend/scripts/perf/run-k6.mjs` and `k6-load.js` run k6 in Docker against the API on the volume-seeded scratch database with the Daraja stand-in preloaded (`fake-daraja.cjs`). The P1-M12 one-at-a-time harness (`run-perf.mjs`) is kept. Under about 35 mixed requests per second on a developer laptop, feed, Home and the three searches exceed 300 ms at p95 (medians are under 200 ms); writes meet 600 ms. The all-kinds search now runs its six queries together (p95 1.4 s to about 0.5 s). The gap is reported, not hidden; a fair verdict needs a production build against a sized database. Search `Promise.all` uses up to six pooled connections per request: revisit if the pool becomes the limit.
