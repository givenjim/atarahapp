// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'ai_flag_dto.dart';
import 'ai_limits_dto.dart';
import 'ai_provider_info_dto.dart';

part 'ai_settings_dto.g.dart';

@JsonSerializable()
class AiSettingsDto {
  const AiSettingsDto({
    required this.provider,
    required this.flags,
    required this.limits,
  });
  
  factory AiSettingsDto.fromJson(Map<String, Object?> json) => _$AiSettingsDtoFromJson(json);
  
  final AiProviderInfoDto provider;
  final List<AiFlagDto> flags;
  final AiLimitsDto limits;

  Map<String, Object?> toJson() => _$AiSettingsDtoToJson(this);
}
