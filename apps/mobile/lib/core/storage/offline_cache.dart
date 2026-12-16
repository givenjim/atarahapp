import 'dart:convert';

import 'secure_storage.dart';

/// A read-only copy of the few things the member can still read without a connection: their Passport and their
/// saved opportunities. Kept per member (the key carries the member id), never sent anywhere, replaced by the
/// server's copy as soon as a request succeeds, and every method swallows storage errors because a cache must never
/// break the screen it serves.
class OfflineCache {
  OfflineCache(this._store, this._memberId);

  final KeyValueStore _store;
  final String? _memberId;

  String _key(String name) => 'offline.${_memberId ?? 'anon'}.$name';

  Future<void> write(String name, Object json, {DateTime? now}) async {
    if (_memberId == null) return;
    try {
      // The envelope records when the server's copy was taken, for "Last updated" on the offline screen.
      await _store.write(
        _key(name),
        jsonEncode({
          'at': (now ?? DateTime.now()).toUtc().toIso8601String(),
          'data': json,
        }),
      );
    } on Object {
      // A cache miss later is harmless.
    }
  }

  /// The stored JSON (a map or a list), or null when nothing is stored or it cannot be read.
  Future<Object?> read(String name) async => (await readEntry(name))?.data;

  /// The stored JSON with the time it was saved (null for a copy written before times were kept).
  Future<({Object? data, DateTime? savedAt})?> readEntry(String name) async {
    if (_memberId == null) return null;
    try {
      final raw = await _store.read(_key(name));
      if (raw == null) return null;
      final decoded = jsonDecode(raw);
      if (decoded is Map &&
          decoded.containsKey('at') &&
          decoded.containsKey('data')) {
        return (
          data: decoded['data'] as Object?,
          savedAt: DateTime.tryParse('${decoded['at']}')?.toLocal(),
        );
      }
      return (data: decoded as Object?, savedAt: null);
    } on Object {
      return null;
    }
  }
}

/// The names the app keeps offline copies under.
abstract final class OfflineNames {
  static const passport = 'passport';
  static const savedOpportunities = 'saved-opportunities';
  static const home = 'home';
  static const exploreFirstPage = 'explore-first-page';
  static const opportunitiesHome = 'opportunities-home';
  static const learningMine = 'learning-mine-active';
}
