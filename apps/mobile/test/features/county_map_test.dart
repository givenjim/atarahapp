import 'dart:io';

import 'package:atarah/features/economy/county_geo.dart';
import 'package:atarah/features/economy/county_map.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/pump_app.dart';

KenyaGeo _geo() =>
    KenyaGeo.parse(File('assets/geo/kenya_counties.json').readAsStringSync());

void main() {
  const size = Size(360, 456);

  group('bundled county outlines', () {
    test('has the 47 counties with unique codes and numbers 1 to 47', () {
      final geo = _geo();
      expect(geo.counties, hasLength(47));
      expect({for (final c in geo.counties) c.code}, hasLength(47));
      expect(geo.counties.map((c) => c.number).toList()..sort(), [
        for (var i = 1; i <= 47; i++) i,
      ]);
      expect(geo.counties.firstWhere((c) => c.code == 'NBI').name, 'Nairobi');
    });
  });

  group('map tap targets', () {
    final layout = CountyMapLayout.build(_geo(), size);

    test(
      'tapping a county anchor selects it, or the small county beside it',
      () {
        for (final c in layout.counties) {
          final hit = layout.hit(c.anchor);
          if (hit?.code == c.code) continue;
          // A large county's anchor can sit within 24 px of a small county's (Nairobi sits inside Kiambu and
          // Kajiado): the small county wins there by design, and the large one is reachable elsewhere in its outline.
          expect(c.isSmall, isFalse, reason: c.shape.name);
          expect(hit, isNotNull, reason: c.shape.name);
          expect(hit!.isSmall, isTrue, reason: c.shape.name);
          expect((hit.anchor - c.anchor).distance, lessThanOrEqualTo(24));
        }
      },
    );

    test('small counties are as easy to hit as large ones (48 px target)', () {
      final small = layout.counties.where((c) => c.isSmall).toList();
      expect(small, isNotEmpty);
      for (final c in small) {
        // Within 10 px of the anchor still means this county, unless the tap is inside another small county's
        // outline or nearer to that county's anchor.
        for (final d in const [Offset(10, 0), Offset(-10, 0), Offset(0, 10)]) {
          final tap = c.anchor + d;
          final hit = layout.hit(tap);
          expect(hit, isNotNull, reason: c.shape.name);
          if (hit!.code != c.code) {
            expect(
              hit.path.contains(tap) ||
                  (hit.anchor - tap).distance < d.distance,
              isTrue,
              reason: '${c.shape.name} tapped at $d went to ${hit.shape.name}',
            );
          }
        }
      }
    });

    test('tapping the sea or another country selects nothing', () {
      expect(layout.hit(const Offset(2, 2)), isNull);
      expect(layout.hit(Offset(size.width - 2, size.height - 2)), isNull);
    });

    testWidgets('a tap on the canvas reports the county code', (tester) async {
      final geo = _geo();
      String? picked;
      await tester.pumpAt(
        Center(
          child: SizedBox(
            width: size.width,
            child: CountyMap(
              geo: geo,
              semanticLabel: 'County map',
              pins: const [CountyPin(code: 'NBI', count: 600)],
              onSelect: (c) => picked = c,
            ),
          ),
        ),
        scaffold: false,
      );
      final canvas = find.byKey(const ValueKey('county-map-canvas'));
      final box = tester.getRect(canvas);
      final built = CountyMapLayout.build(geo, box.size);
      await tester.tapAt(box.topLeft + built.byCode('NBI')!.anchor);
      expect(picked, 'NBI');
    });
  });

  group('pin size', () {
    test('grows with the count and a hidden count gets the smallest pin', () {
      expect(pinRadius(null, 600), 4);
      expect(pinRadius(600, 600), 12);
      expect(pinRadius(150, 600), lessThan(pinRadius(600, 600)));
      expect(pinRadius(150, 600), greaterThan(pinRadius(null, 600)));
    });
  });
}
