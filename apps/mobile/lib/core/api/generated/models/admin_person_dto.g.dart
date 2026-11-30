// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_person_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminPersonDto _$AdminPersonDtoFromJson(Map<String, dynamic> json) =>
    AdminPersonDto(
      userId: json['userId'] as String,
      name: json['name'] as String,
      email: json['email'] as String?,
    );

Map<String, dynamic> _$AdminPersonDtoToJson(AdminPersonDto instance) =>
    <String, dynamic>{
      'userId': instance.userId,
      'name': instance.name,
      'email': instance.email,
    };
