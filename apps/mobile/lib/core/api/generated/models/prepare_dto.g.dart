// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'prepare_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PrepareDto _$PrepareDtoFromJson(Map<String, dynamic> json) => PrepareDto(
  prepare: (json['prepare'] as List<dynamic>?)
      ?.map((e) => e as String)
      .toList(),
);

Map<String, dynamic> _$PrepareDtoToJson(PrepareDto instance) =>
    <String, dynamic>{'prepare': instance.prepare};
