'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface FinanceTab {
  href: string;
  label: string;
  exact?: boolean;
}

/** Section navigation inside Finance. The layout passes only the tabs the administrator may open. */
export function FinanceTabs({ tabs }: { tabs: FinanceTab[] }) {
  const pathname = usePathname();
  const current = (t: FinanceTab) => (t.exact ? pathname === t.href : pathname.startsWith(t.href));
  return (
    <nav className="tabs" aria-label="Finance sections">
      {tabs.map((t) => (
        <Link
          key={t.href}
          className="tab"
          href={t.href}
          aria-current={current(t) ? 'page' : undefined}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
