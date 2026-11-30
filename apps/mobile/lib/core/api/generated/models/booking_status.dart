// coverage:ignore-file
// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, unused_import, invalid_annotation_target, unnecessary_import

import 'package:json_annotation/json_annotation.dart';

@JsonEnum()
enum BookingStatus {
  @JsonValue('PENDING_PAYMENT')
  pendingPayment('PENDING_PAYMENT'),
  @JsonValue('CONFIRMED')
  confirmed('CONFIRMED'),
  @JsonValue('COMPLETED')
  completed('COMPLETED'),
  @JsonValue('CANCELLED_BY_MENTEE')
  cancelledByMentee('CANCELLED_BY_MENTEE'),
  @JsonValue('CANCELLED_BY_MENTOR')
  cancelledByMentor('CANCELLED_BY_MENTOR'),
  @JsonValue('DECLINED_BY_MENTOR')
  declinedByMentor('DECLINED_BY_MENTOR'),
  @JsonValue('NO_SHOW')
  noShow('NO_SHOW'),
  @JsonValue('PAYMENT_FAILED')
  paymentFailed('PAYMENT_FAILED'),

  /// Default value for all unparsed values, allows backward compatibility when adding new values on the backend.
  $unknown(null);

  const BookingStatus(this.json);

  factory BookingStatus.fromJson(String json) =>
      values.firstWhere((e) => e.json == json, orElse: () => $unknown);

  final String? json;
  String toJson() {
    final value = json;
    if (value == null) {
      throw StateError(
        'Cannot convert enum value with null JSON representation to String. '
        'This usually happens for \$unknown or @JsonValue(null) entries.',
      );
    }
    return value as String;
  }

  @override
  String toString() => json?.toString() ?? super.toString();

  /// Returns all defined enum values excluding the $unknown value.
  static List<BookingStatus> get $valuesDefined =>
      values.where((value) => value != $unknown).toList();
}
