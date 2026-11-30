import 'package:atarah/core/api/generated/export.dart';
import 'package:atarah/core/design_system/design_system.dart';
import 'package:atarah/core/l10n/app_localizations.dart';
import 'package:atarah/core/routing/routes.dart';
import 'package:atarah/features/account/account_providers.dart';
import 'package:atarah/features/learning/learning_common.dart';
import 'package:atarah/features/membership/membership_providers.dart';
import 'package:atarah/features/membership/membership_repository.dart';
import 'package:atarah/features/membership/scholarship_screen.dart';
import 'package:atarah/features/payments/payment_models.dart';
import 'package:atarah/features/settings/membership_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

import '../support/fake_account.dart';

const _scholarship = ScholarshipStateDto(
  status: ScholarshipStateDtoStatus.none,
  canApply: true,
  criteria: 'Free Pro for a limited time may be offered to students.',
);

MembershipViewDto view({
  bool pro = false,
  MembershipViewDtoSource? source,
  MembershipViewDtoStatus? status,
  bool canRenew = false,
  bool canCancel = false,
  bool canResume = false,
  bool inGrace = false,
  int priceMinor = 120000,
  ScholarshipStateDto scholarship = _scholarship,
}) => MembershipViewDto(
  plan: pro ? MembershipViewDtoPlan.pro : MembershipViewDtoPlan.free,
  status: status ?? (pro ? MembershipViewDtoStatus.active : null),
  source: source ?? (pro ? MembershipViewDtoSource.paid : null),
  currentPeriodEnd: pro ? DateTime.utc(2026, 12, 20) : null,
  proPriceLabel: 'KES ${priceMinor ~/ 100}/month',
  priceMinor: priceMinor,
  currency: 'KES',
  comparison: const [
    PlanRowDto(label: 'Book paid mentorship sessions', free: false, pro: true),
  ],
  scholarshipNote: 'Students may qualify for free Pro access.',
  canUpgrade: !pro,
  canRenew: canRenew,
  canCancel: canCancel,
  canResume: canResume,
  willRenew: pro && source == null,
  inGrace: inGrace,
  graceEndsAt: inGrace ? DateTime.utc(2026, 12, 23) : null,
  nextPayment: pro && canCancel
      ? NextPaymentDto(
          amountLabel: 'KES 1,200',
          dueAt: DateTime.utc(2026, 12, 20),
        )
      : null,
  lastPayment: null,
  scholarship: scholarship,
);

class FakeMembershipRepository implements MembershipRepository {
  final calls = <String>[];
  final applications = <Map<String, Object?>>[];

  @override
  Future<MembershipViewDto> cancel() async {
    calls.add('cancel');
    return view(pro: true, status: MembershipViewDtoStatus.cancelled);
  }

  @override
  Future<MembershipViewDto> resume() async {
    calls.add('resume');
    return view(pro: true);
  }

  @override
  Future<ScholarshipApplicationDto> apply({
    required ApplyScholarshipDtoCategory category,
    required String institution,
    required String statement,
    String? evidenceMediaId,
  }) async {
    applications.add({
      'category': category,
      'institution': institution,
      'statement': statement,
      'evidence': evidenceMediaId,
    });
    return ScholarshipApplicationDto(
      id: 's1',
      category: ScholarshipApplicationDtoCategory.student,
      institution: institution,
      statement: statement,
      hasEvidence: evidenceMediaId != null,
      status: ScholarshipApplicationDtoStatus.submitted,
      createdAt: DateTime.utc(2026, 11, 20),
    );
  }

  @override
  Future<ScholarshipApplicationDto> withdraw() async {
    calls.add('withdraw');
    throw UnimplementedError();
  }

  @override
  Future<String> uploadEvidence(EvidenceFile file) async {
    calls.add('upload:${file.name}');
    return 'media-1';
  }
}

class FakeEvidencePicker implements EvidencePicker {
  @override
  Future<EvidenceFile?> pick() async => const EvidenceFile(
    path: '/tmp/card.pdf',
    name: 'card.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2000,
  );
}

Future<
  ({FakeMembershipRepository repo, List<String> paths, List<Object?> extras})
>
_pump(
  WidgetTester t,
  MembershipViewDto data, {
  Widget screen = const MembershipScreen(),
}) async {
  final account = FakeAccountRepository()..membershipData = data;
  final repo = FakeMembershipRepository();
  final paths = <String>[];
  final extras = <Object?>[];
  final router = GoRouter(
    initialLocation: '/start',
    routes: [
      GoRoute(path: '/start', builder: (_, _) => screen),
      GoRoute(
        path: Routes.scholarship,
        builder: (_, _) => const ScholarshipScreen(),
      ),
      GoRoute(
        path: Routes.membership,
        builder: (_, _) => const MembershipScreen(),
      ),
      GoRoute(
        path: Routes.pay,
        builder: (context, state) {
          paths.add(state.matchedLocation);
          extras.add(state.extra);
          return Scaffold(
            body: TextButton(
              onPressed: () => context.pop(),
              child: const Text('close pay'),
            ),
          );
        },
      ),
    ],
  );
  await t.pumpWidget(
    ProviderScope(
      overrides: [
        accountRepositoryProvider.overrideWithValue(account),
        membershipRepositoryProvider.overrideWithValue(repo),
        evidencePickerProvider.overrideWithValue(FakeEvidencePicker()),
      ],
      child: MaterialApp.router(
        theme: AtTheme.light,
        localizationsDelegates: AppLocalizations.localizationsDelegates,
        supportedLocales: AppLocalizations.supportedLocales,
        routerConfig: router,
      ),
    ),
  );
  await t.pumpAndSettle();
  return (repo: repo, paths: paths, extras: extras);
}

void main() {
  testWidgets(
    'Free: plan card, table, scholarship box and the upgrade call to action with the server price',
    (t) async {
      await _pump(t, view());
      expect(find.text('CURRENT PLAN'), findsOneWidget);
      expect(find.text('Book paid mentorship sessions'), findsOneWidget);
      expect(find.textContaining('may qualify for free Pro'), findsOneWidget);
      expect(find.text('Check scholarship eligibility'), findsOneWidget);
      expect(find.text('Upgrade to Pro · KES 1200/month'), findsOneWidget);
      expect(find.text('Cancel anytime. No hidden fees.'), findsOneWidget);
      expect(find.text('Cancel subscription'), findsNothing);
    },
  );

  testWidgets(
    'the price on the button follows the server setting, not the app',
    (t) async {
      await _pump(t, view(priceMinor: 150000));
      expect(find.text('Upgrade to Pro · KES 1500/month'), findsOneWidget);
    },
  );

  testWidgets('Upgrade opens the payment screen for a membership payment', (
    t,
  ) async {
    final h = await _pump(t, view());
    await t.tap(find.text('Upgrade to Pro · KES 1200/month'));
    await t.pumpAndSettle();
    expect(h.paths, [Routes.pay]);
    final req = h.extras.single as PaymentRequest;
    expect(req.purpose, InitiatePaymentDtoPurpose.membership);
    expect(req.amountLabel, 'KES 1,200');
  });

  testWidgets(
    'Pro: renewal date and price, billing, and cancel with its consequences',
    (t) async {
      final h = await _pump(t, view(pro: true, canCancel: true));
      expect(find.textContaining('Atarah Pro · Renews'), findsOneWidget);
      expect(find.textContaining('Next payment: KES 1,200'), findsOneWidget);
      expect(find.text('Upgrade to Pro · KES 1200/month'), findsNothing);
      await t.tap(find.text('Cancel subscription'));
      await t.pumpAndSettle();
      expect(find.text('Cancel Atarah Pro?'), findsOneWidget);
      expect(find.textContaining('You keep Pro until'), findsOneWidget);
      expect(find.textContaining('mentorship booking'), findsOneWidget);
      await t.tap(find.text('Keep Pro'));
      await t.pumpAndSettle();
      expect(h.repo.calls, isEmpty);
      await t.tap(find.text('Cancel subscription'));
      await t.pumpAndSettle();
      await t.tap(find.widgetWithText(AtButton, 'Cancel subscription').last);
      await t.pumpAndSettle();
      expect(h.repo.calls, ['cancel']);
    },
  );

  testWidgets('a cancelled membership says when it ends and can be resumed', (
    t,
  ) async {
    final h = await _pump(
      t,
      view(
        pro: true,
        status: MembershipViewDtoStatus.cancelled,
        canResume: true,
      ),
    );
    expect(find.textContaining('It will not renew'), findsOneWidget);
    expect(find.text('Cancel subscription'), findsNothing);
    await t.tap(find.text('Resume subscription'));
    await t.pumpAndSettle();
    expect(h.repo.calls, ['resume']);
  });

  testWidgets('past due: grace message and a renew button', (t) async {
    await _pump(
      t,
      view(pro: true, canRenew: true, canCancel: true, inGrace: true),
    );
    expect(find.textContaining('Your payment is due'), findsOneWidget);
    expect(find.text('Renew now · KES 1,200'), findsOneWidget);
  });

  testWidgets('scholarship Pro has no cancel and no billing promise', (
    t,
  ) async {
    await _pump(
      t,
      view(pro: true, source: MembershipViewDtoSource.scholarship),
    );
    expect(find.textContaining('Scholarship until'), findsOneWidget);
    expect(find.text('Cancel subscription'), findsNothing);
    expect(find.textContaining('does not renew'), findsOneWidget);
  });

  testWidgets(
    'the scholarship form validates, uploads the evidence and sends the application',
    (t) async {
      final h = await _pump(t, view());
      await t.tap(find.text('Check scholarship eligibility'));
      await t.pumpAndSettle();
      expect(
        find.text('Free Pro for a limited time may be offered to students.'),
        findsOneWidget,
      );
      await t.scrollUntilVisible(
        find.text('Send application'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await t.tap(find.text('Send application'));
      await t.pumpAndSettle();
      expect(find.text('Choose a category.'), findsOneWidget);
      expect(h.repo.applications, isEmpty);

      await t.drag(find.byType(Scrollable).first, const Offset(0, 1500));
      await t.pumpAndSettle();
      await t.tap(find.text('Student'));
      await t.pumpAndSettle();
      final fields = find.byType(TextField);
      await t.enterText(fields.at(0), 'University of Nairobi');
      await t.enterText(
        fields.at(1),
        'I study fine art and cannot afford a subscription.',
      );
      await t.scrollUntilVisible(
        find.text('Add a file'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await t.ensureVisible(find.text('Add a file'));
      await t.pumpAndSettle();
      await t.tap(find.text('Add a file'), warnIfMissed: true);
      await t.pumpAndSettle();
      expect(find.text('card.pdf'), findsOneWidget);
      await t.scrollUntilVisible(
        find.text('Send application'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      await t.ensureVisible(find.text('Send application'));
      await t.pumpAndSettle();
      await t.tap(find.text('Send application'));
      await t.pumpAndSettle();
      expect(h.repo.calls, ['upload:card.pdf']);
      expect(h.repo.applications.single['evidence'], 'media-1');
      expect(
        h.repo.applications.single['category'],
        ApplyScholarshipDtoCategory.student,
      );
    },
  );

  testWidgets(
    'the shared premium gate shows the server price and the scholarship option',
    (t) async {
      await _pump(t, view(), screen: const Scaffold(body: LabPremiumGate()));
      expect(find.text('See Pro · KES 1200/month'), findsOneWidget);
      expect(find.text('Check scholarship eligibility'), findsOneWidget);
      await t.tap(find.text('See Pro · KES 1200/month'));
      await t.pumpAndSettle();
      expect(find.text('CURRENT PLAN'), findsOneWidget);
    },
  );
}
