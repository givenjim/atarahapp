// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'prepare_result_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PrepareResultDto _$PrepareResultDtoFromJson(Map<String, dynamic> json) =>
    PrepareResultDto(
      opportunityId: json['opportunityId'] as String,
      checklist: (json['checklist'] as List<dynamic>)
          .map((e) => ChecklistItemDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    );

Map<String, dynamic> _$PrepareResultDtoToJson(PrepareResultDto instance) =>
    <String, dynamic>{
      'opportunityId': instance.opportunityId,
      'checklist': instance.checklist,
    };
