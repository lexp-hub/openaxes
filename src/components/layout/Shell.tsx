import type { ReactNode } from 'react';
import { Header } from './Header';

interface ShellProps {
  children: ReactNode;
}

export function Shell({ children }: ShellProps) {
  return (
    <>
      <div className="oa-light" aria-hidden="true" />
      <div className="oa-grain" aria-hidden="true" />
      <div className="oa-shell">
        <Header />
        <main className="oa-main">{children}</main>
        <footer className="oa-footer">
          <span>OpenAxes</span>
          <span>6 axes · branching premises</span>
        </footer>
      </div>
    </>
  );
}
