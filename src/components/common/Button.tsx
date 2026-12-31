import type { ButtonHTMLAttributes } from 'react';
import { LoadingSpinner } from './LoadingSpinner';

const VARIANTS = {
  primary: 'bg-maroon text-white shadow-sm hover:bg-maroon-dark',
  secondary: 'border border-line-strong bg-white text-ink hover:border-maroon hover:text-maroon',
  ghost: 'text-muted hover:bg-cream hover:text-ink',
  danger: 'bg-danger text-white hover:bg-[#8f1d17]',
};
const SIZES = { sm: 'min-h-9 px-3 text-sm', md: 'min-h-11 px-5', lg: 'min-h-13 px-7 text-lg' };

export const buttonStyles = (variant: keyof typeof VARIANTS = 'primary', size: keyof typeof SIZES = 'md') =>
  `inline-flex items-center justify-center gap-2 rounded-[0.625rem] font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]}`;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  loading?: boolean;
}

export function Button({ variant, size, loading = false, disabled, className = '', children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${buttonStyles(variant, size)} ${className}`}
    >
      {loading && <LoadingSpinner size={18} />}
      {children}
    </button>
  );
}
