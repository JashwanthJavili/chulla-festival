interface ProgressBarProps {
  value: number;
  label: string;
  tone?: 'maroon' | 'success' | 'danger';
  size?: 'sm' | 'lg';
}

const TONES = { maroon: 'bg-maroon', success: 'bg-success', danger: 'bg-danger' };

export const ProgressBar = ({ value, label, tone = 'maroon', size = 'sm' }: ProgressBarProps) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
    className={`overflow-hidden rounded-full bg-cream ${size === 'lg' ? 'h-3.5' : 'h-2'}`}
  >
    <div className={`h-full rounded-full transition-[width] duration-500 ${TONES[tone]}`} style={{ width: `${value}%` }} />
  </div>
);
