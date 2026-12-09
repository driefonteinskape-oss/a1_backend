import type { ReactNode } from 'react';
import { navigate, useRoute } from '../lib/router';
import { useStore } from '../lib/store';
import { Icon, cx } from './ui';

const bottomNav = [
  { label: 'Job', icon: 'build_circle', href: '#/job', match: '/job' },
  { label: 'History', icon: 'history', href: '#/history', match: '/history' },
  { label: 'Book', icon: 'calendar_month', href: '#/book', match: '/book' },
];

export function CustomerLayout({
  children,
  showHeader = true,
  showNav = true,
  notificationHref,
}: {
  children: ReactNode;
  showHeader?: boolean;
  showNav?: boolean;
  notificationHref?: string;
}) {
  const route = useRoute();
  const { logout } = useStore();

  const signOut = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-dvh bg-surface sm:bg-surface-dim sm:py-6">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-surface sm:min-h-[calc(100dvh-48px)] sm:rounded-lg sm:border sm:border-outline-variant sm:shadow-sm">
        {showHeader && (
          <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:rounded-t-lg">
            <a href="#/job" aria-label="A1 Car Service home" className="flex items-center">
              <img src="/a1-logo.png" alt="A1 Car Service" className="h-7 w-auto object-contain" />
            </a>
            <div className="flex items-center gap-1">
              {notificationHref ? (
                <a
                  href={notificationHref}
                  aria-label="Approval waiting for you"
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
                >
                  <Icon name="notifications" className="text-[20px]" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-red" />
                </a>
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex h-11 w-11 items-center justify-center rounded border border-outline-variant bg-surface-container-lowest text-outline"
                >
                  <Icon name="notifications" className="text-[20px]" />
                </span>
              )}

              <details className="group relative">
                <summary
                  className="inline-flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low [&::-webkit-details-marker]:hidden"
                  aria-label="Open menu"
                >
                  <Icon name="menu" className="text-[22px]" />
                </summary>
                <div className="absolute right-0 top-full z-30 mt-1 flex w-52 flex-col overflow-hidden rounded border border-outline-variant bg-surface-container-lowest shadow-sm">
                  <a
                    href="tel:0123832158"
                    className="flex min-h-[44px] items-center gap-2 px-3 text-label-lg text-on-surface hover:bg-surface-container-low"
                  >
                    <Icon name="call" className="text-[20px] text-primary" />
                    <span>Call A1 · 012 383 2158</span>
                  </a>
                  <a
                    href="#/staff"
                    className="flex min-h-[44px] items-center gap-2 border-t border-outline-variant px-3 text-label-lg text-on-surface hover:bg-surface-container-low"
                  >
                    <Icon name="badge" className="text-[20px] text-primary" />
                    <span>Staff portal</span>
                  </a>
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex min-h-[44px] items-center gap-2 border-t border-outline-variant px-3 text-left text-label-lg text-on-surface hover:bg-surface-container-low"
                  >
                    <Icon name="logout" className="text-[20px] text-primary" />
                    <span>Log out</span>
                  </button>
                </div>
              </details>
            </div>
          </header>
        )}

        <div className="flex flex-1 flex-col">{children}</div>

        {showNav && (
          <nav
            aria-label="Customer navigation"
            className="fixed inset-x-0 bottom-0 z-30 mx-auto grid w-full max-w-[430px] grid-cols-3 border-t border-outline-variant bg-surface-container-lowest px-1 pb-1 pt-1 sm:rounded-b-lg"
          >
            {bottomNav.map((item) => {
              const active = route === item.match || route.startsWith(`${item.match}/`);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex flex-col items-center gap-1 rounded px-1 py-2',
                    active ? 'text-primary' : 'text-on-surface-variant hover:bg-surface-container-low',
                  )}
                >
                  <Icon name={item.icon} className="text-[22px]" />
                  <span className="text-[11px] font-bold">{item.label}</span>
                </a>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
