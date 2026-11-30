// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_no_show_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminNoShowDto _$AdminNoShowDtoFromJson(Map<String, dynamic> json) =>
    AdminNoShowDto(
      party: NoShowParty.fromJson(json['party'] as String),
      reason: json['reason'] as String,
    );

Map<String, dynamic> _$AdminNoShowDtoToJson(AdminNoShowDto instance) =>
    <String, dynamic>{'party': instance.party, 'reason': instance.reason};
