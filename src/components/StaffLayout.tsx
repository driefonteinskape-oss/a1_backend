import type { ReactNode } from 'react';
import { ROLES, can, roleLabel, type Capability, type Role } from '../lib/data';
import { navigate, useRoute } from '../lib/router';
import { useStore } from '../lib/store';
import { Icon, cx } from './ui';

interface NavItem {
  label: string;
  shortLabel: string;
  icon: string;
  href: string;
  capability?: Capability;
  anywhere?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Active jobs', shortLabel: 'Jobs', icon: 'dashboard', href: '#/staff' },
  { label: 'Create job', shortLabel: 'Create', icon: 'add_circle', href: '#/staff/create', capability: 'create-job' },
  { label: 'Booking requests', shortLabel: 'Bookings', icon: 'calendar_month', href: '#/staff/bookings' },
  { label: 'Parts database', shortLabel: 'Parts', icon: 'inventory_2', href: '#/staff/parts' },
  { label: 'Customers & cars', shortLabel: 'Cars', icon: 'directions_car', href: '#/staff/customers' },
  { label: 'Users & roles', shortLabel: 'Users', icon: 'manage_accounts', href: '#/staff/users', capability: 'users-manage' },
];

function isActive(route: string, href: string): boolean {
  const path = href.replace('#', '');
  if (path === '/staff') return route === '/staff' || route.startsWith('/staff/job/');
  return route === path || route.startsWith(`${path}/`);
}

function RoleSelect({
  id,
  role,
  onChange,
  compact = false,
}: {
  id: string;
  role: Role;
  onChange: (role: Role) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      {!compact && (
        <label htmlFor={id} className="text-label-sm text-on-surface-variant">
          Preview role
        </label>
      )}
      <select
        id={id}
        aria-label="Preview role"
        value={role}
        onChange={(event) => onChange(event.target.value as Role)}
        className={cx(
          'w-full rounded border border-outline bg-surface-container-lowest px-2 text-on-surface',
          compact ? 'min-h-[36px] text-label-sm' : 'min-h-[40px] text-label-sm',
        )}
      >
        {ROLES.map((entry) => (
          <option key={entry} value={entry}>
            {roleLabel[entry]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function StaffLayout({
  children,
  role,
  onRoleChange,
}: {
  children: ReactNode;
  role: Role;
  onRoleChange: (role: Role) => void;
}) {
  const route = useRoute();
  const { state, logout } = useStore();
  const user = state.staff.find((entry) => entry.id === state.currentUserId);
  const items = navItems.filter((item) => !item.capability || can(role, item.capability));

  const signOut = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-dvh bg-surface">
      <div className="flex min-h-dvh">
        <aside className="sticky top-0 hidden h-dvh w-[240px] shrink-0 flex-col justify-between gap-4 border-r border-outline-variant bg-surface-container-lowest p-4 lg:flex">
          <div className="flex flex-col gap-4">
            <div className="border-b border-outline-variant pb-3">
              <a href="#/staff" aria-label="Staff dashboard">
                <img
                  src="/a1-logo.png"
                  alt="A1 Car Service"
                  className="h-8 w-auto object-contain object-left"
                />
              </a>
              <p className="mt-1 text-label-sm text-on-surface-variant">Workshop Staff Portal</p>
            </div>

            <RoleSelect id="sidebar-role" role={role} onChange={onRoleChange} />

            <nav aria-label="Staff navigation" className="flex flex-col gap-1">
              {items.map((item) => {
                const active = isActive(route, item.href);
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cx(
                      'flex min-h-[44px] items-center gap-2 rounded px-3 text-label-lg',
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface hover:bg-surface-container-low',
                    )}
                  >
                    <Icon name={item.icon} className="text-[20px]" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="border-t border-outline-variant pt-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-label-sm text-on-surface">
                  {user?.name ?? roleLabel[role]}
                </span>
                <span className="text-body-md text-on-surface-variant">{roleLabel[role]}</span>
              </div>
              <button
                type="button"
                onClick={signOut}
                aria-label="Log out to customer view"
                title="Log out to customer view"
                className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
              >
                <Icon name="logout" className="text-[20px]" />
              </button>
            </div>
            <a href="#/" className="mt-2 inline-block text-label-sm text-on-surface-variant underline">
              Open customer view
            </a>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 lg:hidden">
            <a href="#/staff" className="flex min-w-0 items-center gap-2">
              <img src="/a1-logo.png" alt="A1 Car Service" className="h-7 w-auto shrink-0" />
              <span className="hidden truncate text-label-sm text-on-surface-variant sm:inline">
                Staff portal
              </span>
            </a>
            <div className="w-[130px] shrink-0">
              <RoleSelect id="mobile-role" role={role} onChange={onRoleChange} compact />
            </div>
          </header>

          <div className="flex flex-1 flex-col pb-20 lg:pb-0">{children}</div>

          <nav
            aria-label="Staff navigation"
            className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-outline-variant bg-surface-container-lowest lg:hidden"
          >
            {items.map((item) => {
              const active = isActive(route, item.href);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-0.5 py-1',
                    active ? 'text-primary' : 'text-on-surface-variant',
                  )}
                >
                  <Icon name={item.icon} className="text-[20px]" />
                  <span className="text-[10px] font-bold leading-tight">{item.shortLabel}</span>
                </a>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
