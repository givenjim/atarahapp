import { JoinCta } from '@/components/join-cta';
import { SignUpForm } from '@/components/auth-forms';
import { pageMetadata } from '@/lib/seo';
import { storeLinks } from '@/lib/site';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Join Atarah',
  description: 'Join Atarah, the creative operating layer for Kenyan creatives. Get the app or sign up on the web.',
  path: '/join',
});

export default function JoinPage() {
  const links = storeLinks();
  return (
    <div className="wrap narrow" style={{ paddingTop: 40 }}>
      <h1>Join Atarah</h1>
      <p className="lede">Create your creative identity, then build your Passport and portfolio in the app.</p>
      {links.enabled ? (
        <section className="section" aria-labelledby="app">
          <h2 id="app">Get the app</h2>
          <JoinCta links={links} />
        </section>
      ) : null}
      <section className="section" aria-labelledby="web">
        <h2 id="web">{links.enabled ? 'Or sign up on the web' : 'Sign up on the web'}</h2>
        {links.enabled ? null : <p className="notice" role="status">The mobile app is launching soon</p>}
        <SignUpForm />
        <p style={{ marginTop: 16 }}>
          Already a member? <Link href="/sign-in">Sign in</Link>.
        </p>
      </section>
    </div>
  );
}
