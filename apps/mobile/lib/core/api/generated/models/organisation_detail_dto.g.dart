// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'organisation_detail_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrganisationDetailDto _$OrganisationDetailDtoFromJson(
  Map<String, dynamic> json,
) => OrganisationDetailDto(
  id: json['id'] as String,
  name: json['name'] as String,
  type: OrganisationType.fromJson(json['type'] as String),
  typeLabel: json['typeLabel'] as String,
  verified: json['verified'] as bool,
  town: json['town'] as String?,
  county: json['county'] == null
      ? null
      : CountyRefDto.fromJson(json['county'] as Map<String, dynamic>),
  description: json['description'] as String?,
  website: json['website'] as String?,
  websiteDomain: json['websiteDomain'] as String?,
);

Map<String, dynamic> _$OrganisationDetailDtoToJson(
  OrganisationDetailDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'type': instance.type,
  'typeLabel': instance.typeLabel,
  'town': instance.town,
  'verified': instance.verified,
  'county': instance.county,
  'description': instance.description,
  'website': instance.website,
  'websiteDomain': instance.websiteDomain,
};
