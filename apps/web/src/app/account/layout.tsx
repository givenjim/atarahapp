import Link from 'next/link';
import type { ReactNode } from 'react';
import { signOutAction } from '@/app/actions';

export const metadata = { robots: { index: false, follow: false } };

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <div className="wrap" style={{ paddingTop: 24 }}>
      <nav className="nav" aria-label="Account">
        <Link href="/account">Profile</Link>
        <Link href="/account/saved">Saved</Link>
        <Link href="/account/notifications">Notifications</Link>
        <form action={signOutAction}>
          <button className="link-button" type="submit" style={{ minHeight: 44, padding: '0 12px' }}>
            Sign out
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
