import 'package:atarah/core/networking/failures.dart';
import 'package:atarah/features/ai/ai_providers.dart';
import 'package:atarah/features/ai/ai_sheets.dart';
import 'package:atarah/features/ai/ai_strings.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/fake_ai.dart';
import '../support/pump_app.dart';

/// A page with one button that opens [open]. The sheets read their repository from the provider, as in the app.
Future<void> pumpSheetHost(
  WidgetTester t,
  FakeAiRepository fake,
  void Function(BuildContext context) open,
) async {
  t.view.physicalSize = const Size(390, 844);
  t.view.devicePixelRatio = 1.0;
  addTearDown(t.view.resetPhysicalSize);
  addTearDown(t.view.resetDevicePixelRatio);
  await t.pumpWidget(
    ProviderScope(
      overrides: [aiRepositoryProvider.overrideWithValue(fake)],
      child: atApp(
        Builder(
          builder: (context) => ElevatedButton(
            onPressed: () => open(context),
            child: const Text('open sheet'),
          ),
        ),
      ),
    ),
  );
  await t.pump();
}

/// Opens the sheet and lets the (instant) fake answer. The skeleton animates forever, so never `pumpAndSettle`.
Future<void> openSheet(WidgetTester t) async {
  await t.tap(find.text('open sheet'));
  await t.pump();
  await t.pump(const Duration(milliseconds: 400));
  await t.pump(const Duration(milliseconds: 50));
}

Future<void> settle(WidgetTester t) async {
  await t.pump();
  await t.pump(const Duration(milliseconds: 400));
}

void main() {
  group('Improve my bio', () {
    testWidgets(
      'shows Current vs Suggestion, test mode label, disclaimer and quota; generating writes nothing',
      (t) async {
        final fake = FakeAiRepository();
        await pumpSheetHost(
          t,
          fake,
          (c) => showBioAiSheet(c, onboarding: false, onApplied: (_) {}),
        );
        await openSheet(t);
        expect(find.text('Improve my bio'), findsOneWidget);
        expect(find.text('AI preview (test mode)'), findsOneWidget);
        expect(find.text('Current'), findsOneWidget);
        expect(find.text('I edit films.'), findsOneWidget);
        expect(find.text('Suggestion'), findsOneWidget);
        expect(
          find.text('Professional: Wanjiru is a film editor based in Nairobi.'),
          findsOneWidget,
        );
        expect(
          find.text(
            "Check facts and names before applying — you're responsible for what you publish.",
          ),
          findsOneWidget,
        );
        for (final chip in ['Professional', 'Warm', 'Short']) {
          expect(find.text(chip), findsOneWidget);
        }
        expect(find.text('Discard'), findsOneWidget);
        expect(find.text('Apply'), findsOneWidget);
        expect(find.text('AI help used this month: 3 of 20'), findsOneWidget);
        // Apply never auto-writes: only a draft was requested.
        expect(fake.generated, ['improveBio']);
        expect(fake.applied, isEmpty);
      },
    );

    testWidgets('a real provider is labelled AI-assisted, not test mode', (
      t,
    ) async {
      final fake = FakeAiRepository(testMode: false);
      await pumpSheetHost(
        t,
        fake,
        (c) => showBioAiSheet(c, onboarding: false, onApplied: (_) {}),
      );
      await openSheet(t);
      expect(find.text('AI-assisted'), findsOneWidget);
      expect(find.text('AI preview (test mode)'), findsNothing);
    });

    testWidgets('tone chips regenerate the suggestion', (t) async {
      final fake = FakeAiRepository();
      await pumpSheetHost(
        t,
        fake,
        (c) => showBioAiSheet(c, onboarding: false, onApplied: (_) {}),
      );
      await openSheet(t);
      await t.tap(find.byKey(const ValueKey('aiTone_short')));
      await settle(t);
      expect(find.text('Short: Wanjiru edits films.'), findsOneWidget);
      await t.tap(find.byKey(const ValueKey('aiTone_warm')));
      await settle(t);
      expect(
        find.text('Warm: Wanjiru edits films and loves to collaborate.'),
        findsOneWidget,
      );
      expect(fake.tones, ['professional', 'short', 'warm']);
      expect(fake.applied, isEmpty);
    });

    testWidgets('onboarding starts warm and uses the draft call', (t) async {
      final fake = FakeAiRepository(current: null);
      await pumpSheetHost(
        t,
        fake,
        (c) => showBioAiSheet(c, onboarding: true, onApplied: (_) {}),
      );
      await openSheet(t);
      expect(find.text('Help me write this'), findsOneWidget);
      expect(fake.generated, ['draftBio']);
      expect(fake.tones, ['warm']);
      expect(find.text(AiStrings.nothingYet), findsOneWidget);
    });

    testWidgets('Apply writes the suggestion shown and closes the sheet', (
      t,
    ) async {
      final fake = FakeAiRepository();
      String? applied;
      await pumpSheetHost(
        t,
        fake,
        (c) =>
            showBioAiSheet(c, onboarding: false, onApplied: (s) => applied = s),
      );
      await openSheet(t);
      await t.tap(find.text('Apply'));
      await settle(t);
      const text = 'Professional: Wanjiru is a film editor based in Nairobi.';
      expect(fake.applied, [text]);
      expect(applied, text);
      expect(find.text('Improve my bio'), findsNothing);
    });

    testWidgets('Discard closes without writing anything', (t) async {
      final fake = FakeAiRepository();
      var applied = false;
      await pumpSheetHost(
        t,
        fake,
        (c) => showBioAiSheet(
          c,
          onboarding: false,
          onApplied: (_) => applied = true,
        ),
      );
      await openSheet(t);
      await t.tap(find.text('Discard'));
      await settle(t);
      expect(find.text('Improve my bio'), findsNothing);
      expect(fake.applied, isEmpty);
      expect(applied, isFalse);
    });

    testWidgets('a provider failure says so, offers retry and cannot apply', (
      t,
    ) async {
      final fake = FakeAiRepository(
        failure: const ApiFailure(
          code: 'EXTERNAL_SERVICE_ERROR',
          message: 'upstream said something technical',
          statusCode: 503,
        ),
      );
      await pumpSheetHost(
        t,
        fake,
        (c) => showBioAiSheet(c, onboarding: false, onApplied: (_) {}),
      );
      await openSheet(t);
      expect(
        find.text("AI help isn't available right now. Your work is unchanged."),
        findsOneWidget,
      );
      expect(find.text('upstream said something technical'), findsNothing);
      expect(find.byKey(const ValueKey('aiRetry')), findsOneWidget);
      await t.tap(find.text('Apply'));
      await settle(t);
      expect(fake.applied, isEmpty);
      // The member can try again once it is back.
      fake.failure = null;
      await t.tap(find.byKey(const ValueKey('aiRetry')));
      await settle(t);
      expect(find.byKey(const ValueKey('aiSuggestion')), findsOneWidget);
    });

    testWidgets(
      'the monthly limit and a moderation block show their own message',
      (t) async {
        final fake = FakeAiRepository(
          failure: const ApiFailure(
            code: 'RATE_LIMITED',
            message: "You've used this month's AI help. It resets on the 1st.",
            statusCode: 429,
          ),
        );
        await pumpSheetHost(
          t,
          fake,
          (c) => showBioAiSheet(c, onboarding: false, onApplied: (_) {}),
        );
        await openSheet(t);
        expect(
          find.text("You've used this month's AI help. It resets on the 1st."),
          findsOneWidget,
        );
      },
    );

    testWidgets('a failed Apply keeps the sheet open and changes nothing', (
      t,
    ) async {
      final fake = FakeAiRepository(applyFailure: const NetworkFailure());
      var applied = false;
      await pumpSheetHost(
        t,
        fake,
        (c) => showBioAiSheet(
          c,
          onboarding: false,
          onApplied: (_) => applied = true,
        ),
      );
      await openSheet(t);
      await t.tap(find.text('Apply'));
      await settle(t);
      expect(find.text(AiStrings.applyFailed), findsOneWidget);
      expect(find.text('Improve my bio'), findsOneWidget);
      expect(applied, isFalse);
    });
  });

  group('Help me describe this', () {
    testWidgets('drafts from the saved project and Apply writes it', (t) async {
      final fake = FakeAiRepository(current: 'Old text');
      String? applied;
      await pumpSheetHost(
        t,
        fake,
        (c) => showProjectAiSheet(
          c,
          projectId: 'p-1',
          onApplied: (s) => applied = s,
        ),
      );
      await openSheet(t);
      expect(find.text('Help me describe this'), findsOneWidget);
      expect(find.text('Old text'), findsOneWidget);
      expect(
        find.text('Mvua video, where I worked as editor.'),
        findsOneWidget,
      );
      expect(fake.applied, isEmpty);
      await t.tap(find.text('Apply'));
      await settle(t);
      expect(fake.applied, ['Mvua video, where I worked as editor.']);
      expect(applied, 'Mvua video, where I worked as editor.');
    });
  });

  group('In plain words (opportunity)', () {
    testWidgets(
      'shows the summary, the computed points and the verbatim disclaimer',
      (t) async {
        final fake = FakeAiRepository();
        await pumpSheetHost(
          t,
          fake,
          (c) => showOpportunityAiSheet(c, opportunityId: 'o-1'),
        );
        await openSheet(t);
        expect(find.text('In plain words'), findsOneWidget);
        expect(
          find.text('A fund for new short films by Kenyan filmmakers.'),
          findsOneWidget,
        );
        expect(find.text('Not quite yet'), findsOneWidget);
        expect(find.text('Prepare'), findsOneWidget);
        expect(find.text('Timing'), findsOneWidget);
        expect(find.text('Three published projects'), findsWidgets);
        expect(
          find.text('AI-assisted summary · review before relying on it'),
          findsOneWidget,
        );
        expect(find.text('Help me prepare'), findsOneWidget);
        expect(fake.prepared, isEmpty);
      },
    );

    testWidgets('Copy puts the summary on the clipboard', (t) async {
      final fake = FakeAiRepository();
      String? copied;
      t.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        SystemChannels.platform,
        (call) async {
          if (call.method == 'Clipboard.setData') {
            copied = (call.arguments as Map)['text'] as String?;
          }
          return null;
        },
      );
      addTearDown(
        () => t.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          SystemChannels.platform,
          null,
        ),
      );
      await pumpSheetHost(
        t,
        fake,
        (c) => showOpportunityAiSheet(c, opportunityId: 'o-1'),
      );
      await openSheet(t);
      await t.tap(find.byKey(const ValueKey('aiCopy')));
      await t.pump();
      expect(copied, 'A fund for new short films by Kenyan filmmakers.');
    });

    testWidgets(
      'Help me prepare saves a checklist linked to the missing items',
      (t) async {
        final fake = FakeAiRepository();
        await pumpSheetHost(
          t,
          fake,
          (c) => showOpportunityAiSheet(c, opportunityId: 'o-1'),
        );
        await openSheet(t);
        expect(find.byKey(const ValueKey('aiChecklist')), findsNothing);
        await t.tap(find.text('Help me prepare'));
        await settle(t);
        expect(fake.prepared, [
          ['Gather three film samples'],
        ]);
        expect(find.byKey(const ValueKey('aiChecklist')), findsOneWidget);
        expect(find.text(AiStrings.prepareDone), findsOneWidget);
        expect(find.text('Gather three film samples'), findsOneWidget);
        // Still open: the member sees what was created.
        expect(find.text('In plain words'), findsOneWidget);
      },
    );
  });

  group('What should I learn next?', () {
    testWidgets('lists catalogue picks with a reason and opens one', (t) async {
      final fake = FakeAiRepository();
      String? opened;
      await pumpSheetHost(
        t,
        fake,
        (c) => showLearnNextAiSheet(c, onOpen: (id) => opened = id),
      );
      await openSheet(t);
      expect(find.text('What should I learn next?'), findsOneWidget);
      expect(find.text('Colour grading basics'), findsOneWidget);
      expect(
        find.text('A good next step for your discipline.'),
        findsOneWidget,
      );
      expect(find.text(AiStrings.learnDisclaimer), findsOneWidget);
      await t.tap(find.byKey(const ValueKey('aiRec_c-1')));
      await settle(t);
      expect(opened, 'c-1');
    });
  });
}
