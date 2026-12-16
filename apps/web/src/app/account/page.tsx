import type { Schemas } from '@atarah/api-contracts';
import { ProfileForm, VisibilityTable } from '@/components/account-forms';
import { memberApi, must } from '@/lib/member/data';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your profile' };

export default async function AccountPage() {
  const { data: profile } = await must<Schemas['OwnProfileDto']>(
    memberApi().GET('/api/v1/me/profile'),
    '/account',
  );
  return (
    <>
      <h1 style={{ marginTop: 24 }}>Your profile</h1>
      {profile.handle ? (
        <p>
          Your public page: <a href={`/${profile.handle}`}>atarah.app/{profile.handle}</a> · Profile{' '}
          {profile.completion.percent}% complete
        </p>
      ) : null}
      {!profile.onboardingCompleted ? (
        <p className="notice" role="status">
          Finish setting up your Passport in the Atarah app to get your public page.
        </p>
      ) : null}
      <div className="detail">
        <section aria-labelledby="edit">
          <h2 id="edit">Edit profile</h2>
          <ProfileForm profile={profile} />
        </section>
        <section aria-labelledby="vis">
          <h2 id="vis">Passport visibility</h2>
          <p className="meta">
            Only sections set to “Everyone” appear on your public page and shared links.
          </p>
          <VisibilityTable sections={profile.sections} />
        </section>
      </div>
    </>
  );
}
