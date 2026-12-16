import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import 'ai_providers.dart';
import 'ai_repository.dart';
import 'ai_strings.dart';

const _tones = ['professional', 'warm', 'short'];

String _toneLabel(String t) => switch (t) {
  'warm' => AiStrings.toneWarm,
  'short' => AiStrings.toneShort,
  _ => AiStrings.toneProfessional,
};

/// Runs one AI request at a time for a sheet, remembering the tone. The member's data is never touched by [load];
/// only [onApply] (the Apply button) may write, and it reports an error or asks the sheet to close.
class AiSheetScaffold<T> extends ConsumerStatefulWidget {
  const AiSheetScaffold({
    super.key,
    required this.title,
    required this.disclaimer,
    required this.load,
    required this.testModeOf,
    required this.builder,
    required this.onApply,
    this.applyLabel,
    this.showTones = false,
    this.initialTone = 'professional',
  });

  final String title;
  final String disclaimer;
  final Future<T> Function(String tone) load;
  final bool Function(T result) testModeOf;
  final Widget Function(BuildContext context, T result) builder;

  /// Returns true to close the sheet. Throws to show a message and keep it open.
  final Future<bool> Function(T result) onApply;
  final String? applyLabel;
  final bool showTones;
  final String initialTone;

  @override
  ConsumerState<AiSheetScaffold<T>> createState() => _AiSheetScaffoldState<T>();
}

class _AiSheetScaffoldState<T> extends ConsumerState<AiSheetScaffold<T>> {
  late String _tone = widget.initialTone;
  T? _result;
  bool _loading = true;
  bool _applying = false;
  String? _error;
  int _run = 0;

  @override
  void initState() {
    super.initState();
    _generate();
  }

  Future<void> _generate() async {
    final run = ++_run;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final r = await widget.load(_tone);
      if (!mounted || run != _run) return;
      setState(() {
        _result = r;
        _loading = false;
      });
    } on Object catch (e) {
      if (!mounted || run != _run) return;
      setState(() {
        _error = aiFailureMessage(e);
        _loading = false;
      });
    }
    // The allowance changes with every request, including a refused one.
    if (mounted) ref.invalidate(aiStatusProvider);
  }

  Future<void> _apply() async {
    final r = _result;
    if (r == null || _applying) return;
    setState(() {
      _applying = true;
      _error = null;
    });
    try {
      final close = await widget.onApply(r);
      if (!mounted) return;
      setState(() => _applying = false);
      if (close) Navigator.of(context).pop(true);
    } on Object {
      if (!mounted) return;
      setState(() {
        _applying = false;
        _error = AiStrings.applyFailed;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final result = _result;
    final quota = ref
        .watch(aiStatusProvider)
        .maybeWhen(data: (s) => s.quota, orElse: () => null);
    return SingleChildScrollView(
      child: AtAiSheet(
        title: widget.title,
        testMode: result != null && widget.testModeOf(result),
        disclaimer: widget.disclaimer,
        applyLabel: widget.applyLabel,
        applying: _applying,
        onApply: (result == null || _loading || _applying) ? null : _apply,
        onDiscard: () => Navigator.of(context).pop(false),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (widget.showTones) ...[
              Semantics(
                container: true,
                label: AiStrings.tone,
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final t in _tones)
                      AtChip(
                        key: ValueKey('aiTone_$t'),
                        label: _toneLabel(t),
                        selected: _tone == t,
                        onTap: _loading
                            ? null
                            : () {
                                if (_tone == t) return;
                                _tone = t;
                                _generate();
                              },
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
            ],
            if (_loading)
              Semantics(
                liveRegion: true,
                label: AiStrings.generating,
                child: const Column(
                  children: [
                    AtSkeleton(height: 14),
                    SizedBox(height: 8),
                    AtSkeleton(height: 14),
                    SizedBox(height: 8),
                    AtSkeleton(height: 14, width: 180),
                  ],
                ),
              )
            else if (result != null)
              widget.builder(context, result),
            if (_error != null) ...[
              const SizedBox(height: 10),
              Semantics(
                liveRegion: true,
                child: Text(
                  _error!,
                  key: const ValueKey('aiError'),
                  style: AtTextStyles.body.copyWith(color: context.at.ink),
                ),
              ),
              if (result == null) ...[
                const SizedBox(height: 8),
                AtButton(
                  key: const ValueKey('aiRetry'),
                  label: AiStrings.tryAgain,
                  variant: AtButtonVariant.secondary,
                  size: AtButtonSize.sm,
                  fullWidth: false,
                  onPressed: _generate,
                ),
              ],
            ],
            if (quota != null) ...[
              const SizedBox(height: 10),
              Text(
                AiStrings.quota(quota.used.toInt(), quota.cap.toInt()),
                key: const ValueKey('aiQuota'),
                style: AtTextStyles.meta.copyWith(color: context.at.muted),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _LabelledText extends StatelessWidget {
  const _LabelledText({required this.label, required this.text, this.testKey});

  final String label;
  final String text;
  final Key? testKey;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        label,
        style: AtTextStyles.meta.copyWith(
          color: context.at.muted,
          fontWeight: FontWeight.w600,
        ),
      ),
      const SizedBox(height: 4),
      AtCard(
        shadow: false,
        child: Text(
          text,
          key: testKey,
          style: AtTextStyles.body.copyWith(color: context.at.body),
        ),
      ),
    ],
  );
}

/// Copies [text] to the clipboard and says so. Used for the suggestion text.
class _CopyButton extends StatelessWidget {
  const _CopyButton({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => Align(
    alignment: AlignmentDirectional.centerStart,
    child: AtButton(
      key: const ValueKey('aiCopy'),
      label: AiStrings.copy,
      variant: AtButtonVariant.tertiary,
      size: AtButtonSize.sm,
      fullWidth: false,
      icon: LucideIcons.copy,
      onPressed: () async {
        await Clipboard.setData(ClipboardData(text: text));
        if (context.mounted) {
          ScaffoldMessenger.maybeOf(context)
              ?.showSnackBar(const SnackBar(content: Text(AiStrings.copied)));
        }
      },
    ),
  );
}

Widget _currentVsSuggestion({
  required String? current,
  required String suggestion,
}) => Column(
  crossAxisAlignment: CrossAxisAlignment.stretch,
  children: [
    _LabelledText(
      label: AiStrings.current,
      text: (current == null || current.trim().isEmpty)
          ? AiStrings.nothingYet
          : current,
      testKey: const ValueKey('aiCurrent'),
    ),
    const SizedBox(height: 12),
    _LabelledText(
      label: AiStrings.suggestion,
      text: suggestion,
      testKey: const ValueKey('aiSuggestion'),
    ),
    const SizedBox(height: 4),
    _CopyButton(text: suggestion),
  ],
);

/// "Improve my bio" (profile) and "Help me write this" (onboarding). Apply writes the bio on the server, records
/// `aiAssisted`, and returns the applied text through [onApplied].
Future<void> showBioAiSheet(
  BuildContext context, {
  required bool onboarding,
  required ValueChanged<String> onApplied,
}) async {
  await showAtBottomSheet<bool>(
    context: context,
    title: null,
    builder: (ctx) => Consumer(
      builder: (ctx, ref, _) {
        final repo = ref.read(aiRepositoryProvider);
        return AiSheetScaffold<BioSuggestionDto>(
          title: onboarding ? AiStrings.draftBioTitle : AiStrings.bioTitle,
          disclaimer: AiStrings.writingDisclaimer,
          showTones: true,
          initialTone: onboarding ? 'warm' : 'professional',
          load: (tone) =>
              onboarding ? repo.draftBio(tone) : repo.improveBio(tone),
          testModeOf: (r) => r.testMode,
          builder: (c, r) => _currentVsSuggestion(
            current: r.current,
            suggestion: r.suggestion,
          ),
          onApply: (r) async {
            final applied = await repo.applyBio(r.suggestion);
            onApplied(applied.bio);
            return true;
          },
        );
      },
    ),
  );
}

/// "Help me describe this" (project editor). The project must already be saved; Apply writes the description and the
/// editor shows it, where the member can still change it.
Future<void> showProjectAiSheet(
  BuildContext context, {
  required String projectId,
  required ValueChanged<String> onApplied,
}) async {
  await showAtBottomSheet<bool>(
    context: context,
    builder: (ctx) => Consumer(
      builder: (ctx, ref, _) {
        final repo = ref.read(aiRepositoryProvider);
        return AiSheetScaffold<ProjectSuggestionDto>(
          title: AiStrings.projectTitle,
          disclaimer: AiStrings.writingDisclaimer,
          showTones: true,
          load: (tone) => repo.describeProject(projectId, tone),
          testModeOf: (r) => r.testMode,
          builder: (c, r) => _currentVsSuggestion(
            current: r.current,
            suggestion: r.suggestion,
          ),
          onApply: (r) async {
            final applied = await repo.applyProject(projectId, r.suggestion);
            onApplied(applied.description);
            return true;
          },
        );
      },
    ),
  );
}

/// "Help me understand this" (opportunity, "In plain words"). The qualify / prepare / timing points come from the
/// server's real profile check; "Help me prepare" saves a checklist into the member's record for the listing.
Future<void> showOpportunityAiSheet(
  BuildContext context, {
  required String opportunityId,
}) async {
  final prepared = ValueNotifier<PrepareResultDto?>(null);
  await showAtBottomSheet<bool>(
    context: context,
    builder: (ctx) => Consumer(
      builder: (ctx, ref, _) {
        final repo = ref.read(aiRepositoryProvider);
        return AiSheetScaffold<OppExplanationDto>(
          title: AiStrings.oppTitle,
          disclaimer: AiStrings.summaryDisclaimer,
          applyLabel: AiStrings.helpPrepare,
          load: (_) => repo.explain(opportunityId),
          testModeOf: (r) => r.testMode,
          builder: (c, r) => OpportunityAiBody(result: r, prepared: prepared),
          onApply: (r) async {
            prepared.value = await repo.prepare(opportunityId, r.prepare);
            return false;
          },
        );
      },
    ),
  );
  prepared.dispose();
}

class OpportunityAiBody extends StatelessWidget {
  const OpportunityAiBody({
    super.key,
    required this.result,
    required this.prepared,
  });

  final OppExplanationDto result;
  final ValueNotifier<PrepareResultDto?> prepared;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          result.summary,
          key: const ValueKey('aiSummary'),
          style: AtTextStyles.body.copyWith(color: context.at.body),
        ),
        _CopyButton(text: result.summary),
        const SizedBox(height: 8),
        for (final p in result.points) ...[
          _PointRow(point: p),
          const SizedBox(height: 8),
        ],
        if (result.keyPoints.isNotEmpty) ...[
          const SizedBox(height: 4),
          Text(
            AiStrings.keyPoints,
            style: AtTextStyles.meta.copyWith(
              color: context.at.muted,
              fontWeight: FontWeight.w600,
            ),
          ),
          for (final k in result.keyPoints)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                '•  $k',
                style: AtTextStyles.body.copyWith(color: context.at.body),
              ),
            ),
        ],
        if (result.missing.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text(
            AiStrings.missingHeading,
            style: AtTextStyles.meta.copyWith(
              color: context.at.muted,
              fontWeight: FontWeight.w600,
            ),
          ),
          for (final m in result.missing)
            _FixRow(label: m.label, fixLabel: m.fixLabel, fixPath: m.fixPath),
        ],
        ValueListenableBuilder<PrepareResultDto?>(
          valueListenable: prepared,
          builder: (context, done, _) {
            if (done == null) return const SizedBox.shrink();
            return Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Semantics(
                liveRegion: true,
                container: true,
                child: Column(
                  key: const ValueKey('aiChecklist'),
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AiStrings.prepareDone,
                      style: AtTextStyles.cardTitle.copyWith(
                        color: context.at.ink,
                      ),
                    ),
                    for (final i in done.checklist)
                      _FixRow(
                        label: i.label,
                        fixLabel: i.fixLabel,
                        fixPath: i.fixPath,
                        leading: i.done
                            ? LucideIcons.squareCheck
                            : LucideIcons.square,
                      ),
                  ],
                ),
              ),
            );
          },
        ),
      ],
    );
  }
}

class _PointRow extends StatelessWidget {
  const _PointRow({required this.point});

  final OppPointDto point;

  @override
  Widget build(BuildContext context) {
    final icon = switch (point.tone) {
      'good' => LucideIcons.circleCheck,
      'warn' => LucideIcons.circleAlert,
      _ => LucideIcons.info,
    };
    return Semantics(
      container: true,
      label: '${point.title}. ${point.text}',
      child: ExcludeSemantics(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, size: 18, color: context.at.primary),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    point.title,
                    style: AtTextStyles.cardTitle.copyWith(
                      color: context.at.ink,
                    ),
                  ),
                  Text(
                    point.text,
                    style: AtTextStyles.metaSm.copyWith(
                      color: context.at.muted,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _FixRow extends StatelessWidget {
  const _FixRow({
    required this.label,
    this.fixLabel,
    this.fixPath,
    this.leading = LucideIcons.circleAlert,
  });

  final String label;
  final String? fixLabel;
  final String? fixPath;
  final IconData leading;

  @override
  Widget build(BuildContext context) {
    final path = fixPath;
    return Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        children: [
          Icon(leading, size: 16, color: context.at.muted),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              label,
              style: AtTextStyles.body.copyWith(color: context.at.body),
            ),
          ),
          if (path != null)
            AtButton(
              label: fixLabel ?? AiStrings.fixNow,
              variant: AtButtonVariant.tertiary,
              size: AtButtonSize.sm,
              fullWidth: false,
              onPressed: () {
                Navigator.of(context).pop(false);
                context.push(path);
              },
            ),
        ],
      ),
    );
  }
}

/// "What should I learn next?" Recommendations come only from the published catalogue, each with a reason. Opening
/// one goes to its lesson or course through [onOpen].
Future<void> showLearnNextAiSheet(
  BuildContext context, {
  required void Function(String contentId) onOpen,
}) async {
  await showAtBottomSheet<bool>(
    context: context,
    builder: (ctx) => Consumer(
      builder: (ctx, ref, _) {
        final repo = ref.read(aiRepositoryProvider);
        return AiSheetScaffold<LearnNextDto>(
          title: AiStrings.learnTitle,
          disclaimer: AiStrings.learnDisclaimer,
          applyLabel: AiStrings.done,
          load: (_) => repo.learnNext(),
          testModeOf: (r) => r.testMode,
          builder: (c, r) => r.recommendations.isEmpty
              ? Text(
                  AiStrings.learnEmpty,
                  style: AtTextStyles.body.copyWith(color: c.at.body),
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (final rec in r.recommendations)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: AtCard(
                          key: ValueKey('aiRec_${rec.contentId}'),
                          shadow: false,
                          onTap: () {
                            Navigator.of(c).pop(false);
                            onOpen(rec.contentId);
                          },
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                rec.title,
                                style: AtTextStyles.cardTitle.copyWith(
                                  color: c.at.ink,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                rec.reason,
                                style: AtTextStyles.metaSm.copyWith(
                                  color: c.at.muted,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
          onApply: (_) async => true,
        );
      },
    ),
  );
}
