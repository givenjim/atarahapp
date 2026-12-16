# Cloudflare in front of the API: DNS (proxied), TLS (Full strict, TLS 1.2+), HSTS, WAF managed rules, custom rules
# and rate limits. Cloudflare provider v4.
terraform {
  required_providers {
    cloudflare = { source = "cloudflare/cloudflare" }
  }
}

variable "zone_id" { type = string }
variable "hostname" {
  type        = string
  description = "Fully qualified API hostname, e.g. api.atarah.app or api.staging.atarah.app"
}
variable "origin_dns_name" {
  type        = string
  description = "Load balancer DNS name"
}
variable "auth_rate_limit_per_minute" {
  type    = number
  default = 20
}
variable "api_rate_limit_per_minute" {
  type    = number
  default = 600
}

resource "cloudflare_record" "api" {
  zone_id = var.zone_id
  name    = var.hostname
  type    = "CNAME"
  content = var.origin_dns_name
  proxied = true
  ttl     = 1
}

resource "cloudflare_zone_settings_override" "tls" {
  zone_id = var.zone_id
  settings {
    ssl                      = "strict"
    min_tls_version          = "1.2"
    tls_1_3                  = "on"
    always_use_https         = "on"
    automatic_https_rewrites = "on"
    security_header {
      enabled            = true
      max_age            = 15552000
      include_subdomains = true
      nosniff            = true
    }
  }
}

# Managed WAF rulesets (Cloudflare Managed + OWASP Core).
resource "cloudflare_ruleset" "managed_waf" {
  zone_id = var.zone_id
  name    = "atarah managed WAF"
  kind    = "zone"
  phase   = "http_request_firewall_managed"
  rules {
    action      = "execute"
    description = "Cloudflare Managed Ruleset"
    expression  = "(http.host eq \"${var.hostname}\")"
    enabled     = true
    action_parameters { id = "efb7b8c949ac4650a09736fc376e9aee" }
  }
  rules {
    action      = "execute"
    description = "Cloudflare OWASP Core Ruleset"
    expression  = "(http.host eq \"${var.hostname}\")"
    enabled     = true
    action_parameters { id = "4814384a9e5d4991b9815dcfc25d2f1f" }
  }
}

# The Prometheus endpoint is internal (token-protected in the app too) and never reachable from the internet.
resource "cloudflare_ruleset" "custom" {
  zone_id = var.zone_id
  name    = "atarah custom rules"
  kind    = "zone"
  phase   = "http_request_firewall_custom"
  rules {
    action      = "block"
    description = "Block /metrics from the internet"
    expression  = "(http.host eq \"${var.hostname}\" and starts_with(http.request.uri.path, \"/metrics\"))"
    enabled     = true
  }
}

resource "cloudflare_ruleset" "rate_limits" {
  zone_id = var.zone_id
  name    = "atarah rate limits"
  kind    = "zone"
  phase   = "http_ratelimit"
  rules {
    action      = "block"
    description = "Sign-in, sign-up and code endpoints, per IP"
    expression  = "(http.host eq \"${var.hostname}\" and starts_with(http.request.uri.path, \"/api/v1/auth\"))"
    enabled     = true
    ratelimit {
      characteristics     = ["ip.src", "cf.colo.id"]
      period              = 60
      requests_per_period = var.auth_rate_limit_per_minute
      mitigation_timeout  = 600
    }
  }
  rules {
    action      = "block"
    description = "General API ceiling per IP (the app has finer per-route limits)"
    expression  = "(http.host eq \"${var.hostname}\" and starts_with(http.request.uri.path, \"/api/\"))"
    enabled     = true
    ratelimit {
      characteristics     = ["ip.src", "cf.colo.id"]
      period              = 60
      requests_per_period = var.api_rate_limit_per_minute
      mitigation_timeout  = 60
    }
  }
}

output "hostname" { value = var.hostname }
