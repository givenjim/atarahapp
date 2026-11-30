// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancellation_policy_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancellationPolicyDto _$CancellationPolicyDtoFromJson(
  Map<String, dynamic> json,
) => CancellationPolicyDto(
  freeHours: json['freeHours'] as num,
  lateRefundPercent: json['lateRefundPercent'] as num,
);

Map<String, dynamic> _$CancellationPolicyDtoToJson(
  CancellationPolicyDto instance,
) => <String, dynamic>{
  'freeHours': instance.freeHours,
  'lateRefundPercent': instance.lateRefundPercent,
};
