import { useEffect } from 'react';
import { CustomerLayout } from '../components/CustomerLayout';
import { JobHistoryDetail } from '../components/JobHistoryDetail';
import { ButtonLink, EmptyState, Icon } from '../components/ui';
import { normalisePlate } from '../lib/data';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export default function CustomerHistoryDetail({ id }: { id: string }) {
  const { state } = useStore();
  const job = state.jobs.find((entry) => entry.id === id);
  const ownsJob =
    Boolean(job) &&
    Boolean(state.sessionPlate) &&
    normalisePlate(job!.plate) === normalisePlate(state.sessionPlate ?? '');

  useEffect(() => {
    if (!state.loading && !state.sessionPlate) navigate('/');
  }, [state.loading, state.sessionPlate]);

  if (state.loading) {
    return (
      <CustomerLayout notificationHref={undefined}>
        <main className="flex flex-1 flex-col gap-4 p-4 pb-28">
          <div className="h-8 w-1/2 animate-pulse rounded bg-surface-container" />
          <div className="h-24 animate-pulse rounded bg-surface-container-low" />
          <div className="h-48 animate-pulse rounded bg-surface-container-low" />
        </main>
      </CustomerLayout>
    );
  }

  if (!job || !ownsJob) {
    return (
      <CustomerLayout>
        <main className="flex flex-1 flex-col gap-4 p-4 pb-28">
          <EmptyState
            icon="search_off"
            title="We can't find that job"
            body="This service record is not linked to your plate, or the link is out of date."
          >
            <ButtonLink href="#/history" variant="secondary">
              Back to history
            </ButtonLink>
          </EmptyState>
        </main>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3">
        <a
          href="#/history"
          aria-label="Back to service history"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
        >
          <Icon name="arrow_back" className="text-[20px]" />
        </a>
        <div className="flex min-w-0 flex-col">
          <h1 className="text-title-md text-on-surface">{job.service}</h1>
          <span className="truncate font-mono text-mono-sm text-on-surface-variant">
            Job {job.number}
          </span>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 pb-28">
        <JobHistoryDetail job={job} viewer="customer" />
      </main>
    </CustomerLayout>
  );
}
