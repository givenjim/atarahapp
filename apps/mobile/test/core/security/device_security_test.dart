import 'package:atarah/core/security/device_security.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const channel = MethodChannel('app.atarah.mobile/security');
  final calls = <MethodCall>[];

  void answer(Object? Function(MethodCall) handler) {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (call) async {
          calls.add(call);
          return handler(call);
        });
  }

  setUp(calls.clear);
  tearDown(
    () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, null),
  );

  test(
    'secure screen is reference counted: off only after the last release',
    () async {
      answer((_) => null);
      final s = DeviceSecurity();
      await s.acquireSecureScreen();
      await s.acquireSecureScreen();
      await s.releaseSecureScreen();
      expect(calls.map((c) => c.arguments), [true]);
      await s.releaseSecureScreen();
      expect(calls.map((c) => c.arguments), [true, false]);
      await s.releaseSecureScreen(); // an extra release is harmless
      expect(s.holds, 0);
      expect(calls, hasLength(2));
    },
  );

  test('a platform without the channel is a no-op and never throws', () async {
    final s = DeviceSecurity();
    await s.acquireSecureScreen();
    await s.releaseSecureScreen();
    expect(await s.looksCompromised(), isFalse);
  });

  test('a native error never breaks the screen', () async {
    answer((_) => throw PlatformException(code: 'x'));
    final s = DeviceSecurity();
    await s.acquireSecureScreen();
    expect(await s.looksCompromised(), isFalse);
  });

  test('the root advisory returns what the native side reports', () async {
    answer((c) => c.method == 'deviceIntegrity' ? true : null);
    expect(await DeviceSecurity().looksCompromised(), isTrue);
  });

  testWidgets('SecureScreen turns protection on while mounted and off after', (
    tester,
  ) async {
    answer((_) => null);
    await tester.pumpWidget(
      const ProviderScope(
        child: MaterialApp(home: SecureScreen(child: Text('pay'))),
      ),
    );
    expect(calls.map((c) => c.arguments), [true]);
    await tester.pumpWidget(const SizedBox());
    expect(calls.map((c) => c.arguments), [true, false]);
  });
}
