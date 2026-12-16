import { OrganisationType } from '@prisma/client';
import { parseCsv } from '../opportunities/opportunity-csv';
import { parseApplicationUrl, slugify } from '../opportunities/opportunity-logic';

/** Counts below this are never shown as numbers: a small group can identify the people in it (Master Prompt P3-M3). */
export const SMALL_COUNT = 5;
export const SMALL_COUNT_LABEL = 'Fewer than 5';

export interface CountView {
  /** The number, or null when it is between 1 and 4 and must not be shown. */
  count: number | null;
  /** What to print: "128", "0" or "Fewer than 5". */
  label: string;
  suppressed: boolean;
}

/** The one place the small-count rule lives. Zero is shown as 0 (it identifies nobody); 1 to 4 are hidden. */
export function suppress(n: number): CountView {
  if (n > 0 && n < SMALL_COUNT) return { count: null, label: SMALL_COUNT_LABEL, suppressed: true };
  return { count: n, label: String(n), suppressed: false };
}

export interface StoredDiscipline {
  disciplineId: string;
  name: string;
  slug: string;
  count: number;
}

/** A discipline bar: width is relative to the largest visible discipline; suppressed rows have no width. */
export function disciplineBars(rows: StoredDiscipline[]): Array<{
  disciplineId: string;
  name: string;
  count: CountView;
  share: number | null;
}> {
  const sorted = [...rows].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const max = sorted.reduce((m, r) => (r.count >= SMALL_COUNT ? Math.max(m, r.count) : m), 0);
  return sorted
    .filter((r) => r.count > 0)
    .map((r) => {
      const view = suppress(r.count);
      return {
        disciplineId: r.disciplineId,
        name: r.name,
        count: view,
        share: view.suppressed || max === 0 ? null : Math.round((r.count / max) * 1000) / 1000,
      };
    });
}

export const ORGANISATION_TYPES = Object.values(OrganisationType) as OrganisationType[];

export const TYPE_LABELS: Record<OrganisationType, string> = {
  GOVERNMENT_AGENCY: 'Government agency',
  CREATIVE_SPACE: 'Creative space',
  FESTIVAL: 'Festival',
  STUDIO: 'Studio',
  GALLERY: 'Gallery',
  VENUE: 'Venue',
  TRAINING_ORGANISATION: 'Training organisation',
  LABEL: 'Label',
  NGO: 'NGO',
  OTHER: 'Other',
};

/** Website of an organisation: https only, no credentials. Returns the normalised address and its host, or null. */
export function normaliseWebsite(raw: string | null | undefined): {
  url: string;
  domain: string;
} | null {
  const text = (raw ?? '').trim();
  if (!text) return null;
  const url = parseApplicationUrl(text);
  return { url: url.href, domain: url.hostname.replace(/^www\./, '') };
}

export const orgSlug = (name: string): string =>
  slugify(name).replace(/^opportunity$/, 'organisation');

// ---- CSV import ---------------------------------------------------------------------------------------------------

export const ORG_CSV_COLUMNS = [
  'name',
  'type',
  'county',
  'town',
  'website',
  'description',
] as const;
export const MAX_ORG_IMPORT_ROWS = 500;

export interface OrgImportRow {
  line: number;
  name: string;
  type: OrganisationType;
  /** Matched against the seeded county names (case-insensitive); null when left blank. */
  county: string | null;
  town: string | null;
  website: string | null;
  websiteDomain: string | null;
  description: string | null;
}

export interface OrgImportIssue {
  line: number;
  column: string | null;
  message: string;
}

export interface OrgImportReport {
  rows: OrgImportRow[];
  issues: OrgImportIssue[];
  totalCount: number;
}

/**
 * Validates a CSV of organisations into a line-by-line report. Pure: nothing is written and county names are matched
 * later against the database. Rows that pass are only ever created as DRAFT by the service.
 */
export function validateOrgImport(text: string): OrgImportReport {
  const table = parseCsv(text);
  const header = (table[0] ?? []).map((h) => h.trim().toLowerCase());
  const missing = ['name', 'type'].filter((c) => !header.includes(c));
  if (missing.length > 0) {
    return {
      rows: [],
      issues: [
        {
          line: 1,
          column: null,
          message: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`,
        },
      ],
      totalCount: 0,
    };
  }
  const body = table.slice(1);
  if (body.length > MAX_ORG_IMPORT_ROWS) {
    return {
      rows: [],
      issues: [
        { line: 1, column: null, message: `A file can have at most ${MAX_ORG_IMPORT_ROWS} rows.` },
      ],
      totalCount: body.length,
    };
  }
  const rows: OrgImportRow[] = [];
  const issues: OrgImportIssue[] = [];
  const seen = new Set<string>();
  body.forEach((cells, idx) => {
    const line = idx + 2;
    const get = (name: string): string => (cells[header.indexOf(name)] ?? '').trim();
    let ok = true;
    const fail = (column: string, message: string) => {
      issues.push({ line, column, message });
      ok = false;
    };
    const name = get('name');
    if (name.length < 2 || name.length > 140) fail('name', 'Name must be 2 to 140 characters.');
    const type = get('type')
      .toUpperCase()
      .replace(/[\s-]+/g, '_');
    if (!(ORGANISATION_TYPES as string[]).includes(type))
      fail('type', `Type must be one of ${ORGANISATION_TYPES.join(', ')}.`);
    const county = get('county') || null;
    const town = get('town') || null;
    if (town && town.length > 80) fail('town', 'Town must be at most 80 characters.');
    const description = get('description') || null;
    if (description && description.length > 600)
      fail('description', 'Description must be at most 600 characters.');
    let website: string | null = null;
    let websiteDomain: string | null = null;
    try {
      const w = normaliseWebsite(get('website'));
      website = w?.url ?? null;
      websiteDomain = w?.domain ?? null;
    } catch {
      fail('website', 'Website must be a valid https:// address.');
    }
    const dupeKey = `${name.toLowerCase()}|${(county ?? '').toLowerCase()}`;
    if (ok && seen.has(dupeKey)) fail('name', 'Appears twice in this file.');
    seen.add(dupeKey);
    if (ok)
      rows.push({
        line,
        name,
        type: type as OrganisationType,
        county,
        town,
        website,
        websiteDomain,
        description,
      });
  });
  return { rows, issues, totalCount: body.length };
}
