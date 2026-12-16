# Atarah production environment. ARCHITECTED ONLY: never applied. See infrastructure/terraform/README.md.
terraform {
  required_version = ">= 1.9"
  required_providers {
    aws        = { source = "hashicorp/aws", version = "~> 5.80" }
    cloudflare = { source = "cloudflare/cloudflare", version = "~> 4.50" }
    supabase   = { source = "supabase/supabase", version = "~> 1.5" }
    random     = { source = "hashicorp/random", version = "~> 3.6" }
  }
  # State lives in a private, versioned, encrypted S3 bucket created once by hand (README, "Bootstrap").
  # Bucket, key and lock table are passed at init time: terraform init -backend-config=backend.hcl
  backend "s3" {}
}

variable "region" {
  type    = string
  default = "af-south-1" # Cape Town: nearest AWS region to Kenya (DEC-270)
}
variable "cloudflare_zone_id" { type = string }
variable "api_hostname" { type = string }
variable "web_origin" { type = string }
variable "admin_origin" { type = string }
variable "certificate_arn" { type = string }
variable "image" { type = string }
variable "supabase_public_url" { type = string }
variable "alert_emails" { type = list(string) }
variable "redis_mode" {
  type    = string
  default = "elasticache"
}
variable "supabase_enabled" {
  type    = bool
  default = false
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
variable "smtp" {
  type = object({
    host        = string
    port        = number
    user        = string
    pass        = string
    admin_email = string
    sender_name = string
  })
  default   = { host = "", port = 587, user = "", pass = "", admin_email = "", sender_name = "Atarah" }
  sensitive = true
}
variable "sms_hook_secret" {
  type      = string
  default   = ""
  sensitive = true
}

provider "aws" {
  region = var.region
  default_tags {
    tags = { Project = "atarah", Environment = "production", ManagedBy = "terraform" }
  }
}

# Route 53 health-check metrics exist only in us-east-1.
provider "aws" {
  alias  = "us_east_1"
  region = "us-east-1"
}

# Token comes from the CLOUDFLARE_API_TOKEN environment variable (CI secret store), never from a file.
provider "cloudflare" {}

# Token comes from the SUPABASE_ACCESS_TOKEN environment variable. Unused while supabase_enabled = false.
provider "supabase" {}

module "stack" {
  source = "../../modules/stack"
  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }

  environment    = "production"
  region         = var.region
  vpc_cidr       = "10.10.0.0/16"
  one_nat_per_az = true

  cloudflare_zone_id = var.cloudflare_zone_id
  api_hostname       = var.api_hostname
  web_origin         = var.web_origin
  admin_origin       = var.admin_origin
  certificate_arn    = var.certificate_arn
  image              = var.image

  api    = { cpu = 1024, memory = 2048, min = 2, max = 8, cpu_target = 60 }
  worker = { cpu = 512, memory = 1024, count = 2 }

  log_retention_days = 30

  redis_mode      = var.redis_mode
  redis_node_type = "cache.t4g.small"
  redis_replicas  = 1

  supabase_enabled           = var.supabase_enabled
  supabase_organization_id   = var.supabase_organization_id
  supabase_region            = var.supabase_region
  supabase_database_password = var.supabase_database_password
  supabase_public_url        = var.supabase_public_url
  smtp                       = var.smtp
  sms_hook_secret            = var.sms_hook_secret

  alert_emails = var.alert_emails
}

output "ecr_repository_url" { value = module.stack.ecr_repository_url }
output "cluster_name" { value = module.stack.cluster_name }
output "alb_dns_name" { value = module.stack.alb_dns_name }
output "secret_arns" { value = module.stack.secret_arns }
output "dashboard_name" { value = module.stack.dashboard_name }
