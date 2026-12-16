-- Business signals that the API does not export as Prometheus metrics (P3-M8). Run on a schedule by Grafana alerting
-- (PostgreSQL data source) against a READ-ONLY role on the production database (created once; docs/RUNBOOK.md,
-- "Read-only monitoring role"). Each query returns one numeric column so it can feed an alert rule.

-- payment_success_rate_1h: share of payments finished in the last hour that succeeded. Alert below 0.80 (NULL when
-- fewer than 10 finished payments: too small a sample to mean anything).
SELECT CASE WHEN count(*) FILTER (WHERE status IN ('SUCCEEDED','FAILED','CANCELLED')) >= 10
            THEN count(*) FILTER (WHERE status = 'SUCCEEDED')::float
               / count(*) FILTER (WHERE status IN ('SUCCEEDED','FAILED','CANCELLED'))
            ELSE NULL END AS payment_success_rate_1h
FROM payments
WHERE "createdAt" > now() - interval '1 hour';

-- payments_pending_over_15min: M-Pesa prompts that never got a callback. Alert above 5.
SELECT count(*) AS payments_pending_over_15min
FROM payments
WHERE status IN ('INITIATED','PENDING')
  AND "createdAt" < now() - interval '15 minutes'
  AND "createdAt" > now() - interval '1 day';

-- signup_funnel_24h: registration -> onboarding_completed -> profile_completed (pseudonymous counts, no personal data).
SELECT name, count(DISTINCT "actorHash") AS actors
FROM analytics_events
WHERE name IN ('registration','onboarding_completed','profile_completed')
  AND "occurredAt" > now() - interval '24 hours'
GROUP BY name;

-- onboarding_conversion_this_week: onboarding_completed / registration. Alert when it falls below half of last week's.
WITH w AS (
  SELECT date_trunc('week', "occurredAt") AS wk, name, count(DISTINCT "actorHash") AS a
  FROM analytics_events
  WHERE name IN ('registration','onboarding_completed') AND "occurredAt" > now() - interval '14 days'
  GROUP BY 1, 2
)
SELECT max(a) FILTER (WHERE name = 'onboarding_completed')::float
       / NULLIF(max(a) FILTER (WHERE name = 'registration'), 0) AS onboarding_conversion
FROM w
WHERE wk = date_trunc('week', now());
