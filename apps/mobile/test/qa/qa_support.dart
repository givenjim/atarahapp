import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/core/design_system/design_system.dart';
import 'package:atarah/features/economy/economy_providers.dart';
import 'package:atarah/features/economy/economy_repository.dart';
import 'package:atarah/features/mentorship/mentorship_repository.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../accessibility/phase1_screens_test.dart' show richHarness;
import '../support/app_harness.dart';
import '../support/fake_marketplace.dart';
import '../support/fake_mentorship.dart';

/// P3-M7 QA support: the device sizes, the text scales and the screens (Phase 1 to 3) the matrix, accessibility
/// and golden suites share. Sizes are logical pixels at a device pixel ratio of 1, so layout is judged at exactly
/// the size a phone of that class reports.
class QaDevice {
  const QaDevice(this.name, this.size);
  final String name;
  final Size size;
}

const qaDevices = <QaDevice>[
  QaDevice('small 360x640', Size(360, 640)),
  QaDevice('mid 411x891', Size(411, 891)),
  QaDevice('large 480x1000', Size(480, 1000)),
  QaDevice('iphone 390x844', Size(390, 844)),
];

const qaScales = <double>[1.0, 2.0];

/// A real in-memory stand-in for the creative economy endpoints (the generated API client is never called).
class FakeEconomyRepository implements EconomyRepository {
  @override
  Future<EconomyOverviewDto> overview() async => const EconomyOverviewDto(
    country: CountryLiteDto(code: 'KE', name: 'Kenya'),
    countiesCount: 47,
    creatives: CountViewDto(
      label: '1,240 creatives',
      suppressed: false,
      count: 1240,
    ),
    openOpportunities: 18,
    organisations: 9,
    counties: [
      CountySummaryDto(
        id: 'c-nbi',
        code: 'NBI',
        name: 'Nairobi',
        number: 47,
        creatives: CountViewDto(
          label: '600 creatives',
          suppressed: false,
          count: 600,
        ),
        organisations: 6,
        openOpportunities: 9,
      ),
      CountySummaryDto(
        id: 'c-nym',
        code: 'NYM',
        name: 'Nyamira',
        number: 46,
        creatives: CountViewDto(label: 'Fewer than 5', suppressed: true),
        organisations: 1,
        openOpportunities: 0,
      ),
    ],
  );

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError(
    '${invocation.memberName} is not used by the QA screens',
  );
}

/// One screen the QA suites open through the real app and router.
class QaScreen {
  const QaScreen(this.name, this.path, {this.phase = 1});
  final String name;
  final String path;

  /// The phase that built it, for the report.
  final int phase;
}

/// Key screens of Phases 1 to 3 (home, explore, opportunities, identity, learning, community, account, mentorship,
/// marketplace, membership, economy and the offline screen).
const qaScreens = <QaScreen>[
  QaScreen('home', '/home'),
  QaScreen('explore', '/explore'),
  QaScreen('opportunities', '/opportunities'),
  QaScreen('opportunity detail', '/opportunities/o-1'),
  QaScreen('profile', '/profile'),
  QaScreen('passport', '/passport'),
  QaScreen('skill labs', '/learning'),
  QaScreen('lesson', '/learning/lessons/lesson-1'),
  QaScreen('community', '/community'),
  QaScreen('saved', '/saved'),
  QaScreen('activity', '/activity'),
  QaScreen('settings', '/settings'),
  QaScreen('membership', '/settings/membership', phase: 2),
  QaScreen('mentorship', '/mentorship', phase: 2),
  QaScreen('marketplace', '/marketplace', phase: 2),
  QaScreen('creative economy', '/economy', phase: 3),
  QaScreen('offline', '/offline', phase: 3),
];

/// The rich Phase 1 harness plus the Phase 2 and 3 repositories the extra screens read.
Harness qaHarness({AtAppearance appearance = AtAppearance.light}) {
  final base = richHarness(appearance: appearance);
  return Harness(
    auth: base.auth,
    appearance: appearance,
    portfolio: base.portfolio,
    profile: base.profile,
    discover: base.discover,
    community: base.community,
    opportunities: base.opportunities,
    learning: base.learning,
    groups: base.groups,
    people: base.people,
    onboarding: base.onboarding,
    marketplace: FakeMarketplaceRepository(),
    extraOverrides: [
      mentorshipRepositoryProvider.overrideWithValue(
        FakeMentorshipRepository(
          homeDto: MentorshipHomeDto(
            canBook: true,
            isMentor: false,
            topMentors: [mentorCard()],
          ),
          mentors: [mentorCard()],
          detailDto: mentorDetail(),
        ),
      ),
      economyRepositoryProvider.overrideWithValue(FakeEconomyRepository()),
    ],
  );
}

/// Opens [screen] at [size] and [textScale] through the real app. Never `pumpAndSettle`s forever: a few settle
/// attempts, then a fixed number of frames (skeletons animate for ever).
Future<Harness> openQaScreen(
  WidgetTester t,
  QaScreen screen, {
  Size size = const Size(390, 844),
  double textScale = 1.0,
  AtAppearance appearance = AtAppearance.light,
}) async {
  t.platformDispatcher.textScaleFactorTestValue = textScale;
  addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
  final h = qaHarness(appearance: appearance);
  await h.pump(t);
  t.view.physicalSize = size;
  t.view.devicePixelRatio = 1.0;
  h.router.go(screen.path);
  try {
    await t.pumpAndSettle(
      const Duration(milliseconds: 100),
      EnginePhase.sendSemanticsUpdate,
      const Duration(seconds: 3),
    );
  } on Object {
    await t.pump(const Duration(milliseconds: 300));
  }
  return h;
}
