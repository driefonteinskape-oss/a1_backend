import type { ReactNode } from 'react';
import { Icon, cx } from './ui';

export const fieldClasses =
  'min-h-[44px] w-full rounded border border-outline bg-surface-container-lowest px-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary';

export const monoFieldClasses = `${fieldClasses} font-mono uppercase`;

export function Labeled({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex flex-col gap-1', className)}>
      <label htmlFor={htmlFor} className="text-label-lg text-on-surface">
        {label}
      </label>
      {children}
      {error ? (
        <span role="alert" className="flex items-center gap-1 text-label-sm text-status-overdue">
          <Icon name="error" className="text-[14px]" />
          {error}
        </span>
      ) : (
        hint && <span className="text-label-sm text-on-surface-variant">{hint}</span>
      )}
    </div>
  );
}

export function FilterChip({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-label-sm transition-colors duration-state',
        active
          ? 'bg-primary text-on-primary'
          : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
      )}
    >
      <span>{children}</span>
      {count !== undefined && (
        <span
          className={cx(
            'rounded-full px-1.5 font-mono text-[11px]',
            active ? 'bg-white/20' : 'bg-surface-container-high text-on-surface-variant',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string; icon?: string }>;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex rounded border border-outline-variant bg-surface-container-low p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cx(
            'inline-flex min-h-[36px] items-center gap-1 rounded px-3 text-label-sm transition-colors duration-state',
            value === option.value
              ? 'bg-surface-container-lowest text-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container',
          )}
        >
          {option.icon && <Icon name={option.icon} className="text-[16px]" />}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
