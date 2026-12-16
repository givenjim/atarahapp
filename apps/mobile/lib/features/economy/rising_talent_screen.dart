import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../discover/discover_common.dart';
import 'economy_providers.dart';
import 'economy_strings.dart';

/// Rising talent: creatives staff chose to feature, each with the reason in words. Optionally one county's.
class RisingTalentScreen extends ConsumerWidget {
  const RisingTalentScreen({super.key, this.county});

  /// A three-letter county code, or null for everyone.
  final String? county;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(risingTalentProvider(county));
    return Scaffold(
      backgroundColor: context.at.background,
      body: AtPage(
        child: Column(
          children: [
            AtTopBar(
              onBack: () =>
                  context.canPop() ? context.pop() : context.go(Routes.economy),
            ),
            Expanded(
              child: async.when(
                skipLoadingOnReload: true,
                loading: () => const AtLoadingBody(),
                error: (e, _) => loadFailure(
                  e,
                  () => ref.invalidate(risingTalentProvider(county)),
                  l10n,
                ),
                data: (picks) => RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(risingTalentProvider(county));
                    await ref.read(risingTalentProvider(county).future);
                  },
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(22, 4, 22, 32),
                    children: [
                      Semantics(
                        header: true,
                        child: Text(
                          EconomyStrings.risingTalentTitle,
                          style: AtTextStyles.tabTitle.copyWith(
                            color: context.at.ink,
                            fontSize: 30,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        EconomyStrings.risingTalentIntro,
                        style: AtTextStyles.body.copyWith(
                          color: context.at.body,
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (picks.isEmpty)
                        const AtEmptyState(
                          icon: LucideIcons.sparkles,
                          title: EconomyStrings.risingTalentEmpty,
                        )
                      else
                        for (final c in picks) ...[
                          CreativeCard(
                            creative: c,
                            onTap: () =>
                                context.push(Routes.creativePath(c.handle)),
                          ),
                          if (c.reason != null)
                            Padding(
                              padding: const EdgeInsets.fromLTRB(8, 6, 8, 0),
                              child: Text(
                                c.reason!,
                                style: AtTextStyles.meta.copyWith(
                                  color: context.at.body,
                                ),
                              ),
                            ),
                          const SizedBox(height: 12),
                        ],
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
