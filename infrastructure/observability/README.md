# Observability as code (P3-M8)

ARCHITECTED ONLY: no monitoring backend, Sentry organisation or Grafana instance exists yet.

| Signal                                                             | Source                                                                                        | Defined in                                                          |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| API latency, errors, load                                          | `AWS/ApplicationELB` metrics                                                                  | `terraform/modules/observability` (CloudWatch dashboard and alarms) |
| API latency histograms, queue depth, failed jobs, circuit breakers | `GET /metrics` (Prometheus text, bearer `ATARAH_METRICS_TOKEN`, blocked at the edge)          | `alerts.rules.yml`, `dashboard.grafana.json`                        |
| Payment success rate, pending payments, sign-up funnel             | Read-only SQL on `payments` and `analytics_events`                                            | `business-alerts.sql`, last two panels of `dashboard.grafana.json`  |
| Uptime of the public API                                           | Route 53 health check on `https://<api host>/health/ready`, 30 s                              | `terraform/modules/observability`                                   |
| Errors and crashes                                                 | Sentry (mobile, backend); release tracking by `sentry-cli` in `.github/workflows/release.yml` | release workflow                                                    |
| Logs                                                               | CloudWatch log groups per service, 30 day retention                                           | `terraform/modules/compute`                                         |

To scrape `/metrics` from outside the VPC, run Grafana Alloy (or Prometheus) inside the private subnets with the token from
the secret store; do not open the endpoint to the internet.

Checks run locally: `promtool check rules alerts.rules.yml` (8 rules, SUCCESS); the dashboard JSON parses; the four SQL
queries execute against the local database (counts are zero or NULL in development, which only proves they are valid).
Panel layout in Grafana and the alert delivery path were NOT verified.
