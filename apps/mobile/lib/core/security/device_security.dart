import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Native security helpers (P3-M6, MASVS-PLATFORM and MASVS-RESILIENCE), reached through one method channel that
/// MainActivity.kt (Android) and AppDelegate.swift (iOS) answer.
///
/// - [acquireSecureScreen] / [releaseSecureScreen] switch on FLAG_SECURE on Android (no screenshots, no screen
///   recording, a blank task-switcher thumbnail) and a cover view on iOS. Calls are reference counted, so two secure
///   screens on the stack do not switch it off early.
/// - [looksCompromised] is an ADVISORY root or jailbreak check. The app warns once; it never blocks the member.
///
/// A platform that does not implement the channel (tests, web, desktop) is simply a no-op.
class DeviceSecurity {
  DeviceSecurity({MethodChannel? channel})
    : _channel = channel ?? const MethodChannel('app.atarah.mobile/security');

  final MethodChannel _channel;
  int _holds = 0;

  /// How many secure screens are showing now (exposed for tests).
  @visibleForTesting
  int get holds => _holds;

  Future<void> acquireSecureScreen() async {
    _holds += 1;
    if (_holds == 1) await _setSecure(true);
  }

  Future<void> releaseSecureScreen() async {
    if (_holds == 0) return;
    _holds -= 1;
    if (_holds == 0) await _setSecure(false);
  }

  Future<void> _setSecure(bool on) async {
    try {
      await _channel.invokeMethod<void>('setSecure', on);
    } on MissingPluginException {
      // No native side on this platform.
    } on PlatformException {
      // Hardening must never break a payment or a verification.
    }
  }

  /// True when the device shows signs of root or jailbreak. False when unknown.
  Future<bool> looksCompromised() async {
    try {
      return await _channel.invokeMethod<bool>('deviceIntegrity') ?? false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }
}

final deviceSecurityProvider = Provider<DeviceSecurity>(
  (ref) => DeviceSecurity(),
);

/// Wraps a screen that shows payment details or identity documents. While it is mounted, screenshots, screen
/// recording and the task-switcher preview are blocked.
class SecureScreen extends ConsumerStatefulWidget {
  const SecureScreen({super.key, required this.child});

  final Widget child;

  @override
  ConsumerState<SecureScreen> createState() => _SecureScreenState();
}

class _SecureScreenState extends ConsumerState<SecureScreen> {
  late final DeviceSecurity _security;

  @override
  void initState() {
    super.initState();
    _security = ref.read(deviceSecurityProvider);
    _security.acquireSecureScreen();
  }

  @override
  void dispose() {
    _security.releaseSecureScreen();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
