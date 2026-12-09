import { useState } from 'react';
import { StaffLayout } from '../components/StaffLayout';
import { Button, ButtonLink, EmptyState, Icon, StatusChip, cx } from '../components/ui';
import {
  approvalTotal,
  can,
  isApprovalOverdue,
  jobNeedsAttention,
  normalisePlate,
  pendingApproval,
  pendingApprovalsTotal,
  stageMeta,
  waitingOver24hCount,
  type Job,
  type Stage,
} from '../lib/data';
import { formatDateTime, formatRand } from '../lib/format';
import { useStore } from '../lib/store';

type Filter = 'all' | 'overdue' | Stage;

const groupOrder: Stage[] = [
  'awaiting-approval',
  'awaiting-parts',
  'in-repair',
  'quality-check',
  'ready',
  'diagnosis',
  'checked-in',
  'collected',
];

const filterChips: { id: Filter; label: string; icon?: string }[] = [
  { id: 'all', label: 'All active stages' },
  { id: 'overdue', label: 'Waiting >24h', icon: 'schedule' },
  { id: 'awaiting-approval', label: 'Awaiting your approval' },
  { id: 'in-repair', label: 'In repair' },
  { id: 'ready', label: 'Ready for collection' },
];

const groupIconTone: Record<string, string> = {
  neutral: 'text-on-surface-variant',
  progress: 'text-status-progress',
  attention: 'text-status-attention',
  done: 'text-status-done',
  overdue: 'text-status-overdue',
};

function JobCard({ job, showPrices }: { job: Job; showPrices: boolean }) {
  const pending = pendingApproval(job);
  const overdue = Boolean(pending && isApprovalOverdue(pending));
  const meta = stageMeta[job.stage];
  const approved = [...job.approvals]
    .filter((approval) => approval.status === 'approved')
    .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())[0];

  const footer = pending
    ? pending.description
    : job.stage === 'in-repair'
      ? `Mechanic: ${job.mechanic}`
      : job.stage === 'ready' && approved && showPrices
        ? formatRand(approvalTotal(approved))
        : job.service;

  return (
    <a
      href={`#/staff/job/${job.id}`}
      className={cx(
        'flex h-full flex-col justify-between gap-3 rounded bg-surface-container-lowest p-3 transition-colors',
        overdue
          ? 'border-2 border-status-overdue hover:bg-status-overdue-container/30'
          : 'border border-outline-variant hover:border-primary hover:bg-surface-container-low',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-mono-md font-bold text-on-surface">{job.plate}</span>
          {overdue ? (
            <StatusChip tone="overdue" icon="schedule" label="Waiting >24h" />
          ) : (
            <StatusChip
              tone={pending ? 'attention' : meta.tone}
              icon={pending ? 'warning' : meta.icon}
              label={pending ? 'Needs approval' : meta.label}
            />
          )}
        </div>
        <div className="flex flex-col">
          <span className="text-title-md text-on-surface">{job.vehicle}</span>
          <span className="text-body-md text-on-surface-variant">
            {job.customer} · {job.phone}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-2">
        <span className="truncate text-label-sm text-on-surface-variant">{footer}</span>
        <span className="whitespace-nowrap font-mono text-mono-sm tabular-nums text-on-surface-variant">
          {formatDateTime(job.updatedAt)}
        </span>
      </div>
    </a>
  );
}

export default function StaffDashboard() {
  const { state, dispatch } = useStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const ownerView = state.role === 'owner' || state.role === 'admin';
  const jobs = state.jobs;

  const visibleJobs = jobs.filter((job) => {
    const trimmed = query.trim();
    const matchesQuery =
      trimmed.length === 0 ||
      normalisePlate(job.plate).includes(normalisePlate(trimmed)) ||
      job.customer.toLowerCase().includes(trimmed.toLowerCase());
    const matchesFilter =
      filter === 'all' ? true : filter === 'overdue' ? jobNeedsAttention(job) : job.stage === filter;
    return matchesQuery && matchesFilter;
  });

  const groups =
    filter === 'overdue'
      ? [
          {
            stage: 'overdue' as const,
            label: 'Waiting >24h',
            icon: 'schedule',
            tone: 'overdue',
            jobs: visibleJobs,
          },
        ]
      : groupOrder
          .map((stage) => ({
            stage,
            label: stageMeta[stage].groupLabel,
            icon: stageMeta[stage].icon,
            tone: stageMeta[stage].tone,
            jobs: visibleJobs.filter((job) => job.stage === stage),
          }))
          .filter((group) => group.jobs.length > 0);

  return (
    <StaffLayout
      role={state.role}
      onRoleChange={(role) => dispatch({ type: 'set-role', role })}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <h1 className="font-headline text-headline-lg text-on-surface">Active jobs</h1>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex w-60 items-center">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 text-[20px] text-on-surface-variant"
            />
            <input
              type="search"
              aria-label="Search by plate"
              placeholder="Search by plate"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-h-[44px] w-full rounded border border-outline bg-surface-container-lowest pl-10 pr-3 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
          {can(state.role, 'create-job') && (
            <ButtonLink href="#/staff/create">
              <Icon name="add" className="text-[20px]" />
              <span>Create job</span>
            </ButtonLink>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        {ownerView && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-container-lowest p-3">
              <span className="text-label-sm text-on-surface-variant">Pending approval value</span>
              <span className="font-mono text-headline-sm font-bold tabular-nums text-on-surface">
                {formatRand(pendingApprovalsTotal(jobs))}
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-container-lowest p-3">
              <span className="text-label-sm text-on-surface-variant">Waiting &gt;24h for approval</span>
              <span className="font-mono text-headline-sm font-bold tabular-nums text-status-overdue">
                {waitingOver24hCount(jobs)}
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded border border-outline-variant bg-surface-container-lowest p-3">
              <span className="text-label-sm text-on-surface-variant">Ready for collection</span>
              <span className="font-mono text-headline-sm font-bold tabular-nums text-status-done">
                {jobs.filter((job) => job.stage === 'ready').length}
              </span>
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            const overdueChip = chip.id === 'overdue';
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(chip.id)}
                className={cx(
                  'inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 text-label-sm transition-colors duration-state',
                  active
                    ? overdueChip
                      ? 'bg-status-overdue text-white'
                      : 'bg-primary text-on-primary'
                    : overdueChip
                      ? 'border border-status-overdue bg-status-overdue-container text-on-status-overdue-container'
                      : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
                )}
              >
                {chip.icon && <Icon name={chip.icon} className="text-[16px]" />}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {groups.length > 0 ? (
          <div className="flex flex-col gap-6">
            {groups.map((group) => (
              <section key={group.stage} className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-headline-sm text-on-surface">
                    <Icon
                      name={group.icon}
                      className={cx('text-[20px]', groupIconTone[group.tone])}
                    />
                    <span>{group.label}</span>
                  </h2>
                  <span className="text-label-sm text-on-surface-variant">
                    {group.jobs.length} {group.jobs.length === 1 ? 'job' : 'jobs'}
                  </span>
                </div>
                <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {group.jobs.map((job) => (
                    <JobCard key={job.id} job={job} showPrices={state.role !== 'mechanic'} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="garage"
            title="No active jobs in this view"
            body={
              query.trim()
                ? 'No job matches that plate or customer. Clear the search to see all active jobs.'
                : 'Create a new job when a vehicle arrives at reception.'
            }
          >
            {query.trim() ? (
              <Button variant="secondary" onClick={() => setQuery('')}>
                Clear search
              </Button>
            ) : (
              can(state.role, 'create-job') && (
                <ButtonLink href="#/staff/create" variant="secondary">
                  <Icon name="add" className="text-[18px]" />
                  Create job
                </ButtonLink>
              )
            )}
          </EmptyState>
        )}
      </main>
    </StaffLayout>
  );
}
