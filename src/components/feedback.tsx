import { useEffect, type ReactNode } from 'react';
import { Button, Icon, cx } from './ui';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="flex animate-pulse flex-col gap-2 rounded border border-outline-variant bg-surface-container-lowest p-3"
        >
          <div className="h-4 w-2/5 rounded bg-surface-container" />
          <div className="h-3 w-4/5 rounded bg-surface-container-low" />
          <div className="h-3 w-1/3 rounded bg-surface-container-low" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  body,
  onRetry,
}: {
  title?: string;
  body: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded border border-status-overdue bg-status-overdue-container p-4"
    >
      <span className="flex items-center gap-2 text-title-md text-on-overdue-container">
        <Icon name="error" className="text-[22px]" />
        {title}
      </span>
      <p className="text-body-md text-on-overdue-container">{body}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          <Icon name="refresh" className="text-[18px]" />
          Try again
        </Button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg border border-outline-variant bg-surface-container-lowest sm:rounded-lg',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-4 py-3">
          <h2 className="text-headline-sm text-on-surface">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-outline-variant px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function AccessDenied({ area }: { area: string }) {
  return (
    <div className="m-4 flex flex-col items-start gap-2 rounded border border-status-attention bg-status-attention-container p-4 sm:m-6">
      <span className="flex items-center gap-2 text-title-md text-on-attention-container">
        <Icon name="lock" className="text-[22px]" />
        No access to {area}
      </span>
      <p className="text-body-md text-on-attention-container">
        Your role cannot open this screen. If you need access, ask an owner or admin.
      </p>
    </div>
  );
}
