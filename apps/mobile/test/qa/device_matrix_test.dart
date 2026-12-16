import 'package:flutter/foundation.dart' show FlutterError, FlutterErrorDetails;
import 'package:flutter_test/flutter_test.dart';

import 'qa_support.dart';

/// P3-M7 device and text-scale matrix: every key screen of Phases 1 to 3 is rendered through the real app at text
/// scale 1.0 and 2.0 on a small (360x640), mid (411x891), large (480x1000) and iPhone-class (390x844) logical size.
/// A layout overflow, a render error or any other framework exception fails the test, and the failure names the
/// widget that overflowed (its source location) so it can be fixed.
void main() {
  for (final screen in qaScreens) {
    group('${screen.name} (${screen.path})', () {
      for (final device in qaDevices) {
        for (final scale in qaScales) {
          testWidgets('${device.name} at ${scale}x text', (t) async {
            final errors = <FlutterErrorDetails>[];
            final previous = FlutterError.onError;
            FlutterError.onError = (d) {
              errors.add(d);
              previous?.call(d);
            };
            try {
              await openQaScreen(
                t,
                screen,
                size: device.size,
                textScale: scale,
              );
            } finally {
              FlutterError.onError = previous;
            }
            t.takeException();
            if (errors.isNotEmpty) {
              final first = errors.first.toString();
              fail(
                '${screen.path} on ${device.name} at ${scale}x: '
                '${errors.length} error(s): ${first.substring(0, first.length.clamp(0, 2500))}',
              );
            }
          });
        }
      }
    });
  }
}
