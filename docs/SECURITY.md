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

The runbook is in `docs/BREACH_RESPONSE.md` (P3-M6). It has not been rehearsed.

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


## Phase 3 security, privacy and compliance hardening (P3-M6)

Related documents: `docs/PRIVACY.md` (data inventory, retention schedule, consent, processors, owner legal tasks) and
`docs/BREACH_RESPONSE.md` (breach-response runbook). The final re-scan and the review of code added by the later Phase 3
milestones happen in P3-M7/M8; this section records the state on the day of P3-M6.

**Verification state on the day (honest):** unit tests for the new policies and the preferences ledger passed (`src/security/security.spec.ts`, `src/identity/preferences.spec.ts`); the Flutter tests for the screen-protection service passed (`test/core/security`). The new integration suite `apps/backend/test/security.int-spec.ts` and the existing suites touched by the change (community, account, admin, authz matrix, verification) were **written but NOT RUN**: the shared tool lock was held by another agent for over an hour, so the database-backed run never started. Every "T: `security.int-spec.ts`" reference below therefore means a test that exists, not a test that has passed. Run it first in P3-M7. The posting heuristics could also trip existing community tests that post many times quickly; that is untested.

Evidence conventions: **MET** = implemented and I read or ran the evidence named; **PARTIAL** = implemented in part, the
gap is stated; **GAP** = not done (owner or later milestone named); **N/A** = does not apply to Atarah's architecture, with
the reason; **NOT RUN** = a check that needs a tool or a device that was not available.

### Phase 3 threat model update

Method: for each module, the assets, the realistic attacker (anonymous visitor, malicious member, member against member,
compromised or curious staff, compromised provider or dependency, thief of an unlocked phone) and what stops them. The
Phase 1 and Phase 2 reviews above still stand; this table adds what Phase 3 changed and what the P3-M6 review found.

| Module | Main threats | Controls (evidence) | P3-M6 finding and status |
| --- | --- | --- | --- |
| Identity and sessions | Credential stuffing, code brute force, stolen refresh token, session left open | Supabase Auth limits and MFA; session existence checked on every request (`guards.ts`); mobile tokens in Keychain/Keystore | Password policy is 8 characters (ASVS asks 12): **accepted deviation** from Master Prompt 5.5, listed as a decision for the owner (DEC-251) |
| Access control | Horizontal and vertical privilege escalation, role from client metadata | Guard chain, ownership helpers, `authz-matrix.int-spec.ts`, no use of `user_metadata` | No new finding. Abuse restriction (`ACCOUNT_RESTRICTED`) already enforced in participation |
| Admin console | Stolen staff session, password-only access, access from anywhere, forgotten staff accounts, one admin acting alone on money or roles | AAL2 on every `/admin` route; idle timeout 30 min; `@RequiresRecentAuth` on sensitive writes; audit log | **Fixed:** no network control (now `security.admin_ip_allowlist`, with lock-out protection); no absolute session lifetime (now `auth.admin_session_max_hours`, 12); no access review (now `GET /admin/security/access-review`, sign-off audited). **Verified:** a test fails the build if any admin write route lacks `@RequiresRecentAuth` |
| Community | Spam, scams, link flooding, fake accounts, report abuse and brigading, harassment | Throttles per route, participation rules, blocks and mutes, moderation queue, 48-hour backlog alert | **Fixed:** no content-level heuristics (now spam policy on posts and comments: bursts, repeated text, link floods from new accounts, noisy text); no alert for report volume (now `abuse.*` alerts for many reports on one item, a prolific reporter and a platform spike); no sign-up cluster detection (now disposable-domain and domain-burst alerts) |
| Messaging and marketplace enquiries | Spam and harassment by message, enquiry flooding | Per-route throttles (10 per minute on enquiries), blocks | Residual: messages and enquiries do not go through the content heuristics (listed as a follow-up) |
| Payments and webhooks | Forged callbacks, amount tampering, replay, double charge | Constant-time callback token, amount-mismatch refusal, idempotency, IP allow-list (P2-M8) | No new finding; payment screen now blocks screenshots on Android and covers the window on iOS (MASVS-PLATFORM) |
| Membership and entitlements | Client-side unlocking, grant abuse | Entitlements enforced in the backend | No new finding |
| Verification | Identity document leak, reviewer collusion, enumeration | Private bucket, 120-second watermarked views, reviewer not the applicant, 90-day purge | **Fixed:** start routes only had the default limit, now 20 and 40 an hour. Verification screens block screenshots. Residual: retention period awaits the owner (DEC-253) |
| CV / EPK and share links | Link guessing, scraping | 32-byte tokens, revocable links, 60 per minute public throttle | No new finding |
| Media and storage | Malware, polyglot files, EXIF leak, hot-linking | Real-type sniffing, re-encoding, private buckets, signed URLs | No new finding. Virus scanning remains a P3-M8 decision |
| Account, privacy and export | Account takeover through settings, over-collection, unfulfilled erasure | Recent-auth rules, 30-day purge, 7-day export links | **Fixed:** consent was recorded at sign-up but not visible or re-acceptable, and marketing choices had no history (now `GET/POST /me/consents` and the `consent_events` ledger, included in the export and deleted with the account) |
| Notifications and push | Phishing through deep links | In-app deep links only; critical notices cannot be switched off | No new finding |
| Public web and public content | Scraping, SEO spam, leakage of private fields | Public routes expose only fields the member made public | Reviewed at the interface level only; web code is owned by P3-M4 |
| Offline and cache (P3-M5) | Data left on a device, stale authorisation | Secure token storage; backups disabled (below) | Local store contents were not reviewed here (owned by P3-M5); Android backup and device transfer are now off, so a local database is not copied off the phone |
| AI layer (P3-M1/M2) | Prompt injection, data exfiltration through prompts, cost abuse | Own throttles (30 per minute), provider interface, no debug retention outside dev | **Not reviewed in this milestone** (other agents were still building it). Review in P3-M8 |
| Queues and worker | Poisoned jobs, secrets in payloads | Payloads carry ids, not files; Redis behind the host's network | No new finding |
| Mobile app | Stolen unlocked phone, malicious local app reading screens, MITM on public Wi-Fi, repackaged app | See the MASVS table | **Fixed:** screenshots and recording on payment and verification screens, backups, cleartext traffic and user-installed CAs in release, error reports without screenshots or request details, release shrinking. Pinning is deferred (DEC-250) |
| Supply chain | Vulnerable or malicious dependency, leaked secret | Lockfile, gitleaks, CI scans | **Found, not yet fixed:** `pnpm audit` found 2 critical and 9 high (below); overrides prepared. Scanners wired into CI |

### Scanner runs (P3-M6, 2026-12-03)

CI definition: `.github/workflows/security.yml` (weekly and on every pull request) plus the existing `ci.yml` secret scan.
It has **not run on GitHub yet**; the tool versions in it are untested until the first run.

| Scanner | Local result | Notes |
| --- | --- | --- |
| `pnpm audit --audit-level high` | **PASSES (P3-M7, 2026-12-04): no high or critical finding; 15 remaining (3 low, 12 moderate)** | The six overrides of DEC-256 are in `pnpm-workspace.yaml` and the lockfile is regenerated; Next.js in web and admin moved to 16.5.0 (patched >=16.4.5), which removed 7 moderate advisories (22 before that step). Remaining low and moderate advisories are transitive dev tooling (for example `minimatch` under ESLint) and are tracked, not excepted (DEC-261). Prisma generate, backend typecheck, lint, unit and integration suites and the web and admin builds were re-run on the new tree |
| gitleaks, working tree | **No leaks** (re-run 2026-12-04, gitleaks 8.30.1, 20 MB scanned) after the allowlist changes below | The first run reported 18 hits: git-ignored local files (`.env.cloud`, `.env.render`, mobile `env.*.json`: real cloud secrets and public publishable keys that exist only on the developer machine), the empty-valued `.env.example`, and fixed fake test tokens. The allowlist in `.gitleaks.toml` now names each. **The owner should know the two `.env.*` files hold real deployment secrets locally; they are git-ignored and not in history** |
| gitleaks, full git history | **No leaks** (`gitleaks git`, 13 commits, re-run 2026-12-04) | |
| OSV-Scanner | NOT RUN locally | Binary not installed; wired in CI over `pnpm-lock.yaml` and `pubspec.lock`. Trivy's `pnpm-lock.yaml` scan (below) covers the same advisory data for the npm tree |
| Trivy (`aquasec/trivy` in Docker, P3-M7) | **PARTIAL.** `pnpm-lock.yaml`: **0 high or critical vulnerabilities**. `Dockerfile.backend`: 1 HIGH misconfiguration (DS-0002, no `USER`): **fixed** by `RUN chown -R node:node /repo` and `USER node` (image build NOT run, so the fix is untested at run time). Whole-repository and image scans NOT RUN (a bind-mounted scan of the repository did not finish in 30 minutes on this machine) | A scan of the built image remains for the release pipeline |
| Semgrep (`semgrep/semgrep` in Docker, P3-M7) | **NOT RUN to completion**: `apps/backend/src` with `.semgrep/atarah.yml`, `p/typescript` and `p/nodejs` was stopped by a 400 s limit (exit 124) on this machine. No findings were produced, so none are claimed | Runs in `.github/workflows/security.yml` |
| `dart pub outdated` | Ran: 65 transitive and direct packages are locked behind newer releases, one direct dependency is constrained below a resolvable major; no discontinued package was reported in the tail of the output I read | Informational only. Upgrading Flutter packages is a P3-M8 chore, because a bulk upgrade would invalidate other milestones' work in flight |

#### Approved exceptions

None. There is no owner-approved exception for any high or critical finding.

### OWASP ASVS 4.0.3, Level 2 checklist

Numbering follows ASVS 4.0.3. Rows group closely related requirements; every group names its evidence. "T:" is a test file in
`apps/backend/test` or `apps/backend/src`. This is a self-assessment, not an external audit.

| ASVS | Requirement (short) | Status | Evidence |
| --- | --- | --- | --- |
| V1.1, V1.2 | Secure SDLC, threat model, authentication architecture documented | MET | This file (threat models for P0, P1, P2, P3); Master Prompt section 7 |
| V1.4 | Trusted enforcement points; access control at the server | MET | Global guard chain (`access/guards.ts`); mobile and web only decide what to show |
| V1.5, V1.6 | Input and cryptographic architecture | MET | Validation pipe (whitelist, forbid unknown); keys outside the repo; JWKS verification |
| V1.7 | Logging architecture | MET | pino with redaction, request ids, append-only audit log |
| V1.9, V1.14 | Communications and configuration architecture | PARTIAL | TLS is terminated by the host chosen in P3-M8; configuration validated at boot (`env.schema.ts`) |
| V2.1.1 | Passwords at least 12 characters | **GAP (accepted)** | Supabase policy is 8 characters with letters and digits (DEC-251). Owner may raise `minimum_password_length` in `supabase/config.toml` and the cloud project |
| V2.1.2-2.1.12 | Password handling: long passwords, no truncation, paste allowed, strength meter, no composition rules beyond policy | PARTIAL | Handled by Supabase Auth; strength meter not built. Composition rule (letters and digits) is present |
| V2.2 | General authenticator security, anti-automation | MET | Supabase auth rate limits (table above); `RateLimitModule` before the auth guard; T: `hardening.int-spec.ts` |
| V2.3 | Authenticator lifecycle | MET | Supabase Auth owns it; password recovery signs out other sessions (T: `auth.int-spec.ts`) |
| V2.5 | Credential recovery | MET | One-time recovery code, 10-minute expiry, generic responses (Supabase) |
| V2.7 | Out-of-band verifier (SMS, email codes) | MET | 6 digits, 10-minute expiry, 60 s resend cooldown; SMS provider behind an interface (T: `sms-hook.spec.ts`) |
| V2.8 | Time-based one-time verifier | MET | Staff TOTP at AAL2 on every admin route (T: `security.int-spec.ts`, `admin.int-spec.ts`) |
| V2.9, V2.10 | Cryptographic verifier; service authentication | MET | Service-role key only in the backend secret store; hook and callback secrets verified (T: `sms-hook.spec.ts`, `payments.int-spec.ts`) |
| V3.1-3.3 | Session management: tokens, termination, idle and absolute timeout | MET | Session existence checked per request so sign-out is immediate; admin idle 30 min and absolute 12 h (T: `security.int-spec.ts`); members use Supabase refresh rotation with reuse detection |
| V3.4 | Cookie-based sessions | N/A for the API (bearer tokens). Admin console: `httpOnly`, `SameSite=Lax`, `Secure` in production (see "Admin console session") | |
| V3.5 | Token-based session management | MET | JWT ES256, JWKS, audience and issuer checked, anonymous users refused |
| V3.7 | Defenses against session management exploits | MET | Re-auth for sensitive actions (`@RequiresRecentAuth`); new-device second step |
| V4.1 | General access control: server-side, deny by default | MET | T: `authz-matrix.int-spec.ts`, `access.int-spec.ts`; a route is private unless marked `@Public` |
| V4.2 | Operation-level access (IDOR) | MET | Ownership helpers, "not found" for other members' objects (T: media, verification, account suites) |
| V4.3 | Administrative interfaces | MET | AAL2, role checks, IP allow-list option, recent auth on every admin write (test fails if one is missing), access review |
| V5.1 | Input validation | MET | `class-validator` DTOs, whitelist and forbid unknown, length limits, body size limits (`configure-app.ts`) |
| V5.2 | Sanitisation and sandboxing | PARTIAL | Link previews use a safe fetcher (private addresses refused, T: `community` suite); HTML is not accepted from members; rich text is not supported. Semgrep rule bans `eval` (NOT RUN locally) |
| V5.3 | Output encoding and injection prevention | MET | Prisma parameterised queries; raw SQL only in tagged templates; Semgrep rule bans `$queryRawUnsafe` (NOT RUN locally); React escapes output; Semgrep rule bans `dangerouslySetInnerHTML` |
| V5.5 | Deserialization | MET | JSON only; no native object deserialisation |
| V6.1-6.2 | Data classification, algorithms | MET | `docs/PRIVACY.md` classification; ES256 JWT; AES-256 for raw provider payloads |
| V6.3 | Random values | MET | `node:crypto` for tokens; Semgrep rule warns on `Math.random` (NOT RUN locally) |
| V6.4 | Secret management | MET | Secrets only in host secret stores; `.env` git-ignored; env validation refuses placeholders outside dev; gitleaks over history clean |
| V7.1 | Log content | MET | Redaction of tokens, codes, ID numbers, phone numbers; query strings dropped (T: `logger.config.spec.ts`) |
| V7.2, V7.3 | Log processing and protection | MET | Audit log is append-only at the database; abuse and access-review events recorded |
| V7.4 | Error handling | MET | One error envelope, no stack traces or SQL (T: `common.spec.ts`) |
| V8.1-8.2 | General data protection; client-side data protection | PARTIAL | Private buckets, signed URLs, no tokens in logs. API responses do not yet send `Cache-Control: no-store` for private JSON: **GAP**, tracked for P3-M8 |
| V8.3 | Sensitive private data | MET | Export, deletion, consent records, retention (see `docs/PRIVACY.md`); evidence retention job |
| V9.1-9.2 | Communications security | PARTIAL | `helmet()` (HSTS on). TLS version and ciphers are the host's (P3-M8). Mobile release refuses cleartext (network security config) |
| V10.1-10.3 | Malicious code, deployed application integrity | PARTIAL | Lockfile with frozen installs in CI; SAST and dependency scans wired; **not yet run on GitHub**; no build signing yet (P3-M8) |
| V11.1 | Business logic security | MET | Idempotency keys on payments, one export a day, deletion grace, abuse heuristics (T: `security.int-spec.ts`) |
| V12.1-12.3 | File upload, execution, storage | MET | Size limit at confirm, real-type sniff, re-encode, private evidence bucket, no execution path (T: `media.int-spec.ts`). Virus scanning: GAP (P3-M8 decision) |
| V12.5 | File download | MET | Signed short-lived URLs |
| V12.6 | SSRF protection | MET | `SafeFetcher` refuses private and loopback addresses, caps size and time |
| V13.1 | Generic web service security | MET | Content-type enforced by the JSON parser, CORS allow-list, method allow-list |
| V13.2 | RESTful web service | MET | Schema validation, versioned prefix, generated OpenAPI contract checked in CI |
| V13.4 | GraphQL | N/A | No GraphQL |
| V14.1 | Build | PARTIAL | Reproducible installs; compiler and linter warnings fail CI; release signing in P3-M8 |
| V14.2 | Dependency | PARTIAL | `pnpm audit` run and fixed locally; CI scans wired; first CI run pending |
| V14.3 | Unintended security disclosure | MET | Helmet; `X-Powered-By` removed; debug off in production |
| V14.4 | HTTP security headers | PARTIAL | API: Helmet defaults. Admin: `X-Frame-Options: DENY`, noindex. A strict Content-Security-Policy for the admin and web apps is **GAP** (P3-M8) |
| V14.5 | HTTP request header validation | MET | CORS allow-list; Origin-checked Server Actions in the admin |

Not assessed (stated, not hidden): V1.8 (secure data protection architecture beyond `docs/PRIVACY.md`), V2.4 (credential storage
is entirely in Supabase), V8.3.x detail items for third-party processors (depends on the owner's contracts), V9.2 server
certificate checks (host).

### OWASP MASVS v2 checklist (mobile app)

Android was reviewed in code. **iOS native changes were written but not compiled** (no Mac here), and **no device or
emulator test was run** (owner rule: deferred to phase end). Items that need a device are marked NOT RUN.

| MASVS | Control (short) | Status | Evidence |
| --- | --- | --- | --- |
| STORAGE-1 | Sensitive data stored securely | MET | Supabase session in `flutter_secure_storage` (Keystore/Keychain); no tokens in preferences (`core/storage/secure_storage.dart`) |
| STORAGE-2 | Data not leaked through backups, logs, screenshots | PARTIAL | Android: `allowBackup=false` and data-extraction rules exclude everything; no `print`/`debugPrint` in `lib/` (grep); Sentry without screenshots, PII or request bodies (`bootstrap.dart`); FLAG_SECURE on payment and verification screens (`SecureScreen`; T: `test/core/security/device_security_test.dart` proves the on/off calls). Device behaviour NOT RUN. iOS cover view written, NOT compiled |
| CRYPTO-1, CRYPTO-2 | Strong, standard cryptography; sound key management | MET | No custom crypto in the app; platform keystore for secrets; no keys in the app except the public publishable key |
| AUTH-1 | Secure authentication and authorisation protocols | MET | Supabase Auth; authorisation always on the backend |
| AUTH-2 | Local authentication, if any | N/A | The app has no app-lock feature |
| AUTH-3 | Re-authentication for sensitive operations | MET | Delete account and password change need recent sign-in; staff actions need TOTP (backend) |
| NETWORK-1 | Secure TLS for all traffic | MET (release) | `network_security_config.xml`: cleartext off, system trust store only (no user CAs). Debug builds allow cleartext for the emulator only (`src/debug/res/xml`). Not verified on a device |
| NETWORK-2 | Identity of the endpoint verified; pinning where needed | **GAP (deliberate)** | Standard certificate validation only. Pinning prepared (commented pin-set) and deferred to P3-M8 when the production hosts exist (DEC-250) |
| PLATFORM-1 | IPC used securely | MET | Only `MainActivity` and the launcher are exported; deep links limited to `atarah.app` and `atarah://app/...`; the security channel is in-process |
| PLATFORM-2 | WebViews hardened | PARTIAL | `webview_flutter` is used for embeds; the allow-list of embed hosts is a platform setting (`learning.embed_hosts`). JavaScript settings were not re-audited here |
| PLATFORM-3 | UI does not leak sensitive data | PARTIAL | As STORAGE-2; the iOS app-switcher cover applies only on secure screens |
| CODE-1 | App requires an up-to-date platform | MET | `minSdk 26` |
| CODE-2 | Dependencies tracked | PARTIAL | `pubspec.lock` committed; OSV-Scanner and `dart pub outdated` wired in CI (`dart pub outdated` run, see Scanner runs) |
| CODE-3 | Static analysis and secure compile flags | PARTIAL | `flutter analyze` in CI; release build enables R8 shrinking and resource shrinking (`build.gradle.kts`) - **a release build was NOT run here** |
| CODE-4 | Untrusted input validated | MET | The server validates everything; the client validates for usability only |
| RESILIENCE-1 | Integrity checks | PARTIAL | Root and jailbreak advisory (warn once, never block) in `MainActivity.kt` and `AppDelegate.swift`. Easy to defeat by design. Play Integrity / App Attest is not used (owner decision for launch, DEC-250) |
| RESILIENCE-2 | Anti-tampering | PARTIAL | Release signing key outside the repo (P3-M8); Dart obfuscation by build flags (`--obfuscate --split-debug-info`, `docs/DEVELOPMENT.md`) |
| RESILIENCE-3, 4 | Anti-static analysis, anti-dynamic analysis | PARTIAL / N/A | Obfuscation and shrinking only; no anti-debugging (not proportionate for this app's threat model) |
| PRIVACY-1 | Minimal data and permissions | MET | Only `INTERNET`, `ACCESS_NETWORK_STATE`, coarse location on request; no advertising id |
| PRIVACY-2 | Identifiers not unnecessarily linkable | MET | Device id is a random value, not a hardware id |
| PRIVACY-3 | Transparency about data use | PARTIAL | Consent screen data now available (`/me/consents`); the privacy notice text is the owner's (docs/PRIVACY.md) |
| PRIVACY-4 | Control over data | MET | Export, deletion, per-field visibility, notification and marketing choices |

### Admin hardening (P3-M6)

| Control | How | Evidence |
| --- | --- | --- |
| Enforced TOTP | Every `/api/v1/admin/*` route needs an AAL2 token; the console enrols or verifies a factor at sign-in. There is no admin sign-in without TOTP | T: `security.int-spec.ts` ("refuses staff without TOTP"), `admin.int-spec.ts` |
| IP controls | Platform setting `security.admin_ip_allowlist` (comma-separated IPv4, IPv6 or IPv4 CIDR). Empty means no restriction (the default); a non-empty list is strict. `req.ip` honours `ATARAH_TRUST_PROXY`, so set it to the number of proxies in front of the API before relying on the list. Saving a list that excludes the saver, or contains a malformed entry, is refused (`WOULD_LOCK_OUT`) | T: `security.spec.ts` (matching), `security.int-spec.ts` (enforcement, lock-out protection) |
| Session controls | Idle timeout `auth.admin_idle_timeout_minutes` (30) and a new absolute lifetime `auth.admin_session_max_hours` (12); expiry deletes the Supabase session | T: `security.int-spec.ts` |
| Sensitive-action re-auth | `@RequiresRecentAuth` (TOTP within 5 minutes). A test walks every admin controller and fails if a write route lacks it, unless it is listed in `REAUTH_EXEMPT` with a reason. P3-M7 added the decorator to verification decisions and evidence access, Pro grant and extend and scholarship approval, and exempted day-to-day editorial and moderation controllers by name (reason: staff are already AAL2 with an idle timeout, every action is audited and reversible) | T: `security.int-spec.ts` |
| Quarterly access review | `GET /admin/security/access-review` lists staff with roles, who granted them, TOTP status, last admin activity, and flags (`NO_VERIFIED_TOTP`, `DORMANT` over 90 days, `ACCOUNT_NOT_ACTIVE`, `NEVER_ACTIVE`). `POST /admin/security/access-review/complete` (recent auth, `role.manage`) writes `access_review.completed` to the audit log and clears the "due" flag (due after 90 days). Procedure: a SUPER_ADMIN opens the report each quarter, revokes flagged access through the normal role and suspension actions, then signs it off with a note | T: `security.int-spec.ts` |
| Lost authenticator | Still a manual reset by another super admin (see "Administrators", item 5); a console action remains a follow-up | |

### Abuse controls (P3-M6)

- **Rate-limit review.** Every mutating member route has the default 120 per minute per client address; routes with higher
  risk or cost have their own (posting 10 an hour, reports 20 a day, enquiries 10 a minute, exports 3 an hour, password change
  5 an hour, verification and CV routes per hour, finance 10 a minute). The review listed controllers with fewer limits than
  write routes: the remainder are authenticated, idempotent or cheap (notification state, saved items, profile edits) and stay
  on the default. One gap was closed (verification start routes). Limits are in code; moving them to platform settings is not
  done (PARTIAL).
- **Posting and comment spam** (`security/spam.policy.ts`, called from `PostsService.create` and `CommentsService.create`):
  refuses with HTTP 429 `RATE_LIMITED` (`details.reason = SPAM_SUSPECTED`) a burst (8 in 10 minutes, 20 in an hour), the third
  identical text in 24 hours, and 3 or more links from an account younger than 24 hours. It flags (allows, audits, shows in
  the console) softer signals: 2 links from a new account, link plus repeated text, long runs of one character, long
  all-capitals text. Staff announcements are exempt. All thresholds are platform settings (`abuse.*`). Audit entries hold the
  reasons, never the text. A failure of the check never blocks a member.
- **Sign-up heuristics.** Hourly job `abuse-signup-clusters`: sign-ups of the last 24 hours grouped by e-mail domain; a
  disposable domain (built-in list plus `abuse.disposable_email_domains`) or 10 or more from one uncommon domain raises an
  alert. Common providers never count as a burst. This is detection and alerting, not blocking: Supabase Auth owns sign-up,
  and blocking real people on a guess is the wrong default.
- **Report-volume alerts.** Job `abuse-report-volume` every 15 minutes: 5 or more reports on one item, 10 or more reports by
  one member, or 100 or more reports platform-wide in 24 hours each raise one audit entry (`abuse.*`) and one critical
  notification to staff who can resolve reports, at most once a day per subject. Console endpoint:
  `GET /admin/security/abuse-alerts`.
- **Limits.** Heuristics are rules of thumb: they will miss patient abusers and may occasionally slow a very enthusiastic
  member. Thresholds are settings so staff can tune them. No machine-learning classifier is used.

### Findings of the P3-M6 review

| ID | Finding | Severity | Status |
| --- | --- | --- | --- |
| F-01 | Transitive dependencies with 2 critical and 9 high advisories (`websocket-driver`, `cross-spawn`, `body-parser`, `multer`, `effect`, `deepmerge-ts`) | High | **Fixed (P3-M7)**: overrides applied, `pnpm audit --audit-level high` clean (DEC-261) |
| F-02 | Admin console reachable from any network and sessions had no absolute lifetime | Medium | Fixed |
| F-03 | No content-level spam controls, no report-volume or sign-up alerts | Medium | Fixed |
| F-04 | Consent not visible or re-acceptable; marketing consent without history | Medium (compliance) | Fixed |
| F-05 | Android app: backups on, no screenshot protection on payment and verification, cleartext not forbidden explicitly, release not shrunk | Medium | Fixed in config; device verification NOT RUN |
| F-06 | Verification start routes under-limited | Low | Fixed |
| F-07 | `.gitleaks.toml` raised false positives and the local run flagged real secrets in git-ignored files | Low | Allowlist narrowed and documented |
| F-08 | No `Cache-Control: no-store` on private API responses | Low | **Open** (P3-M8) |
| F-09 | No strict Content-Security-Policy on admin and web | Low | **Open** (P3-M8, web owned by P3-M4) |
| F-10 | No maintenance switch to stop the whole API quickly | Low | **Open** (breach runbook uses feature flags and the host) |
| F-11 | Audit-log retention job not built; retention periods are recommendations | Low | **Open** (owner decision DEC-253) |
| F-12 | Certificate pinning not enabled | Info | Deliberate (DEC-250) |
| F-13 | AI layer and offline store not reviewed here | Info | Deferred to P3-M8 |

**Open high and critical findings:** none (P3-M7, 2026-12-04). F-01 is closed. Low and moderate advisories remain (15) and are tracked in the Scanner runs table. F-14 (found and fixed in P3-M7): `Dockerfile.backend` ran as root (Trivy DS-0002, High); fixed, image build not run. F-15 (found and fixed in P3-M7): money and trust decisions (verification approve, reject, revoke and evidence access; Pro grant and extend; scholarship approval) lacked `@RequiresRecentAuth`; added, and the walker test now lists every other admin write route with a reason.
