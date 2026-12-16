// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'organisation_card_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OrganisationCardDto _$OrganisationCardDtoFromJson(Map<String, dynamic> json) =>
    OrganisationCardDto(
      id: json['id'] as String,
      name: json['name'] as String,
      type: OrganisationType.fromJson(json['type'] as String),
      typeLabel: json['typeLabel'] as String,
      verified: json['verified'] as bool,
      town: json['town'] as String?,
    );

Map<String, dynamic> _$OrganisationCardDtoToJson(
  OrganisationCardDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'type': instance.type,
  'typeLabel': instance.typeLabel,
  'town': instance.town,
  'verified': instance.verified,
};
