import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import type { Tone } from '../lib/data';

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cx('material-symbols-outlined', className)}>
      {name}
    </span>
  );
}

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-surface-container-low text-on-surface-variant border border-outline-variant',
  progress: 'bg-status-progress-container text-on-progress-container',
  attention: 'bg-status-attention-container text-on-attention-container',
  done: 'bg-status-done-container text-on-done-container',
  overdue: 'bg-status-overdue-container text-on-overdue-container',
};

const toneIcons: Record<Tone, string> = {
  neutral: 'info',
  progress: 'build',
  attention: 'warning',
  done: 'check_circle',
  overdue: 'error',
};

export function StatusChip({
  tone = 'neutral',
  label,
  icon,
  className,
}: {
  tone?: Tone;
  label: string;
  icon?: string;
  className?: string;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 font-body text-label-sm',
        toneClasses[tone],
        className,
      )}
    >
      <Icon name={icon ?? toneIcons[tone]} className="text-[16px]" />
      <span>{label}</span>
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'attention';

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-container',
  secondary:
    'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
  attention: 'bg-status-attention text-white hover:bg-[#92400E]',
};

export function buttonClasses(variant: ButtonVariant = 'primary', className = ''): string {
  return cx(
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded px-4 font-body text-label-lg transition-colors duration-state disabled:cursor-not-allowed disabled:border disabled:border-outline-variant disabled:bg-surface-container-high disabled:text-outline',
    variantClasses[variant],
    className,
  );
}

export function Button({
  variant = 'primary',
  className,
  children,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button type={type} className={buttonClasses(variant, className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  className,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant }) {
  return (
    <a className={buttonClasses(variant, className)} {...props}>
      {children}
    </a>
  );
}

export function Card({
  className,
  children,
  as: Tag = 'section',
}: {
  className?: string;
  children: ReactNode;
  as?: 'section' | 'div' | 'article';
}) {
  return (
    <Tag className={cx('rounded border border-outline-variant bg-surface-container-lowest p-3', className)}>
      {children}
    </Tag>
  );
}

export function PhotoTile({
  label = 'Photo placeholder',
  at,
  className,
}: {
  label?: string;
  at?: string;
  className?: string;
}) {
  return (
    <div
      className={cx(
        'flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded border border-outline-variant bg-surface-container-low p-2 text-center',
        className,
      )}
    >
      <Icon name="photo_camera" className="text-[24px] text-on-surface-variant" />
      <span className="text-label-sm text-on-surface-variant">{label}</span>
      {at && <span className="font-mono text-mono-sm text-outline">{at}</span>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon: string;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded border border-outline-variant bg-surface-container-lowest px-4 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-low">
        <Icon name={icon} className="text-[28px] text-on-surface-variant" />
      </span>
      <h2 className="text-headline-sm text-on-surface">{title}</h2>
      <p className="max-w-sm text-body-md text-on-surface-variant">{body}</p>
      {children}
    </div>
  );
}
