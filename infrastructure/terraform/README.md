# Atarah infrastructure as code (P3-M8)

**Status: ARCHITECTED ONLY. Nothing here has been applied, planned against a real account, or costed.** There is no AWS
account, Cloudflare zone or hosted Supabase project behind it. Validation performed: see "What was validated" below.

## Decisions (DEC-270, owner defaults; change them by editing variables, nothing is hard-coded)

- **Database, Auth, Storage, Realtime: Supabase** (locked stack, Master Prompt 5.7). Project creation is optional in
  Terraform (`supabase_enabled`); the owner may create projects in the dashboard instead.
- **Container host: AWS ECS Fargate in af-south-1 (Cape Town)**, the AWS region nearest to Kenya. The API and the BullMQ
  worker run the same image as two services behind an Application Load Balancer.
- **Redis:** `redis_mode = "elasticache"` (default) or `"external"` (Upstash or similar; the owner stores the URL in the
  `ATARAH_REDIS_URL` secret). BullMQ needs `maxmemory-policy noeviction`.
- **Edge: Cloudflare** for DNS, TLS (Full strict, 1.2+), HSTS, WAF managed rules, custom rules and rate limits. The load
  balancer accepts only Cloudflare's published address ranges.
- **Secrets: AWS Secrets Manager.** Terraform creates the containers only; values are set by hand (`docs/RUNBOOK.md` section 1).
- **Staging mirrors production** (same `modules/stack`), smaller sizes: see `envs/*/main.tf`.
- **Web and admin (Next.js)** are NOT in this Terraform: hosting is undecided (Vercel or containers); record it as an owner
  decision. The API CORS origins are variables already.

## Layout

```
modules/network        VPC, public and private subnets, NAT
modules/secrets        Secrets Manager containers for every secret ATARAH_* variable
modules/redis          ElastiCache (or nothing, for an external Redis)
modules/compute        ECR, ECS cluster, API and worker services, ALB, autoscaling, log groups (30 day retention)
modules/edge           Cloudflare DNS, TLS, WAF, rate limits
modules/observability  CloudWatch dashboard and alarms, Route 53 uptime check, alert topics
modules/supabase       Supabase project and Auth settings (SMTP, Send SMS hook), optional
modules/stack          composes everything for one environment
envs/staging           af-south-1, 1 task API, 1 worker, single NAT
envs/production        af-south-1, 2 to 8 API tasks, 2 workers, NAT per AZ, Redis replica
```

Application-level dashboards and alerts (queue depth, payment success, sign-up funnel) are in `../observability/`.

## Bootstrap (owner, once) `[cloud]`

1. Create a private, versioned, encrypted S3 bucket and a DynamoDB lock table for state (by hand; Terraform cannot create its own backend).
2. Create an ACM certificate for the API hostname in af-south-1 (DNS-validated through Cloudflare).
3. Create a Cloudflare API token limited to the zone (DNS edit, zone settings, WAF, rate limiting). Export it as `CLOUDFLARE_API_TOKEN`; never put it in a file.
4. In each env directory: `cp backend.hcl.example backend.hcl`, `cp terraform.tfvars.example terraform.tfvars`, fill in, then
   `terraform init -backend-config=backend.hcl`, `terraform plan`, review, `terraform apply` (owner approval; staging first).
5. Push the first image to the ECR repository output (`ecr_repository_url`) before the services can start; set the secrets (RUNBOOK section 1).
6. Create the GitHub OIDC role for the release workflow with permission to push to ECR, register task definitions and update the two services.

## What was validated (2026-12-03, local, no cloud calls)

See the table in `docs/PRODUCTION_READINESS.md` ("Validation evidence") for the exact commands and results. `terraform plan` was
**NOT RUN** (needs credentials). Provider arguments for the Supabase and Cloudflare providers and their schema versions were
checked only by `terraform validate`; the Cloudflare managed ruleset ids and the Supabase PITR setting must be confirmed against
the provider documentation at apply time.

## Not covered (GAPs)

- Storage object backup or replication (Supabase Storage buckets) and a tested hosted PITR restore.
- WAF tuning (rules start in `block` mode; run them in log mode on staging first and adjust).
- Cost estimate and budgets alarms; AWS Budgets and Cloudflare plan level are owner decisions.
- Per-environment IAM roles for the pipeline (written as a requirement in `.github/workflows/release.yml`, not as Terraform).
