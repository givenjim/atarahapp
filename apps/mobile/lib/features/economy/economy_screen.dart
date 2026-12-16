import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../discover/discover_common.dart';
import 'county_geo.dart';
import 'county_map.dart';
import 'economy_providers.dart';
import 'economy_strings.dart';

/// Creative economy (`economy`): the Kenya pill, an intro, the interactive county map, three real totals and the
/// county list. The list carries everything the map shows, in words, for screen readers and for anyone who prefers it.
class EconomyScreen extends ConsumerWidget {
  const EconomyScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(economyOverviewProvider);
    return Scaffold(
      backgroundColor: context.at.background,
      body: AtPage(
        child: Column(
          children: [
            AtTopBar(
              onBack: () =>
                  context.canPop() ? context.pop() : context.go(Routes.explore),
            ),
            Expanded(
              child: async.when(
                skipLoadingOnReload: true,
                loading: () => const AtLoadingBody(),
                error: (e, _) => loadFailure(
                  e,
                  () => ref.invalidate(economyOverviewProvider),
                  l10n,
                ),
                data: (overview) => RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(economyOverviewProvider);
                    await ref.read(economyOverviewProvider.future);
                  },
                  child: EconomyBody(
                    overview: overview,
                    onOpenCounty: (code) =>
                        context.push(Routes.countyPath(code)),
                    onOpenRisingTalent: () => context.push(Routes.risingTalent),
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

/// The scrolling content, separate from the scaffold so tests can pump it with a fixed overview.
class EconomyBody extends ConsumerStatefulWidget {
  const EconomyBody({
    super.key,
    required this.overview,
    required this.onOpenCounty,
    required this.onOpenRisingTalent,
  });

  final EconomyOverviewDto overview;
  final ValueChanged<String> onOpenCounty;
  final VoidCallback onOpenRisingTalent;

  @override
  ConsumerState<EconomyBody> createState() => _EconomyBodyState();
}

class _EconomyBodyState extends ConsumerState<EconomyBody> {
  final _search = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final o = widget.overview;
    final geo = ref.watch(kenyaGeoProvider);
    final counties = [
      for (final c in o.counties)
        if (_query.isEmpty ||
            c.name.toLowerCase().contains(_query) ||
            c.code.toLowerCase() == _query)
          c,
    ];
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(22, 4, 22, 32),
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: AtTag(label: o.country.name, tone: AtTone.indigo),
        ),
        const SizedBox(height: 12),
        Semantics(
          header: true,
          child: Text(
            EconomyStrings.title,
            style: AtTextStyles.tabTitle.copyWith(
              color: context.at.ink,
              fontSize: 30,
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          EconomyStrings.intro,
          style: AtTextStyles.body.copyWith(color: context.at.body),
        ),
        const SizedBox(height: 18),
        AtCard(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(LucideIcons.map, size: 16, color: context.at.muted),
                  const SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      EconomyStrings.mapTitle,
                      style: AtTextStyles.meta.copyWith(
                        color: context.at.muted,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              geo.when(
                loading: () => const SizedBox(
                  height: 240,
                  child: Center(child: CircularProgressIndicator()),
                ),
                // The list below still works if the outlines cannot be read.
                error: (_, _) => const SizedBox.shrink(),
                data: (g) => CountyMap(
                  geo: g,
                  semanticLabel: EconomyStrings.mapSemantics,
                  pins: [
                    for (final c in o.counties)
                      CountyPin(code: c.code, count: c.creatives.count),
                  ],
                  onSelect: widget.onOpenCounty,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                EconomyStrings.mapHint,
                style: AtTextStyles.meta.copyWith(color: context.at.muted),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            Expanded(
              child: AtStatTile(
                value: '${o.countiesCount}',
                label: EconomyStrings.statCounties,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: AtStatTile(
                value: o.creatives.suppressed || o.creatives.count == null
                    ? o.creatives.label
                    : '${o.creatives.count}',
                label: EconomyStrings.statCreatives,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: AtStatTile(
                value: '${o.openOpportunities}',
                label: EconomyStrings.statOpenCalls,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Text(
          EconomyStrings.hiddenCountNote,
          style: AtTextStyles.meta.copyWith(color: context.at.muted),
        ),
        const SizedBox(height: 14),
        AtListRow(
          title: EconomyStrings.risingTalentTitle,
          subtitle: EconomyStrings.risingTalentIntro,
          icon: LucideIcons.sparkles,
          onTap: widget.onOpenRisingTalent,
        ),
        const SizedBox(height: 14),
        const AtSectionHeader(title: EconomyStrings.countiesTitle),
        const SizedBox(height: 10),
        AtTextField(
          controller: _search,
          hint: EconomyStrings.searchCounties,
          semanticLabel: EconomyStrings.searchCounties,
          prefixIcon: LucideIcons.search,
          onChanged: (v) => setState(() => _query = v.trim().toLowerCase()),
        ),
        const SizedBox(height: 10),
        CountyList(counties: counties, onOpen: widget.onOpenCounty),
      ],
    );
  }
}

/// The accessible alternative to the map: every county with its code and counts, in words.
class CountyList extends StatelessWidget {
  const CountyList({super.key, required this.counties, required this.onOpen});

  final List<CountySummaryDto> counties;
  final ValueChanged<String> onOpen;

  @override
  Widget build(BuildContext context) {
    if (counties.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Text(
          EconomyStrings.noCountyMatches,
          style: AtTextStyles.body.copyWith(color: context.at.muted),
        ),
      );
    }
    return Column(
      children: [
        for (final c in counties) ...[
          _CountyRow(county: c, onTap: () => onOpen(c.code)),
          const SizedBox(height: 10),
        ],
      ],
    );
  }
}

class _CountyRow extends StatelessWidget {
  const _CountyRow({required this.county, required this.onTap});

  final CountySummaryDto county;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = county;
    final meta = EconomyStrings.countyRowMeta(
      c.creatives.label,
      c.organisations,
      c.openOpportunities,
    );
    final tone = AtTone.indigo.colorsOf(context);
    return Semantics(
      button: true,
      label: EconomyStrings.countyRowSemantics(
        c.name,
        c.code,
        c.creatives.label,
        c.organisations,
        c.openOpportunities,
      ),
      excludeSemantics: true,
      onTap: onTap,
      child: AtCard(
        onTap: onTap,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: tone.bg,
                  borderRadius: AtRadii.card,
                ),
                child: Text(
                  c.code,
                  style: AtTextStyles.chip.copyWith(color: tone.fg),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      c.name,
                      style: AtTextStyles.cardTitle.copyWith(
                        color: context.at.ink,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      meta,
                      style: AtTextStyles.meta.copyWith(
                        color: context.at.muted,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(LucideIcons.chevronRight, size: 18, color: context.at.muted),
            ],
          ),
        ),
      ),
    );
  }
}

/// Used by [CountyMap] callers and tests: the laid-out outlines for one canvas size.
CountyMapLayout layoutFor(KenyaGeo geo, Size size) =>
    CountyMapLayout.build(geo, size);
