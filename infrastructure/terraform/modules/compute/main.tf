# Container hosting for the NestJS API and the BullMQ worker on ECS Fargate behind an Application Load Balancer.
# One image (Dockerfile.backend) runs both: ATARAH_PROCESS=main (API) and ATARAH_PROCESS=worker.
# The load balancer only accepts traffic from Cloudflare's published ranges (the CDN/WAF is the front door).
variable "name" { type = string }
variable "region" { type = string }
variable "vpc_id" { type = string }
variable "public_subnet_ids" { type = list(string) }
variable "private_subnet_ids" { type = list(string) }
variable "certificate_arn" {
  type        = string
  description = "ACM certificate (same region) for the API hostname. Cloudflare connects to the origin over TLS."
}
variable "image" {
  type        = string
  description = "Full image reference with an immutable tag or digest, e.g. <account>.dkr.ecr.af-south-1.amazonaws.com/atarah-backend:1.2.3"
}
variable "cloudflare_ipv4" { type = list(string) }
variable "cloudflare_ipv6" {
  type    = list(string)
  default = []
}
variable "environment_vars" {
  type        = map(string)
  description = "Non-secret ATARAH_* configuration."
}
variable "secret_arns" {
  type        = map(string)
  description = "Environment variable name to secrets manager ARN."
}
variable "api" {
  type = object({ cpu = number, memory = number, min = number, max = number, cpu_target = number })
}
variable "worker" {
  type = object({ cpu = number, memory = number, count = number })
}
variable "log_retention_days" {
  type    = number
  default = 30 # docs/PRIVACY.md section 2: application logs 30 days
}
variable "health_path" {
  type    = string
  default = "/health/ready"
}

resource "aws_ecr_repository" "backend" {
  name                 = "${var.name}-backend"
  image_tag_mutability = "IMMUTABLE"
  image_scanning_configuration { scan_on_push = true }
}

resource "aws_cloudwatch_log_group" "api" {
  name              = "/atarah/${var.name}/api"
  retention_in_days = var.log_retention_days
}

resource "aws_cloudwatch_log_group" "worker" {
  name              = "/atarah/${var.name}/worker"
  retention_in_days = var.log_retention_days
}

resource "aws_ecs_cluster" "this" {
  name = var.name
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# ---- IAM
data "aws_iam_policy_document" "assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "execution" {
  name               = "${var.name}-exec"
  assume_role_policy = data.aws_iam_policy_document.assume.json
}

resource "aws_iam_role_policy_attachment" "execution" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "read_secrets" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = values(var.secret_arns)
  }
}

resource "aws_iam_role_policy" "read_secrets" {
  name   = "read-secrets"
  role   = aws_iam_role.execution.id
  policy = data.aws_iam_policy_document.read_secrets.json
}

resource "aws_iam_role" "task" {
  name               = "${var.name}-task"
  assume_role_policy = data.aws_iam_policy_document.assume.json
}

# ---- network
resource "aws_security_group" "alb" {
  name        = "${var.name}-alb"
  description = "HTTPS from Cloudflare only"
  vpc_id      = var.vpc_id
  ingress {
    from_port        = 443
    to_port          = 443
    protocol         = "tcp"
    cidr_blocks      = var.cloudflare_ipv4
    ipv6_cidr_blocks = var.cloudflare_ipv6
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "service" {
  name        = "${var.name}-service"
  description = "API and worker tasks"
  vpc_id      = var.vpc_id
  ingress {
    from_port       = 3000
    to_port         = 3000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"] # Supabase and providers (Daraja, SMS, AI) are reached over the internet
  }
}

resource "aws_lb" "this" {
  name                       = var.name
  load_balancer_type         = "application"
  security_groups            = [aws_security_group.alb.id]
  subnets                    = var.public_subnet_ids
  drop_invalid_header_fields = true
  idle_timeout               = 60
}

resource "aws_lb_target_group" "api" {
  name                 = "${var.name}-api"
  port                 = 3000
  protocol             = "HTTP"
  target_type          = "ip"
  vpc_id               = var.vpc_id
  deregistration_delay = 30
  health_check {
    path                = var.health_path
    matcher             = "200"
    interval            = 15
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.this.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.certificate_arn
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api.arn
  }
}

# ---- task definitions
locals {
  env_list    = [for k, v in var.environment_vars : { name = k, value = v }]
  secret_list = [for k, arn in var.secret_arns : { name = k, valueFrom = arn }]
  container = {
    api    = { process = "main", cpu = var.api.cpu, memory = var.api.memory }
    worker = { process = "worker", cpu = var.worker.cpu, memory = var.worker.memory }
  }
}

resource "aws_ecs_task_definition" "this" {
  for_each                 = local.container
  family                   = "${var.name}-${each.key}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = each.value.cpu
  memory                   = each.value.memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn
  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
  container_definitions = jsonencode([{
    name         = each.key
    image        = var.image
    essential    = true
    portMappings = each.key == "api" ? [{ containerPort = 3000, protocol = "tcp" }] : []
    environment  = concat(local.env_list, [{ name = "ATARAH_PROCESS", value = each.value.process }])
    secrets      = local.secret_list
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = each.key == "api" ? aws_cloudwatch_log_group.api.name : aws_cloudwatch_log_group.worker.name
        awslogs-region        = var.region
        awslogs-stream-prefix = each.key
      }
    }
    stopTimeout = 30
  }])
}

resource "aws_ecs_service" "api" {
  name                               = "api"
  cluster                            = aws_ecs_cluster.this.id
  task_definition                    = aws_ecs_task_definition.this["api"].arn
  desired_count                      = var.api.min
  launch_type                        = "FARGATE"
  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200
  health_check_grace_period_seconds  = 60
  deployment_circuit_breaker {
    enable   = true
    rollback = true # a failing deploy rolls back to the previous task definition by itself
  }
  network_configuration {
    subnets         = var.private_subnet_ids
    security_groups = [aws_security_group.service.id]
  }
  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 3000
  }
  # CI registers new task definitions and deploys them; autoscaling owns the count.
  lifecycle { ignore_changes = [desired_count, task_definition] }
  depends_on = [aws_lb_listener.https]
}

resource "aws_ecs_service" "worker" {
  name            = "worker"
  cluster         = aws_ecs_cluster.this.id
  task_definition = aws_ecs_task_definition.this["worker"].arn
  desired_count   = var.worker.count
  launch_type     = "FARGATE"
  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }
  network_configuration {
    subnets         = var.private_subnet_ids
    security_groups = [aws_security_group.service.id]
  }
  lifecycle { ignore_changes = [task_definition] }
}

resource "aws_appautoscaling_target" "api" {
  max_capacity       = var.api.max
  min_capacity       = var.api.min
  resource_id        = "service/${aws_ecs_cluster.this.name}/${aws_ecs_service.api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "api_cpu" {
  name               = "${var.name}-api-cpu"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api.service_namespace
  target_tracking_scaling_policy_configuration {
    target_value = var.api.cpu_target
    predefined_metric_specification { predefined_metric_type = "ECSServiceAverageCPUUtilization" }
  }
}

output "alb_dns_name" { value = aws_lb.this.dns_name }
output "alb_arn_suffix" { value = aws_lb.this.arn_suffix }
output "target_group_arn_suffix" { value = aws_lb_target_group.api.arn_suffix }
output "service_security_group_id" { value = aws_security_group.service.id }
output "cluster_name" { value = aws_ecs_cluster.this.name }
output "ecr_repository_url" { value = aws_ecr_repository.backend.repository_url }
output "log_group_api" { value = aws_cloudwatch_log_group.api.name }
output "log_group_worker" { value = aws_cloudwatch_log_group.worker.name }
