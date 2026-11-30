import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/core/networking/failures.dart';
import 'package:atarah/features/verification/verification_providers.dart';
import 'package:atarah/features/verification/verification_repository.dart';
import 'package:atarah/features/verification/verification_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import '../support/pump_app.dart';

const _reqs = [
  ('GOVERNMENT_ID', 'Government ID', 1),
  ('PROJECTS', '3 portfolio projects with your role', 3),
  ('REFERENCE', 'One reference from a client or collaborator', 1),
];

CaseViewDto _case({
  VerificationStatus status = VerificationStatus.notSubmitted,
  bool started = true,
  bool entitled = true,
  bool canEdit = true,
  bool canSubmit = false,
  bool needsInfo = false,
  bool canStart = false,
  int met = 0,
  String? moreInfoNote,
  String? feedback,
  DateTime? expiresAt,
  List<EvidenceItemDto> evidence = const [],
  List<ReferenceItemDto> references = const [],
}) {
  final submitted = status != VerificationStatus.notSubmitted;
  final decided = status == VerificationStatus.verified;
  return CaseViewDto(
    id: started ? 'case-1' : null,
    subjectType: VerificationSubjectType.creativeIdentity,
    subjectId: 'profile-1',
    status: status,
    entitled: entitled,
    canStart: canStart,
    canEdit: canEdit,
    canSubmit: canSubmit,
    needsInfo: needsInfo,
    moreInfoNote: moreInfoNote,
    feedback: feedback,
    expiresAt: expiresAt,
    slaWorkingDays: 5,
    requirements: [
      for (var i = 0; i < _reqs.length; i++)
        RequirementStateDto(
          key: _reqs[i].$1,
          label: _reqs[i].$2,
          description: 'About ${_reqs[i].$2}',
          minCount: _reqs[i].$3,
          count: i < met ? _reqs[i].$3 : 0,
          met: i < met,
        ),
    ],
    evidence: evidence,
    references: references,
    timeline: [
      TimelineStepDto(
        key: TimelineStepDtoKey.submitted,
        label: 'Application submitted',
        state: submitted
            ? TimelineStepDtoState.done
            : TimelineStepDtoState.upcoming,
      ),
      TimelineStepDto(
        key: TimelineStepDtoKey.underReview,
        label: 'Under review',
        state: decided
            ? TimelineStepDtoState.done
            : submitted
            ? TimelineStepDtoState.current
            : TimelineStepDtoState.upcoming,
      ),
      TimelineStepDto(
        key: TimelineStepDtoKey.decision,
        label: 'Decision',
        state: decided
            ? TimelineStepDtoState.done
            : TimelineStepDtoState.upcoming,
      ),
    ],
  );
}

class FakeVerificationRepository implements VerificationRepository {
  FakeVerificationRepository(this.current);

  CaseViewDto current;
  int started = 0;
  final List<String> submitted = [];
  final List<String> removed = [];
  CaseViewDto Function()? afterStart;
  CaseViewDto Function()? afterSubmit;
  bool failSubmit = false;

  @override
  Future<CaseViewDto> creative() async => current;

  @override
  Future<CaseViewDto> startCreative() async {
    started++;
    return current = afterStart?.call() ?? _case();
  }

  @override
  Future<CaseViewDto> submit(String caseId) async {
    if (failSubmit) {
      throw const ApiFailure(
        code: 'VALIDATION_ERROR',
        message: 'Add everything that is required, then submit.',
        statusCode: 400,
      );
    }
    submitted.add(caseId);
    return current =
        afterSubmit?.call() ??
        _case(status: VerificationStatus.submitted, canEdit: false);
  }

  @override
  Future<CaseViewDto> removeEvidence(String caseId, String evidenceId) async {
    removed.add(evidenceId);
    return current = _case();
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError(
    '${invocation.memberName} is not used by this test',
  );
}

Future<void> _open(WidgetTester t, FakeVerificationRepository repo) async {
  await t.pumpAt(
    ProviderScope(
      overrides: [verificationRepositoryProvider.overrideWithValue(repo)],
      child: const VerificationScreen(),
    ),
    scaffold: false,
    size: const Size(390, 2200),
  );
  await t.pumpAndSettle();
}

void main() {
  testWidgets('shows the intro, the timeline and what is required with ticks', (
    t,
  ) async {
    final handle = t.ensureSemantics();
    await _open(t, FakeVerificationRepository(_case(met: 1)));
    expect(find.textContaining('not a guarantee of quality'), findsOneWidget);
    expect(find.text('Application submitted'), findsOneWidget);
    expect(find.text('Under review'), findsOneWidget);
    expect(find.text('Government ID'), findsOneWidget);
    expect(
      find.text('3 portfolio projects with your role (0/3)'),
      findsOneWidget,
    );
    // One requirement met, two open: the ticks carry an accessible state.
    expect(
      find.bySemanticsLabel(RegExp('Government ID: Done')),
      findsOneWidget,
    );
    expect(find.bySemanticsLabel(RegExp('Still needed')), findsNWidgets(2));
    expect(find.text('Next'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('a draft cannot be submitted until everything is in', (t) async {
    final repo = FakeVerificationRepository(_case(met: 2));
    await _open(t, repo);
    expect(find.text('Submit for review'), findsOneWidget);
    await t.tap(find.text('Submit for review'), warnIfMissed: false);
    await t.pumpAndSettle();
    expect(repo.submitted, isEmpty);
  });

  testWidgets(
    'submits a complete draft and then shows it under review with the service level',
    (t) async {
      final repo = FakeVerificationRepository(_case(met: 3, canSubmit: true));
      await _open(t, repo);
      await t.tap(find.text('Submit for review'));
      await t.pumpAndSettle();
      expect(repo.submitted, ['case-1']);
      expect(find.textContaining('within 5 working days'), findsOneWidget);
      expect(find.text('Submit for review'), findsNothing);
      expect(find.text('Submitted'), findsOneWidget);
    },
  );

  testWidgets('shows the server refusal when a submit fails', (t) async {
    final repo = FakeVerificationRepository(_case(met: 3, canSubmit: true))
      ..failSubmit = true;
    await _open(t, repo);
    await t.tap(find.text('Submit for review'));
    await t.pumpAndSettle();
    expect(
      find.text('Add everything that is required, then submit.'),
      findsOneWidget,
    );
  });

  testWidgets('starts an application from the empty state', (t) async {
    final repo = FakeVerificationRepository(
      _case(started: false, canEdit: false, canStart: true),
    )..afterStart = () => _case();
    await _open(t, repo);
    await t.tap(find.text('Start application'));
    await t.pumpAndSettle();
    expect(repo.started, 1);
    expect(find.text('Choose projects'), findsOneWidget);
    expect(find.text('Add a reference'), findsOneWidget);
    expect(find.text('Add your ID'), findsOneWidget);
  });

  testWidgets('shows the reviewer request and lets the member send more', (
    t,
  ) async {
    final repo = FakeVerificationRepository(
      _case(
        status: VerificationStatus.underReview,
        needsInfo: true,
        moreInfoNote: 'Please add a second ID photo.',
        met: 3,
        canSubmit: true,
      ),
    );
    await _open(t, repo);
    expect(
      find.textContaining('Please add a second ID photo.'),
      findsOneWidget,
    );
    expect(find.text('Send what I added'), findsOneWidget);
  });

  testWidgets('a verified creative sees the expiry and no edit actions', (
    t,
  ) async {
    final repo = FakeVerificationRepository(
      _case(
        status: VerificationStatus.verified,
        canEdit: false,
        met: 3,
        expiresAt: DateTime.utc(2027, 11, 20),
      ),
    );
    await _open(t, repo);
    expect(find.textContaining('Verified until'), findsOneWidget);
    expect(find.text('Add a reference'), findsNothing);
    expect(find.text('Submit for review'), findsNothing);
  });

  testWidgets(
    'a rejected application shows the feedback and offers to apply again',
    (t) async {
      final repo = FakeVerificationRepository(
        _case(
          status: VerificationStatus.rejected,
          canEdit: false,
          canStart: true,
          feedback: 'The ID photo was too blurry to read.',
        ),
      );
      await _open(t, repo);
      expect(find.textContaining('too blurry'), findsOneWidget);
      expect(find.text('Apply again'), findsOneWidget);
    },
  );
}
