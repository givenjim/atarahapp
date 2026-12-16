import 'dart:io';

import 'package:atarah/core/design_system/design_system.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'qa_support.dart';

/// P3-M7 accessibility audit over the key screens of Phases 1 to 3 (Phase 1 screens also have their own audit in
/// `test/accessibility`): labelled tap targets, 48 dp targets and, on request, text contrast.
/// Contrast uses Flutter's pixel-sampling guideline, which reports artefacts (text over images and gradients), so it
/// runs only with `--dart-define=A11Y_CONTRAST=true` (see the P3-M7 section of docs/TESTING.md).
const _contrast = bool.fromEnvironment('A11Y_CONTRAST');

void main() {
  for (final screen in qaScreens) {
    group('${screen.name} (${screen.path})', () {
      testWidgets('controls are labelled and tap targets are 48 dp', (t) async {
        final handle = t.ensureSemantics();
        await openQaScreen(t, screen, size: const Size(390, 1800));
        await expectLater(t, meetsGuideline(labeledTapTargetGuideline));
        await expectLater(t, meetsGuideline(androidTapTargetGuideline));
        handle.dispose();
      });

      for (final appearance in AtAppearance.values) {
        testWidgets('text contrast, ${appearance.name}', (t) async {
          final handle = t.ensureSemantics();
          await openQaScreen(
            t,
            screen,
            size: const Size(390, 1800),
            appearance: appearance,
          );
          await expectLater(t, meetsGuideline(textContrastGuideline));
          handle.dispose();
        }, skip: !_contrast);
      }
    });
  }

  testWidgets('the county map has a screen-reader list alternative', (t) async {
    final handle = t.ensureSemantics();
    await openQaScreen(
      t,
      qaScreens.firstWhere((s) => s.path == '/economy'),
      size: const Size(390, 1800),
    );
    // Every county is reachable as a labelled row, with its code and counts, whatever the painted map shows.
    expect(
      find.bySemanticsLabel(RegExp(r'Nairobi.*NBI.*600 creatives')),
      findsWidgets,
    );
    expect(
      find.bySemanticsLabel(RegExp(r'Nyamira.*Fewer than 5')),
      findsWidgets,
    );
    handle.dispose();
  });

  test('icon-only buttons always carry a label', () {
    // `AtIconButton` requires `semanticLabel`; a raw Material `IconButton` must say `tooltip:` (read by TalkBack).
    final bad = <String>[];
    for (final f in Directory('lib').listSync(recursive: true)) {
      if (f is! File || !f.path.endsWith('.dart')) continue;
      if (f.path.contains('generated')) continue;
      final src = f.readAsStringSync();
      for (final m in RegExp(r'[^t]IconButton\(').allMatches(src)) {
        final end = (m.end + 600).clamp(0, src.length);
        final body = src.substring(m.end, end);
        // Stop at the next widget of the same kind or the end of this argument list (approximate, 600 chars).
        if (!body.contains('tooltip:') && !body.contains('semanticLabel')) {
          bad.add('${f.path}@${m.start}');
        }
      }
    }
    expect(bad, isEmpty, reason: bad.join(', '));
  });
}
