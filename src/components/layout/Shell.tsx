import type { ReactNode } from 'react';
import { Header } from './Header';

interface ShellProps {
  children: ReactNode;
}

export function Shell({ children }: ShellProps) {
  return (
    <div className="oa-shell">
      <Header />
      <main className="oa-main">{children}</main>
      <footer className="oa-footer">
        OpenAxes v0.1.0 · Pure Client-Side Float64Array DAG Engine · No Remote Telemetry · Strict CSP Ready
      </footer>
    </div>
  );
}
