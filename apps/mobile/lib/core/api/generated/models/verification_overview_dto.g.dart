// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'verification_overview_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VerificationOverviewDto _$VerificationOverviewDtoFromJson(
  Map<String, dynamic> json,
) => VerificationOverviewDto(
  creative: CaseViewDto.fromJson(json['creative'] as Map<String, dynamic>),
  creativeEntitled: json['creativeEntitled'] as bool,
  skillEntitled: json['skillEntitled'] as bool,
  slaWorkingDays: json['slaWorkingDays'] as num,
);

Map<String, dynamic> _$VerificationOverviewDtoToJson(
  VerificationOverviewDto instance,
) => <String, dynamic>{
  'creative': instance.creative,
  'creativeEntitled': instance.creativeEntitled,
  'skillEntitled': instance.skillEntitled,
  'slaWorkingDays': instance.slaWorkingDays,
};
