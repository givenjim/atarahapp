/// Copy for the creative economy screens (P3-M3). Kept in one place, like the other feature string sets.
abstract final class EconomyStrings {
  static const title = 'Creative economy';
  static const country = 'Kenya';
  static const intro =
      'See where creative work is happening across the country: people, organisations and opportunities by county.';
  static const mapTitle = 'Interactive county map';
  static const mapHint =
      'Tap a county to open it. Every county is also in the list below.';
  static const mapSemantics =
      'County map of Kenya. Pins are sized by the number of creatives. The same 47 counties are listed below the map with their counts.';
  static const statCounties = 'Counties';
  static const statCreatives = 'Creatives';
  static const statOpenCalls = 'Open calls';
  static const countiesTitle = 'Counties';
  static const searchCounties = 'Search counties';
  static const noCountyMatches = 'No county matches that search.';
  static const risingTalentTitle = 'Rising talent';
  static const risingTalentIntro =
      'Creatives our team chose to feature, each with the reason why. Not a popularity ranking.';
  static const risingTalentEmpty =
      'No one is featured right now. Check back soon.';
  static const seeAll = 'See all';
  static const updatedPrefix = 'Figures updated';
  static const hiddenCountNote =
      'Counts only include creatives who show their county. Counts below 5 are shown as "Fewer than 5" to protect privacy.';

  static const countyHeader = 'COUNTY ECOSYSTEM';
  static const disciplinesTitle = 'Disciplines';
  static const noDisciplines = 'No discipline figures for this county yet.';
  static const organisationsTitle = 'Organisations';
  static const noOrganisations = 'No organisations listed for this county yet.';
  static const regionalOpportunities = 'Regional opportunities';
  static const regionalOpportunitiesBody = 'See open calls for this county';
  static const countyLoadFailed = 'We could not load this county.';

  static const organisationTitle = 'Organisation';
  static const visitWebsite = 'Visit website';
  static const noWebsite = 'No website listed.';
  static const aboutTitle = 'About';
  static const verifiedLine = 'Checked by the Atarah team';
  static const openFailed = 'We could not open that link.';

  static String creativesLabel(String label) =>
      label == 'Fewer than 5' ? 'Fewer than 5 creatives' : '$label creatives';

  static String organisationsCount(num n) =>
      n == 1 ? '1 organisation' : '${n.toInt()} organisations';

  static String openOpportunitiesCount(num n) =>
      n == 1 ? '1 open opportunity' : '${n.toInt()} open opportunities';

  static String countyRowMeta(String creatives, num orgs, num opps) =>
      '${creativesLabel(creatives)} · ${organisationsCount(orgs)} · ${openOpportunitiesCount(opps)}';

  static String countyRowSemantics(
    String name,
    String code,
    String creatives,
    num orgs,
    num opps,
  ) => '$name, county code $code. ${countyRowMeta(creatives, orgs, opps)}';

  static String countyHeaderLine(String creatives, num orgs, num opps) =>
      countyRowMeta(creatives, orgs, opps);

  static String disciplineSemantics(String name, String label) =>
      '$name: $label';

  static String seeAllRisingTalent(String county) => 'Rising talent in $county';
}
