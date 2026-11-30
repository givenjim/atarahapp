// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'add_reference_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AddReferenceDto _$AddReferenceDtoFromJson(Map<String, dynamic> json) =>
    AddReferenceDto(
      name: json['name'] as String,
      email: json['email'] as String,
      relationship: json['relationship'] as String,
    );

Map<String, dynamic> _$AddReferenceDtoToJson(AddReferenceDto instance) =>
    <String, dynamic>{
      'name': instance.name,
      'email': instance.email,
      'relationship': instance.relationship,
    };
