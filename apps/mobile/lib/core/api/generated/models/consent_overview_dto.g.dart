// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'consent_overview_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ConsentOverviewDto _$ConsentOverviewDtoFromJson(Map<String, dynamic> json) =>
    ConsentOverviewDto(
      documents: (json['documents'] as List<dynamic>)
          .map((e) => ConsentItemDto.fromJson(e as Map<String, dynamic>))
          .toList(),
      marketing: MarketingConsentDto.fromJson(
        json['marketing'] as Map<String, dynamic>,
      ),
    );

Map<String, dynamic> _$ConsentOverviewDtoToJson(ConsentOverviewDto instance) =>
    <String, dynamic>{
      'documents': instance.documents,
      'marketing': instance.marketing,
    };
