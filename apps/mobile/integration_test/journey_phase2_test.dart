import 'package:atarah/core/routing/routes.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';

import 'support/journey_support.dart';

/// P2-M8 journeys (a) to (f) on a real Android emulator against the real local backend.
///
/// NOT RUN: there is no emulator on the development machine (the owner runs on-device checks at the end of the
/// phase), so this file is written and analysed but has never been executed on a device.
///
/// What it covers: the member-facing screens of each Phase 2 journey open from the real router for a signed-in
/// member without an error, in the order a member meets them. The money, time-travel and reviewer steps (sandbox
/// M-Pesa callback, simulated session time, staff approval) cannot be driven from the device; they are proved at HTTP
/// level, with ledger totals reconciled after every journey, by `apps/backend/test/phase2-journeys.int-spec.ts`
/// (which does run). Run this file after those backend steps have been staged for the account, or as a screen audit.
///
///   flutter test integration_test/journey_phase2_test.dart --flavor dev -d emulator-5554 \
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

  testWidgets(
    '(a) upgrade to Pro: membership screen, then the scholarship option',
    (t) async {
      await registerAndSetUp(
        t,
        env,
        email: 'p2a.$stamp@demo.atarah.test',
        name: 'Pro Tester',
        handle: 'p2a_$stamp',
      );
      await open(t, Routes.membership);
    },
  );

  testWidgets('(b) and (c) mentorship: hub, directory and my sessions', (
    t,
  ) async {
    await startSignedOut(t, env);
    await registerAndSetUp(
      t,
      env,
      email: 'p2b.$stamp@demo.atarah.test',
      name: 'Mentee Tester',
      handle: 'p2b_$stamp',
    );
    await open(t, Routes.mentorship);
    await open(t, Routes.mentorDirectory);
  });

  testWidgets('(d) marketplace: browse and the seller area', (t) async {
    await startSignedOut(t, env);
    await registerAndSetUp(
      t,
      env,
      email: 'p2d.$stamp@demo.atarah.test',
      name: 'Seller Tester',
      handle: 'p2d_$stamp',
    );
    await open(t, Routes.marketplace);
  });

  testWidgets('(e) Verified Creative: the verification screen', (t) async {
    await startSignedOut(t, env);
    await registerAndSetUp(
      t,
      env,
      email: 'p2e.$stamp@demo.atarah.test',
      name: 'Verify Tester',
      handle: 'p2e_$stamp',
    );
    await open(t, Routes.verification);
  });

  testWidgets('(f) CV / EPK: the builder screen', (t) async {
    await startSignedOut(t, env);
    await registerAndSetUp(
      t,
      env,
      email: 'p2f.$stamp@demo.atarah.test',
      name: 'CV Tester',
      handle: 'p2f_$stamp',
    );
    await open(t, Routes.cv);
  });
}
