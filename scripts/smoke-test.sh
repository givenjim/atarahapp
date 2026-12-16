#!/usr/bin/env bash
# Post-deploy smoke test against a public base URL (P3-M8). Read-only requests only; never creates data.
#   bash scripts/smoke-test.sh https://api.staging.atarah.app [production]
set -euo pipefail
base="${1:?base url, e.g. https://api.staging.atarah.app}"
base="${base%/}"
fail=0
check() { # name path expected-status
  local code; code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$base$2" || echo 000)"
  if [[ "|$3|" == *"|$code|"* ]]; then echo "ok    $1 ($2 -> $code)"; else echo "FAIL  $1 ($2 -> $code, wanted $3)"; fail=1; fi
}
check "liveness" /health/live 200
check "readiness (database, Redis)" /health/ready 200
# Swagger is served in non-production environments only (configure-app.ts): expect 404 on production, 200 elsewhere.
if [ "${2:-}" = production ]; then check "Swagger is off in production" /api/docs/openapi.json 404; fi
check "metrics are not public (401 from the app, 403 from the edge rule)" /metrics "401|403"
check "public web read API" "/api/v1/public-web/pro" 200
check "auth required" /api/v1/me 401
check "unknown route" /api/v1/does-not-exist 404
# Security headers on the API origin
hdr="$(curl -sI --max-time 15 "$base/health/live" | tr -d '\r')"
for h in strict-transport-security x-content-type-options; do
  echo "$hdr" | grep -qi "^$h:" && echo "ok    header $h" || { echo "FAIL  header $h missing"; fail=1; }
done
exit $fail
