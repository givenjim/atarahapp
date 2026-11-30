import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/generated/export.dart';
import '../../core/networking/failures.dart';
import '../../core/providers.dart';

/// A fresh random key for one booking attempt (the server needs an `Idempotency-Key`).
String newIdempotencyKey() {
  final r = Random.secure();
  final hex = List.generate(32, (_) => r.nextInt(16).toRadixString(16)).join();
  return 'bk-$hex';
}

/// Booking, payment history and mentor-side booking actions, with errors mapped to typed failures. Widgets go through
/// providers; tests replace this with an in-memory fake.
class BookingRepository {
  BookingRepository(this._api);

  final AtarahApiClient _api;

  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on Object catch (e) {
      throw mapError(e);
    }
  }

  /// Free slot starts for one session type between [from] and [to] (UTC instants).
  Future<List<DateTime>> slots(
    String mentorId,
    String sessionTypeId, {
    required DateTime from,
    required DateTime to,
  }) => _guard(() async {
    final res = await _api.mentorship.slots(
      id: mentorId,
      sessionTypeId: sessionTypeId,
      from: from.toUtc(),
      to: to.toUtc(),
    );
    return [for (final s in res.data.slots) s.startsAt];
  });

  Future<BookingDto> create({
    required String key,
    required String mentorId,
    required String sessionTypeId,
    required DateTime startsAt,
    String? objective,
    String? timeZone,
  }) => _guard(
    () async => (await _api.mentorshipBookings.create(
      idempotencyKey: key,
      body: CreateBookingDto(
        mentorId: mentorId,
        sessionTypeId: sessionTypeId,
        startsAt: startsAt.toUtc(),
        objective: objective == null || objective.trim().isEmpty
            ? null
            : objective.trim(),
        timeZone: timeZone,
      ),
    )).data,
  );

  Future<BookingDto> get(String id) => _guard(
    () async =>
        (await _api.mentorshipBookings.getApiV1MentorshipBookingsId(id: id))
            .data,
  );

  Future<List<BookingDto>> list(Tab3 tab, {int page = 1, int limit = 50}) =>
      _guard(
        () async => (await _api.mentorshipBookings.list(
          tab: tab,
          page: page,
          limit: limit,
        )).data,
      );

  Future<BookingDto> cancel(String id, {String? reason}) => _guard(
    () async => (await _api.mentorshipBookings.cancel(
      id: id,
      body: CancelBookingDto(reason: reason),
    )).data,
  );

  Future<BookingDto> reschedule(String id, DateTime startsAt) => _guard(
    () async => (await _api.mentorshipBookings.reschedule(
      id: id,
      body: RescheduleBookingDto(startsAt: startsAt.toUtc()),
    )).data,
  );

  Future<BookingDto> feedback(String id, int rating, String? comment) => _guard(
    () async => (await _api.mentorshipBookings.feedback(
      id: id,
      body: BookingFeedbackDto(
        rating: rating,
        comment: comment == null || comment.trim().isEmpty
            ? null
            : comment.trim(),
      ),
    )).data,
  );

  Future<List<BookingPaymentDto>> payments({int page = 1, int limit = 50}) =>
      _guard(
        () async => (await _api.mentorshipBookings.payments(
          page: page,
          limit: limit,
        )).data,
      );

  Future<List<YourMentorDto>> yourMentors() =>
      _guard(() async => (await _api.mentorshipBookings.yourMentors()).data);

  // ---- mentor side ----

  Future<void> accept(String id) =>
      _guard(() async => _api.mentorTools.accept(id: id));

  Future<void> decline(String id, {String? reason}) => _guard(
    () async => _api.mentorTools.decline(
      id: id,
      body: CancelBookingDto(reason: reason),
    ),
  );

  Future<void> mentorCancel(String id, {String? reason}) => _guard(
    () async => _api.mentorTools.cancel(
      id: id,
      body: CancelBookingDto(reason: reason),
    ),
  );

  Future<void> setMeetingLink(String id, String? link) => _guard(
    () async => _api.mentorTools.setLink(
      id: id,
      body: SetMeetingLinkDto(meetingLink: link),
    ),
  );
}

final bookingRepositoryProvider = Provider<BookingRepository>(
  (ref) => BookingRepository(ref.watch(apiClientProvider)),
);

final bookingProvider = FutureProvider.autoDispose.family<BookingDto, String>(
  (ref, id) => ref.watch(bookingRepositoryProvider).get(id),
);

final myBookingsProvider = FutureProvider.autoDispose
    .family<List<BookingDto>, Tab3>(
      (ref, tab) => ref.watch(bookingRepositoryProvider).list(tab),
    );

final bookingPaymentsProvider =
    FutureProvider.autoDispose<List<BookingPaymentDto>>(
      (ref) => ref.watch(bookingRepositoryProvider).payments(),
    );

final yourMentorsProvider = FutureProvider.autoDispose<List<YourMentorDto>>(
  (ref) => ref.watch(bookingRepositoryProvider).yourMentors(),
);
