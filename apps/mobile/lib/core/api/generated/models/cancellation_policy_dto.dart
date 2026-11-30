// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

part 'cancellation_policy_dto.g.dart';

@JsonSerializable()
class CancellationPolicyDto {
  const CancellationPolicyDto({
    required this.freeHours,
    required this.lateRefundPercent,
  });

  factory CancellationPolicyDto.fromJson(Map<String, Object?> json) =>
      _$CancellationPolicyDtoFromJson(json);

  final num freeHours;
  final num lateRefundPercent;

  Map<String, Object?> toJson() => _$CancellationPolicyDtoToJson(this);
}
