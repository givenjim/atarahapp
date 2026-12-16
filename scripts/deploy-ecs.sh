#!/usr/bin/env bash
# Deploys one image to the API and worker services of an ECS cluster (P3-M8). ARCHITECTED ONLY: never run.
#   bash scripts/deploy-ecs.sh <cluster-name> <image>        e.g. atarah-staging  <registry>/atarah-staging-backend:1.2.3-abc1234
# Registers a new task definition revision per service with the new image, updates the service and waits until it is
# stable. The service's deployment circuit breaker rolls back by itself if the new tasks never become healthy; this script
# then exits non-zero. Rollback by hand: scripts/rollback-ecs.sh (docs/RUNBOOK.md, Rollback).
set -euo pipefail
cluster="${1:?cluster name}"
image="${2:?image}"
for svc in api worker; do
  family="${cluster}-${svc}"
  current="$(aws ecs describe-task-definition --task-definition "$family" --query taskDefinition --output json)"
  next="$(jq --arg img "$image" 'del(.taskDefinitionArn,.revision,.status,.requiresAttributes,.compatibilities,.registeredAt,.registeredBy)
      | .containerDefinitions[0].image = $img' <<<"$current")"
  arn="$(aws ecs register-task-definition --cli-input-json "$next" --query taskDefinition.taskDefinitionArn --output text)"
  echo "$svc: registered $arn"
  aws ecs update-service --cluster "$cluster" --service "$svc" --task-definition "$arn" >/dev/null
done
for svc in api worker; do
  aws ecs wait services-stable --cluster "$cluster" --services "$svc" || {
    echo "::error::$svc did not become stable; the circuit breaker rolls back. See docs/RUNBOOK.md, Rollback." >&2; exit 1; }
done
echo "deployed $image to $cluster"
