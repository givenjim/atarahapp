// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_organisation_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOrganisationDto _$AdminOrganisationDtoFromJson(
  Map<String, dynamic> json,
) => AdminOrganisationDto(
  id: json['id'] as String,
  name: json['name'] as String,
  type: OrganisationType.fromJson(json['type'] as String),
  typeLabel: json['typeLabel'] as String,
  verified: json['verified'] as bool,
  status: OrganisationStatus.fromJson(json['status'] as String),
  slug: json['slug'] as String,
  updatedAt: DateTime.parse(json['updatedAt'] as String),
  town: json['town'] as String?,
  county: json['county'] == null
      ? null
      : CountyRefDto.fromJson(json['county'] as Map<String, dynamic>),
  description: json['description'] as String?,
  website: json['website'] as String?,
  websiteDomain: json['websiteDomain'] as String?,
  publishedAt: json['publishedAt'] == null
      ? null
      : DateTime.parse(json['publishedAt'] as String),
  importedAt: json['importedAt'] == null
      ? null
      : DateTime.parse(json['importedAt'] as String),
);

Map<String, dynamic> _$AdminOrganisationDtoToJson(
  AdminOrganisationDto instance,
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
  'status': instance.status,
  'slug': instance.slug,
  'publishedAt': instance.publishedAt?.toIso8601String(),
  'importedAt': instance.importedAt?.toIso8601String(),
  'updatedAt': instance.updatedAt.toIso8601String(),
};
