# One complete environment (staging or production): network, secrets containers, Redis, container hosting, edge
# (Cloudflare), observability and the Supabase project. Staging mirrors production: the same module with smaller sizes.
# ARCHITECTED ONLY: written and syntax-checked, never applied (DEC-270). Providers are configured by the caller.
terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      version               = "~> 5.80"
      configuration_aliases = [aws.us_east_1]
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.50"
    }
    supabase = {
      source  = "supabase/supabase"
      version = "~> 1.5"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

variable "environment" {
  type = string
  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "environment must be staging or production."
  }
}
variable "region" { type = string }
variable "vpc_cidr" { type = string }
variable "one_nat_per_az" {
  type    = bool
  default = false
}

# ---- DNS, TLS, hostnames
variable "cloudflare_zone_id" { type = string }
variable "api_hostname" { type = string }
variable "web_origin" {
  type        = string
  description = "Public web origin (https://atarah.app or the staging equivalent); used for CORS and app links."
}
variable "admin_origin" { type = string }
variable "certificate_arn" { type = string }

# ---- image and sizing
variable "image" { type = string }
variable "api" {
  type = object({ cpu = number, memory = number, min = number, max = number, cpu_target = number })
}
variable "worker" {
  type = object({ cpu = number, memory = number, count = number })
}
variable "log_retention_days" {
  type    = number
  default = 30
}

# ---- Redis (DEC-270): elasticache or external (Upstash and similar)
variable "redis_mode" {
  type    = string
  default = "elasticache"
}
variable "redis_node_type" {
  type    = string
  default = "cache.t4g.small"
}
variable "redis_replicas" {
  type    = number
  default = 0
}

# ---- Supabase (owner decisions 18 and 19)
variable "supabase_enabled" {
  type        = bool
  default     = false
  description = "Create the Supabase project from this stack. Leave false when the owner creates the project in the dashboard."
}
variable "supabase_organization_id" {
  type    = string
  default = ""
}
variable "supabase_region" {
  type    = string
  default = ""
}
variable "supabase_database_password" {
  type      = string
  default   = ""
  sensitive = true
}
variable "supabase_public_url" {
  type        = string
  description = "https://<project-ref>.supabase.co (known once the project exists)."
}
variable "smtp" {
  type = object({
    host        = string
    port        = number
    user        = string
    pass        = string
    admin_email = string
    sender_name = string
  })
  default = {
    host = "", port = 587, user = "", pass = "", admin_email = "", sender_name = "Atarah"
  }
  sensitive = true
}
variable "sms_hook_secret" {
  type      = string
  default   = ""
  sensitive = true
}

variable "alert_emails" { type = list(string) }

locals {
  name = "atarah-${var.environment}"
  # Every ATARAH_* variable whose value is a secret. Containers are created; values are put by the owner.
  secret_names = toset([
    "ATARAH_DATABASE_URL",
    "ATARAH_DIRECT_URL",
    "ATARAH_SUPABASE_SECRET_KEY",
    "ATARAH_SUPABASE_PUBLISHABLE_KEY",
    "ATARAH_SEND_SMS_HOOK_SECRET",
    "ATARAH_METRICS_TOKEN",
    "ATARAH_SENTRY_DSN",
    "ATARAH_PAYMENTS_ENCRYPTION_KEY",
    "ATARAH_MPESA_CONSUMER_KEY",
    "ATARAH_MPESA_CONSUMER_SECRET",
    "ATARAH_MPESA_SHORTCODE",
    "ATARAH_MPESA_PASSKEY",
    "ATARAH_MPESA_CALLBACK_TOKEN",
    "ATARAH_AI_API_KEY",
    "ATARAH_FCM_SERVICE_ACCOUNT_JSON",
    "ATARAH_REDIS_URL",
  ])
  environment_vars = {
    ATARAH_ENV                 = var.environment
    ATARAH_PORT                = "3000"
    ATARAH_TRUST_PROXY         = "2" # Cloudflare, then the load balancer
    ATARAH_PUBLIC_URL          = "https://${var.api_hostname}"
    ATARAH_CORS_ORIGINS        = "${var.web_origin},${var.admin_origin}"
    ATARAH_APP_LINK_BASE_URL   = var.web_origin
    ATARAH_SUPABASE_URL        = var.supabase_public_url
    ATARAH_MPESA_ENV           = var.environment == "production" ? "production" : "sandbox"
    ATARAH_SEED_REFERENCE_ONLY = "1"
  }
}

data "cloudflare_ip_ranges" "cf" {}

module "network" {
  source         = "../network"
  name           = local.name
  cidr           = var.vpc_cidr
  one_nat_per_az = var.one_nat_per_az
}

module "secrets" {
  source               = "../secrets"
  name_prefix          = "atarah/${var.environment}"
  secret_names         = local.secret_names
  recovery_window_days = var.environment == "production" ? 30 : 7
}

module "compute" {
  source             = "../compute"
  name               = local.name
  region             = var.region
  vpc_id             = module.network.vpc_id
  public_subnet_ids  = module.network.public_subnet_ids
  private_subnet_ids = module.network.private_subnet_ids
  certificate_arn    = var.certificate_arn
  image              = var.image
  cloudflare_ipv4    = data.cloudflare_ip_ranges.cf.ipv4_cidr_blocks
  cloudflare_ipv6    = data.cloudflare_ip_ranges.cf.ipv6_cidr_blocks
  environment_vars   = local.environment_vars
  secret_arns        = module.secrets.arns
  api                = var.api
  worker             = var.worker
  log_retention_days = var.log_retention_days
}

module "redis" {
  source                     = "../redis"
  name                       = local.name
  mode                       = var.redis_mode
  vpc_id                     = module.network.vpc_id
  subnet_ids                 = module.network.private_subnet_ids
  allowed_security_group_ids = [module.compute.service_security_group_id]
  node_type                  = var.redis_node_type
  replicas                   = var.redis_replicas
  snapshot_retention_days    = var.environment == "production" ? 7 : 1
}

# With ElastiCache the generated URL is the only secret value Terraform writes (it exists only in the encrypted state).
resource "aws_secretsmanager_secret_version" "redis_url" {
  count         = var.redis_mode == "elasticache" ? 1 : 0
  secret_id     = module.secrets.arns["ATARAH_REDIS_URL"]
  secret_string = module.redis.redis_url
}

module "edge" {
  source          = "../edge"
  zone_id         = var.cloudflare_zone_id
  hostname        = var.api_hostname
  origin_dns_name = module.compute.alb_dns_name
}

module "observability" {
  source                     = "../observability"
  providers                  = { aws = aws, aws.us_east_1 = aws.us_east_1 }
  name                       = local.name
  region                     = var.region
  hostname                   = var.api_hostname
  alert_emails               = var.alert_emails
  cluster_name               = module.compute.cluster_name
  alb_arn_suffix             = module.compute.alb_arn_suffix
  target_group_arn_suffix    = module.compute.target_group_arn_suffix
  redis_replication_group_id = module.redis.replication_group_id
}

module "supabase" {
  count                    = var.supabase_enabled ? 1 : 0
  source                   = "../supabase"
  organization_id          = var.supabase_organization_id
  name                     = local.name
  region                   = var.supabase_region
  database_password        = var.supabase_database_password
  site_url                 = var.web_origin
  additional_redirect_urls = [var.web_origin, var.admin_origin]
  smtp                     = var.smtp
  sms_hook_uri             = "https://${var.api_hostname}/api/v1/auth/hooks/send-sms"
  sms_hook_secret          = var.sms_hook_secret
}

output "ecr_repository_url" { value = module.compute.ecr_repository_url }
output "cluster_name" { value = module.compute.cluster_name }
output "alb_dns_name" { value = module.compute.alb_dns_name }
output "secret_arns" { value = module.secrets.arns }
output "dashboard_name" { value = module.observability.dashboard_name }
