import type { Schemas } from '@atarah/api-contracts';
import { PreferencesForm } from '@/components/account-forms';
import { memberApi, must } from '@/lib/member/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notification settings' };

export default async function NotificationSettingsPage() {
  const { data } = await must<Schemas['PreferencesDto']>(
    memberApi().GET('/api/v1/notifications/preferences'),
    '/account/notifications',
  );
  return (
    <>
      <h1 style={{ marginTop: 24 }}>Notification settings</h1>
      <p className="meta">Choose how Atarah reaches you for each kind of update.</p>
      <PreferencesForm preferences={data.preferences} />
    </>
  );
}
