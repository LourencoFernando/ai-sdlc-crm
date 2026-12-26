import type { ReactNode } from 'react';
import './auth.css';

/** The panel in the middle of the screen that signing in and giving a name share. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="auth">
      <section className="panel auth-panel" aria-labelledby="auth-title">
        <div className="logo">
          <span className="logo-mark" aria-hidden="true" />
          <span>Accountable</span>
        </div>
        <h1 className="dialog-title" id="auth-title">
          {title}
        </h1>
        {children}
      </section>
    </main>
  );
}
