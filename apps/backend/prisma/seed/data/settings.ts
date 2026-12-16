/**
 * Default platform settings. Money is integer minor units. Created only if missing: operators' edits are
 * never overwritten by re-seeding. Application code reads these through PlatformSettingsService.
 */
export interface SettingDef {
  key: string;
  value: string | number | boolean | string[];
  description: string;
}

export const SETTINGS: readonly SettingDef[] = [
  // AI foundation (P3-M1). Keys are also inserted by migration 20261203010000_ai_foundation.
  {
    key: 'ai.rate_limit.user_per_minute',
    value: 5,
    description: 'Most AI requests one member may make per minute.',
  },
  {
    key: 'ai.rate_limit.global_per_minute',
    value: 120,
    description: 'Most AI requests the whole platform makes per minute.',
  },
  {
    key: 'ai.monthly_cap.free',
    value: 20,
    description: 'AI requests per calendar month (UTC) for a Free member.',
  },
  {
    key: 'ai.monthly_cap.pro',
    value: 200,
    description: 'AI requests per calendar month (UTC) for a Pro member.',
  },
  {
    key: 'ai.provider.reference',
    value: 'anthropic',
    description:
      'Which provider adapter is configured. The API key lives in the secret store (ATARAH_AI_API_KEY), never here.',
  },
  {
    key: 'ai.debug_retention',
    value: false,
    description:
      'Keep prompts and outputs for 7 days. Only honoured when ATARAH_ENV is dev; ignored everywhere else.',
  },
  {
    key: 'learning.embed_hosts',
    value: ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'],
    description: 'Hosts a Skill Labs lesson may embed (https only). Staff can change the list.',
  },
  {
    key: 'membership.pro.price_minor',
    value: 120000,
    description: 'Atarah Pro monthly price in minor units (KES 1,200.00).',
  },
  {
    key: 'membership.pro.currency',
    value: 'KES',
    description: 'Currency of the Pro price (ISO 4217).',
  },
  {
    key: 'membership.renewal_reminder_days',
    value: 3,
    description: 'Days before renewal to remind the member.',
  },
  {
    key: 'membership.grace_period_days',
    value: 3,
    description: 'Days a PAST_DUE membership keeps entitlements before EXPIRED.',
  },
  {
    key: 'scholarship.default_grant_months',
    value: 6,
    description: 'Default Pro scholarship duration (owner decision #10).',
  },

  {
    key: 'mentorship.free_cancellation_hours',
    value: 24,
    description: 'Mentee may cancel free up to this many hours before the session.',
  },
  {
    key: 'mentorship.late_cancellation_refund_percent',
    value: 50,
    description: 'Refund percentage for cancellations inside the free window.',
  },
  {
    key: 'mentorship.slot_hold_minutes',
    value: 10,
    description: 'How long a slot is held while the mentee pays.',
  },
  {
    key: 'mentorship.service_fee_minor',
    value: 0,
    description: 'Service fee per booking in minor units.',
  },
  {
    key: 'mentorship.commission_percent',
    value: 0,
    description: 'Atarah commission on mentor earnings (owner decision #7).',
  },
  {
    key: 'mentorship.join_window_minutes',
    value: 15,
    description: 'Join call becomes available this many minutes before start.',
  },

  {
    key: 'marketplace.fee_percent',
    value: 0,
    description: 'Marketplace fee (owner decision #8; no checkout in scope).',
  },
  {
    key: 'marketplace.first_listing_requires_review',
    value: true,
    description: "A seller's first listings go to UNDER_REVIEW.",
  },
  {
    key: 'marketplace.direct_publish_after_approvals',
    value: 3,
    description:
      'A seller with this many approved listings and none rejected or suspended publishes directly (0 turns it off).',
  },

  {
    key: 'verification.sla_working_days',
    value: 5,
    description: 'Reviewer service level for verification cases.',
  },
  {
    key: 'verification.badge_valid_months',
    value: 12,
    description:
      'How long a verification badge stays valid after approval (reviewers may set a shorter date).',
  },
  {
    key: 'verification.id_retention_days',
    value: 90,
    description: 'Days to keep government ID images after a decision.',
  },

  { key: 'auth.code_ttl_minutes', value: 10, description: 'One-time code lifetime.' },
  {
    key: 'auth.recovery_code_ttl_minutes',
    value: 15,
    description: 'Password recovery code lifetime.',
  },
  {
    key: 'auth.code_resend_cooldown_seconds',
    value: 60,
    description: 'Minimum time between code sends.',
  },
  { key: 'auth.access_token_ttl_minutes', value: 15, description: 'Access token lifetime.' },
  { key: 'auth.refresh_token_ttl_days', value: 30, description: 'Refresh token sliding lifetime.' },
  { key: 'auth.admin_idle_timeout_minutes', value: 30, description: 'Admin session idle timeout.' },
  {
    key: 'auth.admin_session_max_hours',
    value: 12,
    description: 'Absolute admin session lifetime, however active (P3-M6).',
  },
  {
    key: 'security.admin_ip_allowlist',
    value: '',
    description:
      'Comma-separated IPs or IPv4 CIDR ranges allowed to use the admin console. Empty means no restriction (P3-M6).',
  },
  {
    key: 'abuse.post_burst_10min',
    value: 8,
    description: 'Posts or comments in 10 minutes that are refused.',
  },
  {
    key: 'abuse.post_burst_hour',
    value: 20,
    description: 'Posts or comments in an hour that are refused.',
  },
  {
    key: 'abuse.duplicate_posts_per_day',
    value: 2,
    description: 'Identical posts or comments in a day before the next is refused.',
  },
  {
    key: 'abuse.new_account_links',
    value: 3,
    description: 'Links in one item that a new account may not post.',
  },
  {
    key: 'abuse.new_account_hours',
    value: 24,
    description: 'Accounts younger than this are treated as new.',
  },
  {
    key: 'abuse.report_target_threshold',
    value: 5,
    description: 'Reports on one item in 24 hours that alert staff.',
  },
  {
    key: 'abuse.reporter_threshold',
    value: 10,
    description: 'Reports by one member in 24 hours that alert staff.',
  },
  {
    key: 'abuse.report_spike_threshold',
    value: 100,
    description: 'Reports platform-wide in 24 hours that alert staff.',
  },
  {
    key: 'abuse.signup_domain_burst',
    value: 10,
    description: 'Sign-ups from one e-mail domain in 24 hours that alert staff.',
  },
  {
    key: 'abuse.disposable_email_domains',
    value: '',
    description: 'Extra disposable e-mail domains, comma-separated.',
  },

  {
    key: 'account.deletion_grace_days',
    value: 30,
    description: 'Days before personal data is purged after account deletion.',
  },

  { key: 'media.max_image_bytes', value: 10485760, description: 'Image upload limit (10 MB).' },
  { key: 'media.max_video_bytes', value: 209715200, description: 'Video upload limit (200 MB).' },
  { key: 'media.max_audio_bytes', value: 52428800, description: 'Audio upload limit (50 MB).' },
  {
    key: 'media.max_document_bytes',
    value: 10485760,
    description: 'Document upload limit (10 MB).',
  },

  {
    key: 'auth.two_step_enforced',
    value: true,
    description:
      'Two-step sign-in on new devices is enforced for members who turned it on (P1-M11). Switch off in an emergency.',
  },
  {
    key: 'support.email',
    value: 'support@atarah.app',
    description: 'Support contact (owner decision #15; assumed).',
  },
];

export const LEGAL_PLACEHOLDER_TITLE_PREFIX = 'DRAFT — pending legal review';
export const LEGAL_PLACEHOLDER_BODY =
  'This document is a placeholder. The legal text has not been supplied or reviewed yet and must not be relied on.';

export const LEGAL_DOCUMENTS = [
  { type: 'TERMS', name: 'Terms of Service' },
  { type: 'PRIVACY', name: 'Privacy Policy' },
  { type: 'COMMUNITY_GUIDELINES', name: 'Community Guidelines' },
  { type: 'PAYMENTS_REFUNDS', name: 'Payments & Refunds' },
  { type: 'SELLER_TERMS', name: 'Seller Terms' },
  { type: 'MENTOR_TERMS', name: 'Mentor Terms' },
] as const;
