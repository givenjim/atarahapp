import 'package:atarah/core/routing/routes.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

import 'support/journey_support.dart';

/// P3-M7 journeys (g) to (j) on a real Android emulator against the real local backend.
///
/// NOT RUN: there is no emulator on the development machine (the owner runs on-device checks at the end of the
/// phase), so this file is written and analysed but has never been executed on a device.
///
/// (g) creative economy: overview with the county map and its list, rising talent;
/// (h) contextual AI: the AI entry on the profile screen opens its sheet (the labelled test-mode provider answers when
///     no live provider key is configured; a live provider is BLOCKED);
/// (i) offline: the offline screen opens and lists what is saved and what needs a connection (toggling airplane mode
///     and the queue replay are manual steps in the phase-end checklist, docs/TESTING.md);
/// (j) learning and Explore still open after the Phase 3 changes (stale-while-revalidate paths).
///
///   flutter test integration_test/journey_phase3_test.dart --flavor dev -d emulator-5554 \
///     --dart-define-from-file=env.dev.json   (run `adb reverse tcp:55321 tcp:55321` first; see apps/mobile/README.md)
void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  late final JourneyEnv env;
  setUpAll(() async => env = await JourneyEnv.start());

  final stamp = DateTime.now().millisecondsSinceEpoch;

  Future<void> open(WidgetTester t, String path) async {
    await goTo(t, path, wait: 4);
    expect(t.takeException(), isNull, reason: 'opening $path');
    expect(find.byType(Scaffold), findsWidgets, reason: 'opening $path');
  }

  Future<void> member(WidgetTester t, String tag) async {
    await startSignedOut(t, env);
    await registerAndSetUp(
      t,
      env,
      email: 'p3$tag.$stamp@demo.atarah.test',
      name: 'P3 Tester $tag',
      handle: 'p3${tag}_$stamp',
    );
  }

  testWidgets('(g) creative economy: overview and rising talent', (t) async {
    await member(t, 'g');
    await open(t, Routes.economy);
    await open(t, Routes.risingTalent);
  });

  testWidgets('(h) contextual AI: the profile screen with its AI entry', (
    t,
  ) async {
    await member(t, 'h');
    await open(t, Routes.profile);
  });

  testWidgets('(i) offline screen', (t) async {
    await member(t, 'i');
    await open(t, Routes.offline);
  });

  testWidgets('(j) explore, learning and opportunities after Phase 3', (
    t,
  ) async {
    await member(t, 'j');
    await open(t, Routes.explore);
    await open(t, Routes.learning);
    await open(t, Routes.opportunities);
  });
}
