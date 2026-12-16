// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'next_payment_dto.g.dart';

@JsonSerializable()
class NextPaymentDto {
  const NextPaymentDto({
    required this.amountLabel,
    required this.dueAt,
  });
  
  factory NextPaymentDto.fromJson(Map<String, Object?> json) => _$NextPaymentDtoFromJson(json);
  
  final String amountLabel;
  final DateTime dueAt;

  Map<String, Object?> toJson() => _$NextPaymentDtoToJson(this);
}
