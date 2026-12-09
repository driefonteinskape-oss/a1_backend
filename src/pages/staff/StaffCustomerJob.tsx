import { StaffLayout } from '../../components/StaffLayout';
import { JobHistoryDetail } from '../../components/JobHistoryDetail';
import { ButtonLink, EmptyState, Icon } from '../../components/ui';
import { normalisePlate, type Role } from '../../lib/data';
import { useStore } from '../../lib/store';

export default function StaffCustomerJob({
  vehicleId,
  jobId,
}: {
  vehicleId: string;
  jobId: string;
}) {
  const { state, dispatch } = useStore();
  const vehicle = state.vehicles.find((entry) => entry.id === vehicleId);
  const job = state.jobs.find((entry) => entry.id === jobId);
  const matches =
    Boolean(vehicle && job) && normalisePlate(job!.plate) === normalisePlate(vehicle!.plate);
  const setRole = (role: Role) => dispatch({ type: 'set-role', role });

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <a
          href={vehicle ? `#/staff/customers/${vehicle.id}` : '#/staff/customers'}
          aria-label="Back to the car"
          className="inline-flex h-11 w-11 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
        >
          <Icon name="arrow_back" className="text-[20px]" />
        </a>
        <div className="flex min-w-0 flex-col">
          <h1 className="font-headline text-headline-lg-mobile text-on-surface sm:text-headline-lg">
            {job ? job.service : 'Service record'}
          </h1>
          <p className="truncate font-mono text-mono-sm text-on-surface-variant">
            {job ? `Job ${job.number} · ${job.plate}` : 'Record not found'}
          </p>
        </div>
        {job && (
          <ButtonLink href={`#/staff/job/${job.id}`} variant="secondary" className="ml-auto">
            <Icon name="open_in_new" className="text-[18px]" />
            Open job card
          </ButtonLink>
        )}
      </header>

      <main className="flex-1 p-4 sm:p-6">
        {!job || !matches ? (
          <EmptyState
            icon="search_off"
            title="We can't find that service record"
            body="The job may have been removed, or it does not belong to this car."
          >
            <ButtonLink href="#/staff/customers" variant="secondary">
              Back to customers
            </ButtonLink>
          </EmptyState>
        ) : (
          <div className="mx-auto w-full max-w-4xl">
            <JobHistoryDetail job={job} viewer="staff" role={state.role} />
          </div>
        )}
      </main>
    </StaffLayout>
  );
}
