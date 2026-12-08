import type { ReactNode } from 'react';
import { UI_COPY } from '@/i18n/translations';
import { useLocaleStore } from '@/i18n/useLocale';
import { Header } from './Header';

interface ShellProps {
  children: ReactNode;
}

export function Shell({ children }: ShellProps) {
  const locale = useLocaleStore((s) => s.locale);

  return (
    <>
      <div className="oa-light" aria-hidden="true" />
      <div className="oa-grain" aria-hidden="true" />
      <div className="oa-shell">
        <Header />
        <main className="oa-main">{children}</main>
        <footer className="oa-footer">
          <span>OpenAxes</span>
          <span>{UI_COPY[locale].footerRight}</span>
        </footer>
      </div>
    </>
  );
}
