# Managed Redis for BullMQ queues, rate limits and cache. Two modes (DEC-270):
#   elasticache  Amazon ElastiCache in the private subnets (lowest latency to the API in af-south-1).
#   external     Upstash or another managed Redis; this module creates nothing and the owner stores the URL in the
#                ATARAH_REDIS_URL secret.
# BullMQ needs maxmemory-policy=noeviction, which the parameter group sets.
variable "name" { type = string }
variable "mode" {
  type    = string
  default = "elasticache"
  validation {
    condition     = contains(["elasticache", "external"], var.mode)
    error_message = "mode must be elasticache or external."
  }
}
variable "vpc_id" { type = string }
variable "subnet_ids" { type = list(string) }
variable "allowed_security_group_ids" { type = list(string) }
variable "node_type" {
  type    = string
  default = "cache.t4g.small"
}
variable "replicas" {
  type        = number
  default     = 0
  description = "Read replicas; 1 or more enables automatic failover (production)."
}
variable "snapshot_retention_days" {
  type    = number
  default = 1
}

locals {
  managed = var.mode == "elasticache"
}

resource "aws_elasticache_subnet_group" "this" {
  count      = local.managed ? 1 : 0
  name       = var.name
  subnet_ids = var.subnet_ids
}

resource "aws_security_group" "redis" {
  count       = local.managed ? 1 : 0
  name        = "${var.name}-redis"
  description = "Redis from the API and worker only"
  vpc_id      = var.vpc_id
  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = var.allowed_security_group_ids
  }
}

resource "aws_elasticache_parameter_group" "this" {
  count  = local.managed ? 1 : 0
  name   = var.name
  family = "redis7"
  parameter {
    name  = "maxmemory-policy"
    value = "noeviction"
  }
}

resource "random_password" "auth" {
  count   = local.managed ? 1 : 0
  length  = 48
  special = false
}

resource "aws_elasticache_replication_group" "this" {
  count                      = local.managed ? 1 : 0
  replication_group_id       = var.name
  description                = "Atarah queues, rate limits and cache"
  engine                     = "redis"
  engine_version             = "7.1"
  node_type                  = var.node_type
  num_cache_clusters         = 1 + var.replicas
  automatic_failover_enabled = var.replicas > 0
  multi_az_enabled           = var.replicas > 0
  parameter_group_name       = aws_elasticache_parameter_group.this[0].name
  subnet_group_name          = aws_elasticache_subnet_group.this[0].name
  security_group_ids         = [aws_security_group.redis[0].id]
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  auth_token                 = random_password.auth[0].result
  snapshot_retention_limit   = var.snapshot_retention_days
  apply_immediately          = false
}

output "mode" { value = var.mode }
output "redis_url" {
  # Sensitive: stored by the stack module as the ATARAH_REDIS_URL secret VALUE (the only secret value Terraform writes).
  value     = local.managed ? "rediss://:${random_password.auth[0].result}@${aws_elasticache_replication_group.this[0].primary_endpoint_address}:6379" : null
  sensitive = true
}
output "replication_group_id" { value = local.managed ? aws_elasticache_replication_group.this[0].id : null }
