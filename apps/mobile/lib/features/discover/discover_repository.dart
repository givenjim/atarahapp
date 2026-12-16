import '../../core/api/generated/export.dart';
import '../../core/networking/failures.dart';
import '../../core/storage/offline_cache.dart';

/// What narrows the list of creatives on Explore. Equal filters are equal values, so the live result count in
/// the filters sheet can be cached per combination.
class CreativeFilters {
  const CreativeFilters({
    this.q,
    this.disciplineId,
    this.countyId,
    this.countyName,
    this.available = false,
    this.verified = false,
    this.recent = false,
  });

  final String? q;
  final String? disciplineId;
  final String? countyId;

  /// Only for showing the chosen county on a chip; not sent to the API.
  final String? countyName;
  final bool available;
  final bool verified;

  /// Newest first instead of best match.
  final bool recent;

  /// How many filters are on (the discipline tiles are not counted; they are a tab, not a filter).
  int get activeCount =>
      [countyId != null, available, verified, recent].where((x) => x).length;

  bool get isEmpty => disciplineId == null && activeCount == 0 && q == null;

  CreativeFilters copyWith({
    Object? q = _keep,
    Object? disciplineId = _keep,
    Object? countyId = _keep,
    Object? countyName = _keep,
    bool? available,
    bool? verified,
    bool? recent,
  }) => CreativeFilters(
    q: identical(q, _keep) ? this.q : q as String?,
    disciplineId: identical(disciplineId, _keep)
        ? this.disciplineId
        : disciplineId as String?,
    countyId: identical(countyId, _keep) ? this.countyId : countyId as String?,
    countyName: identical(countyName, _keep)
        ? this.countyName
        : countyName as String?,
    available: available ?? this.available,
    verified: verified ?? this.verified,
    recent: recent ?? this.recent,
  );

  static const _keep = Object();

  @override
  bool operator ==(Object other) =>
      other is CreativeFilters &&
      other.q == q &&
      other.disciplineId == disciplineId &&
      other.countyId == countyId &&
      other.available == available &&
      other.verified == verified &&
      other.recent == recent;

  @override
  int get hashCode =>
      Object.hash(q, disciplineId, countyId, available, verified, recent);
}

/// One page of anything paged, with how many there are in all.
class PageOf<T> {
  const PageOf(this.items, this.total);
  final List<T> items;
  final int total;
}

int _total(dynamic meta, int fallback) {
  if (meta is Map && meta['total'] is num) {
    return (meta['total'] as num).toInt();
  }
  return fallback;
}

/// Home, finding creatives, search and articles, with errors mapped to typed failures. Widgets go through
/// providers; tests replace this with an in-memory fake.
class DiscoverRepository {
  DiscoverRepository({required this._api, this._cache});

  final AtarahApiClient _api;

  /// The device copy Home and Explore's first page are painted from while the server answers (null in tests).
  final OfflineCache? _cache;

  Future<T> _guard<T>(Future<T> Function() call) async {
    try {
      return await call();
    } on Object catch (e) {
      throw mapError(e);
    }
  }

  Future<HomeDto> home() => _guard(() async {
    final home = (await _api.discover.homeFeed()).data;
    await _cache?.write(OfflineNames.home, home.toJson());
    return home;
  });

  /// The Home payload as the member last saw it, or null.
  Future<HomeDto?> cachedHome() async {
    final saved = await _cache?.read(OfflineNames.home);
    if (saved is! Map) return null;
    try {
      return HomeDto.fromJson(saved.cast<String, Object?>());
    } on Object {
      return null;
    }
  }

  Future<PageOf<CreativeCardDto>> creatives(
    CreativeFilters f, {
    int page = 1,
    int limit = 20,
  }) => _guard(() async {
    final res = await _api.discover.creativeList(
      q: f.q,
      disciplineId: f.disciplineId,
      countyId: f.countyId,
      available: f.available ? true : null,
      verified: f.verified ? true : null,
      sort: f.recent ? Sort2.recent : Sort2.relevance,
      page: page,
      limit: limit,
    );
    final result = PageOf(res.data, _total(res.meta, res.data.length));
    // Only the unfiltered first page is kept: it is what Explore opens on.
    if (page == 1 && f.isEmpty) {
      await _cache?.write(OfflineNames.exploreFirstPage, {
        'total': result.total,
        'items': [for (final c in result.items) c.toJson()],
      });
    }
    return result;
  });

  /// Explore's unfiltered first page as the member last saw it, or null.
  Future<PageOf<CreativeCardDto>?> cachedCreativesFirstPage() async {
    final saved = await _cache?.read(OfflineNames.exploreFirstPage);
    if (saved is! Map || saved['items'] is! List) return null;
    try {
      final items = [
        for (final j in saved['items'] as List)
          CreativeCardDto.fromJson((j as Map).cast<String, Object?>()),
      ];
      return PageOf(items, (saved['total'] as num?)?.toInt() ?? items.length);
    } on Object {
      return null;
    }
  }

  Future<List<SearchGroupDto>> search(
    String q, {
    SearchKind? kind,
    int page = 1,
    int limit = 20,
  }) => _guard(
    () async => (await _api.discover.find(
      q: q,
      type: switch (kind) {
        SearchKind.creatives => Type.creatives,
        SearchKind.articles => Type.articles,
        SearchKind.opportunities => Type.opportunities,
        SearchKind.learning => Type.learning,
        null => null,
      },
      page: page,
      limit: limit,
    )).data.groups,
  );

  Future<List<RecentSearchDto>> recentSearches() =>
      _guard(() async => (await _api.discover.recent()).data);

  Future<void> recordSearch(String query) =>
      _guard(() => _api.discover.record(body: RecordSearchDto(query: query)));

  Future<void> removeRecentSearch(String id) =>
      _guard(() => _api.discover.remove(id: id));

  Future<void> clearRecentSearches() => _guard(() => _api.discover.clear());

  // ---- articles ----

  Future<PageOf<ArticleCardDto>> articles({int page = 1, int limit = 20}) =>
      _guard(() async {
        final res = await _api.articles.list(page: page, limit: limit);
        return PageOf(res.data, _total(res.meta, res.data.length));
      });

  Future<ArticleDto> article(String slug) =>
      _guard(() async => (await _api.articles.detail(slug: slug)).data);

  Future<void> saveArticle(String id) => _guard(
    () =>
        _api.saved.save(type: Type2.article, id: id, body: const SaveBodyDto()),
  );

  Future<void> unsaveArticle(String id) =>
      _guard(() => _api.saved.unsave(type: Type2.article, id: id));
}

/// The kinds of result search can narrow to today.
enum SearchKind { creatives, articles, opportunities, learning }
