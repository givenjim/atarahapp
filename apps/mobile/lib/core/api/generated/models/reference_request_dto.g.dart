// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reference_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReferenceRequestDto _$ReferenceRequestDtoFromJson(Map<String, dynamic> json) =>
    ReferenceRequestDto(
      refereeName: json['refereeName'] as String,
      applicantName: json['applicantName'] as String,
      relationship: json['relationship'] as String,
      about: ReferenceRequestDtoAbout.fromJson(json['about'] as String),
      status: VerificationReferenceStatus.fromJson(json['status'] as String),
      skillName: json['skillName'] as String?,
    );

Map<String, dynamic> _$ReferenceRequestDtoToJson(
  ReferenceRequestDto instance,
) => <String, dynamic>{
  'refereeName': instance.refereeName,
  'applicantName': instance.applicantName,
  'relationship': instance.relationship,
  'about': instance.about,
  'skillName': instance.skillName,
  'status': instance.status,
};
