import 'package:atarah/core/design_system/design_system.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'qa_support.dart';

/// P3-M7 goldens for the Phase 2 and 3 screens that had none (the Phase 1 screens are in
/// `test/features/goldens/screens`). 390x844 at 1x, light and dark, through the real app and router, with the
/// bundled Plus Jakarta Sans and Lucide fonts loaded by `flutter_test_config.dart`. Regenerate after intentional
/// visual changes: `flutter test --update-goldens test/qa/qa_goldens_test.dart`.
const _shots = <(String, String)>[
  ('mentorship', '/mentorship'),
  ('marketplace', '/marketplace'),
  ('economy', '/economy'),
  ('offline', '/offline'),
  ('membership', '/settings/membership'),
];

void main() {
  for (final appearance in AtAppearance.values) {
    for (final (name, path) in _shots) {
      testWidgets('$name, ${appearance.name}', (t) async {
        await openQaScreen(
          t,
          QaScreen(name, path),
          appearance: appearance,
        );
        await expectLater(
          find.byType(MaterialApp),
          matchesGoldenFile('goldens/$name.${appearance.name}.png'),
        );
      });
    }
  }
}
