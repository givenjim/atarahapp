import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/features/economy/economy_screen.dart';
import 'package:atarah/features/economy/economy_strings.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/pump_app.dart';

CountySummaryDto _county(
  String code,
  String name,
  int number, {
  CountViewDto? creatives,
  int orgs = 0,
  int opps = 0,
}) => CountySummaryDto(
  id: 'id-$code',
  code: code,
  name: name,
  number: number,
  creatives:
      creatives ??
      const CountViewDto(label: '0 creatives', suppressed: false, count: 0),
  organisations: orgs,
  openOpportunities: opps,
);

void main() {
  final counties = [
    _county(
      'NBI',
      'Nairobi',
      47,
      creatives: const CountViewDto(
        label: '600 creatives',
        suppressed: false,
        count: 600,
      ),
      orgs: 12,
      opps: 8,
    ),
    _county(
      'NYM',
      'Nyamira',
      46,
      creatives: const CountViewDto(label: 'Fewer than 5', suppressed: true),
      orgs: 1,
    ),
  ];

  testWidgets('every county is a labelled button with code and counts', (
    tester,
  ) async {
    final handle = tester.ensureSemantics();
    String? opened;
    await tester.pumpAt(
      CountyList(counties: counties, onOpen: (c) => opened = c),
    );

    expect(
      find.bySemanticsLabel(
        EconomyStrings.countyRowSemantics(
          'Nairobi',
          'NBI',
          '600 creatives',
          12,
          8,
        ),
      ),
      findsOneWidget,
    );
    // A hidden count is read as the server's words, never as a number.
    final small = EconomyStrings.countyRowSemantics(
      'Nyamira',
      'NYM',
      'Fewer than 5',
      1,
      0,
    );
    expect(small, contains('Fewer than 5'));
    expect(find.bySemanticsLabel(small), findsOneWidget);

    expect(
      tester.getSemantics(find.bySemanticsLabel(small)),
      isSemantics(isButton: true, hasTapAction: true),
    );

    await tester.tap(find.text('NYM'));
    expect(opened, 'NYM');
    handle.dispose();
  });

  testWidgets('rows are at least 48 px tall', (tester) async {
    await tester.pumpAt(CountyList(counties: counties, onOpen: (_) {}));
    for (final code in ['NBI', 'NYM']) {
      final row = tester.getRect(
        find
            .ancestor(of: find.text(code), matching: find.byType(InkWell))
            .first,
      );
      expect(row.height, greaterThanOrEqualTo(48));
    }
  });

  testWidgets('no match shows the empty message', (tester) async {
    await tester.pumpAt(CountyList(counties: const [], onOpen: (_) {}));
    expect(find.text(EconomyStrings.noCountyMatches), findsOneWidget);
  });
}
