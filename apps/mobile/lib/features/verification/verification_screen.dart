import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../../core/security/device_security.dart';
import '../membership/pro_premium_gate.dart';
import 'verification_flow.dart';
import 'verification_providers.dart';

/// Verified Creative (the prototype `verification` screen): what it is, the application status, what is required and
/// the Next box, with the submission flow (ID, projects, reference) behind it. A Pro feature; a Free member who has
/// not started sees the premium gate instead.
class VerificationScreen extends ConsumerWidget {
  const VerificationScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    // Identity documents and references: no screenshots or recordings while this is open (P3-M6).
    return SecureScreen(
      child: Scaffold(
        body: AtPage(
          wash: AtWash.community,
          child: Column(
            children: [
              AtTopBar(
                title: l10n.vfTitle,
                onBack: () => context.canPop()
                    ? context.pop()
                    : context.go(Routes.profile),
              ),
              Expanded(
                child: VerificationFlow(
                  value: ref.watch(creativeVerificationProvider),
                  intro: l10n.vfIntro,
                  onChanged: ref
                      .read(creativeVerificationProvider.notifier)
                      .put,
                  onStart: () =>
                      ref.read(verificationRepositoryProvider).startCreative(),
                  onRetry: () => ref.invalidate(creativeVerificationProvider),
                  gate: ProPremiumGate(
                    feature: l10n.vfTitle,
                    whatItDoes: l10n.vfProWhat,
                    whyItMatters: l10n.vfProWhy,
                    howToGet: l10n.vfProHow,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Verify one skill: choose evidence, submit, and the skill shows "Under review" until the decision.
class SkillVerificationScreen extends ConsumerWidget {
  const SkillVerificationScreen({
    super.key,
    required this.skillId,
    this.skillName,
  });

  final String skillId;
  final String? skillName;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final value = ref.watch(skillVerificationProvider(skillId));
    final notifier = ref.read(skillVerificationProvider(skillId).notifier);
    // Identity documents and references: no screenshots or recordings while this is open (P3-M6).
    return SecureScreen(
      child: Scaffold(
        body: AtPage(
          wash: AtWash.community,
          child: Column(
            children: [
              AtTopBar(
                title: l10n.vfSkillTitle,
                onBack: () => context.canPop()
                    ? context.pop()
                    : context.go(Routes.skills),
              ),
              Expanded(
                child: VerificationFlow(
                  value: value,
                  isSkill: true,
                  skillName: skillName,
                  intro: l10n.vfSkillIntro(skillName ?? l10n.vfSkillTitle),
                  onChanged: notifier.put,
                  onStart: () => ref
                      .read(verificationRepositoryProvider)
                      .startSkill(skillId),
                  onRetry: () =>
                      ref.invalidate(skillVerificationProvider(skillId)),
                  gate: ProPremiumGate(
                    feature: l10n.vfSkillTitle,
                    whatItDoes: l10n.vfProWhat,
                    whyItMatters: l10n.vfProWhy,
                    howToGet: l10n.vfProHow,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Kept so the generated client type is referenced where the flow reports a case back to its screen.
typedef VerificationCase = CaseViewDto;
