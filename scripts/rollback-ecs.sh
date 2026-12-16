#!/usr/bin/env bash
# Rolls the API and worker back to the previous task definition revision (P3-M8). ARCHITECTED ONLY: never run.
#   bash scripts/rollback-ecs.sh <cluster-name> [revision-offset=1]
# Schema stays as it is: that is why every migration must be expand-only (scripts/check-migration-policy.mjs).
set -euo pipefail
cluster="${1:?cluster name}"
back="${2:-1}"
for svc in api worker; do
  family="${cluster}-${svc}"
  cur="$(aws ecs describe-services --cluster "$cluster" --services "$svc" --query 'services[0].taskDefinition' --output text)"
  rev="${cur##*:}"
  target=$((rev - back))
  [ "$target" -ge 1 ] || { echo "no earlier revision for $family" >&2; exit 1; }
  echo "$svc: $family:$rev -> $family:$target"
  aws ecs update-service --cluster "$cluster" --service "$svc" --task-definition "$family:$target" >/dev/null
done
for svc in api worker; do aws ecs wait services-stable --cluster "$cluster" --services "$svc"; done
echo "rolled back $cluster"
