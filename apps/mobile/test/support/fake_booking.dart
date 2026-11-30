import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/features/mentorship/booking_repository.dart';

BookingDto booking({
  String id = 'b-1',
  BookingStatus status = BookingStatus.confirmed,
  DateTime? startsAt,
  bool canJoin = false,
  bool canReschedule = true,
  bool canCancel = true,
  bool canRate = false,
  bool accepted = false,
  String? meetingLink,
  DateTime? holdExpiresAt,
  num cancelPercent = 100,
}) {
  final start = startsAt ?? DateTime.utc(2026, 12, 10, 7);
  return BookingDto(
    id: id,
    status: status,
    mentor: const BookingMentorDto(
      id: 'm-1',
      userId: 'u-1',
      name: 'Wanjiru Kamau',
      headline: 'Documentary editor',
    ),
    sessionTypeId: 's-1',
    sessionName: 'Portfolio review',
    durationMinutes: 45,
    format: 'VIDEO_CALL',
    startsAt: start,
    endsAt: start.add(const Duration(minutes: 45)),
    holdExpiresAt: holdExpiresAt,
    priceMinor: 150000,
    feeMinor: 0,
    feeLabel: 'KES 0 · Pro member',
    totalMinor: 150000,
    currency: 'KES',
    policy: const CancellationPolicyDto(freeHours: 24, lateRefundPercent: 50),
    menteeTimeZone: 'Africa/Nairobi',
    meetingLink: meetingLink,
    hasMeetingLink: meetingLink != null,
    canJoin: canJoin,
    canReschedule: canReschedule,
    canCancel: canCancel,
    cancelPreview: CancelPreviewDto(
      percent: cancelPercent,
      amountMinor: 150000 * cancelPercent / 100,
    ),
    accepted: accepted,
    feedback: null,
    canRate: canRate,
    rescheduleCount: 0,
    createdAt: DateTime.utc(2026, 12, 1),
  );
}

BookingRequestDto request({
  String id = 'b-1',
  bool accepted = false,
  String? link = 'https://meet.example.com/x',
}) => BookingRequestDto(
  id: id,
  status: BookingStatus.confirmed,
  menteeName: 'Amina Otieno',
  sessionName: 'Portfolio review',
  durationMinutes: 45,
  startsAt: DateTime.utc(2026, 12, 10, 7),
  endsAt: DateTime.utc(2026, 12, 10, 7, 45),
  accepted: accepted,
  priceMinor: 150000,
  currency: 'KES',
  canCancel: true,
  objective: 'Feedback on my showreel',
  meetingLink: link,
);

/// An in-memory [BookingRepository]: it records calls and answers what a test sets.
class FakeBookingRepository implements BookingRepository {
  FakeBookingRepository({
    this.upcoming = const [],
    this.past = const [],
    this.slotList = const [],
    this.single,
  });

  List<BookingDto> upcoming;
  List<BookingDto> past;
  List<DateTime> slotList;
  BookingDto? single;
  final calls = <String>[];

  @override
  Future<List<DateTime>> slots(
    String mentorId,
    String sessionTypeId, {
    required DateTime from,
    required DateTime to,
  }) async => slotList;

  @override
  Future<BookingDto> create({
    required String key,
    required String mentorId,
    required String sessionTypeId,
    required DateTime startsAt,
    String? objective,
    String? timeZone,
  }) async {
    calls.add('create:${startsAt.toIso8601String()}');
    return single ?? booking(status: BookingStatus.pendingPayment);
  }

  @override
  Future<BookingDto> get(String id) async => single ?? booking(id: id);

  @override
  Future<List<BookingDto>> list(
    Tab3 tab, {
    int page = 1,
    int limit = 50,
  }) async => tab == Tab3.upcoming ? upcoming : past;

  @override
  Future<BookingDto> cancel(String id, {String? reason}) async {
    calls.add('cancel:$id');
    return booking(id: id, status: BookingStatus.cancelledByMentee);
  }

  @override
  Future<BookingDto> reschedule(String id, DateTime startsAt) async {
    calls.add('reschedule:$id');
    return booking(id: id, startsAt: startsAt);
  }

  @override
  Future<BookingDto> feedback(String id, int rating, String? comment) async {
    calls.add('feedback:$id:$rating:$comment');
    return booking(id: id, status: BookingStatus.completed);
  }

  @override
  Future<List<BookingPaymentDto>> payments({
    int page = 1,
    int limit = 50,
  }) async => [
    BookingPaymentDto(
      paymentId: 'p-1',
      amountMinor: 150000,
      refundedMinor: 0,
      currency: 'KES',
      status: 'SUCCEEDED',
      paidAt: DateTime.utc(2026, 12, 1),
      receiptNumber: 'RCP123',
      sessionName: 'Portfolio review',
      mentorName: 'Wanjiru Kamau',
    ),
  ];

  @override
  Future<List<YourMentorDto>> yourMentors() async => [
    YourMentorDto(
      mentor: const BookingMentorDto(
        id: 'm-1',
        userId: 'u-1',
        name: 'Wanjiru Kamau',
        headline: 'Documentary editor',
      ),
      sessionsTogether: 2,
      lastSessionAt: DateTime.utc(2026, 12, 1),
    ),
  ];

  @override
  Future<void> accept(String id) async => calls.add('accept:$id');

  @override
  Future<void> decline(String id, {String? reason}) async =>
      calls.add('decline:$id');

  @override
  Future<void> mentorCancel(String id, {String? reason}) async =>
      calls.add('mentorCancel:$id');

  @override
  Future<void> setMeetingLink(String id, String? link) async =>
      calls.add('link:$id:$link');
}
