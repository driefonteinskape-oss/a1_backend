import { useEffect, useState } from 'react';
import { CustomerLayout } from '../components/CustomerLayout';
import { ErrorState, LoadingState } from '../components/feedback';
import { ButtonLink, Card, EmptyState, Icon, StatusChip } from '../components/ui';
import { historyStatus, isHistoryJob, jobTotal, jobsForPlate } from '../lib/data';
import { formatDate, formatRand } from '../lib/format';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

const PAGE_SIZE = 4;

export default function CustomerHistory() {
  const { state, reload } = useStore();
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    if (!state.loading && !state.sessionPlate) navigate('/');
  }, [state.loading, state.sessionPlate]);

  if (!state.sessionPlate) return null;

  const all = jobsForPlate(state.jobs, state.sessionPlate);
  const past = all.filter(isHistoryJob);
  const visible = past.slice(0, limit);
  const car = all[0];

  return (
    <CustomerLayout>
      <main className="flex flex-1 flex-col gap-4 p-4 pb-28">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-on-surface">Service history</h1>
          {car && (
            <p className="text-body-md text-on-surface-variant">
              <span className="font-mono">{car.plate}</span> · {car.vehicle} ({car.year})
            </p>
          )}
        </div>

        {state.loading ? (
          <LoadingState label="Loading your service history" />
        ) : state.error ? (
          <ErrorState body={state.error} onRetry={() => void reload()} />
        ) : past.length === 0 ? (
          <EmptyState
            icon="history"
            title="No previous services yet"
            body="When your car has been in our workshop and collected, the full service record shows here."
          >
            <ButtonLink href="#/book" variant="secondary">
              <Icon name="calendar_month" className="text-[18px]" />
              Book a service
            </ButtonLink>
          </EmptyState>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {visible.map((job) => {
                const status = historyStatus(job);
                return (
                  <li key={job.id}>
                    <a href={`#/history/${job.id}`} className="block rounded">
                      <Card className="flex flex-col gap-2 transition-colors hover:border-primary hover:bg-surface-container-low">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-mono-sm text-on-surface-variant">
                            In {formatDate(job.createdAt)}
                          </span>
                          <StatusChip tone={status.tone} icon="done_all" label={status.label} />
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-col">
                            <span className="text-title-md text-on-surface">{job.service}</span>
                            <span className="truncate font-mono text-mono-sm text-on-surface-variant">
                              Job {job.number}
                            </span>
                          </div>
                          <span className="whitespace-nowrap font-mono text-title-md font-bold tabular-nums text-on-surface">
                            {formatRand(jobTotal(job))}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-2">
                          <span className="truncate text-body-md text-on-surface-variant">
                            {job.services.join(' · ')}
                          </span>
                          <Icon name="chevron_right" className="shrink-0 text-[20px] text-on-surface-variant" />
                        </div>
                      </Card>
                    </a>
                  </li>
                );
              })}
            </ul>

            {past.length > visible.length ? (
              <button
                type="button"
                onClick={() => setLimit((value) => value + PAGE_SIZE)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-lowest px-4 text-label-lg text-on-surface hover:bg-surface-container-low"
              >
                <Icon name="expand_more" className="text-[20px]" />
                Load older services
              </button>
            ) : (
              <p className="text-center text-label-sm text-on-surface-variant">
                All {past.length} {past.length === 1 ? 'service' : 'services'} shown.
              </p>
            )}
          </>
        )}
      </main>
    </CustomerLayout>
  );
}

