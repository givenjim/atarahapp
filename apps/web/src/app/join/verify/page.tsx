import { VerifyForm } from '@/components/auth-forms';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Verify your email',
  description: 'Enter the code we sent to finish creating your Atarah account.',
  path: '/join/verify',
  noindex: true,
});

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <div className="wrap narrow" style={{ paddingTop: 40 }}>
      <h1>Check your email</h1>
      <p>Enter the 6-digit code to verify your address and sign in.</p>
      <VerifyForm email={(email ?? '').slice(0, 254)} />
    </div>
  );
}
