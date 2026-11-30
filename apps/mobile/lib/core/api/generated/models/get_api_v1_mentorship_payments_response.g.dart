// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'get_api_v1_mentorship_payments_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

GetApiV1MentorshipPaymentsResponse _$GetApiV1MentorshipPaymentsResponseFromJson(
  Map<String, dynamic> json,
) => GetApiV1MentorshipPaymentsResponse(
  data: (json['data'] as List<dynamic>)
      .map((e) => BookingPaymentDto.fromJson(e as Map<String, dynamic>))
      .toList(),
  meta: json['meta'],
);

Map<String, dynamic> _$GetApiV1MentorshipPaymentsResponseToJson(
  GetApiV1MentorshipPaymentsResponse instance,
) => <String, dynamic>{'data': instance.data, 'meta': instance.meta};
