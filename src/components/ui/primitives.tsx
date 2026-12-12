import React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ease-out disabled:opacity-50 disabled:cursor-not-allowed',
          variant === 'primary' &&
            'bg-[#18181B] text-white hover:bg-[#27272A] border border-[#18181B]',
          variant === 'secondary' &&
            'bg-white text-[#18181B] border border-[#E4E4E7] hover:bg-[#FAFAFA]',
          variant === 'ghost' &&
            'bg-transparent text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5] border border-transparent',
          variant === 'danger' &&
            'bg-white text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEF2F2]',
          size === 'sm' && 'h-8 px-3 text-xs',
          size === 'md' && 'h-10 px-4 text-sm',
          size === 'lg' && 'h-11 px-5 text-sm',
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'w-full h-10 rounded-lg border border-[#E4E4E7] bg-white px-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] transition-colors duration-150 focus:border-[#18181B] focus:outline-none disabled:bg-[#FAFAFA] disabled:text-[#71717A]',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] leading-relaxed transition-colors duration-150 focus:border-[#18181B] focus:outline-none disabled:bg-[#FAFAFA] disabled:text-[#71717A]',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export function Label({
  className,
  children,
  htmlFor,
}: {
  className?: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn('block text-xs font-medium text-[#52525B] mb-1.5', className)}
    >
      {children}
    </label>
  );
}

export function SlideOverSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/25"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Close drawer backdrop"
        onClick={onClose}
        className="flex-1 cursor-default"
      />
      <div className="w-full max-w-md bg-white h-full border-l border-[#E4E4E7] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E4E4E7]">
          <div>
            <h2 className="text-base font-semibold text-[#18181B]">{title}</h2>
            {subtitle && <p className="text-xs text-[#71717A] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] text-[#52525B] hover:text-[#18181B] hover:bg-[#FAFAFA] transition-colors duration-150"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
