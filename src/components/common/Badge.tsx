import type { ReactNode } from 'react';

const TONES = {
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-cream text-muted',
};

export const Badge = ({ tone = 'neutral', children }: { tone?: keyof typeof TONES; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[tone]}`}>
    {tone !== 'neutral' && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
    {children}
  </span>
);
