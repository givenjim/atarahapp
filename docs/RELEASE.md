# Atarah: Release checklist, versioning and store preparation

Status: **P3-M8 preparation. Nothing here has been run against a store, a cloud account or a signing key.** No build has
been uploaded anywhere. Store text is a DRAFT for the owner; legal text is the owner's (Master Prompt section 12).
Operations: `docs/RUNBOOK.md`. Readiness summary: `docs/PRODUCTION_READINESS.md`.

## 1. One-time setup the owner must do (BLOCKED until then)

| Item                | What                                                                                                                                                                                                                                                                                                                                                                                           | Master Prompt section 12 item |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| GitHub environments | Create `staging` (required reviewer: owner or delegate) and `production` (required reviewer: **owner only**, no bypass, deployment tags `v*`). Secrets and variables listed at the top of `.github/workflows/release.yml`                                                                                                                                                                      | n/a                           |
| Cloud account       | AWS account and role for GitHub OIDC; Cloudflare zone for `atarah.app`; apply `infrastructure/terraform/envs/staging` first                                                                                                                                                                                                                                                                    | 13                            |
| Supabase            | Staging and production projects, plan, region, PITR add-on                                                                                                                                                                                                                                                                                                                                     | 18                            |
| Providers           | Email SMTP, Kenyan SMS provider, Daraja production credentials, card provider (optional)                                                                                                                                                                                                                                                                                                       | 2, 3, 6, 19                   |
| Android signing     | Create the **upload key** once (`keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`), keep it in the owner's password manager and an offline copy, enrol in Play App Signing, put it in the CI secrets as base64 (`base64 -w0 upload.jks`). The keystore never enters the repository (`.gitignore`: `*.jks`, `*.keystore`, `key.properties`) | n/a                           |
| Google Play         | Developer account (25 USD once), app `app.atarah.mobile`, internal testing track                                                                                                                                                                                                                                                                                                               | n/a                           |
| Apple               | Developer Program account and signing assets, only if iOS ships (BLOCKED: no Apple credentials, and iOS cannot be built on the Windows development host)                                                                                                                                                                                                                                       | n/a                           |
| Legal               | Terms, Privacy Policy, Community Guidelines, Payments and Refunds, seller and mentor terms approved and published; ODPC registration                                                                                                                                                                                                                                                           | 5                             |
| Domains             | `atarah.app` DNS, `assetlinks.json` fingerprints (`ATARAH_ANDROID_SHA256_FINGERPRINTS`) from the Play App Signing certificate                                                                                                                                                                                                                                                                  | n/a                           |

## 2. Versioning scheme

- **Version name** `MAJOR.MINOR.PATCH` (semantic): MAJOR for a breaking product change, MINOR for features, PATCH for fixes.
  The git tag is `vMAJOR.MINOR.PATCH`; pre-releases use a suffix (`v1.0.0-rc.1`).
- **Android versionCode** is computed by the release workflow: `major*10,000,000 + minor*100,000 + patch*1,000 + (CI run number mod 1000)`.
  It always increases for a higher version, and re-running a build of the same version still increases it (Play requires
  every upload to have a higher code). `pubspec.yaml` keeps `0.1.0+1` for local builds; CI passes `--build-name` and
  `--build-number`, so the file is not edited per release.
- The first public release is **1.0.0**; the release candidate is `1.0.0-rc.N` on the internal track only.
- **Backend image tag** `<version>-<short sha>` (immutable in ECR). **Sentry releases:** mobile `app.atarah.mobile@<name>+<code>`,
  backend `atarah-backend@<version>`; debug symbols (`build/symbols`) and the Android mapping file are uploaded by the pipeline.
- Minimum supported API behaviour: the backend must stay compatible with the previous mobile version for one release
  (expand/contract migrations and additive API changes; breaking API changes use a new `/api/vN` or a feature flag).

## 3. Release checklist (every release)

Before the tag:

- [ ] `docs/PROGRESS.md`, `docs/DECISIONS.md` current; changelog written in the release notes.
- [ ] CI and Security scans green on the exact commit (the release workflow checks this).
- [ ] No open high or critical dependency or image finding without an owner-approved exception (`docs/SECURITY.md`).
- [ ] `node scripts/check-migration-policy.mjs --base origin/main` passes; contract migrations (if any) are a separate release.
- [ ] New environment variables added to `apps/backend/.env.example`, `env.schema.ts`, the Terraform `secret_names`/`environment_vars`, and `docs/DEVELOPMENT.md`.
- [ ] OpenAPI export and the generated client are up to date (CI "Contract is up to date").
- [ ] Device pass done on the release build (emulator or devices; the owner deferred this to the phase-end pass).
- [ ] Release notes and store "What's new" text reviewed.

Staging:

- [ ] Tag pushed; staging deploy approved; migrations applied; reference seed only; launch flags applied.
- [ ] `scripts/smoke-test.sh` passes; manual smoke: sign up, onboard, post, apply to an opportunity, M-Pesa sandbox payment, CV export.
- [ ] Alarms are quiet for 24 hours; Sentry shows no new issues for the release.

Production:

- [ ] Owner approves the `production` environment in GitHub. Backup point recorded (job summary prints the time).
- [ ] Smoke test passes; dashboard watched for 30 minutes; payment success rate normal.
- [ ] Mobile: upload the signed AAB to **internal testing**, then closed, then production with a staged rollout (5 percent, 20, 50, 100), halting on a crash-free-users drop in Sentry or Play vitals.
- [ ] Announce; record the release in `docs/PROGRESS.md`.

Rollback: `docs/RUNBOOK.md` section 3.

## 4. Release build commands

Android App Bundle (CI does exactly this; locally only with your own signing material, otherwise it is debug-signed):

```
cd apps/mobile
flutter build appbundle --release --flavor prod -t lib/main_prod.dart \
  --dart-define-from-file=env.prod.json --build-name 1.0.0 --build-number 10001000 \
  --obfuscate --split-debug-info=build/symbols
```

`apps/mobile/env.prod.json` holds public values only (API URL, Supabase URL and publishable key, Sentry DSN). **Before launch
it must point to the production API, not the hosted dev API** (`atarah-api.onrender.com`, a free development host).
iOS archive: not buildable on this host; BLOCKED until a Mac and Apple credentials exist.

## 5. Permissions review (in-app text, P3-M8)

| Permission                         | Platform                                                                               | Used for                                        | Text shown                                                                                                                                                                                                                                                                           | Verdict                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `INTERNET`, `ACCESS_NETWORK_STATE` | Android                                                                                | API calls, offline detection                    | none (normal permissions)                                                                                                                                                                                                                                                            | Fine                                                                    |
| `ACCESS_COARSE_LOCATION`           | Android                                                                                | One-time county suggestion in onboarding        | Requested only when the member taps "Use my location"; iOS text: "Atarah uses your location once to suggest your county. You can choose it yourself instead."                                                                                                                        | Fine; coarse only, optional                                             |
| Camera                             | iOS (`NSCameraUsageDescription`); Android uses the system camera intent, no permission | Profile photo and verification evidence capture | **Changed in P3-M8** from "Take a profile photo." (which no longer described the verification ID capture) to: "Atarah uses the camera to take your profile photo and, if you apply for verification, a photo of your ID or other evidence. Nothing is uploaded until you submit it." | Fixed                                                                   |
| Photo library                      | iOS (`NSPhotoLibraryUsageDescription`); Android uses the system picker                 | Profile, portfolio and verification images      | **Changed** from "Choose a profile photo." to: "Atarah lets you choose photos from your library for your profile, portfolio projects and verification evidence. Only the photos you pick are read."                                                                                  | Fixed                                                                   |
| Notifications                      | Android 13+ and iOS                                                                    | Push (when wired)                               | No permission is declared (`POST_NOTIFICATIONS` is absent) because push delivery is not wired and the FCM credentials do not exist                                                                                                                                                   | Add the permission and a pre-prompt explanation when FCM is wired (GAP) |

Not requested and not collected: precise location, contacts, microphone, advertising ID, background location. The text change
is in `apps/mobile/ios/Runner/Info.plist`; it was not seen on a device (no emulator or device run).

## 6. Google Play "Data safety" answers (DRAFT from `docs/PRIVACY.md` section 1; the owner confirms and publishes)

Collected and shared: **no data is sold; no data is shared for advertising.** Data is processed by service providers (see
`docs/PRIVACY.md` section 5), which Play treats as "processed on behalf", not "shared", when the provider is bound by contract.

| Play category                                         | Collected?                                                                  | Purpose                                                                    | Optional?                                                             | Notes                                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Personal info: name, email, phone number              | Yes                                                                         | Account management, app functionality, communications                      | Required to sign up (email or phone)                                  | Sign-in identifiers                                                                      |
| Personal info: other (county, bio, links, discipline) | Yes                                                                         | App functionality                                                          | Optional                                                              | Visibility is controlled per field                                                       |
| Financial info: payment info                          | Yes (phone number last 4 digits, amount, status; M-Pesa handles the number) | App functionality (membership, bookings)                                   | Only when paying                                                      | Card data never reaches Atarah servers (provider-hosted) when the card provider is wired |
| Photos and videos                                     | Yes                                                                         | App functionality (profile, portfolio, verification evidence)              | Optional                                                              | ID evidence is deleted 90 days after the decision                                        |
| Files and docs                                        | Yes                                                                         | CV/EPK files, attachments                                                  | Optional                                                              |                                                                                          |
| Messages                                              | Yes                                                                         | In-app messages, enquiries                                                 | Optional                                                              |                                                                                          |
| App activity                                          | Yes                                                                         | Analytics (pseudonymous events, consent-based on the web), personalisation | Analytics events carry no free text                                   | Retained 400 days                                                                        |
| App info and performance: crash logs, diagnostics     | Yes (Sentry, when the DSN is set)                                           | Analytics, fixing bugs                                                     | Not optional once enabled (stack traces only, no PII, no screenshots) |                                                                                          |
| Device or other IDs                                   | Yes: random per-install device id and push token                            | App functionality, security                                                | Required for sessions                                                 | Not an advertising ID                                                                    |
| Location                                              | Approximate location, once, on request                                      | App functionality (suggest county)                                         | Optional                                                              | Not stored beyond the county the member confirms                                         |
| Health, contacts, calendar, audio, web browsing       | No                                                                          |                                                                            |                                                                       |                                                                                          |

Security practices: data encrypted in transit (TLS 1.2+); at rest by the database and storage providers; payment payloads encrypted
in the application; members can request deletion in the app (Settings, Delete account) and by the web/email route the owner
publishes; Play requires a **public account-deletion URL**, which is an owner task (the in-app flow exists). Independent
security review: none yet. Children: the app is not directed at children (confirm the age policy with legal).

Apple App Privacy (when iOS ships) uses the same inventory: contact info, user content, identifiers, usage data, diagnostics,
purchases-adjacent financial info; none used for tracking.

## 7. Store listing DRAFT (English; Swahili translation is a later task)

**App name:** Atarah (30 characters max)

**Short description (80):** Build your creative profile, find opportunities and learn skills, made for Kenyan creatives.

**Full description (4000 max):**

> Atarah is the home for Kenyan creatives. Show your work, get found, and grow your craft in one place.
>
> Build a profile that shows who you are: your discipline, your projects and your story. Share it with a link or as a CV or
> press kit made from your profile in a few taps.
>
> Find opportunities: calls, gigs, grants and events from across Kenya, with a plain-language summary and a way to track what
> you applied for.
>
> Learn and level up: short courses and skill labs with certificates, and a clear next step for your craft.
>
> Connect: follow other creatives, join groups for your discipline and county, and message people you want to work with.
>
> Grow: book a mentor, get your identity or skills verified, and list your services in the marketplace. Pay with M-Pesa.
>
> Your data stays yours. You choose what is public, you can download everything you have shared with us, and you can delete
> your account from Settings.
>
> Atarah is made by Luxaion Creatives. Some features (paid plans, verification, mentorship) may need a payment or review step.

(Check every claim against the flags that are on at launch: the paid features appear only when their flags are on, the AI
paragraph is left out because AI is off until a provider key exists, and Swahili/other languages are not promised.)

**What's new (1.0.0):** Welcome to Atarah. Create your profile, explore opportunities and start learning.

**Category:** Social (primary candidate) or Business; **content rating:** to be answered in the Play questionnaire by the
owner (user-generated content with reporting and blocking; no gambling; payments inside the app for services). **Contact email,
website, privacy policy URL, account deletion URL:** owner supplies.

**Screenshots (BLOCKED):** "captured from the real app" requires the emulator or a device, which the owner deferred to the
phase-end device pass. Plan: Pixel-class phone, 1080x1920 or larger, 4 to 8 images, shot from the prod flavour against staging
with seeded reference data only (no demo members, no real faces): 1 welcome, 2 profile, 3 opportunities, 4 learn, 5 community,
6 CV/EPK, 7 mentorship, 8 settings and privacy. Feature graphic 1024x500 and the 512 px icon come from `docs/brand`.
Brand imagery licences (item 16) must be cleared first.

## 8. Launch feature flags

`pnpm --filter @atarah/backend db:seed:launch-flags` (dry run) and `... -- --apply` (writes). Rule (DEC-273): every flag in the
registry is ON except those whose credential is not present in the environment running the script: Google sign-in
(`ATARAH_GOOGLE_OAUTH_CLIENT_ID`, `..._SECRET`), card payments (`ATARAH_CARD_PROVIDER_API_KEY`), M-Pesa (the Daraja set), push
(`ATARAH_FCM_SERVICE_ACCOUNT_JSON`), AI (`ATARAH_AI_API_KEY`), store links (`ATARAH_STORE_LISTINGS_LIVE`, set only once the
apps are published). The release workflow runs it after migrations. Google sign-in additionally needs the provider enabled in
Supabase Auth (`external_google_enabled`, currently false in the Terraform module). Note there is no card adapter yet (the
card provider is a stub), so `card-payments` stays off even if a key is supplied until the adapter is built.
