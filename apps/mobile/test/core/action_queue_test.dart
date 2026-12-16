import 'package:atarah/core/networking/failures.dart';
import 'package:atarah/core/offline/action_queue.dart';
import 'package:atarah/core/offline/swr.dart';
import 'package:atarah/core/storage/offline_cache.dart';
import 'package:atarah/core/storage/secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';

ApiFailure _api(int status, [String message = 'No.']) =>
    ApiFailure(code: 'X', message: message, statusCode: status);

void main() {
  late MemoryKeyValueStore store;
  late DateTime now;
  ActionQueue queue0({String? member = 'm1', int maxAttempts = 3}) =>
      ActionQueue(store, member, now: () => now, maxAttempts: maxAttempts);

  setUp(() {
    store = MemoryKeyValueStore();
    now = DateTime.utc(2026, 12, 3, 8);
  });

  group('ActionQueue', () {
    test('keeps actions on the device, per member, across instances', () async {
      await queue0().enqueue(QueuedActionKind.saveOpportunity, 'o1');
      expect((await queue0().pending()).map((a) => a.targetId), ['o1']);
      expect(await queue0(member: 'm2').pending(), isEmpty);
      expect(await queue0(member: null).pending(), isEmpty);
    });

    test('a later wish on the same target replaces the earlier one', () async {
      final q = queue0();
      await q.enqueue(QueuedActionKind.saveOpportunity, 'o1');
      await q.enqueue(QueuedActionKind.saveOpportunity, 'o2');
      await q.enqueue(QueuedActionKind.unsaveOpportunity, 'o1');
      final pending = await q.pending();
      expect(pending.map((a) => '${a.kind.name}:${a.targetId}'), [
        'saveOpportunity:o2',
        'unsaveOpportunity:o1',
      ]);
      expect(
        await q.waitingFor('opportunity-save', 'o1'),
        QueuedActionKind.unsaveOpportunity,
      );
    });

    test(
      'actions of different groups on one target do not replace each other',
      () async {
        final q = queue0();
        await q.enqueue(QueuedActionKind.saveLearning, 'c1');
        await q.enqueue(QueuedActionKind.completeLearning, 'c1');
        expect((await q.pending()).length, 2);
      },
    );

    test('replays in order and empties the queue', () async {
      final q = queue0();
      await q.enqueue(QueuedActionKind.saveOpportunity, 'o1');
      await q.enqueue(QueuedActionKind.completeLesson, 'l1');
      final sent = <String>[];
      final report = await q.replay((a) async => sent.add(a.targetId));
      expect(sent, ['o1', 'l1']);
      expect(report.applied.length, 2);
      expect(report.conflicts, isEmpty);
      expect(report.remaining, 0);
      expect(await q.pending(), isEmpty);
    });

    test(
      'a lost connection stops the replay and keeps everything in order',
      () async {
        final q = queue0();
        await q.enqueue(QueuedActionKind.saveOpportunity, 'o1');
        await q.enqueue(QueuedActionKind.saveOpportunity, 'o2');
        await q.enqueue(QueuedActionKind.saveOpportunity, 'o3');
        final sent = <String>[];
        final report = await q.replay((a) async {
          if (a.targetId == 'o2') throw const NetworkFailure();
          sent.add(a.targetId);
        });
        expect(sent, ['o1']);
        expect(report.stoppedOffline, isTrue);
        expect(report.remaining, 2);
        expect((await q.pending()).map((a) => a.targetId), ['o2', 'o3']);
      },
    );

    test('a signed-out session keeps the action for later', () async {
      final q = queue0();
      await q.enqueue(QueuedActionKind.saveOpportunity, 'o1');
      final report = await q.replay((_) async => throw _api(401));
      expect(report.remaining, 1);
      expect(report.conflicts, isEmpty);
    });

    test('a refusal or a vanished target is dropped and reported with the server words', () async {
      final q = queue0();
      await q.enqueue(QueuedActionKind.unsaveOpportunity, 'started');
      await q.enqueue(QueuedActionKind.saveOpportunity, 'gone');
      await q.enqueue(QueuedActionKind.saveOpportunity, 'fine');
      final report = await q.replay((a) async {
        if (a.targetId == 'started') {
          throw _api(409, 'You have started this one.');
        }
        if (a.targetId == 'gone') throw _api(404);
      });
      expect(report.applied.map((a) => a.targetId), ['fine']);
      expect(report.conflicts.map((c) => c.reason), [
        ConflictReason.rejected,
        ConflictReason.targetGone,
      ]);
      expect(report.conflicts.first.message, 'You have started this one.');
      expect(await q.pending(), isEmpty);
    });

    test(
      'completing something already complete counts as done, not a conflict',
      () async {
        final q = queue0();
        await q.enqueue(QueuedActionKind.completeLesson, 'l1');
        final report = await q.replay((_) async => throw _api(409));
        expect(report.applied.length, 1);
        expect(report.conflicts, isEmpty);
      },
    );

    test(
      'a server error is retried on later replays, then given up on',
      () async {
        final q = queue0(maxAttempts: 3);
        await q.enqueue(QueuedActionKind.saveLearning, 'c1');
        var calls = 0;
        Future<void> boom(QueuedAction a) async {
          calls++;
          throw _api(500, 'Server trouble.');
        }

        expect((await q.replay(boom)).remaining, 1);
        expect((await q.replay(boom)).remaining, 1);
        final last = await q.replay(boom);
        expect(last.remaining, 0);
        expect(last.conflicts.single.reason, ConflictReason.gaveUp);
        expect(calls, 3);
      },
    );

    test(
      'an action that waited too long is dropped without being sent',
      () async {
        final q = queue0();
        await q.enqueue(QueuedActionKind.saveOpportunity, 'o1');
        now = now.add(const Duration(days: 15));
        var sent = false;
        final report = await q.replay((_) async => sent = true);
        expect(sent, isFalse);
        expect(report.conflicts.single.reason, ConflictReason.gaveUp);
      },
    );

    test('an action queued during a replay is kept', () async {
      final q = queue0();
      await q.enqueue(QueuedActionKind.saveOpportunity, 'o1');
      final report = await q.replay((a) async {
        await q.enqueue(QueuedActionKind.saveOpportunity, 'late');
      });
      expect(report.applied.length, 1);
      expect((await q.pending()).map((a) => a.targetId), ['late']);
    });

    test('a corrupt queue reads as empty instead of crashing', () async {
      store.values['offline.m1.queue'] = '{not json';
      expect(await queue0().pending(), isEmpty);
      store.values['offline.m1.queue'] = '[{"kind":"nope"}, 3]';
      expect(await queue0().pending(), isEmpty);
    });
  });

  group('OfflineCache', () {
    test('keeps when a copy was saved and still reads copies written without a time', () async {
      final cache = OfflineCache(store, 'm1');
      await cache.write('passport', {
        'a': 1,
      }, now: DateTime.utc(2026, 12, 3, 8));
      final hit = await cache.readEntry('passport');
      expect(hit!.data, {'a': 1});
      expect(hit.savedAt!.toUtc(), DateTime.utc(2026, 12, 3, 8));
      store.values['offline.m1.old'] = '{"a":2}';
      expect((await cache.readEntry('old'))!.data, {'a': 2});
      expect((await cache.readEntry('old'))!.savedAt, isNull);
      expect(await OfflineCache(store, null).read('passport'), isNull);
    });
  });

  group('staleWhileRevalidate', () {
    test('yields the saved copy first, then the server copy', () async {
      final out = await staleWhileRevalidate<int>(
        cached: () async => 1,
        fetch: () async => 2,
      ).toList();
      expect(out, [1, 2]);
    });

    test('keeps the saved copy when the server cannot be reached', () async {
      final out = await staleWhileRevalidate<int>(
        cached: () async => 1,
        fetch: () async => throw const NetworkFailure(),
      ).toList();
      expect(out, [1]);
    });

    test('with nothing saved a failure is raised', () async {
      expect(
        staleWhileRevalidate<int>(
          cached: () async => null,
          fetch: () async => throw const NetworkFailure(),
        ).toList(),
        throwsA(isA<NetworkFailure>()),
      );
    });

    test('with nothing saved it just yields the server copy', () async {
      expect(
        await staleWhileRevalidate<int>(
          cached: () async => null,
          fetch: () async => 5,
        ).toList(),
        [5],
      );
    });
  });
}
