// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'marketing_consent_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MarketingConsentDto _$MarketingConsentDtoFromJson(Map<String, dynamic> json) =>
    MarketingConsentDto(
      granted: json['granted'] as bool,
      since: json['since'] == null
          ? null
          : DateTime.parse(json['since'] as String),
    );

Map<String, dynamic> _$MarketingConsentDtoToJson(
  MarketingConsentDto instance,
) => <String, dynamic>{
  'granted': instance.granted,
  'since': instance.since?.toIso8601String(),
};
