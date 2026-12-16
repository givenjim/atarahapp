# Infrastructure-level observability as code: CloudWatch dashboard, alarms with thresholds, uptime checks and the alert
# topic. Application-level signals (queue depth, payment success, sign-up funnel) are specified in
# infrastructure/observability/ (Prometheus rules and a Grafana dashboard fed by GET /metrics and read-only SQL).
terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      configuration_aliases = [aws.us_east_1]
    }
  }
}

variable "name" { type = string }
variable "region" { type = string }
variable "hostname" { type = string }
variable "alert_emails" {
  type        = list(string)
  description = "Addresses subscribed to the alert topic (on-call placeholders until the owner names people)."
}
variable "cluster_name" { type = string }
variable "alb_arn_suffix" { type = string }
variable "target_group_arn_suffix" { type = string }
variable "redis_replication_group_id" {
  type    = string
  default = null
}
variable "thresholds" {
  type = object({
    http_5xx_per_5min    = number # count of 5xx responses from the API per 5 minutes
    p95_latency_seconds  = number # target response time, p95
    cpu_percent          = number
    memory_percent       = number
    redis_memory_percent = number
    unhealthy_hosts      = number
  })
  default = {
    http_5xx_per_5min    = 20
    p95_latency_seconds  = 1.0
    cpu_percent          = 80
    memory_percent       = 85
    redis_memory_percent = 80
    unhealthy_hosts      = 1
  }
}

resource "aws_sns_topic" "alerts" {
  name = "${var.name}-alerts"
}

resource "aws_sns_topic_subscription" "email" {
  for_each  = toset(var.alert_emails)
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = each.key
}

# Route 53 health-check metrics only exist in us-east-1, so the uptime alarm and its topic live there.
resource "aws_sns_topic" "alerts_global" {
  provider = aws.us_east_1
  name     = "${var.name}-alerts-global"
}

resource "aws_sns_topic_subscription" "email_global" {
  provider  = aws.us_east_1
  for_each  = toset(var.alert_emails)
  topic_arn = aws_sns_topic.alerts_global.arn
  protocol  = "email"
  endpoint  = each.key
}

# ---- uptime: the PUBLIC hostname, through Cloudflare, every 30 seconds from several regions
resource "aws_route53_health_check" "api" {
  fqdn              = var.hostname
  port              = 443
  type              = "HTTPS"
  resource_path     = "/health/ready"
  request_interval  = 30
  failure_threshold = 3
  measure_latency   = true
  tags              = { Name = "${var.name}-api" }
}

resource "aws_cloudwatch_metric_alarm" "uptime" {
  provider            = aws.us_east_1
  alarm_name          = "${var.name}-api-down"
  alarm_description   = "Public /health/ready failed from Route 53 checkers for 3 minutes. Runbook: docs/RUNBOOK.md, Incident response."
  namespace           = "AWS/Route53"
  metric_name         = "HealthCheckStatus"
  dimensions          = { HealthCheckId = aws_route53_health_check.api.id }
  statistic           = "Minimum"
  period              = 60
  evaluation_periods  = 3
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  treat_missing_data  = "breaching"
  alarm_actions       = [aws_sns_topic.alerts_global.arn]
  ok_actions          = [aws_sns_topic.alerts_global.arn]
}

# ---- alarms
resource "aws_cloudwatch_metric_alarm" "http_5xx" {
  alarm_name          = "${var.name}-api-5xx"
  alarm_description   = "API returned many 5xx responses. Check Sentry and the API log group."
  namespace           = "AWS/ApplicationELB"
  metric_name         = "HTTPCode_Target_5XX_Count"
  dimensions          = { LoadBalancer = var.alb_arn_suffix }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.thresholds.http_5xx_per_5min
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "latency_p95" {
  alarm_name          = "${var.name}-api-latency-p95"
  alarm_description   = "p95 target response time above the budget in docs/PERFORMANCE.md."
  namespace           = "AWS/ApplicationELB"
  metric_name         = "TargetResponseTime"
  dimensions          = { LoadBalancer = var.alb_arn_suffix }
  extended_statistic  = "p95"
  period              = 300
  evaluation_periods  = 3
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.thresholds.p95_latency_seconds
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "unhealthy_hosts" {
  alarm_name          = "${var.name}-api-unhealthy-hosts"
  alarm_description   = "Load balancer reports unhealthy API tasks."
  namespace           = "AWS/ApplicationELB"
  metric_name         = "UnHealthyHostCount"
  dimensions          = { LoadBalancer = var.alb_arn_suffix, TargetGroup = var.target_group_arn_suffix }
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 3
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = var.thresholds.unhealthy_hosts
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "cpu" {
  for_each            = toset(["api", "worker"])
  alarm_name          = "${var.name}-${each.key}-cpu"
  alarm_description   = "Sustained high CPU."
  namespace           = "AWS/ECS"
  metric_name         = "CPUUtilization"
  dimensions          = { ClusterName = var.cluster_name, ServiceName = each.key }
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 3
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.thresholds.cpu_percent
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "memory" {
  for_each            = toset(["api", "worker"])
  alarm_name          = "${var.name}-${each.key}-memory"
  alarm_description   = "Sustained high memory (risk of OOM restarts)."
  namespace           = "AWS/ECS"
  metric_name         = "MemoryUtilization"
  dimensions          = { ClusterName = var.cluster_name, ServiceName = each.key }
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 3
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.thresholds.memory_percent
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "redis_memory" {
  count               = var.redis_replication_group_id == null ? 0 : 1
  alarm_name          = "${var.name}-redis-memory"
  alarm_description   = "Redis memory high; the queue policy is noeviction, so writes fail when it is full."
  namespace           = "AWS/ElastiCache"
  metric_name         = "DatabaseMemoryUsagePercentage"
  dimensions          = { ReplicationGroupId = var.redis_replication_group_id }
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 2
  comparison_operator = "GreaterThanThreshold"
  threshold           = var.thresholds.redis_memory_percent
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_dashboard" "this" {
  dashboard_name = var.name
  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric", x = 0, y = 0, width = 12, height = 6
        properties = {
          title  = "API requests and 5xx"
          region = var.region
          stat   = "Sum"
          period = 300
          metrics = [
            ["AWS/ApplicationELB", "RequestCount", "LoadBalancer", var.alb_arn_suffix],
            ["AWS/ApplicationELB", "HTTPCode_Target_5XX_Count", "LoadBalancer", var.alb_arn_suffix],
            ["AWS/ApplicationELB", "HTTPCode_Target_4XX_Count", "LoadBalancer", var.alb_arn_suffix],
          ]
        }
      },
      {
        type = "metric", x = 12, y = 0, width = 12, height = 6
        properties = {
          title  = "API latency (p50, p95, p99)"
          region = var.region
          period = 300
          metrics = [
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", var.alb_arn_suffix, { stat = "p50" }],
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", var.alb_arn_suffix, { stat = "p95" }],
            ["AWS/ApplicationELB", "TargetResponseTime", "LoadBalancer", var.alb_arn_suffix, { stat = "p99" }],
          ]
        }
      },
      {
        type = "metric", x = 0, y = 6, width = 12, height = 6
        properties = {
          title  = "CPU and memory (API, worker)"
          region = var.region
          stat   = "Average"
          period = 300
          metrics = [
            ["AWS/ECS", "CPUUtilization", "ClusterName", var.cluster_name, "ServiceName", "api"],
            ["AWS/ECS", "MemoryUtilization", "ClusterName", var.cluster_name, "ServiceName", "api"],
            ["AWS/ECS", "CPUUtilization", "ClusterName", var.cluster_name, "ServiceName", "worker"],
            ["AWS/ECS", "MemoryUtilization", "ClusterName", var.cluster_name, "ServiceName", "worker"],
          ]
        }
      },
      {
        type = "metric", x = 12, y = 6, width = 12, height = 6
        properties = {
          title  = "Healthy and unhealthy API tasks"
          region = var.region
          stat   = "Average"
          period = 60
          metrics = [
            ["AWS/ApplicationELB", "HealthyHostCount", "LoadBalancer", var.alb_arn_suffix, "TargetGroup", var.target_group_arn_suffix],
            ["AWS/ApplicationELB", "UnHealthyHostCount", "LoadBalancer", var.alb_arn_suffix, "TargetGroup", var.target_group_arn_suffix],
          ]
        }
      },
    ]
  })
}

output "alerts_topic_arn" { value = aws_sns_topic.alerts.arn }
output "dashboard_name" { value = aws_cloudwatch_dashboard.this.dashboard_name }
