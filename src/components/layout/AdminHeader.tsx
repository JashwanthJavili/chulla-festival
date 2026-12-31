import type { ReactNode } from 'react';

interface AdminHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export const AdminHeader = ({ title, description, actions }: AdminHeaderProps) => (
  <header className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:mb-7">
    <div>
      <h1 className="text-3xl text-maroon">{title}</h1>
      {description && <p className="mt-0.5 text-muted">{description}</p>}
    </div>
    {actions}
  </header>
);
