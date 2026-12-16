import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../discover/discover_common.dart';
import 'economy_providers.dart';
import 'economy_strings.dart';

/// County ecosystem (`county`): header with counts, discipline bars, organisations, rising talent and the way into
/// the county's opportunities.
class CountyScreen extends ConsumerWidget {
  const CountyScreen({super.key, required this.code});

  final String code;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(countyEcosystemProvider(code));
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
                  () => ref.invalidate(countyEcosystemProvider(code)),
                  l10n,
                ),
                data: (d) => RefreshIndicator(
                  onRefresh: () async {
                    ref.invalidate(countyEcosystemProvider(code));
                    await ref.read(countyEcosystemProvider(code).future);
                  },
                  child: CountyBody(data: d),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class CountyBody extends StatelessWidget {
  const CountyBody({super.key, required this.data});

  final CountyEcosystemDto data;

  @override
  Widget build(BuildContext context) {
    final d = data;
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(22, 0, 22, 32),
      children: [
        AtDarkCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                EconomyStrings.countyHeader,
                style: AtTextStyles.label.copyWith(color: context.at.white),
              ),
              const SizedBox(height: 6),
              Semantics(
                header: true,
                child: Text(
                  d.county.name,
                  style: AtTextStyles.tabTitle.copyWith(
                    color: context.at.white,
                    fontSize: 30,
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Text(
                EconomyStrings.countyHeaderLine(
                  d.creatives.label,
                  d.organisationsCount,
                  d.openOpportunities,
                ),
                style: AtTextStyles.body.copyWith(color: context.at.white),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        const AtSectionHeader(
          title: EconomyStrings.disciplinesTitle,
          compact: true,
        ),
        const SizedBox(height: 10),
        if (d.disciplines.isEmpty)
          Text(
            EconomyStrings.noDisciplines,
            style: AtTextStyles.body.copyWith(color: context.at.muted),
          )
        else
          for (final b in d.disciplines) _DisciplineBar(bar: b),
        const SizedBox(height: 14),
        Text(
          EconomyStrings.hiddenCountNote,
          style: AtTextStyles.meta.copyWith(color: context.at.muted),
        ),
        const SizedBox(height: 20),
        const AtSectionHeader(
          title: EconomyStrings.organisationsTitle,
          compact: true,
        ),
        const SizedBox(height: 10),
        if (d.organisations.isEmpty)
          Text(
            EconomyStrings.noOrganisations,
            style: AtTextStyles.body.copyWith(color: context.at.muted),
          )
        else
          for (final o in d.organisations)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: AtListRow(
                title: o.name,
                subtitle: [o.typeLabel, ?o.town].join(' · '),
                icon: LucideIcons.building2,
                trailing: o.verified ? const AtVerifiedTick(size: 16) : null,
                onTap: () => context.push(Routes.organisationPath(o.id)),
              ),
            ),
        const SizedBox(height: 12),
        AtSectionHeader(
          title: EconomyStrings.risingTalentTitle,
          compact: true,
          onSeeAll: () =>
              context.push(Routes.risingTalentPath(county: d.county.code)),
        ),
        const SizedBox(height: 10),
        if (d.risingTalent.isEmpty)
          Text(
            EconomyStrings.risingTalentEmpty,
            style: AtTextStyles.body.copyWith(color: context.at.muted),
          )
        else
          SizedBox(
            height: 190,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: d.risingTalent.length,
              separatorBuilder: (_, _) => const SizedBox(width: 12),
              itemBuilder: (_, i) => CreativeMiniCard(
                creative: d.risingTalent[i],
                onTap: () =>
                    context.push(Routes.creativePath(d.risingTalent[i].handle)),
              ),
            ),
          ),
        const SizedBox(height: 20),
        const AtSectionHeader(
          title: EconomyStrings.regionalOpportunities,
          compact: true,
        ),
        const SizedBox(height: 10),
        AtListRow(
          title: EconomyStrings.openOpportunitiesCount(d.openOpportunities),
          subtitle: EconomyStrings.regionalOpportunitiesBody,
          icon: LucideIcons.briefcase,
          onTap: () => context.push(
            Routes.opportunitiesListPath(
              countyId: d.county.id,
              countyName: d.county.name,
            ),
          ),
        ),
      ],
    );
  }
}

class _DisciplineBar extends StatelessWidget {
  const _DisciplineBar({required this.bar});

  final DisciplineBarDto bar;

  @override
  Widget build(BuildContext context) {
    final share = bar.share;
    return Semantics(
      container: true,
      label: EconomyStrings.disciplineSemantics(bar.name, bar.count.label),
      excludeSemantics: true,
      child: Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    bar.name,
                    style: AtTextStyles.chip.copyWith(color: context.at.ink),
                  ),
                ),
                Text(
                  bar.count.label,
                  style: AtTextStyles.meta.copyWith(color: context.at.muted),
                ),
              ],
            ),
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: AtRadii.pill,
              child: Stack(
                children: [
                  Container(height: 8, color: context.at.primaryTint),
                  if (share != null)
                    FractionallySizedBox(
                      widthFactor: share.toDouble().clamp(0.02, 1.0),
                      child: Container(height: 8, color: context.at.primary),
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
