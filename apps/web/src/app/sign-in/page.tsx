import Link from 'next/link';
import { SignInForm } from '@/components/auth-forms';
import { safeNext } from '@/lib/member/next';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Sign in',
  description: 'Sign in to your Atarah member account.',
  path: '/sign-in',
  noindex: true,
});

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="wrap narrow" style={{ paddingTop: 40 }}>
      <h1>Sign in</h1>
      <p>
        Edit your profile, choose what the public sees, and manage saved items and notifications. New to
        Atarah? <Link href="/join">Join</Link>.
      </p>
      <SignInForm next={safeNext(next)} />
    </div>
  );
}
