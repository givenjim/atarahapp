import 'dart:convert';

import '../networking/failures.dart';
import '../storage/secure_storage.dart';

/// The safe actions a member may take without a connection. Each one is idempotent on the server (saving twice or
/// marking a lesson complete twice is harmless), which is what makes replaying it later safe. Anything that spends
/// money, sends something to another person or needs a decision from the server (Apply, Book, Post, Pay) is never
/// queued: those stay disabled offline.
enum QueuedActionKind {
  saveOpportunity('opportunity-save'),
  unsaveOpportunity('opportunity-save'),
  saveLearning('learning-save'),
  unsaveLearning('learning-save'),
  completeLearning('learning-complete'),
  completeLesson('lesson-complete');

  const QueuedActionKind(this.group);

  /// Actions of one group on the same target replace each other (save then unsave of the same item: only the
  /// last wish counts).
  final String group;
}

class QueuedAction {
  const QueuedAction({
    required this.id,
    required this.kind,
    required this.targetId,
    required this.createdAt,
    this.attempts = 0,
  });

  final String id;
  final QueuedActionKind kind;
  final String targetId;
  final DateTime createdAt;
  final int attempts;

  String get key => '${kind.group}:$targetId';

  QueuedAction withAttempt() => QueuedAction(
    id: id,
    kind: kind,
    targetId: targetId,
    createdAt: createdAt,
    attempts: attempts + 1,
  );

  Map<String, Object?> toJson() => {
    'id': id,
    'kind': kind.name,
    'targetId': targetId,
    'createdAt': createdAt.toUtc().toIso8601String(),
    'attempts': attempts,
  };

  static QueuedAction? fromJson(Object? json) {
    if (json is! Map) return null;
    final kind = QueuedActionKind.values
        .where((k) => k.name == json['kind'])
        .firstOrNull;
    final created = DateTime.tryParse('${json['createdAt']}');
    final id = json['id'];
    final target = json['targetId'];
    if (kind == null || created == null || id is! String || target is! String) {
      return null;
    }
    return QueuedAction(
      id: id,
      kind: kind,
      targetId: target,
      createdAt: created,
      attempts: (json['attempts'] as num?)?.toInt() ?? 0,
    );
  }
}

/// Why a queued action was not applied and was dropped. The member is told, once.
enum ConflictReason {
  /// The thing was removed from the server meanwhile (404 or 410).
  targetGone,

  /// The server refused it (the member's state changed: for example "You have started this one", or the lesson is
  /// not open to them any more).
  rejected,

  /// The server kept failing, or the action waited too long.
  gaveUp,
}

class ReplayConflict {
  const ReplayConflict(this.action, this.reason, this.message);

  final QueuedAction action;
  final ConflictReason reason;

  /// Safe to show; the server's own words for a refusal.
  final String message;
}

class ReplayReport {
  const ReplayReport({
    this.applied = const [],
    this.conflicts = const [],
    this.remaining = 0,
    this.stoppedOffline = false,
  });

  final List<QueuedAction> applied;
  final List<ReplayConflict> conflicts;
  final int remaining;

  /// The replay stopped because the connection is gone again; nothing was lost.
  final bool stoppedOffline;
}

/// The member's queue of offline actions, kept on the device (per member, never sent anywhere except by
/// replaying each action against the API) and replayed in order when the connection returns.
///
/// Rules: a later action replaces an earlier one of the same group on the same target; a refusal by the server
/// (a conflict) drops that action and reports it; a lost connection stops the replay and keeps everything; a
/// server error is retried on later replays up to [maxAttempts]; an action older than [maxAge] is dropped.
class ActionQueue {
  ActionQueue(
    this._store,
    this._memberId, {
    DateTime Function()? now,
    this.maxAttempts = 5,
    this.maxAge = const Duration(days: 14),
    this.maxLength = 200,
  }) : _now = now ?? DateTime.now;

  final KeyValueStore _store;
  final String? _memberId;
  final DateTime Function() _now;
  final int maxAttempts;
  final Duration maxAge;
  final int maxLength;

  var _replaying = false;
  var _seq = 0;

  String get _key => 'offline.${_memberId ?? 'anon'}.queue';

  Future<List<QueuedAction>> pending() async {
    if (_memberId == null) return const [];
    try {
      final raw = await _store.read(_key);
      if (raw == null) return const [];
      final decoded = jsonDecode(raw);
      if (decoded is! List) return const [];
      return [for (final j in decoded) ?QueuedAction.fromJson(j)];
    } on Object {
      return const [];
    }
  }

  Future<void> _save(List<QueuedAction> list) async {
    if (_memberId == null) return;
    try {
      if (list.isEmpty) {
        await _store.delete(_key);
      } else {
        await _store.write(
          _key,
          jsonEncode([for (final a in list) a.toJson()]),
        );
      }
    } on Object {
      // Losing the queue costs the member a tap, never a crash.
    }
  }

  /// Adds an action, replacing an earlier one in the same group on the same target. Returns the queue.
  Future<List<QueuedAction>> enqueue(
    QueuedActionKind kind,
    String targetId,
  ) async {
    final action = QueuedAction(
      id: '${_now().microsecondsSinceEpoch}-${_seq++}',
      kind: kind,
      targetId: targetId,
      createdAt: _now(),
    );
    final list = [
      for (final a in await pending())
        if (a.key != action.key) a,
      action,
    ];
    final trimmed = list.length > maxLength
        ? list.sublist(list.length - maxLength)
        : list;
    await _save(trimmed);
    return trimmed;
  }

  /// What the member last asked for on this target, if it is still waiting (for showing the bookmark filled).
  Future<QueuedActionKind?> waitingFor(String group, String targetId) async {
    for (final a in (await pending()).reversed) {
      if (a.key == '$group:$targetId') return a.kind;
    }
    return null;
  }

  /// Sends the waiting actions in the order they were made. [send] performs one against the API and throws the
  /// app's typed failures. Only one replay runs at a time.
  Future<ReplayReport> replay(Future<void> Function(QueuedAction) send) async {
    if (_replaying) return ReplayReport(remaining: (await pending()).length);
    _replaying = true;
    try {
      final queue = await pending();
      final applied = <QueuedAction>[];
      final conflicts = <ReplayConflict>[];
      final keep = <QueuedAction>[];
      var offline = false;

      for (var i = 0; i < queue.length; i++) {
        final action = queue[i];
        if (offline) {
          keep.add(action);
          continue;
        }
        if (_now().difference(action.createdAt) > maxAge) {
          conflicts.add(
            ReplayConflict(
              action,
              ConflictReason.gaveUp,
              'This change waited too long and was not sent.',
            ),
          );
          continue;
        }
        try {
          await send(action);
          applied.add(action);
        } on NetworkFailure {
          offline = true;
          keep.add(action);
        } on ApiFailure catch (e) {
          final status = e.statusCode;
          if (status == 401) {
            // The session needs signing in again; the action is still wanted.
            offline = true;
            keep.add(action);
          } else if (status == 404 || status == 410) {
            conflicts.add(
              ReplayConflict(action, ConflictReason.targetGone, e.message),
            );
          } else if (status == 409 &&
              (action.kind == QueuedActionKind.completeLearning ||
                  action.kind == QueuedActionKind.completeLesson)) {
            // Already complete on the server: the wish is met.
            applied.add(action);
          } else if (status == 403 ||
              status == 409 ||
              status == 422 ||
              status == 400) {
            conflicts.add(
              ReplayConflict(action, ConflictReason.rejected, e.message),
            );
          } else {
            _retryOrGiveUp(action, e.message, keep, conflicts);
          }
        } on Object {
          _retryOrGiveUp(
            action,
            'We could not send this change.',
            keep,
            conflicts,
          );
        }
      }

      // Anything enqueued while the replay ran is kept after what is left.
      final latest = await pending();
      final seen = queue.map((a) => a.id).toSet();
      final added = [
        for (final a in latest)
          if (!seen.contains(a.id)) a,
      ];
      final merged = [
        for (final a in keep)
          if (!added.any((n) => n.key == a.key)) a,
        ...added,
      ];
      await _save(merged);
      return ReplayReport(
        applied: applied,
        conflicts: conflicts,
        remaining: merged.length,
        stoppedOffline: offline,
      );
    } finally {
      _replaying = false;
    }
  }

  void _retryOrGiveUp(
    QueuedAction action,
    String message,
    List<QueuedAction> keep,
    List<ReplayConflict> conflicts,
  ) {
    final next = action.withAttempt();
    if (next.attempts >= maxAttempts) {
      conflicts.add(ReplayConflict(action, ConflictReason.gaveUp, message));
    } else {
      keep.add(next);
    }
  }
}
