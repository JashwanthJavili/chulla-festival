import type { InputHTMLAttributes, ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

/** Label, hint and error around a control. The control should use `aria-describedby={`${id}-note`}`. */
export function Field({ id, label, required, hint, error, children }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-3 font-semibold">
        <span>
          {label}
          {required && <span className="text-danger" aria-hidden> *</span>}
        </span>
        {!required && <span className="text-sm font-normal text-muted">Optional</span>}
      </label>
      {children}
      {(error || hint) && <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-muted'}`}>
        {error ? (
          <span className="flex items-start gap-1.5">
            <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
            {error}
          </span>
        ) : (
          hint
        )}
      </p>}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function Input({ id, label, hint, error, required, ...props }: InputProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required}>
      <input
        {...props}
        id={id}
        aria-required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className="control"
      />
    </Field>
  );
}
