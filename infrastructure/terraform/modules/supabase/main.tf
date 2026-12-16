# Supabase project (database with point-in-time recovery, Auth, Storage, Realtime) via the supabase/supabase provider.
# The plan, region and PITR add-on are the OWNER's decisions (Master Prompt section 12, items 18 and 19). This module
# takes the organisation and region as variables and creates nothing until the owner applies it. PITR is enabled in the
# dashboard (or the Management API); the provider is not known to expose it (NOT VERIFIED: check the provider's current
# resource list). Storage buckets and policies are created by the Prisma migrations (see docs/RUNBOOK.md).
terraform {
  required_providers {
    supabase = { source = "supabase/supabase" }
  }
}

variable "organization_id" { type = string }
variable "name" { type = string }
variable "region" {
  type        = string
  description = "Supabase region code, the nearest to Kenya the owner approves (confirm the current list; af-south-1 availability must be checked)."
}
variable "database_password" {
  type      = string
  sensitive = true
}
variable "site_url" { type = string }
variable "additional_redirect_urls" {
  type    = list(string)
  default = []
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
  sensitive = true
}
variable "sms_hook_uri" {
  type        = string
  description = "HTTPS URL of the API's Send SMS hook (see docs/DEVELOPMENT.md, Auth hooks)."
}
variable "sms_hook_secret" {
  type      = string
  sensitive = true
}

resource "supabase_project" "this" {
  organization_id   = var.organization_id
  name              = var.name
  database_password = var.database_password
  region            = var.region
  lifecycle { ignore_changes = [database_password] }
}

# Auth settings mirror supabase/config.toml (scripts/push-auth-config.mjs documents the exact keys and
# scripts/check-auth-config.mjs verifies them after an apply).
resource "supabase_settings" "this" {
  project_ref = supabase_project.this.id
  auth = jsonencode({
    site_url                = var.site_url
    uri_allow_list          = join(",", var.additional_redirect_urls)
    disable_signup          = false
    mailer_autoconfirm      = false
    smtp_host               = var.smtp.host
    smtp_port               = tostring(var.smtp.port)
    smtp_user               = var.smtp.user
    smtp_pass               = var.smtp.pass
    smtp_admin_email        = var.smtp.admin_email
    smtp_sender_name        = var.smtp.sender_name
    hook_send_sms_enabled   = true
    hook_send_sms_uri       = var.sms_hook_uri
    hook_send_sms_secrets   = var.sms_hook_secret
    external_google_enabled = false # on only when the OAuth client exists (launch flag google-sign-in)
    password_min_length     = 8
  })
}

output "project_ref" { value = supabase_project.this.id }
output "api_url" { value = "https://${supabase_project.this.id}.supabase.co" }
