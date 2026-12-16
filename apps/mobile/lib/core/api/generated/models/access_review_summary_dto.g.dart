// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'access_review_summary_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccessReviewSummaryDto _$AccessReviewSummaryDtoFromJson(
  Map<String, dynamic> json,
) => AccessReviewSummaryDto(
  staff: json['staff'] as num,
  flagged: json['flagged'] as num,
  superAdmins: json['superAdmins'] as num,
);

Map<String, dynamic> _$AccessReviewSummaryDtoToJson(
  AccessReviewSummaryDto instance,
) => <String, dynamic>{
  'staff': instance.staff,
  'flagged': instance.flagged,
  'superAdmins': instance.superAdmins,
};
