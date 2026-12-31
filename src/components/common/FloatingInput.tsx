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
          className={`peer min-h-13 w-full rounded-[0.625rem] bg-white px-3.5 py-2 text-ellipsis outline-1 outline-transparent placeholder:text-[#8b776b] ${action ? actionPadding : ''}`}
        />
        {/* The outline. Its hidden legend opens a gap in the line for the label, so the label needs no background. */}
        <fieldset
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 -top-2.5 bottom-0 min-w-0 rounded-[0.625rem] border border-line-strong pl-[9px] transition-colors duration-250 peer-hover:border-gold peer-focus:border-maroon peer-aria-invalid:border-danger ${
            labelVisible ? '' : 'peer-placeholder-shown:[&>legend]:max-w-0'
          }`}
        >
          <legend className="invisible h-5 max-w-full overflow-hidden text-sm leading-5 font-semibold whitespace-nowrap transition-[max-width] duration-200 ease-out">
            <span className="px-1.5">{label}</span>
          </legend>
        </fieldset>
        <label
          htmlFor={id}
          className={`pointer-events-none absolute -top-2.5 left-2.5 px-1.5 text-sm leading-5 font-semibold text-maroon transition-opacity duration-300 ease-in-out peer-aria-invalid:text-danger ${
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
