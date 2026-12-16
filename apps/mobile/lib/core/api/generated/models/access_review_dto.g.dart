// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'access_review_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AccessReviewDto _$AccessReviewDtoFromJson(Map<String, dynamic> json) =>
    AccessReviewDto(
      generatedAt: DateTime.parse(json['generatedAt'] as String),
      period: json['period'] as String,
      due: json['due'] as bool,
      staff: (json['staff'] as List<dynamic>)
          .map((e) => AccessReviewRowDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      summary: AccessReviewSummaryDto.fromJson(
        json['summary'] as Map<String, dynamic>,
      ),
      lastCompletedAt: json['lastCompletedAt'] == null
          ? null
          : DateTime.parse(json['lastCompletedAt'] as String),
    );

Map<String, dynamic> _$AccessReviewDtoToJson(AccessReviewDto instance) =>
    <String, dynamic>{
      'generatedAt': instance.generatedAt.toIso8601String(),
      'period': instance.period,
      'lastCompletedAt': instance.lastCompletedAt?.toIso8601String(),
      'due': instance.due,
      'staff': instance.staff,
      'summary': instance.summary,
    };
