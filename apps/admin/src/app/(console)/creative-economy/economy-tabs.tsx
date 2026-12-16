'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/creative-economy', label: 'Organisations', exact: true },
  { href: '/creative-economy/import', label: 'Import CSV' },
  { href: '/creative-economy/rising-talent', label: 'Rising talent' },
  { href: '/creative-economy/figures', label: 'Figures and data quality' },
] as const;

/** Section navigation inside Creative Economy. */
export function EconomyTabs() {
  const pathname = usePathname();
  const current = (t: (typeof TABS)[number]) =>
    'exact' in t ? pathname === t.href : pathname.startsWith(t.href);
  return (
    <nav className="tabs" aria-label="Creative Economy sections">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={current(t) ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
