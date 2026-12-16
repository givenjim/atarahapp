import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api/generated/export.dart';
import '../../core/providers.dart';
import 'county_geo.dart';
import 'economy_repository.dart';

final economyRepositoryProvider = Provider<EconomyRepository>(
  (ref) => EconomyRepository(api: ref.watch(apiClientProvider)),
);

/// The bundled, simplified county outlines. Parsed once; tests override it with a fixture.
final kenyaGeoProvider = FutureProvider<KenyaGeo>((ref) async {
  final source = await rootBundle.loadString('assets/geo/kenya_counties.json');
  return KenyaGeo.parse(source);
});

/// Totals and every county's counts, with small counts already hidden by the server.
final economyOverviewProvider = FutureProvider.autoDispose<EconomyOverviewDto>(
  (ref) => ref.watch(economyRepositoryProvider).overview(),
);

/// One county's ecosystem, by its three-letter code.
final countyEcosystemProvider = FutureProvider.autoDispose
    .family<CountyEcosystemDto, String>(
      (ref, code) => ref.watch(economyRepositoryProvider).county(code),
    );

final organisationProvider = FutureProvider.autoDispose
    .family<OrganisationDetailDto, String>(
      (ref, id) => ref.watch(economyRepositoryProvider).organisation(id),
    );

/// Rising talent: every pick for `null`, or one county's for its code.
final risingTalentProvider = FutureProvider.autoDispose
    .family<List<CreativeCardDto>, String?>(
      (ref, county) =>
          ref.watch(economyRepositoryProvider).risingTalent(county: county),
    );
