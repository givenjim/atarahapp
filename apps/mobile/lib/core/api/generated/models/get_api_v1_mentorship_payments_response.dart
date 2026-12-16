// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

import 'booking_payment_dto.dart';

part 'get_api_v1_mentorship_payments_response.g.dart';

@JsonSerializable()
class GetApiV1MentorshipPaymentsResponse {
  const GetApiV1MentorshipPaymentsResponse({
    required this.data,
    this.meta,
  });
  
  factory GetApiV1MentorshipPaymentsResponse.fromJson(Map<String, Object?> json) => _$GetApiV1MentorshipPaymentsResponseFromJson(json);
  
  final List<BookingPaymentDto> data;
  final dynamic meta;

  Map<String, Object?> toJson() => _$GetApiV1MentorshipPaymentsResponseToJson(this);
}
