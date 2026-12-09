import { useMemo, useState } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { LoadingState } from '../../components/feedback';
import { fieldClasses } from '../../components/fields';
import { Card, EmptyState, Icon, StatusChip, cx } from '../../components/ui';
import { historyStatus, isHistoryJob, jobsForPlate, normalisePlate, type Role } from '../../lib/data';
import { formatDate } from '../../lib/format';
import { useStore } from '../../lib/store';

export default function StaffCustomers() {
  const { state, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const setRole = (role: Role) => dispatch({ type: 'set-role', role });

  const mechanic = state.staff.find((user) => user.id === state.currentUserId);
  const isMechanic = state.role === 'mechanic';

  const rows = useMemo(() => {
    return state.vehicles
      .map((vehicle) => {
        const customer = state.customers.find((entry) => entry.id === vehicle.customerId);
        const jobs = jobsForPlate(state.jobs, vehicle.plate);
        const visibleJobs = isMechanic
          ? jobs.filter((job) => job.mechanic === mechanic?.name)
          : jobs;
        return { vehicle, customer, jobs: visibleJobs };
      })
      .filter((row) => row.customer)
      .filter((row) => (isMechanic ? row.jobs.length > 0 : true))
      .filter((row) => {
        const term = normalisePlate(query);
        if (!term) return true;
        return (
          normalisePlate(row.vehicle.plate).includes(term) ||
          row.customer!.name.toLowerCase().includes(query.trim().toLowerCase()) ||
          row.customer!.phone.replace(/\s/g, '').includes(query.replace(/\s/g, ''))
        );
      })
      .sort((a, b) => a.vehicle.plate.localeCompare(b.vehicle.plate));
  }, [state.vehicles, state.customers, state.jobs, isMechanic, mechanic?.name, query]);

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex flex-col">
          <h1 className="font-headline text-headline-lg text-on-surface">Customers &amp; cars</h1>
          <p className="text-body-md text-on-surface-variant">
            {isMechanic
              ? 'Cars you work on, with their service history.'
              : 'Search by plate, customer name or cell number.'}
          </p>
        </div>
        <div className="relative flex w-full max-w-xs items-center">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3 text-[20px] text-on-surface-variant"
          />
          <input
            type="search"
            aria-label="Search customers and cars"
            placeholder="Plate, name or cell number"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={cx(fieldClasses, 'pl-10')}
          />
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-3 p-4 sm:p-6">
        {state.error && (
          <p role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3 text-body-md text-on-overdue-container">
            {state.error}
          </p>
        )}

        {state.loading ? (
          <LoadingState label="Loading customers" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon="directions_car"
            title="No cars match"
            body={
              query
                ? 'Clear the search to see all customers and cars.'
                : 'Cars appear here after reception creates a job.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ vehicle, customer, jobs }) => {
              const latest = jobs[0];
              const status = latest ? historyStatus(latest) : null;
              const lastPast = jobs.find(isHistoryJob);
              return (
                <a key={vehicle.id} href={`#/staff/customers/${vehicle.id}`} className="block rounded">
                  <Card className="flex h-full flex-col gap-2 transition-colors hover:border-primary hover:bg-surface-container-low">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col">
                        <span className="font-mono text-mono-md font-bold text-on-surface">
                          {vehicle.plate}
                        </span>
                        <span className="truncate text-body-md text-on-surface-variant">
                          {vehicle.make} {vehicle.model} ({vehicle.year})
                        </span>
                      </div>
                      {latest && status && latest.stage !== 'collected' && latest.stage !== 'ready' ? (
                        <StatusChip tone="progress" icon="build" label="Active job" />
                      ) : (
                        status && <StatusChip tone={status.tone} icon="done_all" label={status.label} />
                      )}
                    </div>
                    <div className="flex flex-col text-body-md text-on-surface">
                      <span className="truncate">{customer!.name}</span>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        {customer!.phone}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-2 text-label-sm text-on-surface-variant">
                      <span>
                        {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
                      </span>
                      <span className="font-mono">
                        {lastPast ? formatDate(lastPast.createdAt) : 'No past visits'}
                      </span>
                    </div>
                  </Card>
                </a>
              );
            })}
          </div>
        )}
      </main>
    </StaffLayout>
  );
}
