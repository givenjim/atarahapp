// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'organisation_fields_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrganisationFieldsDto _$OrganisationFieldsDtoFromJson(
  Map<String, dynamic> json,
) => OrganisationFieldsDto(
  name: json['name'] as String,
  type: OrganisationType.fromJson(json['type'] as String),
  countyId: json['countyId'],
  town: json['town'],
  description: json['description'],
  website: json['website'],
  verified: json['verified'] as bool?,
);

Map<String, dynamic> _$OrganisationFieldsDtoToJson(
  OrganisationFieldsDto instance,
) => <String, dynamic>{
  'name': instance.name,
  'type': instance.type,
  'countyId': instance.countyId,
  'town': instance.town,
  'description': instance.description,
  'website': instance.website,
  'verified': instance.verified,
};
