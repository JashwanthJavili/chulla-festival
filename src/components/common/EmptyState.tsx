import type { ReactNode } from 'react';
import { Inbox, TriangleAlert } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}

export const EmptyState = ({ title, children, action, icon = <Inbox size={26} aria-hidden /> }: EmptyStateProps) => (
  <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
    <span className="grid size-13 place-items-center rounded-full bg-cream text-gold">{icon}</span>
    <p className="text-lg font-semibold">{title}</p>
    {children && <p className="max-w-sm text-muted">{children}</p>}
    {action}
  </div>
);

export const ErrorState = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div role="alert">
    <EmptyState
      title="This could not be loaded"
      icon={<TriangleAlert size={26} aria-hidden />}
      action={<Button variant="secondary" onClick={onRetry}>Try again</Button>}
    >
      {message}
    </EmptyState>
  </div>
);
