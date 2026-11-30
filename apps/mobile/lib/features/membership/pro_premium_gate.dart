import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/design_system/design_system.dart';
import '../../core/routing/routes.dart';
import '../account/account_providers.dart';

/// The `st_premium` screen body used by every premium entry point (mentorship, Skill Labs, verification). It wraps the
/// shared [AtPremiumGate] and fills in what only the server knows: the Pro price from the plan setting (never typed into
/// a screen) and the scholarship route. "See Pro" opens the membership screen, where the upgrade happens.
///
/// Each feature supplies its own words: [feature] ("Mentorship"), what it does, why it matters and how to get it.
class ProPremiumGate extends ConsumerWidget {
  const ProPremiumGate({
    super.key,
    required this.feature,
    required this.whatItDoes,
    required this.whyItMatters,
    required this.howToGet,
  });

  final String feature;
  final String whatItDoes;
  final String whyItMatters;
  final String howToGet;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // While the price is loading (or the request failed) the button reads "See Pro": a gate never blocks on the price.
    final price = ref.watch(membershipProvider).asData?.value.proPriceLabel;
    return AtPremiumGate(
      feature: feature,
      whatItDoes: whatItDoes,
      whyItMatters: whyItMatters,
      howToGet: howToGet,
      priceLabel: price ?? '',
      onSeePro: () => context.push(Routes.membership),
      onCheckScholarship: () => context.push(Routes.scholarship),
    );
  }
}
