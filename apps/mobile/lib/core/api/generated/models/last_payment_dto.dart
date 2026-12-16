// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'last_payment_dto.g.dart';

@JsonSerializable()
class LastPaymentDto {
  const LastPaymentDto({
    required this.amountLabel,
    required this.paidAt,
  });
  
  factory LastPaymentDto.fromJson(Map<String, Object?> json) => _$LastPaymentDtoFromJson(json);
  
  final String amountLabel;
  final DateTime paidAt;

  Map<String, Object?> toJson() => _$LastPaymentDtoToJson(this);
}
