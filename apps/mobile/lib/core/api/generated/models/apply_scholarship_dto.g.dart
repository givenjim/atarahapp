// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'apply_scholarship_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ApplyScholarshipDto _$ApplyScholarshipDtoFromJson(Map<String, dynamic> json) =>
    ApplyScholarshipDto(
      category: ApplyScholarshipDtoCategory.fromJson(
        json['category'] as String,
      ),
      institution: json['institution'] as String,
      statement: json['statement'] as String,
      evidenceMediaId: json['evidenceMediaId'] as String?,
    );

Map<String, dynamic> _$ApplyScholarshipDtoToJson(
  ApplyScholarshipDto instance,
) => <String, dynamic>{
  'category': instance.category,
  'institution': instance.institution,
  'statement': instance.statement,
  'evidenceMediaId': instance.evidenceMediaId,
};
