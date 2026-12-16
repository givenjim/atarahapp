import Link from 'next/link';
import { Logo } from './logo';

const NAV = [
  { href: '/opportunities', label: 'Opportunities' },
  { href: '/articles', label: 'Articles' },
  { href: '/#pro', label: 'Atarah Pro' },
] as const;

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" aria-label="Atarah home">
          <Logo width={120} />
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
          <Link href="/sign-in">Sign in</Link>
          <Link className="btn btn-primary btn-small" href="/join">
            Join
          </Link>
        </nav>
      </div>
    </header>
  );
}
