import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/auth/session_controller.dart';
import '../../core/connectivity/connectivity_provider.dart';
import '../../core/offline/action_queue.dart';
import '../../core/providers.dart';
import '../learning/learning_providers.dart';
import '../opportunities/opportunities_providers.dart';

/// The member's queue of offline actions, on this device.
final actionQueueProvider = Provider<ActionQueue>(
  (ref) => ActionQueue(
    ref.watch(keyValueStoreProvider),
    ref.watch(sessionControllerProvider).value?.id,
  ),
);

class OfflineSyncState {
  const OfflineSyncState({
    this.pending = const [],
    this.conflicts = const [],
    this.replaying = false,
  });

  /// Actions waiting for a connection, oldest first.
  final List<QueuedAction> pending;

  /// Actions the server refused or that were given up on, not yet acknowledged by the member.
  final List<ReplayConflict> conflicts;
  final bool replaying;

  OfflineSyncState copyWith({
    List<QueuedAction>? pending,
    List<ReplayConflict>? conflicts,
    bool? replaying,
  }) => OfflineSyncState(
    pending: pending ?? this.pending,
    conflicts: conflicts ?? this.conflicts,
    replaying: replaying ?? this.replaying,
  );

  /// The member's latest wish for a target in a group, if it is still waiting (null when nothing waits).
  QueuedActionKind? waitingFor(String group, String targetId) {
    for (final a in pending.reversed) {
      if (a.key == '$group:$targetId') return a.kind;
    }
    return null;
  }
}

/// Queues the safe actions that were taken offline (save, un-save, mark complete) and replays them when the
/// connection returns, on start and on a manual "Retry". After a replay it refreshes the lists the actions touch and
/// reports what the server refused, so the member is told rather than left guessing.
class OfflineSync extends Notifier<OfflineSyncState> {
  @override
  OfflineSyncState build() {
    ref.listen(isOnlineProvider, (_, next) {
      if (next.value == true) unawaited(replay());
    });
    // The queue survives restarts: load it, then send it if the device is online.
    Future.microtask(() async {
      if (!ref.mounted) return;
      final pending = await ref.read(actionQueueProvider).pending();
      if (!ref.mounted) return;
      state = state.copyWith(pending: pending);
      if (pending.isNotEmpty && !ref.read(isOfflineProvider)) await replay();
    });
    return const OfflineSyncState();
  }

  Future<void> enqueue(QueuedActionKind kind, String targetId) async {
    final pending = await ref.read(actionQueueProvider).enqueue(kind, targetId);
    if (ref.mounted) state = state.copyWith(pending: pending);
  }

  Future<void> replay() async {
    if (state.replaying) return;
    final queue = ref.read(actionQueueProvider);
    if ((await queue.pending()).isEmpty) return;
    state = state.copyWith(replaying: true);
    final report = await queue.replay(_send);
    if (!ref.mounted) return;
    final pending = await queue.pending();
    if (!ref.mounted) return;
    state = state.copyWith(
      pending: pending,
      conflicts: [...state.conflicts, ...report.conflicts],
      replaying: false,
    );
    if (report.applied.isNotEmpty || report.conflicts.isNotEmpty) {
      _refresh(report);
    }
  }

  /// The member has seen the conflicts.
  void acknowledgeConflicts() => state = state.copyWith(conflicts: const []);

  Future<void> _send(QueuedAction a) async {
    final opportunities = ref.read(opportunitiesRepositoryProvider);
    final learning = ref.read(learningRepositoryProvider);
    switch (a.kind) {
      case QueuedActionKind.saveOpportunity:
        await opportunities.save(a.targetId);
      case QueuedActionKind.unsaveOpportunity:
        await opportunities.unsave(a.targetId);
      case QueuedActionKind.saveLearning:
        await learning.save(a.targetId);
      case QueuedActionKind.unsaveLearning:
        await learning.unsave(a.targetId);
      case QueuedActionKind.completeLearning:
        await learning.complete(a.targetId);
      case QueuedActionKind.completeLesson:
        await learning.progress(a.targetId, completed: true);
    }
  }

  void _refresh(ReplayReport report) {
    final touched = {
      ...report.applied,
      ...report.conflicts.map((c) => c.action),
    };
    for (final a in touched) {
      switch (a.kind) {
        case QueuedActionKind.saveOpportunity:
        case QueuedActionKind.unsaveOpportunity:
          // The server's answer is the truth again: drop the optimistic override.
          ref.read(opportunitySavesProvider.notifier).forget(a.targetId);
          ref
            ..invalidate(opportunitiesHomeProvider)
            ..invalidate(myOpportunitiesProvider)
            ..invalidate(opportunityDetailProvider(a.targetId));
        case QueuedActionKind.saveLearning:
        case QueuedActionKind.unsaveLearning:
        case QueuedActionKind.completeLearning:
          ref.read(learningSavesProvider.notifier).forget(a.targetId);
          ref
            ..invalidate(learningHubProvider)
            ..invalidate(myLearningProvider)
            ..invalidate(learningStatsProvider)
            ..invalidate(learningDetailProvider(a.targetId));
        case QueuedActionKind.completeLesson:
          ref
            ..invalidate(lessonProvider(a.targetId))
            ..invalidate(learningHubProvider)
            ..invalidate(myLearningProvider)
            ..invalidate(learningStatsProvider);
      }
    }
  }
}

final offlineSyncProvider = NotifierProvider<OfflineSync, OfflineSyncState>(
  OfflineSync.new,
);
