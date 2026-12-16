import '../../core/api/generated/export.dart';
import '../../core/networking/failures.dart';

/// The creative economy endpoints (P3-M3) with errors mapped to typed failures. Widgets go through providers;
/// tests replace this with an in-memory fake.
class EconomyRepository {
  EconomyRepository({required this._api});

  final AtarahApiClient _api;

  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on Object catch (e) {
      throw mapError(e);
    }
  }

  Future<EconomyOverviewDto> overview() =>
      _guard(() async => (await _api.creativeEconomy.overview()).data);

  Future<CountyEcosystemDto> county(String code) =>
      _guard(() async => (await _api.creativeEconomy.county(code: code)).data);

  Future<OrganisationDetailDto> organisation(String id) => _guard(
    () async => (await _api.creativeEconomy.organisation(id: id)).data,
  );

  /// Curated picks, all of them or one county's (a three-letter [county] code).
  Future<List<CreativeCardDto>> risingTalent({String? county}) => _guard(
    () async => (await _api.creativeEconomy.risingTalent(county: county)).data,
  );
}
