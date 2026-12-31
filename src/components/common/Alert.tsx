import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';

export const Alert = ({ children }: { children: ReactNode }) => (
  <div role="alert" className="flex gap-3 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-danger">
    <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
    <div>{children}</div>
  </div>
);
