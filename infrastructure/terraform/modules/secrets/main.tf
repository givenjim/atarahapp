# Secret CONTAINERS only. Values are never Terraform variables, code or in this repository: the owner (or the
# provisioning runbook) sets each value once with `aws secretsmanager put-secret-value`. Task definitions read them at
# start-up through their ARNs. See docs/RUNBOOK.md, "First-time secrets".
variable "name_prefix" { type = string } # e.g. atarah/staging
variable "secret_names" {
  type        = set(string)
  description = "Environment variable names (ATARAH_*) whose values live in the secrets manager."
}
variable "recovery_window_days" {
  type    = number
  default = 7
}

resource "aws_secretsmanager_secret" "this" {
  for_each                = var.secret_names
  name                    = "${var.name_prefix}/${each.key}"
  recovery_window_in_days = var.recovery_window_days
}

output "arns" {
  value       = { for k, s in aws_secretsmanager_secret.this : k => s.arn }
  description = "Map of environment variable name to secret ARN."
}
