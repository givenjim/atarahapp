import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/core/design_system/design_system.dart';
import 'package:atarah/core/l10n/app_localizations.dart';
import 'package:atarah/features/mentorship/booking_logic.dart';
import 'package:atarah/features/mentorship/booking_repository.dart';
import 'package:atarah/features/mentorship/booking_screens.dart';
import 'package:atarah/features/mentorship/mentor_requests_screen.dart';
import 'package:atarah/features/mentorship/mentorship_repository.dart';
import 'package:atarah/features/mentorship/my_sessions_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import '../support/fake_booking.dart';
import '../support/fake_mentorship.dart';

Future<List<String>> open(
  WidgetTester t,
  Widget home,
  FakeBookingRepository repo, {
  FakeMentorshipRepository? mentorship,
}) async {
  t.view.physicalSize = const Size(390, 1600);
  t.view.devicePixelRatio = 1.0;
  addTearDown(t.view.resetPhysicalSize);
  addTearDown(t.view.resetDevicePixelRatio);
  final visited = <String>[];
  final router = GoRouter(
    routes: [
      GoRoute(path: '/', builder: (_, _) => home),
      GoRoute(
        path: '/:a',
        builder: (_, s) {
          visited.add(s.uri.toString());
          return Scaffold(body: Text('stub ${s.uri}'));
        },
        routes: [
          GoRoute(
            path: ':b',
            builder: (_, s) {
              visited.add(s.uri.toString());
              return Scaffold(body: Text('stub ${s.uri}'));
            },
            routes: [
              GoRoute(
                path: ':c',
                builder: (_, s) {
                  visited.add(s.uri.toString());
                  return Scaffold(body: Text('stub ${s.uri}'));
                },
              ),
            ],
          ),
        ],
      ),
    ],
  );
  await t.pumpWidget(
    ProviderScope(
      overrides: [
        bookingRepositoryProvider.overrideWithValue(repo),
        mentorshipRepositoryProvider.overrideWithValue(
          mentorship ?? FakeMentorshipRepository(detailDto: mentorDetail()),
        ),
      ],
      child: MaterialApp.router(
        theme: AtTheme.light,
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        routerConfig: router,
      ),
    ),
  );
  await t.pumpAndSettle();
  return visited;
}

void main() {
  group('booking logic', () {
    test('groups slot starts by local day, ascending', () {
      final a = DateTime.utc(2026, 12, 10, 6);
      final b = DateTime.utc(2026, 12, 10, 7);
      final c = DateTime.utc(2026, 12, 12, 6);
      final days = groupSlotsByDay([c, b, a]);
      expect(days.first.slots.first, a);
      expect(days.expand((d) => d.slots).toList(), [a, b, c]);
    });

    test('counts down and never goes negative', () {
      expect(countdown(const Duration(minutes: 9, seconds: 5)), '09:05');
      expect(countdown(const Duration(seconds: -3)), '00:00');
    });

    test('builds a calendar file', () {
      final ics = buildSessionIcs(
        uid: 'abc',
        startsAt: DateTime.utc(2026, 12, 10, 7),
        endsAt: DateTime.utc(2026, 12, 10, 7, 45),
        title: 'Review, with Amina',
        description: 'Line 1',
        now: DateTime.utc(2026, 12, 1),
      );
      expect(ics, contains('DTSTART:20261210T070000Z'));
      expect(ics, contains('DTEND:20261210T074500Z'));
      expect(ics, contains(r'SUMMARY:Review\, with Amina'));
      expect(ics, contains('END:VCALENDAR'));
    });

    test('states the cancellation policy and refund wording', () {
      expect(
        BookingStrings.cancelPolicy(24, 50),
        'Free cancellation up to 24 hours before. After that, 50% is refunded.',
      );
      expect(BookingStrings.cancelBody(100, 'KES 1,500'), contains('in full'));
      expect(BookingStrings.cancelBody(50, 'KES 750'), contains('50%'));
    });
  });

  group('my mentorship', () {
    testWidgets('shows upcoming sessions with join, reschedule and cancel', (
      t,
    ) async {
      final repo = FakeBookingRepository(
        upcoming: [
          booking(canJoin: true, meetingLink: 'https://meet.example.com/x'),
        ],
      );
      await open(t, const MySessionsScreen(), repo);
      expect(find.text('Portfolio review'), findsOneWidget);
      expect(find.text('Join call'), findsOneWidget);
      expect(find.text('Reschedule'), findsOneWidget);
      expect(find.text('Cancel session'), findsOneWidget);
    });

    testWidgets('cancel shows the refund before it happens', (t) async {
      final repo = FakeBookingRepository(
        upcoming: [booking(cancelPercent: 50)],
      );
      await open(t, const MySessionsScreen(), repo);
      await t.tap(find.text('Cancel session'));
      await t.pumpAndSettle();
      expect(find.textContaining('50%'), findsOneWidget);
      await t.tap(find.widgetWithText(AtButton, 'Cancel session').last);
      await t.pumpAndSettle();
      expect(repo.calls, contains('cancel:b-1'));
    });

    testWidgets('past tab offers the rating prompt and sends feedback', (
      t,
    ) async {
      final repo = FakeBookingRepository(
        past: [booking(status: BookingStatus.completed, canRate: true)],
      );
      await open(t, const MySessionsScreen(), repo);
      await t.tap(find.text('Past'));
      await t.pumpAndSettle();
      await t.tap(find.text('How was your session?'));
      await t.pumpAndSettle();
      await t.tap(find.byTooltip('4'));
      await t.pump();
      await t.tap(find.text('Send feedback'));
      await t.pumpAndSettle();
      expect(repo.calls, contains('feedback:b-1:4:'));
    });

    testWidgets('payments and your mentors tabs list real rows', (t) async {
      final repo = FakeBookingRepository();
      await open(t, const MySessionsScreen(), repo);
      await t.tap(find.text('Payments'));
      await t.pumpAndSettle();
      expect(find.text('KES 1,500'), findsOneWidget);
      await t.tap(find.text('Your mentors'));
      await t.pumpAndSettle();
      expect(find.text('Wanjiru Kamau'), findsOneWidget);
    });

    testWidgets('empty upcoming tab points to the directory', (t) async {
      await open(t, const MySessionsScreen(), FakeBookingRepository());
      expect(find.text('No upcoming sessions'), findsOneWidget);
      expect(find.text('Find a mentor'), findsOneWidget);
    });
  });

  group('order summary', () {
    testWidgets('shows the order, the fee label and the cancellation box', (
      t,
    ) async {
      final repo = FakeBookingRepository(
        single: booking(
          status: BookingStatus.pendingPayment,
          holdExpiresAt: DateTime.now().add(const Duration(minutes: 9)),
          startsAt: DateTime.now().add(const Duration(days: 3)),
        ),
      );
      await open(t, const BookingSummaryScreen(bookingId: 'b-1'), repo);
      expect(find.text('KES 0 · Pro member'), findsOneWidget);
      expect(find.text('Continue to payment'), findsOneWidget);
      expect(
        find.textContaining('Free cancellation up to 24 hours'),
        findsOneWidget,
      );
      expect(find.textContaining('Holding this time for'), findsOneWidget);
      expect(find.text('Video call'), findsOneWidget);
    });

    testWidgets('an ended hold shows a way to pick a time again', (t) async {
      final repo = FakeBookingRepository(
        single: booking(status: BookingStatus.paymentFailed),
      );
      await open(t, const BookingSummaryScreen(bookingId: 'b-1'), repo);
      expect(find.text('The hold on this time has ended'), findsOneWidget);
      expect(find.text('Pick another time'), findsOneWidget);
    });
  });

  group('book', () {
    testWidgets('picks a day and a time, then holds the slot', (t) async {
      final soon = DateTime.now().toUtc().add(const Duration(days: 3));
      final first = DateTime.utc(soon.year, soon.month, soon.day, 8);
      final repo = FakeBookingRepository(slotList: [first]);
      final visited = await open(
        t,
        const BookScreen(mentorId: 'm-1', sessionTypeId: 's-1'),
        repo,
      );
      expect(find.text('Pick a time'), findsOneWidget);
      await t.tap(find.text('${first.toLocal().day}').first);
      await t.pumpAndSettle();
      await t.tap(find.text(clock(first)));
      await t.pumpAndSettle();
      await t.tap(find.text('Review booking'));
      await t.pumpAndSettle();
      expect(repo.calls.single, startsWith('create:'));
      expect(visited.single, '/mentorship/bookings/b-1');
    });

    testWidgets('says so when the mentor has no open times', (t) async {
      await open(
        t,
        const BookScreen(mentorId: 'm-1', sessionTypeId: 's-1'),
        FakeBookingRepository(),
      );
      expect(find.textContaining('no open times'), findsOneWidget);
    });
  });

  group('mentor booking requests', () {
    testWidgets('accept acknowledges the booking', (t) async {
      final repo = FakeBookingRepository();
      await open(
        t,
        const MentorRequestsScreen(),
        repo,
        mentorship: FakeMentorshipRepository(requests: [request()]),
      );
      expect(find.textContaining('Amina Otieno'), findsOneWidget);
      expect(find.textContaining('Feedback on my showreel'), findsOneWidget);
      await t.tap(find.text('Accept'));
      await t.pumpAndSettle();
      expect(repo.calls, contains('accept:b-1'));
    });

    testWidgets('decline explains the automatic refund first', (t) async {
      final repo = FakeBookingRepository();
      await open(
        t,
        const MentorRequestsScreen(),
        repo,
        mentorship: FakeMentorshipRepository(requests: [request()]),
      );
      await t.tap(find.text('Decline'));
      await t.pumpAndSettle();
      expect(find.textContaining('refunded in full'), findsOneWidget);
      await t.tap(find.text('Decline and refund'));
      await t.pumpAndSettle();
      expect(repo.calls, contains('decline:b-1'));
    });

    testWidgets('the meeting link can be edited and must be https', (t) async {
      final repo = FakeBookingRepository();
      await open(
        t,
        const MentorRequestsScreen(),
        repo,
        mentorship: FakeMentorshipRepository(requests: [request()]),
      );
      await t.tap(find.text('Edit link'));
      await t.pumpAndSettle();
      await t.enterText(find.byType(TextField).last, 'http://bad.example.com');
      await t.tap(find.text('Save link'));
      await t.pumpAndSettle();
      expect(find.text('Links must start with https://.'), findsOneWidget);
      await t.enterText(
        find.byType(TextField).last,
        'https://meet.example.com/new',
      );
      await t.tap(find.text('Save link'));
      await t.pumpAndSettle();
      expect(repo.calls, contains('link:b-1:https://meet.example.com/new'));
    });
  });
}
