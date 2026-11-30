import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/routing/routes.dart';
import '../account/account_common.dart';
import '../account/account_providers.dart';
import 'membership_providers.dart';
import 'membership_repository.dart';
import 'membership_strings.dart';

const _maxEvidenceBytes = 10 * 1024 * 1024;

/// "Check scholarship eligibility": a short application (category, institution or programme, statement and an optional
/// evidence file) that goes to the review queue. The description of who may apply comes from the server, so the product
/// owner's criteria can replace the neutral text without an app update.
class ScholarshipScreen extends ConsumerStatefulWidget {
  const ScholarshipScreen({super.key});

  @override
  ConsumerState<ScholarshipScreen> createState() => _ScholarshipScreenState();
}

class _ScholarshipScreenState extends ConsumerState<ScholarshipScreen> {
  final _institution = TextEditingController();
  final _statement = TextEditingController();
  ApplyScholarshipDtoCategory? _category;
  EvidenceFile? _evidence;
  bool _busy = false;
  String? _error;
  String? _errCategory;
  String? _errInstitution;
  String? _errStatement;

  @override
  void dispose() {
    _institution.dispose();
    _statement.dispose();
    super.dispose();
  }

  static const _categories = [
    (ApplyScholarshipDtoCategory.student, MembershipStrings.categoryStudent),
    (
      ApplyScholarshipDtoCategory.programmeParticipant,
      MembershipStrings.categoryProgramme,
    ),
    (ApplyScholarshipDtoCategory.other, MembershipStrings.categoryOther),
  ];

  Future<void> _pick() async {
    final file = await ref.read(evidencePickerProvider).pick();
    if (file == null || !mounted) return;
    if (file.sizeBytes > _maxEvidenceBytes) {
      setState(() => _error = MembershipStrings.fileTooBig);
      return;
    }
    setState(() {
      _evidence = file;
      _error = null;
    });
  }

  Future<void> _send() async {
    final institution = _institution.text.trim();
    final statement = _statement.text.trim();
    setState(() {
      _error = null;
      _errCategory = _category == null ? MembershipStrings.errCategory : null;
      _errInstitution = institution.length < 2
          ? MembershipStrings.errInstitution
          : null;
      _errStatement = statement.length < 20
          ? MembershipStrings.errStatement
          : null;
    });
    if (_errCategory != null ||
        _errInstitution != null ||
        _errStatement != null) {
      return;
    }
    setState(() => _busy = true);
    try {
      final repo = ref.read(membershipRepositoryProvider);
      final evidenceId = _evidence == null
          ? null
          : await repo.uploadEvidence(_evidence!);
      await repo.apply(
        category: _category!,
        institution: institution,
        statement: statement,
        evidenceMediaId: evidenceId,
      );
      ref.invalidate(membershipProvider);
      if (!mounted) return;
      showNotice(context, MembershipStrings.sent);
      if (context.canPop()) {
        context.pop();
      } else {
        context.go(Routes.membership);
      }
    } on Object catch (e) {
      if (mounted) setState(() => _error = failureMessage(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _withdraw() async {
    setState(() => _busy = true);
    try {
      await ref.read(membershipRepositoryProvider).withdraw();
      ref.invalidate(membershipProvider);
      if (!mounted) return;
      showNotice(context, MembershipStrings.withdrawn);
    } on Object catch (e) {
      if (mounted) setState(() => _error = failureMessage(e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final async = ref.watch(membershipProvider);
    return SubPage(
      title: MembershipStrings.scholarshipTitle,
      backTo: Routes.membership,
      child: async.when(
        loading: () => const AtLoadingBody(),
        error: (e, _) => Center(child: Text(failureMessage(e))),
        data: (m) {
          final s = m.scholarship;
          return ListView(
            padding: const EdgeInsets.fromLTRB(
              AtSpacing.gutter,
              8,
              AtSpacing.gutter,
              32,
            ),
            children: [
              AtCard(
                color: context.at.primaryTintFaint,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      LucideIcons.graduationCap,
                      size: 18,
                      color: context.at.primary,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        s.criteria,
                        style: AtTextStyles.bodySm.copyWith(
                          color: context.at.ink,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                AtInlineBanner(message: _error!),
              ],
              if (s.status == ScholarshipStateDtoStatus.submitted)
                ..._open(context)
              else if (!s.canApply)
                ..._blocked(context)
              else
                ..._form(context, s),
            ],
          );
        },
      ),
    );
  }

  List<Widget> _open(BuildContext context) => [
    const SizedBox(height: 16),
    const AtInlineBanner(
      message: MembershipStrings.scholarshipOpen,
      tone: AtBannerTone.info,
    ),
    const SizedBox(height: 16),
    AtButton(
      label: MembershipStrings.withdraw,
      variant: AtButtonVariant.secondary,
      loading: _busy,
      onPressed: _busy ? null : _withdraw,
    ),
  ];

  List<Widget> _blocked(BuildContext context) => [
    const SizedBox(height: 16),
    const AtInlineBanner(
      message: MembershipStrings.alreadyPro,
      tone: AtBannerTone.info,
    ),
  ];

  List<Widget> _form(BuildContext context, ScholarshipStateDto s) => [
    if (s.status == ScholarshipStateDtoStatus.rejected) ...[
      const SizedBox(height: 12),
      AtInlineBanner(
        message: MembershipStrings.scholarshipRejected(s.decisionNote),
        tone: AtBannerTone.info,
      ),
    ],
    const GroupLabel(MembershipStrings.category),
    Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final (value, label) in _categories)
          AtChip(
            label: label,
            selected: _category == value,
            onTap: () => setState(() {
              _category = value;
              _errCategory = null;
            }),
          ),
      ],
    ),
    if (_errCategory != null)
      Padding(
        padding: const EdgeInsets.only(top: 6, left: 6),
        child: Text(
          _errCategory!,
          style: AtTextStyles.metaSm.copyWith(color: context.at.coralStrong),
        ),
      ),
    const SizedBox(height: 16),
    AtTextField(
      label: MembershipStrings.institution,
      hint: MembershipStrings.institutionHint,
      controller: _institution,
      errorText: _errInstitution,
      maxLength: 120,
      textInputAction: TextInputAction.next,
    ),
    const SizedBox(height: 16),
    AtTextField(
      label: MembershipStrings.statement,
      hint: MembershipStrings.statementHint,
      controller: _statement,
      errorText: _errStatement,
      minLines: 4,
      maxLines: 8,
      maxLength: 1000,
      showCounter: true,
    ),
    const GroupLabel(MembershipStrings.evidence),
    AtCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            MembershipStrings.evidenceHelp,
            style: AtTextStyles.bodySm.copyWith(color: context.at.body),
          ),
          const SizedBox(height: 12),
          if (_evidence == null)
            AtButton(
              label: MembershipStrings.addEvidence,
              variant: AtButtonVariant.secondary,
              size: AtButtonSize.md,
              icon: LucideIcons.paperclip,
              onPressed: _busy ? null : _pick,
            )
          else
            Row(
              children: [
                Icon(
                  _evidence!.isPdf ? LucideIcons.fileText : LucideIcons.image,
                  size: 18,
                  color: context.at.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _evidence!.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: AtTextStyles.bodySm.copyWith(color: context.at.ink),
                  ),
                ),
                TextButton(
                  onPressed: _busy
                      ? null
                      : () => setState(() => _evidence = null),
                  child: const Text(MembershipStrings.removeEvidence),
                ),
              ],
            ),
        ],
      ),
    ),
    const SizedBox(height: 20),
    AtButton(
      label: MembershipStrings.send,
      loading: _busy,
      onPressed: _busy ? null : _send,
    ),
  ];
}
