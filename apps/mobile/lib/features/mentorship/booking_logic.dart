import 'package:intl/intl.dart';

/// Strings for the booking screens (kept out of the shared ARB file on purpose; see DEC-149).
abstract final class BookingStrings {
  static const bookTitle = 'Book a session';
  static const chooseDay = 'Choose a day';
  static const availableTimes = 'Available times';
  static const noSlotsDay = 'No times on this day. Try another day.';
  static const noSlotsAny =
      'This mentor has no open times in the next two weeks. Check back soon.';
  static const objectiveLabel =
      'What do you want from this session? (optional)';
  static const objectiveHint = 'e.g. Feedback on my showreel';
  static const review = 'Review booking';
  static const pickTime = 'Pick a time';
  static const summaryTitle = 'Order summary';
  static const mentor = 'Mentor';
  static const session = 'Session';
  static const date = 'Date';
  static const time = 'Time';
  static const duration = 'Duration';
  static const format = 'Format';
  static const videoCall = 'Video call';
  static const sessionPrice = 'Session price';
  static const serviceFee = 'Service fee';
  static const total = 'Total';
  static const continueToPayment = 'Continue to payment';
  static const holdEnded = 'The hold on this time has ended';
  static const holdEndedBody =
      'Pick a time again. You have not been charged unless a payment already went through.';
  static const pickAnotherTime = 'Pick another time';
  static const releaseHold = 'Release this time';
  static const confirmedTitle = 'Booking confirmed';
  static const when = 'When';
  static const paid = 'Paid';
  static const goToMentorship = 'Go to My mentorship';
  static const addToCalendar = 'Add to calendar';
  static const calendarFailed = "Couldn't open the calendar file";
  static const myTitle = 'My mentorship';
  static const tabUpcoming = 'Upcoming';
  static const tabPast = 'Past';
  static const tabPayments = 'Payments';
  static const tabMentors = 'Your mentors';
  static const emptyUpcoming = 'No upcoming sessions';
  static const emptyUpcomingBody =
      'Book a session with a mentor and it shows up here.';
  static const emptyPast = 'No past sessions yet';
  static const emptyPayments = 'No payments yet';
  static const emptyMentors = 'No mentors yet';
  static const findMentor = 'Find a mentor';
  static const joinCall = 'Join call';
  static const noLinkYet =
      "Your mentor hasn't added a meeting link yet. Message them or check back soon.";
  static const reschedule = 'Reschedule';
  static const rescheduleTitle = 'Choose a new time';
  static const rescheduleConfirm = 'Move session';
  static const cancel = 'Cancel session';
  static const keepSession = 'Keep session';
  static const cancelTitle = 'Cancel this session?';
  static const rated = 'Rated';
  static const ratePrompt = 'How was your session?';
  static const rateSubmit = 'Send feedback';
  static const rateComment = 'Add a comment (optional)';
  static const thanks = 'Thanks for your feedback';
  static const bookAgain = 'Book again';
  static const receipt = 'Receipt';
  static const awaiting = 'Awaiting mentor';
  static const accepted = 'Accepted by mentor';
  static const requestsAccept = 'Accept';
  static const requestsDecline = 'Decline';
  static const declineTitle = 'Decline this booking?';
  static const declineBody =
      'The member is refunded in full automatically and told straight away.';
  static const declineConfirm = 'Decline and refund';
  static const meetingLink = 'Meeting link';
  static const meetingLinkHint = 'https://…';
  static const meetingLinkError = 'Links must start with https://.';
  static const editLink = 'Edit link';
  static const saveLink = 'Save link';
  static const mentorCancel = 'Cancel session';
  static const mentorCancelBody = 'The member is refunded in full.';
  static const objectiveTitle = 'Their goal';

  static String cancelPolicy(int freeHours, int lateRefundPercent) =>
      'Free cancellation up to $freeHours hours before. After that, $lateRefundPercent% is refunded.';
  static String holdTimer(String mmss) => 'Holding this time for $mmss';
  static String minutes(num n) => '${n.toInt()} min';
  static String paymentReceived(String mentor) =>
      "Payment received. $mentor has been notified and you'll get a reminder an hour before.";
  static String cancelBody(int percent, String amount) => percent >= 100
      ? 'You will be refunded $amount in full.'
      : percent == 0
      ? 'No refund applies at this point.'
      : 'You will be refunded $percent% ($amount).';
  static String sessionsTogether(int n) => n == 1 ? '1 session' : '$n sessions';
  static String forMentee(String name) => 'with $name';
}

/// A calendar day with the slots that start on it, in the member's own time zone.
class SlotDay {
  const SlotDay(this.date, this.slots);
  final DateTime date; // local midnight
  final List<DateTime> slots; // UTC instants, ascending
}

/// Groups UTC slot starts by the member's local calendar day.
List<SlotDay> groupSlotsByDay(Iterable<DateTime> slotsUtc) {
  final byDay = <DateTime, List<DateTime>>{};
  for (final s in slotsUtc) {
    final l = s.toLocal();
    final day = DateTime(l.year, l.month, l.day);
    byDay.putIfAbsent(day, () => []).add(s.toUtc());
  }
  final days = byDay.keys.toList()..sort();
  return [for (final d in days) SlotDay(d, byDay[d]!..sort())];
}

/// "08:30" in the device zone.
String clock(DateTime utc) => DateFormat('HH:mm').format(utc.toLocal());

/// "07:42" countdown, never negative.
String countdown(Duration left) {
  final s = left.isNegative ? 0 : left.inSeconds;
  return '${(s ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';
}

String _icsStamp(DateTime d) =>
    '${DateFormat("yyyyMMdd'T'HHmmss").format(d.toUtc())}Z';

String _icsText(String s) => s
    .replaceAll(r'\', r'\\')
    .replaceAll(';', r'\;')
    .replaceAll(',', r'\,')
    .replaceAll(RegExp(r'\r?\n'), r'\n');

/// An RFC 5545 calendar file for one session ("Add to calendar").
String buildSessionIcs({
  required String uid,
  required DateTime startsAt,
  required DateTime endsAt,
  required String title,
  required String description,
  String? location,
  DateTime? now,
}) {
  final lines = <String>[
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Luxaion Creatives//Atarah//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:$uid@atarah.app',
    'DTSTAMP:${_icsStamp(now ?? DateTime.now())}',
    'DTSTART:${_icsStamp(startsAt)}',
    'DTEND:${_icsStamp(endsAt)}',
    'SUMMARY:${_icsText(title)}',
    'DESCRIPTION:${_icsText(description)}',
    if (location != null && location.isNotEmpty)
      'LOCATION:${_icsText(location)}',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Mentorship session in one hour',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return '${lines.join('\r\n')}\r\n';
}
