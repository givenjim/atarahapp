import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/session_controller.dart';
import '../../core/providers.dart';
import '../../core/storage/offline_cache.dart';

/// The things the app keeps a copy of on the device.
enum OfflineKind {
  passport(OfflineNames.passport),
  home(OfflineNames.home),
  explore(OfflineNames.exploreFirstPage),
  opportunities(OfflineNames.opportunitiesHome),
  savedOpportunities(OfflineNames.savedOpportunities),
  learning(OfflineNames.learningMine);

  const OfflineKind(this.cacheName);
  final String cacheName;
}

class OfflineEntry {
  const OfflineEntry(this.kind, {this.count, this.savedAt});

  final OfflineKind kind;

  /// How many items the copy holds, for the lists that have a count.
  final int? count;

  /// When the server's copy was taken; null for a copy written before times were kept.
  final DateTime? savedAt;
}

int? _countOf(OfflineKind kind, Object? data) {
  if (data is! Map) return null;
  switch (kind) {
    case OfflineKind.savedOpportunities:
    case OfflineKind.learning:
      final items = data['items'];
      return (data['total'] as num?)?.toInt() ??
          (items is List ? items.length : null);
    case _:
      return null;
  }
}

/// What is really saved on this device for the signed-in member, read from the device copies themselves (nothing is
/// listed that is not there). The courses and lessons the member opened stay reachable from "Skill Labs in progress".
final offlineInventoryProvider = FutureProvider.autoDispose<List<OfflineEntry>>(
  (ref) async {
    final memberId = ref.watch(sessionControllerProvider).value?.id;
    final cache = OfflineCache(ref.watch(keyValueStoreProvider), memberId);
    final entries = <OfflineEntry>[];
    for (final kind in OfflineKind.values) {
      final hit = await cache.readEntry(kind.cacheName);
      if (hit == null || hit.data == null) continue;
      entries.add(
        OfflineEntry(
          kind,
          count: _countOf(kind, hit.data),
          savedAt: hit.savedAt,
        ),
      );
    }
    return entries;
  },
);
