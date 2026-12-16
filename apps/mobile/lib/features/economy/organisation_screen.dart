import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';

import '../../core/api/generated/export.dart';
import '../../core/design_system/design_system.dart';
import '../../core/l10n/app_localizations.dart';
import '../../core/routing/routes.dart';
import '../discover/discover_common.dart';
import '../profile/profile_providers.dart';
import 'economy_providers.dart';
import 'economy_strings.dart';

/// One organisation. Its website opens only through the "Leaving Atarah" confirmation.
class OrganisationScreen extends ConsumerWidget {
  const OrganisationScreen({super.key, required this.id});

  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final async = ref.watch(organisationProvider(id));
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
                loading: () => const AtLoadingBody(),
                error: (e, _) => loadFailure(
                  e,
                  () => ref.invalidate(organisationProvider(id)),
                  l10n,
                ),
                data: (o) => OrganisationBody(org: o),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class OrganisationBody extends ConsumerWidget {
  const OrganisationBody({super.key, required this.org});

  final OrganisationDetailDto org;

  Future<void> _visit(BuildContext context, WidgetRef ref) async {
    final uri = Uri.tryParse(org.website ?? '');
    if (uri == null) return;
    final choice = await showLeavingAtarahModal(
      context,
      domain: org.websiteDomain ?? uri.host,
      showTrackOption: false,
      body:
          'You are opening ${org.websiteDomain ?? uri.host}. Atarah does not run or check this website.',
    );
    if (choice == null || !choice.continueToSite || !context.mounted) return;
    final ok = await ref.read(openLinkProvider)(uri);
    if (!ok && context.mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text(EconomyStrings.openFailed)));
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tone = AtTone.indigo.colorsOf(context);
    final place = [?org.town, ?org.county?.name].join(', ');
    return ListView(
      padding: const EdgeInsets.fromLTRB(22, 4, 22, 32),
      children: [
        Row(
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: tone.bg,
                borderRadius: AtRadii.card,
              ),
              child: Icon(LucideIcons.building2, color: tone.fg),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Semantics(
                header: true,
                child: Text(
                  org.name,
                  style: AtTextStyles.detailTitle.copyWith(
                    color: context.at.ink,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            AtTag(label: org.typeLabel, tone: AtTone.indigo),
            if (place.isNotEmpty) AtTag(label: place),
            if (org.verified)
              const AtTag(
                label: EconomyStrings.verifiedLine,
                tone: AtTone.success,
                icon: LucideIcons.badgeCheck,
              ),
          ],
        ),
        if (org.description != null) ...[
          const SizedBox(height: 18),
          const AtSectionHeader(title: EconomyStrings.aboutTitle, compact: true),
          const SizedBox(height: 8),
          Text(
            org.description!,
            style: AtTextStyles.body.copyWith(color: context.at.body),
          ),
        ],
        const SizedBox(height: 20),
        if (org.website != null)
          AtButton(
            label: EconomyStrings.visitWebsite,
            trailingIcon: LucideIcons.externalLink,
            onPressed: () => _visit(context, ref),
          )
        else
          Text(
            EconomyStrings.noWebsite,
            style: AtTextStyles.body.copyWith(color: context.at.muted),
          ),
      ],
    );
  }
}
