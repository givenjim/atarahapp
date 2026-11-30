import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/networking/failures.dart';
import '../portfolio/portfolio_providers.dart';
import 'verification_providers.dart';

/// The label of a verification status, as members read it.
String verificationStatusLabel(AppLocalizations l10n, VerificationStatus s) =>
    switch (s) {
      VerificationStatus.submitted => l10n.vfStatusSubmitted,
      VerificationStatus.underReview => l10n.vfStatusUnderReview,
      VerificationStatus.verified => l10n.vfStatusVerified,
      VerificationStatus.rejected => l10n.vfStatusRejected,
      VerificationStatus.expired => l10n.vfStatusExpired,
      VerificationStatus.revoked => l10n.vfStatusRevoked,
      _ => l10n.vfStatusNotSubmitted,
    };

AtTone _tone(VerificationStatus s) => switch (s) {
  VerificationStatus.verified => AtTone.success,
  VerificationStatus.submitted ||
  VerificationStatus.underReview => AtTone.warning,
  VerificationStatus.rejected ||
  VerificationStatus.revoked ||
  VerificationStatus.expired => AtTone.coral,
  _ => AtTone.neutral,
};

/// The shared body of the Verified Creative and skill verification screens (the prototype `verification` screen):
/// intro, status timeline, what is required with ticks, the evidence added, the Next box and the actions that fit
/// the case's state. All rules (who may start, add, submit) come from the API; this only presents them.
class VerificationFlow extends ConsumerStatefulWidget {
  const VerificationFlow({
    super.key,
    required this.value,
    required this.intro,
    required this.onChanged,
    required this.onStart,
    required this.onRetry,
    required this.gate,
    this.isSkill = false,
    this.skillName,
  });

  final AsyncValue<CaseViewDto> value;
  final String intro;

  /// Called with the server's answer after every change so the screen keeps it.
  final void Function(CaseViewDto next) onChanged;
  final Future<CaseViewDto> Function() onStart;
  final VoidCallback onRetry;

  /// Shown instead of the flow for a member without Pro who has not started.
  final Widget gate;
  final bool isSkill;
  final String? skillName;

  @override
  ConsumerState<VerificationFlow> createState() => _VerificationFlowState();
}

class _VerificationFlowState extends ConsumerState<VerificationFlow> {
  bool _busy = false;
  String? _error;
  String? _notice;

  Future<void> _run(
    Future<CaseViewDto> Function() action, {
    String? done,
  }) async {
    setState(() {
      _busy = true;
      _error = null;
      _notice = null;
    });
    try {
      final next = await action();
      widget.onChanged(next);
      if (mounted && done != null) setState(() => _notice = done);
    } on AppFailure catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on Object {
      if (mounted) setState(() => _error = const UnexpectedFailure().message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _sheet(
    String title,
    Widget Function(CaseViewDto c) builder,
    CaseViewDto c,
  ) async {
    final next = await showAtBottomSheet<CaseViewDto>(
      context: context,
      title: title,
      builder: (_) => builder(c),
    );
    if (next != null) widget.onChanged(next);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return widget.value.when(
      loading: () => Semantics(
        label: l10n.loading,
        liveRegion: true,
        child: const Center(child: CircularProgressIndicator()),
      ),
      error: (e, _) => Padding(
        padding: const EdgeInsets.all(AtSpacing.gutter),
        child: AtErrorState(
          title: l10n.pfLoadFailed,
          body: e is AppFailure ? e.message : const UnexpectedFailure().message,
          ctaLabel: l10n.retry,
          onCta: widget.onRetry,
        ),
      ),
      data: (c) {
        if (c.id == null && !c.entitled) return widget.gate;
        return _body(context, l10n, c);
      },
    );
  }

  Widget _body(BuildContext context, AppLocalizations l10n, CaseViewDto c) {
    final dates = DateFormat.yMMMd(Localizations.localeOf(context).toString());
    final started = c.id != null;
    final draft = c.status == VerificationStatus.notSubmitted && started;
    final canAdd = c.canEdit;
    return ListView(
      padding: const EdgeInsets.fromLTRB(
        AtSpacing.gutter,
        8,
        AtSpacing.gutter,
        AtSpacing.xl,
      ),
      children: [
        _Intro(text: widget.intro),
        const SizedBox(height: 16),
        if (_error != null) ...[
          AtInlineBanner(message: _error!),
          const SizedBox(height: 12),
        ],
        if (_notice != null) ...[
          AtInlineBanner(message: _notice!, tone: AtBannerTone.success),
          const SizedBox(height: 12),
        ],
        if (c.needsInfo && c.moreInfoNote != null) ...[
          AtInlineBanner(
            message: '${l10n.vfMoreInfoTitle}: ${c.moreInfoNote}',
            tone: AtBannerTone.info,
          ),
          const SizedBox(height: 12),
        ],
        if (c.feedback != null && c.feedback!.isNotEmpty) ...[
          AtInlineBanner(
            message: '${l10n.vfFeedbackTitle}: ${c.feedback}',
            tone: AtBannerTone.info,
          ),
          const SizedBox(height: 12),
        ],
        Row(
          children: [
            Expanded(
              child: AtSectionHeader(
                title: widget.isSkill
                    ? (widget.skillName ?? l10n.vfSkillTitle)
                    : l10n.vfTitle,
              ),
            ),
            AtTag(
              label: verificationStatusLabel(l10n, c.status),
              tone: _tone(c.status),
            ),
          ],
        ),
        const SizedBox(height: 8),
        AtTimeline(
          items: [
            for (final s in c.timeline)
              AtTimelineItem(
                title: _stepLabel(l10n, s, c.status),
                subtitle: s.at == null ? null : dates.format(s.at!.toLocal()),
                state: switch (s.state) {
                  TimelineStepDtoState.done => AtTimelineState.done,
                  TimelineStepDtoState.current => AtTimelineState.current,
                  _ => AtTimelineState.upcoming,
                },
              ),
          ],
        ),
        const SizedBox(height: 8),
        AtSectionHeader(title: l10n.vfRequiredTitle),
        const SizedBox(height: 8),
        for (final r in c.requirements) ...[
          _RequirementRow(r: r),
          const SizedBox(height: 10),
        ],
        if (c.evidence.isNotEmpty || c.references.isNotEmpty) ...[
          const SizedBox(height: 8),
          AtSectionHeader(title: l10n.vfEvidenceTitle),
          const SizedBox(height: 8),
          for (final e in c.evidence.where((e) => e.referenceId == null))
            _EvidenceRow(
              e: e,
              onRemove: draft && !_busy
                  ? () => _run(
                      () => ref
                          .read(verificationRepositoryProvider)
                          .removeEvidence(c.id!, e.id),
                    )
                  : null,
            ),
          for (final r in c.references)
            _ReferenceRow(
              r: r,
              onRemove: draft && !_busy
                  ? () {
                      final evidence = c.evidence.firstWhere(
                        (e) => e.referenceId == r.id,
                      );
                      _run(
                        () => ref
                            .read(verificationRepositoryProvider)
                            .removeEvidence(c.id!, evidence.id),
                      );
                    }
                  : null,
              onResend:
                  !draft &&
                      r.status == VerificationReferenceStatus.pending &&
                      !_busy
                  ? () => _run(
                      () => ref
                          .read(verificationRepositoryProvider)
                          .resendReference(c.id!, r.id),
                      done: l10n.vfRefResent,
                    )
                  : null,
            ),
        ],
        if (canAdd) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (!widget.isSkill)
                _AddButton(
                  label: l10n.vfAddId,
                  icon: LucideIcons.idCard,
                  onTap: () => _sheet(
                    l10n.vfAddId,
                    (c) => _FileSheet(
                      caseId: c.id!,
                      type: AddEvidenceDtoType.governmentId,
                      hint: l10n.vfIdHint,
                      allowCamera: true,
                    ),
                    c,
                  ),
                ),
              _AddButton(
                label: l10n.vfAddProjects,
                icon: LucideIcons.layoutGrid,
                onTap: () => _sheet(
                  l10n.vfAddProjects,
                  (c) => _ProjectsSheet(
                    caseId: c.id!,
                    taken: {
                      for (final e in c.evidence)
                        if (e.projectId != null) e.projectId!,
                    },
                    needsRole: !widget.isSkill,
                  ),
                  c,
                ),
              ),
              if (widget.isSkill) ...[
                _AddButton(
                  label: l10n.vfAddCertificate,
                  icon: LucideIcons.fileText,
                  onTap: () => _sheet(
                    l10n.vfAddCertificate,
                    (c) => _FileSheet(
                      caseId: c.id!,
                      type: AddEvidenceDtoType.document,
                      hint: null,
                      allowCamera: false,
                    ),
                    c,
                  ),
                ),
                _AddButton(
                  label: l10n.vfAddLink,
                  icon: LucideIcons.link,
                  onTap: () => _sheet(
                    l10n.vfAddLink,
                    (c) => _LinkSheet(caseId: c.id!),
                    c,
                  ),
                ),
              ],
              _AddButton(
                label: l10n.vfAddReference,
                icon: LucideIcons.userPlus,
                onTap: () => _sheet(
                  l10n.vfAddReference,
                  (c) => _ReferenceSheet(caseId: c.id!),
                  c,
                ),
              ),
            ],
          ),
        ],
        const SizedBox(height: 16),
        _NextBox(c: c, l10n: l10n, dates: dates),
        const SizedBox(height: 16),
        if (!started || c.canStart)
          AtButton(
            label: c.canStart && started ? l10n.vfApplyAgain : l10n.vfStart,
            loading: _busy,
            onPressed: _busy ? null : () => _run(widget.onStart),
          ),
        if (started && c.canEdit)
          AtButton(
            label: c.needsInfo ? l10n.vfSubmitMore : l10n.vfSubmit,
            loading: _busy,
            onPressed: c.canSubmit && !_busy
                ? () => _run(
                    () =>
                        ref.read(verificationRepositoryProvider).submit(c.id!),
                    done: l10n.vfSubmitted,
                  )
                : null,
          ),
      ],
    );
  }

  String _stepLabel(
    AppLocalizations l10n,
    TimelineStepDto s,
    VerificationStatus status,
  ) => switch (s.key) {
    TimelineStepDtoKey.submitted => l10n.vfStepSubmitted,
    TimelineStepDtoKey.underReview => l10n.vfStepReview,
    _ => switch (status) {
      VerificationStatus.verified => l10n.vfStepVerified,
      VerificationStatus.expired => l10n.vfStepExpired,
      VerificationStatus.rejected => l10n.vfStepNotApproved,
      VerificationStatus.revoked => l10n.vfStepRevoked,
      _ => l10n.vfStepDecision,
    },
  };
}

class _Intro extends StatelessWidget {
  const _Intro({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => AtCard(
    padding: const EdgeInsets.all(20),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(LucideIcons.badgeCheck, size: 28, color: context.at.primary),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            text,
            style: AtTextStyles.body.copyWith(color: context.at.body),
          ),
        ),
      ],
    ),
  );
}

class _RequirementRow extends StatelessWidget {
  const _RequirementRow({required this.r});

  final RequirementStateDto r;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final color = r.met ? context.at.successStrong : context.at.muted;
    return Semantics(
      label:
          '${r.label}: ${r.met ? l10n.vfRequirementMet : l10n.vfRequirementOpen}',
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            r.met ? LucideIcons.circleCheck : LucideIcons.circle,
            size: 20,
            color: color,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  r.minCount > 1
                      ? '${r.label} (${r.count.round()}/${r.minCount.round()})'
                      : r.label,
                  style: AtTextStyles.cardTitle.copyWith(color: context.at.ink),
                ),
                const SizedBox(height: 2),
                Text(
                  r.description,
                  style: AtTextStyles.meta.copyWith(color: context.at.muted),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _EvidenceRow extends StatelessWidget {
  const _EvidenceRow({required this.e, this.onRemove});

  final EvidenceItemDto e;
  final VoidCallback? onRemove;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final title = switch (e.type) {
      VerificationEvidenceType.portfolioProject => e.projectTitle ?? '',
      VerificationEvidenceType.link => e.url ?? '',
      _ => e.label?.isNotEmpty == true ? e.label! : l10n.vfFilePrivate,
    };
    final sub = e.purged
        ? l10n.vfFileDeleted
        : switch (e.fileStatus) {
            'READY' || null => null,
            'REJECTED' => l10n.vfFileRejected,
            _ => l10n.vfFileChecking,
          };
    return _Row(
      icon: switch (e.type) {
        VerificationEvidenceType.governmentId => LucideIcons.idCard,
        VerificationEvidenceType.portfolioProject => LucideIcons.layoutGrid,
        VerificationEvidenceType.link => LucideIcons.link,
        _ => LucideIcons.fileText,
      },
      title: title,
      subtitle: sub,
      onRemove: onRemove,
    );
  }
}

class _ReferenceRow extends StatelessWidget {
  const _ReferenceRow({required this.r, this.onRemove, this.onResend});

  final ReferenceItemDto r;
  final VoidCallback? onRemove;
  final VoidCallback? onResend;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final status = switch (r.status) {
      VerificationReferenceStatus.confirmed => l10n.vfRefConfirmed,
      VerificationReferenceStatus.declined => l10n.vfRefDeclined,
      VerificationReferenceStatus.expired => l10n.vfRefExpired,
      _ => l10n.vfRefWaiting,
    };
    return _Row(
      icon: LucideIcons.userCheck,
      title: '${r.name} · ${r.relationship}',
      subtitle: '${r.emailMasked} · $status',
      onRemove: onRemove,
      extra: onResend == null
          ? null
          : AtButton(
              label: l10n.vfRefResend,
              variant: AtButtonVariant.tertiary,
              size: AtButtonSize.sm,
              fullWidth: false,
              onPressed: onResend,
            ),
    );
  }
}

class _Row extends StatelessWidget {
  const _Row({
    required this.icon,
    required this.title,
    this.subtitle,
    this.onRemove,
    this.extra,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final VoidCallback? onRemove;
  final Widget? extra;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: AtCard(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Icon(icon, size: 18, color: context.at.primary),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: AtTextStyles.body.copyWith(color: context.at.ink),
                  ),
                  if (subtitle != null)
                    Text(
                      subtitle!,
                      style: AtTextStyles.meta.copyWith(
                        color: context.at.muted,
                      ),
                    ),
                  ?extra,
                ],
              ),
            ),
            if (onRemove != null)
              AtIconButton(
                icon: LucideIcons.trash2,
                semanticLabel: '${l10n.vfRemove}: $title',
                onPressed: onRemove,
              ),
          ],
        ),
      ),
    );
  }
}

class _AddButton extends StatelessWidget {
  const _AddButton({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => AtButton(
    label: label,
    icon: icon,
    variant: AtButtonVariant.secondary,
    size: AtButtonSize.md,
    fullWidth: false,
    onPressed: onTap,
  );
}

class _NextBox extends StatelessWidget {
  const _NextBox({required this.c, required this.l10n, required this.dates});

  final CaseViewDto c;
  final AppLocalizations l10n;
  final DateFormat dates;

  @override
  Widget build(BuildContext context) {
    final text = switch (c.status) {
      VerificationStatus.verified =>
        c.expiresAt == null
            ? l10n.vfStatusVerified
            : l10n.vfValidUntil(dates.format(c.expiresAt!.toLocal())),
      VerificationStatus.submitted || VerificationStatus.underReview =>
        l10n.vfNextReview(c.slaWorkingDays.round()),
      _ => l10n.vfNextDraft,
    };
    return AtCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            l10n.vfNextTitle,
            style: AtTextStyles.cardTitle.copyWith(color: context.at.ink),
          ),
          const SizedBox(height: 6),
          Text(text, style: AtTextStyles.body.copyWith(color: context.at.body)),
        ],
      ),
    );
  }
}

// ---- sheets -------------------------------------------------------------------------------------------------------

/// Take a photo or choose a file, send it to the private evidence bucket and attach it.
class _FileSheet extends ConsumerStatefulWidget {
  const _FileSheet({
    required this.caseId,
    required this.type,
    required this.hint,
    required this.allowCamera,
  });

  final String caseId;
  final AddEvidenceDtoType type;
  final String? hint;
  final bool allowCamera;

  @override
  ConsumerState<_FileSheet> createState() => _FileSheetState();
}

class _FileSheetState extends ConsumerState<_FileSheet> {
  bool _busy = false;
  double? _progress;
  String? _error;

  Future<void> _go(bool camera) async {
    final picker = ref.read(evidencePickerProvider);
    try {
      final file = camera
          ? await picker.capture()
          : await picker.choose(
              // The ID is photographed or scanned; a certificate may be a PDF.
              allowPdf: widget.type == AddEvidenceDtoType.document,
            );
      if (file == null) return;
      setState(() {
        _busy = true;
        _error = null;
        _progress = 0;
      });
      final next = await ref
          .read(verificationRepositoryProvider)
          .uploadEvidence(
            widget.caseId,
            file,
            type: widget.type,
            label: file.name,
            onProgress: (p) {
              if (mounted) setState(() => _progress = p);
            },
          );
      if (mounted) Navigator.of(context).pop(next);
    } on AppFailure catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on Object {
      if (mounted) setState(() => _error = const UnexpectedFailure().message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (widget.hint != null) ...[
          Text(
            widget.hint!,
            style: AtTextStyles.body.copyWith(color: context.at.body),
          ),
          const SizedBox(height: 16),
        ],
        if (_error != null) ...[
          AtInlineBanner(message: _error!),
          const SizedBox(height: 12),
        ],
        if (_busy)
          Semantics(
            label: l10n.vfUploading,
            liveRegion: true,
            child: LinearProgressIndicator(value: _progress),
          )
        else ...[
          if (widget.allowCamera) ...[
            AtButton(
              label: l10n.vfTakePhoto,
              icon: LucideIcons.camera,
              onPressed: () => _go(true),
            ),
            const SizedBox(height: 10),
          ],
          AtButton(
            label: l10n.vfChooseFile,
            icon: LucideIcons.upload,
            variant: widget.allowCamera
                ? AtButtonVariant.secondary
                : AtButtonVariant.primary,
            onPressed: () => _go(false),
          ),
        ],
        const SizedBox(height: 8),
      ],
    );
  }
}

/// Choose portfolio projects from the member's own list.
class _ProjectsSheet extends ConsumerStatefulWidget {
  const _ProjectsSheet({
    required this.caseId,
    required this.taken,
    required this.needsRole,
  });

  final String caseId;
  final Set<String> taken;
  final bool needsRole;

  @override
  ConsumerState<_ProjectsSheet> createState() => _ProjectsSheetState();
}

class _ProjectsSheetState extends ConsumerState<_ProjectsSheet> {
  final _picked = <String>{};
  bool _busy = false;
  String? _error;

  Future<void> _add() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    CaseViewDto? last;
    try {
      for (final id in _picked) {
        last = await ref
            .read(verificationRepositoryProvider)
            .addProject(widget.caseId, id);
      }
      if (mounted) Navigator.of(context).pop(last);
    } on AppFailure catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on Object {
      if (mounted) setState(() => _error = const UnexpectedFailure().message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final projects = ref.watch(myProjectsProvider);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          l10n.vfProjectsBody,
          style: AtTextStyles.body.copyWith(color: context.at.body),
        ),
        const SizedBox(height: 12),
        if (_error != null) ...[
          AtInlineBanner(message: _error!),
          const SizedBox(height: 12),
        ],
        projects.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => AtInlineBanner(
            message: e is AppFailure
                ? e.message
                : const UnexpectedFailure().message,
          ),
          data: (list) {
            final choices = list
                .where((p) => !widget.taken.contains(p.id))
                .toList();
            if (choices.isEmpty) {
              return Text(
                l10n.vfProjectsEmpty,
                style: AtTextStyles.body.copyWith(color: context.at.muted),
              );
            }
            return Flexible(
              child: ListView(
                shrinkWrap: true,
                children: [
                  for (final p in choices)
                    Builder(
                      builder: (_) {
                        final blocked =
                            widget.needsRole &&
                            (p.role?.trim().isEmpty ?? true);
                        return AtCheckbox(
                          value: _picked.contains(p.id),
                          label: blocked
                              ? '${p.title} · ${l10n.vfProjectNoRole}'
                              : p.title,
                          onChanged: blocked
                              ? null
                              : (v) => setState(() {
                                  if (v) {
                                    _picked.add(p.id);
                                  } else {
                                    _picked.remove(p.id);
                                  }
                                }),
                        );
                      },
                    ),
                ],
              ),
            );
          },
        ),
        const SizedBox(height: 12),
        AtButton(
          label: l10n.vfSave,
          loading: _busy,
          onPressed: _picked.isEmpty || _busy ? null : _add,
        ),
      ],
    );
  }
}

/// Name a referee: one short email, never the member's private details.
class _ReferenceSheet extends ConsumerStatefulWidget {
  const _ReferenceSheet({required this.caseId});

  final String caseId;

  @override
  ConsumerState<_ReferenceSheet> createState() => _ReferenceSheetState();
}

class _ReferenceSheetState extends ConsumerState<_ReferenceSheet> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _relationship = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _relationship.dispose();
    super.dispose();
  }

  bool get _valid =>
      _name.text.trim().length >= 2 &&
      _email.text.contains('@') &&
      _relationship.text.trim().length >= 2;

  Future<void> _save() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final next = await ref
          .read(verificationRepositoryProvider)
          .addReference(
            widget.caseId,
            name: _name.text.trim(),
            email: _email.text.trim(),
            relationship: _relationship.text.trim(),
          );
      if (mounted) Navigator.of(context).pop(next);
    } on AppFailure catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on Object {
      if (mounted) setState(() => _error = const UnexpectedFailure().message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          l10n.vfRefHint,
          style: AtTextStyles.body.copyWith(color: context.at.body),
        ),
        const SizedBox(height: 12),
        if (_error != null) ...[
          AtInlineBanner(message: _error!),
          const SizedBox(height: 12),
        ],
        AtTextField(
          label: l10n.vfRefName,
          controller: _name,
          textInputAction: TextInputAction.next,
          maxLength: 120,
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: 12),
        AtTextField(
          label: l10n.vfRefEmail,
          controller: _email,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.next,
          autofillHints: const [AutofillHints.email],
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: 12),
        AtTextField(
          label: l10n.vfRefRelationship,
          hint: l10n.vfRefRelationshipHint,
          controller: _relationship,
          maxLength: 80,
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: 16),
        AtButton(
          label: l10n.vfSave,
          loading: _busy,
          onPressed: _valid && !_busy ? _save : null,
        ),
      ],
    );
  }
}

/// A web link that shows a skill (https only; the API checks it again).
class _LinkSheet extends ConsumerStatefulWidget {
  const _LinkSheet({required this.caseId});

  final String caseId;

  @override
  ConsumerState<_LinkSheet> createState() => _LinkSheetState();
}

class _LinkSheetState extends ConsumerState<_LinkSheet> {
  final _url = TextEditingController();
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _url.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final next = await ref
          .read(verificationRepositoryProvider)
          .addLink(widget.caseId, _url.text.trim());
      if (mounted) Navigator.of(context).pop(next);
    } on AppFailure catch (e) {
      if (mounted) setState(() => _error = e.message);
    } on Object {
      if (mounted) setState(() => _error = const UnexpectedFailure().message);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_error != null) ...[
          AtInlineBanner(message: _error!),
          const SizedBox(height: 12),
        ],
        AtTextField(
          label: l10n.vfLinkField,
          controller: _url,
          keyboardType: TextInputType.url,
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: 16),
        AtButton(
          label: l10n.vfSave,
          loading: _busy,
          onPressed: _url.text.trim().startsWith('https://') && !_busy
              ? _save
              : null,
        ),
      ],
    );
  }
}
