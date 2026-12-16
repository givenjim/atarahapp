import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/connectivity/connectivity_provider.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/offline/action_queue.dart';
import '../../core/routing/routes.dart';
import '../account/account_common.dart';
import 'offline_inventory.dart';
import 'offline_sync.dart';

/// What still works without a connection and what does not (the prototype's Offline state). "Saved for offline" lists
/// the copies that are really on this device; "Needs a connection" lists the actions that are disabled offline.
class OfflineScreen extends ConsumerWidget {
  const OfflineScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final offline = ref.watch(isOfflineProvider);
    final inventory = ref.watch(offlineInventoryProvider);
    final sync = ref.watch(offlineSyncProvider);

    return SubPage(
      title: l10n.osTitle,
      backTo: Routes.home,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(
          AtSpacing.gutter,
          8,
          AtSpacing.gutter,
          32,
        ),
        children: [
          _StatusBanner(
            offline: offline,
            onRetry: () {
              ref.invalidate(offlineInventoryProvider);
              ref.read(offlineSyncProvider.notifier).replay();
            },
          ),
          if (sync.pending.isNotEmpty) ...[
            const SizedBox(height: 12),
            AtInlineBanner(
              tone: AtBannerTone.info,
              message:
                  '${l10n.osPending(sync.pending.length)}. ${l10n.osPendingHint}',
            ),
          ],
          if (sync.conflicts.isNotEmpty) ...[
            const SizedBox(height: 12),
            _Conflicts(
              conflicts: sync.conflicts,
              onAcknowledge: () =>
                  ref.read(offlineSyncProvider.notifier).acknowledgeConflicts(),
            ),
          ],
          const SizedBox(height: 20),
          Text(l10n.osSavedHeading, style: AtTextStyles.sectionTitle),
          const SizedBox(height: 4),
          inventory.when(
            loading: () => const Padding(
              padding: EdgeInsets.only(top: 12),
              child: AtSkeleton(height: 72, radius: 16),
            ),
            error: (_, _) => Text(
              l10n.osNothingSaved,
              style: AtTextStyles.bodySm.copyWith(color: context.at.muted),
            ),
            data: (entries) => _Saved(entries: entries),
          ),
          const SizedBox(height: 24),
          Text(l10n.stOfflineNeedsConnection, style: AtTextStyles.sectionTitle),
          const SizedBox(height: 12),
          _NeedsConnection(
            items: [
              (LucideIcons.briefcase, l10n.osNeedApply),
              (LucideIcons.calendarCheck, l10n.osNeedBook),
              (LucideIcons.messageSquarePlus, l10n.osNeedPost),
              (LucideIcons.creditCard, l10n.osNeedPay),
            ],
          ),
        ],
      ),
    );
  }
}

class _StatusBanner extends StatelessWidget {
  const _StatusBanner({required this.offline, required this.onRetry});

  final bool offline;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: context.at.ink,
        borderRadius: AtRadii.tileLg,
      ),
      child: Row(
        children: [
          Icon(
            offline ? LucideIcons.wifiOff : LucideIcons.wifi,
            size: 17,
            color: context.at.white,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              offline ? l10n.osBanner : l10n.offlineBackOnline,
              style: AtTextStyles.meta.copyWith(color: context.at.white),
            ),
          ),
          TextButton(
            onPressed: onRetry,
            style: TextButton.styleFrom(minimumSize: const Size(48, 48)),
            child: Text(
              l10n.osRetry,
              style: AtTextStyles.meta.copyWith(
                color: const Color(0xFFB8AFFF),
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Saved extends StatelessWidget {
  const _Saved({required this.entries});

  final List<OfflineEntry> entries;

  static String _when(AppLocalizations l10n, DateTime t) {
    final now = DateTime.now();
    final sameDay =
        t.year == now.year && t.month == now.month && t.day == now.day;
    return sameDay
        ? l10n.osTimeToday(DateFormat.jm().format(t))
        : l10n.osTimeOn(DateFormat.MMMd().format(t));
  }

  (IconData, AtTone, String, String) _look(
    AppLocalizations l10n,
    OfflineEntry e,
  ) {
    final n = e.count ?? 0;
    return switch (e.kind) {
      OfflineKind.passport => (
        LucideIcons.idCard,
        AtTone.primary,
        l10n.osPassport,
        l10n.osPassportSub,
      ),
      OfflineKind.home => (
        LucideIcons.house,
        AtTone.violet,
        l10n.osHome,
        l10n.osHomeSub,
      ),
      OfflineKind.explore => (
        LucideIcons.compass,
        AtTone.indigo,
        l10n.osExplore,
        l10n.osExploreSub,
      ),
      OfflineKind.opportunities => (
        LucideIcons.briefcase,
        AtTone.amber,
        l10n.osOpportunities,
        l10n.osOpportunitiesSub,
      ),
      OfflineKind.savedOpportunities => (
        LucideIcons.bookmark,
        AtTone.amber,
        l10n.osSavedOpportunities,
        l10n.osSavedOpportunitiesSub(n),
      ),
      OfflineKind.learning => (
        LucideIcons.graduationCap,
        AtTone.success,
        l10n.osLearning,
        l10n.osLearningSub(n),
      ),
    };
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    if (entries.isEmpty) {
      return Padding(
        padding: const EdgeInsets.only(top: 8),
        child: Text(
          l10n.osNothingSaved,
          style: AtTextStyles.bodySm.copyWith(color: context.at.muted),
        ),
      );
    }
    final times = [
      for (final e in entries)
        if (e.savedAt != null) e.savedAt!,
    ]..sort();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (times.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Text(
              l10n.osLastUpdated(_when(l10n, times.last)),
              style: AtTextStyles.meta.copyWith(color: context.at.muted),
            ),
          ),
        for (final e in entries) ...[
          Builder(
            builder: (context) {
              final (icon, tone, title, sub) = _look(l10n, e);
              return AtCard(
                semanticLabel: '$title. $sub. ${l10n.osAvailable}',
                labelReplacesContent: true,
                padding: const EdgeInsets.all(14),
                child: Row(
                  children: [
                    AtIconTile(icon: icon, tone: tone),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(title, style: AtTextStyles.cardTitle),
                          Text(
                            sub,
                            style: AtTextStyles.metaSm.copyWith(
                              color: context.at.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      LucideIcons.circleCheck,
                      size: 13,
                      color: context.at.successStrong,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      l10n.osAvailable,
                      style: AtTextStyles.chipSm.copyWith(
                        color: context.at.successStrong,
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
          const SizedBox(height: 10),
        ],
      ],
    );
  }
}

class _NeedsConnection extends StatelessWidget {
  const _NeedsConnection({required this.items});

  final List<(IconData, String)> items;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Column(
      children: [
        for (final (icon, label) in items) ...[
          Semantics(
            container: true,
            label: '$label. ${l10n.osOfflineTag}',
            excludeSemantics: true,
            child: Opacity(
              opacity: 0.7,
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: context.at.softTile,
                  borderRadius: AtRadii.cardLg,
                ),
                child: Row(
                  children: [
                    Icon(icon, size: 20, color: context.at.muted),
                    const SizedBox(width: 12),
                    Expanded(child: Text(label, style: AtTextStyles.cardTitle)),
                    Icon(
                      LucideIcons.cloudOff,
                      size: 13,
                      color: context.at.muted,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      l10n.osOfflineTag,
                      style: AtTextStyles.chipSm.copyWith(
                        color: context.at.muted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
        ],
      ],
    );
  }
}

class _Conflicts extends StatelessWidget {
  const _Conflicts({required this.conflicts, required this.onAcknowledge});

  final List<ReplayConflict> conflicts;
  final VoidCallback onAcknowledge;

  static String what(AppLocalizations l10n, QueuedActionKind k) => switch (k) {
    QueuedActionKind.saveOpportunity => l10n.osWhatSaveOpp,
    QueuedActionKind.unsaveOpportunity => l10n.osWhatUnsaveOpp,
    QueuedActionKind.saveLearning => l10n.osWhatSaveLearning,
    QueuedActionKind.unsaveLearning => l10n.osWhatUnsaveLearning,
    QueuedActionKind.completeLearning => l10n.osWhatComplete,
    QueuedActionKind.completeLesson => l10n.osWhatLesson,
  };

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return AtInlineBanner(
      message:
          '${l10n.osConflictTitle}. ${[for (final c in conflicts) l10n.osConflictItem(what(l10n, c.action.kind), c.message)].join(' ')}',
      action: TextButton(
        onPressed: onAcknowledge,
        child: Text(l10n.osConflictOk),
      ),
    );
  }
}

/// Opens the offline screen from the global banner.
void openOfflineScreen(BuildContext context) => context.push(Routes.offline);
