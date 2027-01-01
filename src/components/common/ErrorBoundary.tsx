import { Component, type ReactNode } from 'react';
import { ErrorState } from './EmptyState';

const RELOADED_AT = 'chulla-reloaded-at';

/** Reloads, at most once a minute so that a lasting problem cannot loop. */
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 60_000) return;
    sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  } catch {
    return;
  }
  window.location.reload();
}

/**
 * Shown instead of a blank page if something breaks. The usual cause is a page left open while
 * a new version was published, so its files are gone; reloading brings in the new version.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    reloadOnce();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="grid min-h-svh place-items-center">
        <ErrorState message="Please load the page again." onRetry={() => window.location.reload()} />
      </main>
    );
  }
}
