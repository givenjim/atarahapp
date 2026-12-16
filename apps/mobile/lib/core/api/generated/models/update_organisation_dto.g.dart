// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_organisation_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateOrganisationDto _$UpdateOrganisationDtoFromJson(
  Map<String, dynamic> json,
) => UpdateOrganisationDto(
  name: json['name'] as String,
  type: OrganisationType.fromJson(json['type'] as String),
  countyId: json['countyId'],
  town: json['town'],
  description: json['description'],
  website: json['website'],
  verified: json['verified'] as bool,
);

Map<String, dynamic> _$UpdateOrganisationDtoToJson(
  UpdateOrganisationDto instance,
) => <String, dynamic>{
  'name': instance.name,
  'type': instance.type,
  'countyId': instance.countyId,
  'town': instance.town,
  'description': instance.description,
  'website': instance.website,
  'verified': instance.verified,
};
