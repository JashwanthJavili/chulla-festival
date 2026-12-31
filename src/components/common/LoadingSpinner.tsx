import { LoaderCircle } from 'lucide-react';

export const LoadingSpinner = ({ size = 24 }: { size?: number }) => (
  <LoaderCircle size={size} className="animate-spin" aria-hidden />
);

export const LoadingPanel = ({ label = 'Loading…' }: { label?: string }) => (
  <div role="status" className="flex min-h-56 flex-col items-center justify-center gap-3 text-muted">
    <LoadingSpinner size={30} />
    {label}
  </div>
);
