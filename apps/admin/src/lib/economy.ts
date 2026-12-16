/** Pure helpers for the Creative Economy screens (no server imports): labels, form <-> payload, validation. */

export const ORG_TYPES = [
  'GOVERNMENT_AGENCY',
  'CREATIVE_SPACE',
  'FESTIVAL',
  'STUDIO',
  'GALLERY',
  'VENUE',
  'TRAINING_ORGANISATION',
  'LABEL',
  'NGO',
  'OTHER',
] as const;
export type OrgType = (typeof ORG_TYPES)[number];

export const ORG_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type OrgStatus = (typeof ORG_STATUSES)[number];

export const TYPE_LABELS: Record<OrgType, string> = {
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

export const STATUS_META: Record<OrgStatus, { label: string; tone: '' | 'success' | 'warning' }> = {
  DRAFT: { label: 'Draft', tone: 'warning' },
  PUBLISHED: { label: 'Published', tone: 'success' },
  ARCHIVED: { label: 'Archived', tone: '' },
};

export interface OrgForm {
  name: string;
  type: OrgType;
  countyId: string;
  town: string;
  description: string;
  website: string;
  verified: boolean;
}

export const emptyOrgForm = (): OrgForm => ({
  name: '',
  type: 'OTHER',
  countyId: '',
  town: '',
  description: '',
  website: '',
  verified: false,
});

/** The first problem with the form, in words, or null. The server checks everything again. */
export function validateOrgForm(f: OrgForm): string | null {
  const name = f.name.trim();
  if (name.length < 2 || name.length > 140) return 'Name must be 2 to 140 characters.';
  if (f.town.trim().length > 80) return 'Town must be at most 80 characters.';
  if (f.description.trim().length > 600) return 'Description must be at most 600 characters.';
  const site = f.website.trim();
  if (site) {
    try {
      const u = new URL(site);
      if (u.protocol !== 'https:' || u.username || u.password || !u.hostname.includes('.'))
        return 'Website must be a valid https:// address.';
    } catch {
      return 'Website must be a valid https:// address.';
    }
  }
  return null;
}

export function toOrgPayload(f: OrgForm): Record<string, unknown> {
  return {
    name: f.name.trim(),
    type: f.type,
    countyId: f.countyId || null,
    town: f.town.trim() || null,
    description: f.description.trim() || null,
    website: f.website.trim() || null,
    verified: f.verified,
  };
}

export const REASON_MIN = 10;

/** The reason a member is featured: required, in words. */
export function validatePickReason(handle: string, reason: string): string | null {
  if (handle.trim().replace(/^@/, '').length < 2) return 'Enter the member’s handle.';
  if (reason.trim().length < REASON_MIN)
    return `Say why in at least ${REASON_MIN} characters: this is shown with the member.`;
  if (reason.trim().length > 280) return 'The reason must be at most 280 characters.';
  return null;
}

export const IMPORT_MAX_BYTES = 1_000_000;

export function csvTemplate(): string {
  return [
    'name,type,county,town,website,description',
    'Example Arts Centre,CREATIVE_SPACE,Nairobi,Westlands,https://example.org,A short description members read.',
  ].join('\n');
}

export const DEFAULT_PAGE = 20;
