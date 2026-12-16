import type { ReactNode } from 'react';
import { EconomyTabs } from './economy-tabs';

export default function CreativeEconomyLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <EconomyTabs />
      {children}
    </>
  );
}
