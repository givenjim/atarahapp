# Atarah: Operations runbook

Status: **written in P3-M8 and NEVER exercised against a live staging or production environment** (none exists; the
infrastructure is ARCHITECTED ONLY, DEC-270). Every procedure here is the intended one; the first staging rehearsal must
correct it. Commands that touch cloud resources are marked `[cloud]`; the local backup and restore procedure was run
(section 9). Related: `docs/RELEASE.md` (release checklist), `docs/BREACH_RESPONSE.md` (personal-data incidents),
`docs/PERFORMANCE.md`, `docs/SECURITY.md`, `infrastructure/terraform/README.md`.

## 0. Map of the system

| Part                              | Where (production)                                                                      | Notes                                               |
| --------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------- |
| API (NestJS) and worker (BullMQ)  | ECS Fargate services `api` and `worker` in cluster `atarah-production`, af-south-1      | One image, `ATARAH_PROCESS=main` or `worker`        |
| Database, Auth, Storage, Realtime | Supabase project (owner creates; PITR on)                                               | API connects through the pooler as `atarah_backend` |
| Redis                             | ElastiCache (or Upstash, a variable)                                                    | `noeviction`; queues, rate limits, cache            |
| Edge                              | Cloudflare (TLS, WAF, rate limits, CDN) in front of the load balancer                   | `/metrics` blocked at the edge                      |
| Secrets                           | AWS Secrets Manager `atarah/<env>/ATARAH_*`                                             | Values never in git                                 |
| Errors                            | Sentry projects: mobile, backend (release = version)                                    | DSN in the secret store                             |
| Metrics, alerts                   | CloudWatch (infrastructure), Prometheus/Grafana spec in `infrastructure/observability/` | Thresholds in section 11                            |

Health endpoints: `GET /health/live` (process up), `GET /health/ready` (database and Redis reachable). The load balancer
and the public uptime check use `/health/ready`.

## 1. First-time secrets `[cloud]`

Terraform creates empty secret containers named `atarah/<env>/<ATARAH_NAME>`. Set each value once, from a trusted machine,
never from a chat or a ticket:

```
aws secretsmanager put-secret-value --secret-id atarah/production/ATARAH_METRICS_TOKEN --secret-string "$(openssl rand -hex 32)"
```

Required before the API starts in staging or production (the app refuses to boot otherwise, `env.schema.ts`):
`ATARAH_DATABASE_URL` (pooler, `atarah_backend` role), `ATARAH_DIRECT_URL`, `ATARAH_SUPABASE_SECRET_KEY`,
`ATARAH_SUPABASE_PUBLISHABLE_KEY`, `ATARAH_SEND_SMS_HOOK_SECRET` (same value as the Supabase hook secret),
`ATARAH_METRICS_TOKEN` (24+ characters), `ATARAH_REDIS_URL` (written by Terraform for ElastiCache, otherwise by you).
Optional by feature: `ATARAH_PAYMENTS_ENCRYPTION_KEY` (base64 of 32 random bytes), the M-Pesa set, `ATARAH_AI_API_KEY`,
`ATARAH_FCM_SERVICE_ACCOUNT_JSON`, `ATARAH_SENTRY_DSN`. A **real SMS provider is also required**: set
`ATARAH_SMS_PROVIDER=africastalking` with `AT_USERNAME`, `AT_API_KEY` and (optional, once approved) `AT_SENDER_ID` from the secret
store. The schema refuses `log`, a missing credential and the `sandbox` username in staging and production. The adapter is built
and unit-tested with a mocked network; **no live send has been made (no Africa's Talking account or key): BLOCKED until the owner supplies one**.

Rotation: put a new value, then force a new deployment of the service (`aws ecs update-service --force-new-deployment`).
Rotate `ATARAH_SUPABASE_SECRET_KEY`, the database passwords and the M-Pesa credentials at least yearly and at once after any
suspected exposure (see `docs/BREACH_RESPONSE.md`).

## 2. Deploy

Normal path: tag `vX.Y.Z`; `.github/workflows/release.yml` verifies CI, builds and scans the image, deploys staging after
approval, then waits for the **owner's approval** on the `production` environment.

Manual deploy `[cloud]` (when CI is unavailable; needs the AWS role):

1. `bash scripts/check-migration-policy.mjs --base origin/main` (node), then migrate with the direct URL:
   `ATARAH_DIRECT_URL=... pnpm --filter @atarah/backend db:migrate:deploy` and `db:provision`, `node scripts/check-rls.mjs`.
2. `bash scripts/deploy-ecs.sh atarah-production <image>`. It registers a new task definition revision per service, waits
   for stability; the deployment circuit breaker rolls back on its own if the new tasks never pass health checks.
3. `bash scripts/smoke-test.sh https://api.atarah.app production`.
4. Watch the dashboard and Sentry for 30 minutes (error rate, p95 latency, queue depth, payment success).

Order is always: **migrate (expand only) then deploy code**. Never deploy code that needs a migration that has not run.

## 3. Rollback

Application: `bash scripts/rollback-ecs.sh atarah-production` returns API and worker to the previous task definition
revision (add a second argument to go further back). Safe because migrations are expand-only (section 4): the previous
code still works on the new schema.

Mobile: a store release cannot be recalled. Mitigate with a feature flag (section 7), then ship a fixed build; staged
rollout (start at 5 to 10 percent) in Play Console limits the damage and can be halted.

Feature: switch the flag off in the admin console (Settings, Feature flags). No deploy is needed.

## 4. Migration policy and migration failure

Policy (DEC-275): every migration is **expand-only** (add tables, nullable or defaulted columns, indexes, constraints that
old code tolerates). Anything that would break the previous version (drop, rename, type change, new NOT NULL on an existing
column) goes into its own directory named `..._contract_...` in a **later release**, after the code stopped using the old
shape. `scripts/check-migration-policy.mjs --base origin/main` enforces it in the release workflow. Hand-written migrations
only (see the memory note on the local stack); new migrations are reviewed in the pull request.

If a migration fails mid-deploy:

1. Stop. Do **not** deploy the new code. The running version is still serving (it was compatible with the old schema).
2. Read the Prisma error. `prisma migrate deploy` runs each migration in a transaction on PostgreSQL, so a failed SQL file
   normally leaves no partial change; confirm with `select * from _prisma_migrations order by started_at desc limit 3`
   (`finished_at` null and `rolled_back_at` null means the run was interrupted).
3. Fix forward with a new migration if the failure was a data problem. If the migration is marked failed, resolve it:
   `prisma migrate resolve --rolled-back <name>` after confirming the database is unchanged, then re-run.
4. Only if data was damaged: restore with point-in-time recovery to just before the migration start (the production job
   prints that timestamp in its step summary), into a **new** project first, compare, then decide with the owner (section 9).

## 5. Payment provider outage (M-Pesa Daraja or card)

Signals: `ProviderCircuitOpen`, `PaymentQueueStuck`, payment success rate below 80 percent, pending payments older than 15
minutes (`infrastructure/observability/business-alerts.sql`).

1. Confirm on the provider status page and with a sandbox-style test; check the API log for the provider error class.
2. The circuit breaker already fails fast so requests do not pile up. Members see the "payments are unavailable" state.
3. If the outage is long: turn **off** `payments-mpesa` (or `card-payments`) in the admin console (Settings, Feature flags) so no new prompts start.
   Memberships and bookings already paid are unaffected. Do **not** mark payments as paid by hand.
4. After recovery: the reconciliation job and `finance.reconcile` in the console resolve payments that succeeded at the
   provider but missed their callback. Check `payments` stuck in `INITIATED` or `PENDING` older than 15 minutes against
   Daraja transaction status. Re-enable the flag and watch the success rate.
5. Tell members through the status banner or a broadcast (admin console, Announcements). Refunds follow `docs/DOMAIN.md`.

## 6. SMS outage (sign-in and verification codes)

Members with phone sign-in or two-step codes cannot receive codes. Email sign-in and password sign-in are unaffected.

1. Check the SMS provider status and the Supabase Auth logs (Send SMS hook errors).
2. The provider is Africa's Talking (`ATARAH_SMS_PROVIDER=africastalking`, DEC-279/DEC-260). Check its status page and
   dashboard (balance, sender id approval, delivery reports) and whether the `sms` circuit breaker is open (`/metrics`,
   logs "Circuit open: sms"); it closes by itself after the reset period once sends succeed. Failing over to a second
   provider means writing a second adapter behind `SmsProvider` (NOT BUILT; none is configured).
3. If there is no fallback: switch members to email. Keep `two-step-verification` on unless it locks members out; if it does,
   turn it off temporarily and record the decision and time (it lowers security: announce and re-enable promptly).
4. Never paste codes in chat or tickets; never disable the hook secret check to "make it work".

## 7. AI outage or runaway cost

AI is optional and always degrades to the plain screens. Signals: AI circuit breaker open, error spikes on `/api/v1/ai/*`,
unexpected cost.

1. Turn off the master flag `ai-assist` in the admin console (Settings, Feature flags; it disables every AI feature at once). Individual features:
   `ai-bio`, `ai-project-description`, `ai-opportunity-summary`, `ai-learning-recommendations`.
2. Check provider status and the AI rate limits and monthly caps in Settings (`ai.rate_limit.*`, `ai.monthly_cap.*`). Lower them instead of
   leaving the flag on during a cost problem.
3. Rotate `ATARAH_AI_API_KEY` if misuse is suspected.

## 8. Redis outage and queue backlog

Redis holds queues, rate limits and cache. If Redis is down `/health/ready` fails and the API restarts into readiness
failure: the load balancer stops sending traffic, so treat it as a full incident.

1. ElastiCache: check the console and the `redis-memory` alarm. A full instance refuses writes (`noeviction`); scale the node
   type up (Terraform variable, maintenance window) or clear obsolete jobs.
2. Queue backlog (`QueueBacklog`): look at `atarah_queue_jobs` by queue, the worker log and the failed jobs
   (admin console, Settings, failed background jobs). Scale the worker (`desired_count`) before restarting it. Failed jobs retry with exponential
   backoff; replay from the console once the cause is fixed.

## 9. Backups and restore

Production: **Supabase point-in-time recovery** (the plan and the PITR add-on are the owner's decision; PITR is not created
by the Terraform module, enable it in the dashboard; 7 days recommended, `docs/PRIVACY.md` section 2). Redis snapshots are
a convenience (1 day staging, 7 days production); Redis can be rebuilt (queues are retried from the database state).
Storage objects (uploads) live in Supabase Storage: enable bucket replication or a scheduled copy; **no automated copy is
built** (GAP, in the readiness report).

Local logical backup and restore (scripts exist in the repository, `scripts/db-backup.sh`, `scripts/db-restore.sh`):

```
bash scripts/db-backup.sh backups                       # compressed pg_dump of schemas public and auth
bash scripts/db-restore.sh backups/<file>.dump atarah_restore   # into a NEW scratch database, never over the source
bash scripts/db-backup-test.sh                          # dump, restore into a scratch DB, compare row counts of every table
```

**Restore test result (2026-12-03, local Supabase stack, `bash scripts/db-backup-test.sh`):** the dump of database `postgres`
(2,262,552 bytes) restored into the scratch database `atarah_restore_test`; 137 public tables plus `auth.users` were
compared and the row counts were identical (676 rows in total); the scratch database was dropped afterwards. The first two
attempts failed and were fixed in `scripts/db-restore.sh`: (1) newer `pg_dump` writes `CREATE SCHEMA public`, now skipped
through a restore list; (2) the restore needs the `btree_gist` extension (used by the mentorship no-overlap constraint),
now created before restoring. Not covered by this test: Storage objects, the `storage` and `realtime` schemas, roles and
grants (they are recreated by migrations and `db:provision`), restore time at production data volume, and the hosted
PITR flow.

Hosted restore rehearsal `[cloud]` (to be done on staging before launch, then each quarter):

1. In the Supabase dashboard choose Database, Backups, Point in time and restore to a timestamp **into a new project**
   (never over production).
2. Point a throwaway backend at the new project (`ATARAH_DIRECT_URL`) and run `node scripts/check-rls.mjs`,
   `node scripts/check-auth-config.mjs` and the smoke test.
3. Compare key counts (`users`, `payments`, `memberships`, `audit_logs`) with production at the same instant.
4. Record the time it took and the data loss window in `docs/PRODUCTION_READINESS.md`. Targets to confirm with the owner:
   RPO 5 minutes (PITR), RTO 4 hours.

## 10. Incident response

Severity: **SEV1** data exposure, payments wrong, full outage, security breach. **SEV2** major feature down or degraded
for many members. **SEV3** minor, workaround exists.

1. **Detect and declare.** Whoever sees it opens an incident note (time, symptoms, who) and pages the on-call (section 12).
2. **Stabilise first.** Roll back (section 3) or switch the feature flag off; do not debug in production while members fail.
3. **Communicate.** SEV1/SEV2: tell the owner immediately; update the status banner; for personal-data exposure start
   `docs/BREACH_RESPONSE.md` at once (the 72-hour ODPC clock starts when the owner is aware).
4. **Investigate** with request ids from Sentry and the API logs (logs are redacted; they hold no tokens, codes or phone
   numbers). Preserve evidence: do not delete logs or rows.
5. **Resolve and verify** with the smoke test and the dashboard; keep the incident open for 24 hours of normal signals.
6. **Review within 5 working days:** timeline, cause, what detected it, what to change; add the follow-ups to
   `docs/PROGRESS.md` risks and `docs/DECISIONS.md` when they change policy.

Common first checks: Cloudflare and AWS status, `/health/ready`, Sentry new issues for the latest release, queue depth,
database connections and CPU (Supabase dashboard), recent deploy time, recent feature-flag changes (audit log).

## 11. Alert thresholds (starting values, tune after the staging load test)

| Signal                 | Threshold                                                                                               | Where                            | Severity      |
| ---------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------- | ------------- |
| Public `/health/ready` | failing 3 minutes                                                                                       | Route 53 check, CloudWatch alarm | page          |
| API 5xx                | more than 20 per 5 minutes (CloudWatch); above 2 percent for 5 minutes (Prometheus)                     | both                             | page          |
| API p95 latency        | above 1 s for 15 minutes (CloudWatch); above 500 ms for 10 minutes ticket, above 2 s for 5 minutes page | both                             | ticket / page |
| Unhealthy API tasks    | one or more for 3 minutes                                                                               | CloudWatch                       | page          |
| CPU, memory            | above 80 and 85 percent for 15 minutes                                                                  | CloudWatch                       | ticket        |
| Redis memory           | above 80 percent                                                                                        | CloudWatch                       | ticket        |
| Queue backlog          | more than 500 waiting for 10 minutes; failed jobs above 25                                              | Prometheus                       | ticket        |
| Payment queue stuck    | more than 20 waiting for 10 minutes                                                                     | Prometheus                       | page          |
| Provider circuit open  | 5 minutes                                                                                               | Prometheus                       | page          |
| Payment success rate   | below 80 percent over an hour (10 or more finished)                                                     | SQL alert                        | page          |
| Pending payments       | more than 5 older than 15 minutes                                                                       | SQL alert                        | ticket        |
| Onboarding conversion  | below half of last week                                                                                 | SQL alert                        | ticket        |

Log retention: application logs 30 days (`log_retention_days`, `docs/PRIVACY.md`); audit log is append-only in the database
(no automatic deletion, owner to set the retention). Sentry: set the project's data retention to 30 days and keep
`sendDefaultPii` off (already off in the apps).

Read-only monitoring role (for the SQL alerts): create once on the production database,
`CREATE ROLE atarah_monitor LOGIN PASSWORD '<from the secret store>'; GRANT SELECT ON public.payments, public.analytics_events TO atarah_monitor;`
and use it only in Grafana. It must never receive other tables (RLS is on, and the role is not exempt).

## 12. On-call and contacts (placeholders; the owner fills these in)

| Role                                   | Name        | Phone       | Email                            | Hours       |
| -------------------------------------- | ----------- | ----------- | -------------------------------- | ----------- |
| Primary on-call                        | PLACEHOLDER | PLACEHOLDER | oncall-primary@example.invalid   | PLACEHOLDER |
| Secondary on-call                      | PLACEHOLDER | PLACEHOLDER | oncall-secondary@example.invalid | PLACEHOLDER |
| Product owner                          | PLACEHOLDER | PLACEHOLDER | PLACEHOLDER                      |             |
| Data protection contact (ODPC matters) | PLACEHOLDER | PLACEHOLDER | PLACEHOLDER                      |             |
| Supabase support / account             | PLACEHOLDER |             |                                  |             |
| Safaricom Daraja support               | PLACEHOLDER |             |                                  |             |
| SMS provider support                   | PLACEHOLDER |             |                                  |             |
| Cloudflare / AWS support plan          | PLACEHOLDER |             |                                  |             |

The alert emails (`alert_emails` Terraform variable) must be real before launch: a placeholder address means nobody is paged.
