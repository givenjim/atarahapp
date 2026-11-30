# Atarah — Security and privacy

Grows with each milestone. Current through P1-M6 (Supabase platform adoption).

Baseline commitments (Master Prompt §5.5, §5.7, §7.4): Supabase Auth for identity (hashed passwords, 1-hour JWT access tokens, rotating refresh tokens with reuse detection, 6-digit one-time codes valid 10 minutes with a 60 s resend cooldown, MFA); admin TOTP (AAL2); server-side validation, ownership and visibility checks; signed uploads with MIME sniffing and EXIF stripping; private evidence bucket; append-only audit log; no secrets, tokens, codes, ID numbers or full phone numbers in logs; Kenya Data Protection Act, 2019 alignment (consent, export, deletion, breach response).

## Implemented controls (P0-M3)

- Environment validated at boot; the process refuses to start on missing/invalid config, short secrets, placeholder secrets outside dev/test, or `ATARAH_SKIP_CONNECT` outside dev/test.
- Helmet headers; CORS allow-list from `ATARAH_CORS_ORIGINS`; `X-Powered-By` removed.
- Structured logs (pino) with redaction of authorization, cookies, passwords, codes, tokens, ID numbers and phone numbers; query strings are dropped from logged URLs; health probes are not logged.
- Audit log is append-only at the database (trigger rejects UPDATE, DELETE, TRUNCATE for every role). Audit payloads are scrubbed of sensitive keys before writing.
- Error responses never expose stack traces, SQL or library messages.

## Authentication and sessions (Supabase Auth, P1-M6)

Supabase Auth owns credentials, codes, sessions and MFA (DEC-061). Atarah never handles a password or a password hash. The apps call Supabase Auth directly for sign-up, code verification, sign-in, refresh, recovery and MFA; every other request goes to NestJS with the Supabase access token as the bearer.

### Auth settings (supabase/config.toml; set the same values per cloud project)

| Setting                                 | Value                                                                                                                                                                                                                                                         | Master Prompt |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Password policy                         | minimum 8 characters, letters and digits (`password_requirements = letters_digits`)                                                                                                                                                                           | 5.5           |
| Email and SMS one-time code             | 6 digits, expiry 600 s (**10 minutes for sign-up and for recovery**; Supabase has one expiry, so the old "recovery 15 minutes" copy changed, DEC-063)                                                                                                         | 5.5           |
| Resend cooldown                         | 60 s (`auth.email.max_frequency`, `auth.sms.max_frequency`)                                                                                                                                                                                                   | 5.5           |
| Access token                            | JWT, 3600 s, signed with an asymmetric key (ES256, verified through JWKS)                                                                                                                                                                                     | 5.5           |
| Refresh tokens                          | rotation on, reuse detection on (`enable_refresh_token_rotation`, `refresh_token_reuse_interval = 10`)                                                                                                                                                        | 5.5           |
| Email confirmation / phone confirmation | required                                                                                                                                                                                                                                                      | 5.5           |
| MFA                                     | TOTP and phone enrolment and verification enabled                                                                                                                                                                                                             | 5.5           |
| Send SMS hook                           | enabled, calls `POST /api/v1/auth/hooks/send-sms` (Standard Webhooks signature)                                                                                                                                                                               | 5.5           |
| Secure password change                  | on (a recent sign-in is required)                                                                                                                                                                                                                             | 5.5           |
| Rate limits                             | Production: sign-ups and sign-ins 30 / 5 min per IP, OTP verifications 30 / 5 min, token refresh 150 / 5 min, emails 30 / h, SMS 30 / h. **Local `config.toml` raises them to 1000** so the integration tests can sign in hundreds of times from one address. | 5.5           |

### What NestJS checks on every request (`SupabaseAuthGuard`)

1. The bearer is a Supabase JWT: signature through the project's JWKS (the legacy HS256 secret only where a project still has one), issuer, audience `authenticated`, expiry. Anonymous Supabase users are refused.
2. The `session_id` in the token still exists in `auth.sessions` (checked through a `SECURITY DEFINER` function). Sign-out, "sign out other devices", revocation, password recovery and suspension therefore end a session at once, not when the one-hour token expires.
3. `public.users` is loaded by `sub`: `DELETED`/`deletedAt` is unauthenticated; `SUSPENDED`, `DEACTIVATED` and `DELETED` get `FORBIDDEN` with `details.reason = ACCOUNT_<STATUS>`; `PENDING_VERIFICATION` may only call routes marked `@AllowPending` (`GET /users/me`) and otherwise gets `VERIFICATION_REQUIRED`. Roles stop counting while an account is not ACTIVE.
4. Authorisation never reads Supabase `user_metadata` or `app_metadata` (a member can edit their own `user_metadata`). Metadata supplies a display name and the consent versions at sign-up only, and nothing derived from it grants access.

Suspending an account also bans it in Supabase Auth (no sign-in, no refresh) and deletes its sessions; reactivating lifts the ban.

### Authorisation (backend, every request)

Global guard chain, in order: **rate limit → authenticate → permissions → entitlements → recent re-auth.**

- `@Public()` opts a route out of authentication; everything else requires a valid token.
- `@RequiresPermission('resource.action')`: member-default permissions (only while ACTIVE) plus the permissions of every held role. Denial: `FORBIDDEN` with `details.missing`.
- `@RequiresEntitlement(KEY)`: from the member's live membership. `ACTIVE` until the period ends; `CANCELLED` until the paid period ends; `PAST_DUE` through the grace period (3 days); `EXPIRED` never. Denial: `PREMIUM_REQUIRED`.
- `@RequiresRecentAuth(minutes)`: the TOTP factor was verified on this session within the window (`amr` claim). Denial: `AUTHENTICATION_REQUIRED` with `details.reason = REAUTH_REQUIRED`.
- Ownership and visibility helpers: `canView` (PUBLIC / MEMBERS / PRIVATE), `assertOwner`, `assertNotSelf` (nobody grants themselves a role or verifies their own skill or opportunity).
- Denial codes: `FORBIDDEN`, `PREMIUM_REQUIRED`, `VERIFICATION_REQUIRED`, `APPROVAL_REQUIRED`, `AUTHENTICATION_REQUIRED`. The mobile and web clients decide only whether to show a control.

### Administrators

1. Staff sign in with email and password, then enrol (first time) or verify a **TOTP** factor in Supabase Auth. The session is then **AAL2**. A staff member at AAL1 gets `FORBIDDEN` with `details.reason = MFA_REQUIRED` on every `/api/v1/admin/*` route; a member without a staff role gets `ADMIN_ONLY`.
2. Admin access ends immediately if the staff role is revoked (roles are read from the database on every request).
3. 30 minutes without a request ends the session (`SESSION_IDLE`; a Redis activity key per session, then the Supabase session is deleted).
4. Sensitive actions (`@RequiresRecentAuth`) need a TOTP verification within the last 5 minutes. The console shows its re-auth dialog, verifies the factor again and retries with the new token.
5. Supabase TOTP has no recovery codes. A lost authenticator is reset by another super admin removing the factor (a console action is a follow-up; until then an operator does it in the Supabase dashboard, which is a documented exception to "never edit data in the dashboard").
6. Admin sign-ins and denied attempts are audited by Supabase Auth's own logs; admin actions are audited in `audit_logs`.

### Rate limits (current)

| Route                                          | Limit (per client address)  | Plus                                                   |
| ---------------------------------------------- | --------------------------- | ------------------------------------------------------ |
| Default, all `/api/v1`                         | 120 / min                   |                                                        |
| `POST /auth/hooks/send-sms`                    | 600 / min                   | Standard Webhooks signature, 5-minute timestamp window |
| `PUT /me/device`                               | 30 / min                    |                                                        |
| Supabase Auth (sign-up, OTP, sign-in, refresh) | see the Auth settings table | enforced by Supabase                                   |

Every mutating `/api/v1` route is covered by the default limit; routes that need a tighter one add `@Throttle`. Search is `GET` and is covered by the default (120 / min). The throttler runs before authentication, so unauthenticated floods are limited too.

### Delivery providers

Email and SMS sit behind `EmailProvider` / `SmsProvider` interfaces. **Auth emails** (codes) are sent by Supabase Auth through its SMTP setting (the local mail catcher in development; owner decision #2 supplies the production SMTP). **Auth SMS** goes through the Send SMS hook to `SmsProvider` (a log sink in dev; owner decision #19 supplies the Kenyan provider). The env schema rejects the SMS `log` provider in staging and production. Application notifications use the same interfaces through the BullMQ `notifications` queue.

## Supabase platform security (P1-M6)

- **Row Level Security** is enabled on every table in `public` (`scripts/check-rls.sql`, run in CI and in the integration tests). There are no policies except `notifications_select_own` (SELECT for `authenticated` where `userId = auth.uid()`), which exists only so the app can subscribe to its own new notifications through Realtime. `anon` and `authenticated` hold no table, sequence or function privileges beyond that one SELECT, and default privileges for new tables are revoked. A test proves the anon key is refused (`42501`) for reads and writes on every table, and that a signed-in member reads nothing but their own notifications.
- **The backend role** `atarah_backend` bypasses RLS and is separate from `anon`, `authenticated` and `postgres`. Its password is set from the secret store by `apps/backend/scripts/provision-backend-role.mjs`, never in a migration. It has no direct access to the Supabase-managed `auth` schema: sessions, MFA factor summaries and revocation go through narrow `SECURITY DEFINER` functions (`atarah_auth_*`), executable only by that role.
- **Keys.** The publishable (anon) key may ship in apps. The **service-role (secret) key**, the database password and the SMS hook secret exist only in the backend's secret store (`apps/backend/.env` locally, git-ignored). `supabase/.env` (git-ignored) holds the hook secret for the local stack.
- **Realtime** publishes only `notifications`. Clients must not use a column `filter` on it (the camelCase column name breaks Realtime filters); the RLS policy already limits delivery to the member's own rows.
- **Storage.** Buckets `private-media` and `verification-evidence` are private and `public-media` is public. Storage RLS has no policies, so clients cannot list, read or write objects directly; every upload and download uses a signed URL from NestJS. Supabase signed upload URLs do not bind the type or length (the old S3 URLs did), so `complete` checks the size and the validation job sniffs the real type and deletes anything that does not match.
- **Database dashboard.** Never edit data or schema in the Supabase dashboard; migrations are the only path.

## Breach-response notes

_Drafted in P3-M6._

### Mobile token handling

The Supabase session is stored through a custom storage adapter in `flutter_secure_storage` (Android Keystore / iOS Keychain), never in preferences, logs or crash reports. The SDK refreshes tokens; an API 401 triggers one refresh and one retry, then sign-out. The refresh token is rotated by Supabase with reuse detection. See DEC-025 and DEC-061.

### Admin console session (P0-M8)

The Supabase session never reaches browser JavaScript: it lives in `httpOnly`, `SameSite=Lax` cookies (`Secure` in production) managed by `@supabase/ssr` on the admin Next server. Only the publishable key is exposed client-side. Mutations are Server Actions (Origin-checked). A suspended account loses all sessions at once and is banned in Supabase Auth. Account-status changes require a TOTP verification within the last 5 minutes, cannot target oneself, and cannot target an administrator unless the caller is a SUPER_ADMIN. The console is `noindex`.

### Uploads (P0-M9)

Signed upload URLs (Supabase, valid two hours) do not bind the content type or length, so the confirmation step checks the exact size and the real type is read from the file bytes, never from the name or the declared type, so a script renamed to `.jpg` is rejected and deleted. Images are re-encoded, which removes EXIF and GPS data, and decoding is capped at 50 megapixels. Only `public-media` is public; every other download needs a short-lived signature. A member can only see, confirm or delete their own files, and gets "not found" for anyone else's. Verification evidence will use the separate `verification-evidence` bucket (P2-M6).

### Notifications (P0-M9)

Deep links in notifications are in-app paths only. Security notices are `critical` and cannot be switched off. Suspended and deleted members receive nothing. Push tokens belong to one member at a time and are revoked when the push service reports them invalid.

### Secret scanning (P0-M9)

`gitleaks dir . --config .gitleaks.toml` over the working tree is part of the Phase 0 gate and of CI (DEC-031).

## Community safety (P1-M8)

Community rate limits, per client address (all covered by the throttler that runs before authentication):

| Route                                    | Limit      |
| ---------------------------------------- | ---------- |
| `POST /posts`, `POST /groups/{id}/posts` | 10 / hour  |
| `POST /posts/{id}/comments`              | 60 / hour  |
| `PUT` and `DELETE /posts/{id}/reactions` | 300 / hour |
| `POST /reports`                          | 20 / day   |
| `POST /creatives/{handle}/connect`       | 50 / day   |

- **Authorisation is composed, never a role:** account status ACTIVE, verified email or phone (posting, commenting, connection requests), no `community_restrictions` row in force, ownership (authors edit and delete only their own posts and comments; anything else is the same 404 as a missing item), audience, group membership and blocks, all enforced on the backend. Announcements need `community.announce`; group management `community.group.manage`; the queue `report.view` / `report.resolve` / `moderation.act`; suspending an account from a case also needs `user.suspend` and a fresh authenticator check.
- **Visibility is one SQL predicate** (`community/post-sql.ts`) shared by the feed, group pages, single posts, saved posts and search, so a rule cannot be applied in one place and forgotten in another. Blocks apply in both directions and also to people search, People to meet, comments and notifications.
- **Moderators act only through moderation actions.** There is no endpoint that edits a member's words. Every decision is one transaction (effect, append-only `moderation_actions` row, case and report status, audit entry). Staff cannot decide on their own account or content.
- **Reporters learn only that a decision was made** (and whether action was taken): never who decided, which action or the reason. The reported member is told what happened to their content, never who reported it. Notification copy is fixed text, covered by a test.
- **Link previews never let a member aim the server at internal addresses.** The fetcher refuses non-http(s) URLs, credentials, internal host names, loopback, private, link-local (cloud metadata), carrier-grade NAT, multicast and reserved addresses (IPv4 and IPv6, including IPv4-mapped forms); it checks every address DNS returns and every redirect (three at most), connects to the address it checked, reads at most 512 KB of an HTML page within 5 seconds, and keeps the preview image only as an absolute https URL that the server never fetches.
- **Client roles cannot reach any community table.** Row Level Security is enabled with no policies and no grants on every new table; `moderation_actions` additionally refuses UPDATE, DELETE and TRUNCATE for every role.

## Opportunities (P1-M9)

- **Trust is a staff decision.** `trust` is not a field of any request body: new and imported listings are `EXTERNAL_SOURCE`; `SOURCE_CONFIRMED` and `EXTERNAL_SOURCE` need `opportunity.manage`; `VERIFIED` needs `opportunity.verify` and a fresh authenticator check, and the generic trust endpoint refuses it. A provider cannot publish, badge or edit a published listing and sees only what they own (anything else is the same 404 as a missing item). Every staff change is audited with before and after.
- **Eligibility is private.** The profile-gap check runs on the server against the signed-in member's own profile and returns only the outcome of their own facts; it is cached per member and listing for 5 minutes (Redis, best effort).
- **Leaving Atarah.** The API returns the application address and its domain; the app names the domain, says Atarah does not receive the application, and records `APPLIED` only if the member ticks the box. Application links must be `https` with no credentials. The weekly link check goes through the same SSRF guard as link previews (private addresses refused before connecting, after DNS and on every redirect), sends a polite user agent, times out, and only flags a listing (it never unpublishes or edits it).
- **Import.** CSV import is capped (500 rows, 1 MB), validated field by field, and can only create unpublished, untrusted drafts.

## Account, privacy and notifications (P1-M11)

- **Re-authentication.** Changing the password needs the current password (checked against Supabase Auth, 5 tries an hour). Deleting the account needs the word DELETE and either a sign-in in the last 5 minutes or the password. Changing an email or phone goes through Supabase's own change flows (confirmation on both addresses; an OTP for a phone) made with the member's own session, so Atarah never sets a contact itself; a confirmed change, a password change and a phone verification all sign the other devices out and send a critical notice (critical notices ignore push and email preferences).
- **Two-step sign-in.** Enforced in the authentication guard, after the session and status checks: a member with two-step on, a session at AAL1 and a device that is not trusted gets `403 TWO_STEP_REQUIRED` on every route except the few the challenge needs (`PUT /me/device`, `GET /users/me`, `GET /me/security`, the sessions routes). The second factor is a Supabase MFA factor; turning two-step off needs an AAL2 session. The platform switch `auth.two_step_enforced` is the emergency off. The phone factor itself cannot be exercised on the local stack (no SMS provider), so it is tested with a TOTP factor, which produces the same AAL2 token.
- **Deactivated accounts.** A `DEACTIVATED` account is refused everywhere except `GET /users/me` and `POST /me/restore`, and only while an open deletion request exists (`@AllowDeactivated`).
- **Privacy is one source of truth.** The Privacy screen writes the same profile-section rows the public profile and search read, so no reader can disagree with the setting. Other members' settings never touch your profile (every route is the caller's own).
- **Exports** are built from tables filtered by the member's own id, never include secrets, are stored in the private bucket, are reachable only through a signed link that expires in 7 days, and are deleted with the account.
- **Broadcasts** need `notification.broadcast`; creating one needs a fresh authenticator check; each recipient is de-duplicated by `notification_dispatches`; the deep link must be an in-app path; everything is audited.
- **Help and legal** are public reads with a per-address throttle; staff edits need `help.manage` or `legal.manage` and are audited; publishing a legal document needs a fresh authenticator check and a published version is never edited.
- **Rate limits (per client address and per member where noted):** password change 5 per hour (also per member), contact change 5 per hour (also per member), export 1 per 24 hours per member, delete 5 per hour, restore 10 per hour, help and legal 60 per minute.

## Phase 1 security review (P1-M12)

- **Authorisation matrix.** `test/authz-matrix.int-spec.ts` reads every route from the controllers' decorators (so a new endpoint is covered the day it exists) and runs it as anonymous, member, moderator, content admin, platform admin, super admin and a suspended member, asserting that the guards allow or refuse exactly what the metadata says and that a refused caller never gets a 2xx. It also states the role matrix for the sensitive actions explicitly, and has an IDOR suite where one member tries every `{id}` route on another member's data (projects, experience, achievements, services, posts, comments, recent searches, devices, sessions, connections, private groups and posts, draft opportunities, private media).
- **Rate limits.** Reads 120 a minute, writes 60 a minute per client by default (central, in `RateLimitModule`), tighter explicit limits on sensitive routes. `scripts/check-rate-limits.ts` lists every mutating and search route with its limit and fails when a sensitive one has none.
- **Raw SQL.** All 46 `$queryRaw` and `$executeRaw` calls in `src` use `Prisma.sql` or a tagged template, so every value is a bound parameter; there is no `$queryRawUnsafe` or `$executeRawUnsafe` in `src`, the seeds or the scripts. The one `Prisma.raw` is the nightly saved-item sweep, which takes four constant table names from the same file. Dynamic fragments (the feed's visibility predicate, search patterns) are composed from `Prisma.sql` pieces, and LIKE patterns are escaped by `likePattern`.
- **Payload limits.** Bodies are DTO-validated with length limits on every string; uploads are checked for size and type by sniffing the bytes; CSV import is capped at 1 MB and 500 rows.
- **Admin.** Every `/admin` route needs a staff account, an AAL2 session and its permission; sensitive changes need a recent authenticator code and are audited.
- **Analytics privacy.** Events carry no free text or identity; the actor is a keyed hash that cannot be reversed or matched without the backend secret.
- **Supabase posture.** `scripts/check-rls.mjs` (RLS on every table including partitions, only one policy, `anon` and `authenticated` hold nothing else) and `scripts/check-auth-config.mjs` (local Auth settings against section 5.5). Known platform limits: recovery codes expire in 10 minutes, not 15 (one expiry for all email codes), and SMS code expiry has no config key; the cloud project's rate limits are set in P3-M8.

## Payments (P2-M1)

- **Only the provider confirms money.** A payment becomes `SUCCEEDED` only after an STK status query to Safaricom says so. A client-reported status does not exist (no route accepts one), a callback body is never believed on its own, and an amount that differs from the payment is rejected (`AMOUNT_MISMATCH`).
- **Unsigned callbacks.** Daraja does not sign callbacks, so the route is `/api/v1/webhooks/payments/mpesa/{token}` with a secret token (32 or more characters, constant-time comparison, 404 otherwise) and an optional source-address allow-list; callbacks are matched by CheckoutRequestID and de-duplicated by body hash, so a replayed or duplicated callback changes nothing. Rotate the token by changing `ATARAH_MPESA_CALLBACK_TOKEN` and the callback URL together.
- **Data held.** Amount, method, status, provider references and the last four digits of the paying number. No card data of any kind, no full phone number. Raw provider payloads are kept encrypted (AES-256-GCM) in `payment_events` and are never exposed by an API. The ledger is append-only (database trigger) and one payment can be credited once (unique index).
- **Authorisation.** Members read only their own payments. Staff read with `payment.view` and re-query, refund, confirm or cancel refunds only with `payment.manage` (super admins), a fresh authenticator code, and an audit entry naming them; amounts and reasons are in the audit record.
- **Rate limits.** `POST /payments` 6 a minute, `GET /payments/{id}` 60 a minute, webhook 300 a minute, admin finance writes 20 to 30 a minute (`scripts/check-rate-limits.ts` covers `/payments`, `/admin/payments` and `/webhooks`).
- **Open items.** Safaricom's callback source addresses are to be supplied by ops for the allow-list; the Reversal API (automatic M-Pesa refunds) needs Safaricom credentials; live-sandbox and production verification are BLOCKED until Daraja credentials exist; the P3-M6 review covers the payment code paths again.

## Verification evidence and retention (P2-M6)

- **Where evidence lives.** Government ID images and other verification files are stored only in the `verification-evidence` bucket (private, no direct client access, RLS denies the Supabase client roles on all `verification_*` tables). Uploads go through the normal media pipeline: size and type are checked, the real type is sniffed, images are re-encoded and lose their EXIF and GPS data.
- **Who can see it.** Never other members, never the owner through the media API, never in any public or members-only output, never in analytics, exports to the AI context builder or the CV. A reviewer opens a file only if they hold `verification.review`, are the reviewer the case is assigned to, are not the applicant, and the case is under review. The address is signed for 120 seconds; images carry a burned-in watermark with the reviewer id, case id and time; PDFs return the same text for the console to overlay. Each open is written to the audit log (`verification.evidence.view`). Throwaway watermarked copies are deleted when the case is decided or released.
- **Retention.** Government ID files are deleted 90 days after the decision (`verification.id_retention_days`) by the daily `verification-purge-ids` job; the storage object and its media row are removed and the evidence row is marked purged. The decision record (status, reviewer, feedback, dates, audit entries) is kept. A draft ID that is never submitted is deleted after 30 days of inactivity. Account deletion removes the member's media in every bucket, evidence included.
- **References.** Referee emails are stored for the life of the case; link tokens are 32 random bytes with only the SHA-256 stored, valid 14 days, single use. A referee's comment is visible to reviewers only. The public reference endpoints are throttled and answer 404 for an unknown token or a finished case.
- **Separation of duties.** No one reviews their own case (claim, evidence and decisions are refused on the backend); a case needs an assigned reviewer to be decided; claiming is atomic. Approve, reject, request-info and revoke need `verification.decide`.
- **Open items.** The retention period and email wording are to be confirmed with legal (Master Prompt section 12); the access log for evidence is the audit log with no separate alerting yet.

## Phase 2 threat model (P2-M8)

Scope: payments and the M-Pesa webhook, membership and entitlements, mentorship booking and refunds, verification and evidence, CV sharing, marketplace enquiries and the finance console. Method: a code review of `apps/backend/src/{payments,membership,mentorship,verification,cv,finance}` and `marketplace/enquiries.service.ts`, then fixes with tests where the fix was safe, and a written reason where it was not. STRIDE letters: S spoofing, T tampering, R repudiation, I information disclosure, D denial of service, E elevation of privilege. Nothing here was tested against live Safaricom (BLOCKED until Daraja credentials exist); provider behaviour is covered by a fake Daraja in the integration tests.

### Payments and webhook

- **Assets.** Payment state and the append-only ledger; refund records; the callback secret; payer phone digits (last four only); raw provider payloads (encrypted).
- **Threats.** S: forged callback. T: client-chosen amount, fee or payee; a callback with a different amount; double refund. R: money moved without a trail. I: full phone number, raw payload or callback token in logs or API output. D: callback or poll flood; double STK prompts. E: a platform admin moving money.
- **Mitigations.**
  - Callback path token of 32 or more characters, compared in constant time, 404 on any mismatch, refused outright when the token is unset or short (`providers/mpesa-daraja.provider.ts` `verifyWebhook`); optional source-IP allow-list; body limit 1200 kb (`configure-app.ts`); 300 a minute.
  - A callback only starts a check. `SUCCEEDED` is reached only through an STK status query (`payments.service.ts` `verifyWithProvider`, the single road in `transition`). A success callback whose amount differs from the stored amount fails the payment as `AMOUNT_MISMATCH` and is never settled (`applyClaim`). An unknown reference is ignored; an already-settled payment only gets a note; duplicates are dropped by `dedupeKey` (`cb:<payment>:<sha256 of body>`).
  - The amount, currency, fee and payee come from a purpose handler (`payment-purposes.ts`), never from the request. `sandboxAmountMinor` is read only by the `OTHER` purpose, which is registered only outside production and only against the Daraja sandbox; in production the purpose does not exist (400).
  - Refunds lock the payment row (`SELECT ... FOR UPDATE`), count pending refunds against the refundable amount, and are idempotent per (payment, key) so a key never crosses payments; completion is a compare-and-set on the refund status inside the same lock.
  - Two starts for the same purchase with different idempotency keys are serialised by an advisory lock and re-checked inside the transaction (P2M8-03).
  - Raw payloads are AES-256-GCM encrypted; DTOs expose neither payloads nor storage keys; the number is stored as its last four digits. The request log drops the callback token from the path (P2M8-02). Money actions need `payment.manage` (not held by platform admins) and a fresh authenticator code, and are audited.
  - `trust proxy` is configurable (`ATARAH_TRUST_PROXY`) so `req.ip` is the client for the allow-list, the rate limiter and the audit log (P2M8-01).
- **Verification done.** `test/payments.int-spec.ts` (wrong token, amount mismatch, duplicates, out-of-order callbacks, unknown references, unconfirmed success, refund limits and key idempotency, member cannot pick an amount, sandbox purpose, racing starts); `payments/*.spec.ts` (state machine, money, crypto, Daraja mapping); `scripts/check-rate-limits.ts`.
- **Residual.** The callback is unsigned, so the path token is the credential and shows up in any proxy or CDN access log in front of the API (P2M8-09). A forged FAILED or CANCELLED claim is applied without asking the provider (P2M8-08). Safaricom's source addresses are still to be supplied for the allow-list. Live-sandbox and production behaviour are unverified.

### Membership and entitlements

- **Assets.** Pro entitlement (derived from the live membership row), price setting, scholarship applications and evidence.
- **Threats.** T: paying twice, a member setting the price, a replayed payment event extending Pro twice. E: staff granting themselves Pro; a platform admin changing the price. I: scholarship evidence viewed by the wrong person.
- **Mitigations.** The price is a platform setting changed only with a fresh authenticator code (`PUT /admin/membership-plan/price`); a membership event is unique per payment id so a replay extends once; entitlements come from the membership row, not from a role. Staff cannot decide their own scholarship application or grant themselves Pro (P2M8-05). Evidence opens through a signed link of limited life and an audit entry (`scholarship.evidence.view`); the media API never hands evidence to anyone. Grant, extend and revoke are audited with reasons.
- **Verification done.** `test/membership.int-spec.ts` (lifecycle, grant and revoke audit, premium endpoints, scholarship decisions, self-decision refused); `membership.rules.spec.ts`; `entitlements-audit.spec.ts`.
- **Residual.** Grant and extend do not need a fresh authenticator code (they move no money, are audited and are limited to 24 months and 366 days); P2M8-11.

### Mentorship booking and refunds

- **Assets.** Slot holds, bookings, meeting links, session payments and refunds, mentor payout figures.
- **Threats.** T: a mentee choosing price or fee; two members taking one slot; a refund larger than paid; a refund racing a cancellation. I: another member's booking; a meeting link before the join window. D: hold hoarding. E: a member acting on another's booking; a mentor on another mentor's booking.
- **Mitigations.** The booking price is copied from the session type and the fee from platform settings when the hold is created; the payment quote re-reads the booking, requires it to belong to the payer, be `PENDING_PAYMENT` and still held (`booking-payments.listener.ts`). Slots are protected by a database exclusion constraint. Every booking route loads by id and owner (`mine`, `mentorOwn`) and answers 404 for anyone else. The meeting link is returned only inside the join window, and now also in the calendar file only then (P2M8-04). Holds are capped per member, and a hold with a payment in flight is not released. A late payment after release re-confirms if the slot is free, otherwise it is refunded in full by a keyed refund. Cancel, reschedule, accept and no-show are compare-and-sets on the booking version. Extra staff refunds need `payment.manage` and a fresh authenticator code. Money-adjacent admin routes have explicit rate limits (P2M8-07).
- **Verification done.** `test/mentorship-booking.int-spec.ts` (holds, payment, late payment, cancel and refund tiers, reschedule, meeting link window, calendar file, no-show, payout report and CSV audit, permissions); `booking-rules.spec.ts`.
- **Residual.** Staff cancel and no-show decisions request a refund without a fresh authenticator code; the payout still needs `payment.manage` to confirm (P2M8-11).

### Verification and evidence

- **Assets.** Government ID and other evidence files, referee emails and tokens, decisions and badges.
- **Threats.** I: evidence reaching a non-reviewer, an ID image in logs, audit or analytics. E: reviewing your own case; deciding without being the assigned reviewer. S: a guessed referee link. T: replaying a referee link.
- **Mitigations.** Evidence is in a private bucket, never given a download address by the media API, opened only by the assigned reviewer who is not the applicant while the case is under review, through a 120-second signed address with a burned-in watermark, and every open is audited (`verification-review.service.ts` `evidenceAccess`). Members read only their own cases (`ownCase`, 404 otherwise); an attached file must be the member's own `EVIDENCE` asset. Admin DTOs show `isFile`, type and masked referee email, never storage keys. Referee tokens are 32 random bytes with only the SHA-256 stored, 14 days, single use by compare-and-set, answered 404 for unknown or finished cases; the request log drops the token from the path (P2M8-02). Government ID files are purged on the retention rule below. No evidence, phone number or token is in analytics events or audit payloads (only evidence id and type).
- **Verification done.** `test/verification.int-spec.ts`; `verification.spec.ts`; code review of logger and audit calls in `verification/*`.
- **Residual.** Approve, reject and revoke need `verification.decide` but not a fresh authenticator code (no money moves; audited; the assigned-reviewer rule applies). Evidence access alerts do not exist yet; the audit log is the only record.

### CV sharing

- **Assets.** The public CV or EPK page and the private PDF.
- **Threats.** S/I: guessing or enumerating share links; a link outliving its owner's intent; the token leaking through logs or Referer. E: another member revoking or reading someone else's render or link.
- **Mitigations.** Tokens are 32 random bytes (256 bits, base64url); only the SHA-256 is stored and lookup is by hash (`cv.service.ts` `createShare`, `publicPage`). Unknown, revoked, expired, wrong-handle and inactive-account links all return the same 404 page. Revoke and render access are scoped to the owner's profile in the query (404 otherwise). Up to 10 active links per document. The public page sends `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer`, a page-level CSP, escapes all member text and links only `http(s)` URLs; it is rate limited (60 a minute per address). The request log drops the token from the path (P2M8-02); the share URL is returned once and only a four-character hint is stored.
- **Verification done.** `test/cv.int-spec.ts`; `cv/cv.spec.ts`; `logger.config.spec.ts`.
- **Residual.** A link works for anyone who holds it until it expires or is revoked (by design). A share URL pasted into a third-party chat is outside our control.

### Marketplace enquiries

- **Assets.** Buyer and seller messages, reviews.
- **Threats.** I/E: reading or posting in another thread; messaging someone who blocked you; review abuse. D: request flooding.
- **Mitigations.** Every thread read or write goes through `party()` (buyer or seller only, 404 for others); creating needs a visible listing (blocks excluded) and refuses your own listing; sending re-checks blocks and, for sellers, that the seller profile and role are active; 20 new requests a day, 10 a minute; only the buyer of a closed request reviews, once.
- **Verification done.** `test/marketplace.int-spec.ts`; `marketplace.spec.ts`. This review did not add enquiry tests.
- **Residual.** A seller can close a request and so unlock a buyer review; reviews are not proof of a transaction. Message volume inside a thread is limited only by the default write limit (60 a minute).

### Finance console

- **Assets.** Ledger totals, payment metadata exports, payout figures, reconciliation results.
- **Threats.** I: bulk export of payer data; formula injection in a CSV opened by staff. T: reconciliation changing money. D: huge exports or uploads. E: a reader exporting.
- **Mitigations.** Separate permissions: `finance.view` (reads), `finance.export` (CSV), `finance.reconcile` (statement check); moving money stays with `payment.manage`. Exports and reconciliation need a fresh authenticator code, are rate limited to 10 a minute, are audited with row counts only, and are sent `no-store`. CSV cells that begin with `= + - @` tab or CR are prefixed with an apostrophe (`finance.rules.ts` `csvCell`); exports hold ids, amounts, status, receipt and provider references only, capped at 50,000 rows and 366 days. A statement upload is capped at 1 MB and 5,000 rows and is read-only: nothing is corrected automatically (`changedAnything: false`).
- **Verification done.** `test/finance.int-spec.ts`; `finance/finance.rules.spec.ts`.
- **Residual.** The mentor payout CSV and report carry the mentor's name and email because finance pays them by hand (P2M8-10). The older `GET /admin/mentorship/payouts/report.csv` route still works without a fresh authenticator code because the console uses it (P2M8-06).

### Verification evidence retention

Government ID images and other verification files are held only in the private `verification-evidence` bucket and are deleted 90 days after the decision (`verification.id_retention_days`) by the daily `verification-purge-ids` job; an ID never submitted is deleted after 30 days of inactivity; the decision record, audit entries and timeline are kept; account deletion removes the member's media in every bucket. The period is to be confirmed with legal. See "Verification evidence and retention (P2-M6)" above for the access rules.

### Findings of the P2-M8 review

| Id      | Severity | Finding                                                                                                                                                                                                                                                        | Status                                                                                                                                                                                                                                                                                                 | Test                                                                                            |
| ------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| P2M8-01 | Medium   | No `trust proxy` setting: behind a load balancer every client shares one address, so rate-limit buckets merge (one abuser can lock everyone out of a limited route) and the M-Pesa callback IP allow-list can never match.                                     | FIXED: `ATARAH_TRUST_PROXY` (hop count, default 0) applied in `configure-app.ts`; to be set to the real hop count at deploy (P3).                                                                                                                                                                      | Type-checked; default 0 leaves every integration suite unchanged. No test of a proxied request. |
| P2M8-02 | Medium   | The request log printed the full path, which contains the M-Pesa callback token, a referee's one-time token and a CV share token.                                                                                                                              | FIXED: `redactUrlSecrets` in `common/logger.config.ts`.                                                                                                                                                                                                                                                | `src/common/logger.config.spec.ts`                                                              |
| P2M8-03 | Medium   | Two concurrent `POST /payments` for the same purchase with different idempotency keys could both pass the "one open payment" check and send two STK prompts (double-charge risk).                                                                              | FIXED: advisory lock plus re-check inside the creating transaction (`payments.service.ts`). No migration.                                                                                                                                                                                              | `payments.int-spec.ts` "two starts ... racing"                                                  |
| P2M8-04 | Low      | The calendar (.ics) file carried the meeting link as LOCATION before the join window opened, bypassing the rule on the booking view.                                                                                                                           | FIXED: link only inside the join window (`booking.service.ts` `ics`).                                                                                                                                                                                                                                  | `mentorship-booking.int-spec.ts` calendar test                                                  |
| P2M8-05 | Medium   | A staff member with `membership.manage` could approve or reject their own scholarship application and grant themselves Pro.                                                                                                                                    | FIXED: refused with 403 in `scholarship.service.ts` and `membership.service.ts` `grant`.                                                                                                                                                                                                               | `membership.int-spec.ts` "staff cannot decide their own ..."                                    |
| P2M8-06 | Low      | `GET /admin/mentorship/payouts/report.csv` had no audit entry, no tight rate limit and no `no-store`, and needs no fresh authenticator code.                                                                                                                   | PARTLY FIXED: audited (`finance.export`), 10 a minute, `no-store`. The fresh-code requirement is NOT FIXED because the admin console calls this route; the console should move to `/admin/finance/payouts.csv` and the old route should then be removed or gain `RequiresRecentAuth`.                  | `mentorship-booking.int-spec.ts` payout CSV test                                                |
| P2M8-07 | Low      | Money and entitlement admin routes (booking refund, cancel, no-show, grant, extend, revoke, plan price, scholarship decisions) and mentee cancel and reschedule had only the default 60 a minute limit; `check-rate-limits.ts` did not list them as sensitive. | FIXED: explicit limits (10 to 30 a minute) and the script's sensitive list extended.                                                                                                                                                                                                                   | `scripts/check-rate-limits.ts` passes                                                           |
| P2M8-08 | Low      | A FAILED or CANCELLED callback (valid token) is applied without a status query, so a holder of the token and a CheckoutRequestID could fail an open payment; only a TIMEOUT failure can still be recovered by a late success.                                  | NOT FIXED: recommend confirming non-success claims with the status query too (a `PENDING` answer keeps the payment open). Needs changes to several callback tests and a product call on how long a prompt may stay open.                                                                               | none                                                                                            |
| P2M8-09 | Low      | The callback credential is a path token (Daraja does not sign callbacks), so any access log in front of the API records it.                                                                                                                                    | NOT FIXED (platform): set the IP allow-list once Safaricom's addresses are supplied; do not log request paths at the proxy; rotate the token together with the URL. App logs are now clean (P2M8-02).                                                                                                  | none                                                                                            |
| P2M8-10 | Low      | The payout report and CSV include mentor name and email, more than ids.                                                                                                                                                                                        | NOT FIXED: finance needs a payee identity to pay manually. Recommendation: replace the email with the mentor's payout reference once payout accounts exist (a product and legal decision).                                                                                                             | none                                                                                            |
| P2M8-11 | Low      | Staff booking cancel, no-show, membership grant and extend, and verification decisions do not need a fresh authenticator code.                                                                                                                                 | NOT FIXED: none of them moves money (a refund they request still needs `payment.manage` and a fresh code to pay out), all are audited with reasons and capped. Recommendation: add `RequiresRecentAuth` to booking cancel and membership grant when the console has a step-up prompt on those screens. | none                                                                                            |

Reviewed and found sound (no change): constant-time callback token comparison and refusal when the token is unset; amount-mismatch callbacks never settle; duplicate, unknown-reference and settled-payment callbacks; sandbox amount gated to non-production; payment IDOR (`getForPayer` filters by payer); refund amount cap, double-refund and refund-versus-cancel races (row lock, compare-and-set, per-payment idempotency key); hold expiry versus late payment; double confirm; booking IDOR on view, cancel, reschedule and feedback; evidence access rules and TTL; evidence never in DTOs, analytics or audit payloads; ID retention job; share-token entropy, hashing, revocation and public headers; enquiry thread isolation; finance CSV formula guard, row and size caps, no raw payloads.
