// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'failed_payment_dto_kind.dart';

part 'failed_payment_dto.g.dart';

@JsonSerializable()
class FailedPaymentDto {
  const FailedPaymentDto({
    required this.id,
    required this.kind,
    required this.status,
    required this.purpose,
    required this.amountMinor,
    required this.currency,
    required this.payerId,
    required this.payerName,
    required this.queryAttempts,
    required this.createdAt,
    this.failureCode,
    this.failureReason,
    this.expiresAt,
  });

  factory FailedPaymentDto.fromJson(Map<String, Object?> json) =>
      _$FailedPaymentDtoFromJson(json);

  final String id;
  final FailedPaymentDtoKind kind;
  final String status;
  final String purpose;
  final num amountMinor;
  final String currency;
  final String? failureCode;
  final String? failureReason;
  final String payerId;
  final String payerName;
  final num queryAttempts;
  final DateTime createdAt;
  final DateTime? expiresAt;

  Map<String, Object?> toJson() => _$FailedPaymentDtoToJson(this);
}
