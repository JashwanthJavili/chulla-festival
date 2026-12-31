import type { InputHTMLAttributes, ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

interface FloatingInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  /** Shown inside the empty box; the label takes over once something is typed. */
  placeholder: string;
  error?: string;
  /** Keeps the label visible while the box itself is empty. */
  labelVisible?: boolean;
  /** Control placed inside the box on the right. */
  action?: ReactNode;
  /** Space kept clear for the action. */
  actionPadding?: string;
}

export function FloatingInput({ id, label, error, required, labelVisible = false, action, actionPadding = 'pr-22', ...props }: FloatingInputProps) {
  return (
    <div>
      <div className="relative">
        <input
          {...props}
          id={id}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-note` : undefined}
          className={`control peer min-h-13 text-ellipsis ${action ? actionPadding : ''}`}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute -top-2.5 left-2.5 rounded bg-[var(--field-surface,var(--color-surface))] px-1.5 text-sm leading-5 font-semibold text-maroon transition-opacity duration-300 ease-in-out peer-aria-invalid:text-danger ${
            labelVisible ? '' : 'peer-placeholder-shown:opacity-0'
          }`}
        >
          {label}
        </label>
        {action}
      </div>
      {error && (
        <p id={`${id}-note`} className="mt-1.5 flex items-start gap-1.5 text-sm text-danger">
          <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
