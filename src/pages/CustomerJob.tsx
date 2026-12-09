import { useEffect, useState } from 'react';
import { CustomerLayout } from '../components/CustomerLayout';
import {
  ButtonLink,
  Card,
  Icon,
  PhotoTile,
  StatusChip,
  cx,
} from '../components/ui';
import {
  STAGES,
  jobsForPlate,
  latestApproval,
  pendingApproval,
  stageMeta,
  type Job,
  type Stage,
  type Tone,
} from '../lib/data';
import { formatDateTime, formatRand } from '../lib/format';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

type Tab = 'progress' | 'photos' | 'notes';

const currentCircle: Record<Tone, string> = {
  neutral: 'bg-surface-container-high text-on-surface',
  progress: 'bg-status-progress-container text-on-progress-container',
  attention: 'bg-status-attention-container text-on-attention-container',
  done: 'bg-status-done-container text-on-done-container',
  overdue: 'bg-status-overdue-container text-on-overdue-container',
};

function stageTime(job: Job, stage: Stage): string | undefined {
  return job.history[stage];
}

export default function CustomerJob() {
  const { state } = useStore();
  const [tab, setTab] = useState<Tab>('progress');

  const job =
    state.jobs.find((entry) => entry.id === state.sessionJobId) ??
    jobsForPlate(state.jobs, state.sessionPlate ?? '').find((entry) => entry.stage !== 'collected');

  useEffect(() => {
    if (!state.loading && !job) navigate('/');
  }, [job, state.loading]);

  useEffect(() => {
    if (job) setTab('progress');
  }, [job?.id]);

  if (!job) return null;

  const pending = pendingApproval(job);
  const decided = pending ? undefined : latestApproval(job);
  const meta = stageMeta[job.stage];
  const currentIndex = STAGES.indexOf(job.stage);

  return (
    <CustomerLayout
      notificationHref={pending ? '#/approve' : undefined}
    >
      <main className="flex flex-1 flex-col gap-4 p-4 pb-28">
        {pending && (
          <div className="flex flex-col gap-2 rounded border border-status-attention bg-status-attention-container p-3">
            <div className="flex items-start gap-2">
              <Icon name="warning" className="shrink-0 text-[22px] text-on-attention-container" />
              <div className="flex flex-col gap-1">
                <h2 className="text-title-md text-on-attention-container">Action needed: extra part</h2>
                <p className="text-body-md text-on-attention-container">
                  {pending.description} (
                  <span className="font-mono tabular-nums">
                    {formatRand(pending.quantity * pending.unitPrice + pending.labour)}
                  </span>
                  ) needs your go-ahead before repair continues.
                </p>
              </div>
            </div>
            <ButtonLink
              href="#/approve"
              variant="attention"
              className="w-full"
            >
              <span>Review and approve</span>
              <Icon name="arrow_forward" className="text-[18px]" />
            </ButtonLink>
          </div>
        )}

        {decided && decided.status !== 'pending' && (
          <div
            className={cx(
              'flex items-start gap-2 rounded border p-3',
              decided.status === 'approved'
                ? 'border-status-done bg-status-done-container'
                : 'border-status-overdue bg-status-overdue-container',
            )}
          >
            <Icon
              name={decided.status === 'approved' ? 'check_circle' : 'cancel'}
              className={cx(
                'shrink-0 text-[22px]',
                decided.status === 'approved'
                  ? 'text-on-status-done-container'
                  : 'text-on-status-overdue-container',
              )}
            />
            <div className="flex flex-col gap-1">
              <p
                className={cx(
                  'text-title-md',
                  decided.status === 'approved'
                    ? 'text-on-status-done-container'
                    : 'text-on-status-overdue-container',
                )}
              >
                {decided.status === 'approved' ? 'Part approved' : 'Part declined'}
              </p>
              <p
                className={cx(
                  'text-body-md',
                  decided.status === 'approved'
                    ? 'text-on-status-done-container'
                    : 'text-on-status-overdue-container',
                )}
              >
                {decided.description}
              </p>
              <span
                className={cx(
                  'font-mono text-mono-sm tabular-nums',
                  decided.status === 'approved'
                    ? 'text-on-status-done-container'
                    : 'text-on-status-overdue-container',
                )}
              >
                {decided.status === 'approved' ? 'Approved' : 'Declined'} on{' '}
                {formatDateTime(decided.respondedAt ?? decided.sentAt)}
              </span>
            </div>
          </div>
        )}

        <Card className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-label-sm text-on-surface-variant">{job.customer}</span>
              <h1 className="font-headline text-headline-lg-mobile text-on-surface">{job.vehicle}</h1>
            </div>
            <span className="rounded border border-outline-variant bg-surface-container-low px-2 py-1 font-mono text-mono-sm text-on-surface">
              {job.year}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-2">
            <span className="font-mono text-mono-md text-on-surface">{job.plate}</span>
            <StatusChip
              tone={pending ? 'attention' : meta.tone}
              icon={pending ? 'warning' : meta.icon}
              label={pending ? 'Needs approval' : meta.label}
            />
          </div>
        </Card>

        <div
          className="grid grid-cols-3 gap-1 rounded border border-outline-variant bg-surface-container-low p-1"
          role="tablist"
          aria-label="Job sections"
        >
          {(
            [
              { id: 'progress', label: 'Progress' },
              { id: 'photos', label: `Photos (${job.photos.filter((photo) => photo.visibleToCustomer).length})` },
              { id: 'notes', label: `Notes (${job.notes.filter((note) => note.visibleToCustomer).length})` },
            ] as const
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              aria-controls={`panel-${entry.id}`}
              onClick={() => setTab(entry.id)}
              className={cx(
                'min-h-[40px] rounded px-1 text-label-sm transition-colors duration-state',
                tab === entry.id
                  ? 'border border-outline-variant bg-surface-container-lowest text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container',
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {tab === 'progress' && (
          <section
            id="panel-progress"
            role="tabpanel"
            className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-3"
          >
            <h2 className="text-title-md text-on-surface">Repair progress</h2>
            <ol className="flex flex-col">
              {STAGES.map((stage, index) => {
                const done = index < currentIndex;
                const current = index === currentIndex;
                const time = stageTime(job, stage);
                const stageInfo = stageMeta[stage];

                return (
                  <li key={stage} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={cx(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                          done && 'bg-status-done-container text-on-status-done-container',
                          current && currentCircle[stageInfo.tone],
                          !done && !current && 'border border-outline-variant text-outline',
                        )}
                      >
                        <Icon
                          name={
                            done ? 'check' : current ? stageInfo.icon : 'radio_button_unchecked'
                          }
                          className="text-[16px]"
                        />
                      </span>
                      {index < STAGES.length - 1 && (
                        <span
                          className={cx(
                            'w-px flex-1',
                            done ? 'bg-status-done' : 'bg-outline-variant',
                          )}
                        />
                      )}
                    </div>
                    <div className={cx('flex flex-col', index < STAGES.length - 1 && 'pb-5')}>
                      <span
                        className={cx(
                          'text-label-lg',
                          current ? 'text-on-surface' : done ? 'text-on-surface' : 'text-outline',
                        )}
                      >
                        {stageInfo.customerLabel}
                      </span>
                      <span
                        className={cx(
                          'font-mono text-mono-sm tabular-nums',
                          done || current ? 'text-on-surface-variant' : 'text-outline',
                        )}
                      >
                        {current
                          ? 'Current stage'
                          : index > currentIndex
                            ? 'Pending'
                            : time
                              ? formatDateTime(time)
                              : 'Pending'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {tab === 'photos' && (
          <section
            id="panel-photos"
            role="tabpanel"
            className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-3"
          >
            <h2 className="text-title-md text-on-surface">Photos from mechanic</h2>
            {job.photos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {job.photos
                  .filter((photo) => photo.visibleToCustomer)
                  .map((photo) => (
                    <PhotoTile key={photo.id} at={formatDateTime(photo.at)} />
                  ))}
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">
                No photos yet. We add photos as the work progresses.
              </p>
            )}
          </section>
        )}

        {tab === 'notes' && (
          <section
            id="panel-notes"
            role="tabpanel"
            className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-3"
          >
            <h2 className="text-title-md text-on-surface">Workshop notes</h2>
            {job.notes.filter((note) => note.visibleToCustomer).length > 0 ? (
              <div className="flex flex-col gap-2">
                {job.notes
                  .filter((note) => note.visibleToCustomer)
                  .map((note) => (
                  <article
                    key={note.id}
                    className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-container-low p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-label-sm text-on-surface">
                        {note.author} · {note.role}
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                        {formatDateTime(note.at)}
                      </span>
                    </div>
                    <p className="text-pretty text-body-md text-on-surface-variant">{note.text}</p>
                  </article>
                  ))}
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">No notes on this job yet.</p>
            )}
          </section>
        )}
      </main>
    </CustomerLayout>
  );
}
