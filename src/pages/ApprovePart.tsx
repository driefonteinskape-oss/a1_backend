import { useEffect } from 'react';
import { CustomerLayout } from '../components/CustomerLayout';
import { Button, ButtonLink, Card, Icon, cx } from '../components/ui';
import { approvalTotal, latestApproval, pendingApproval } from '../lib/data';
import { formatDateTime, formatRand } from '../lib/format';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';

export default function ApprovePart() {
  const { state, dispatch } = useStore();
  const job = state.jobs.find((entry) => entry.id === state.sessionJobId);

  useEffect(() => {
    if (!state.loading && !job) navigate('/');
  }, [job, state.loading]);

  if (!job) return null;

  const approval = pendingApproval(job) ?? latestApproval(job);

  return (
    <CustomerLayout showHeader={false} showNav={false}>
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:rounded-t-lg">
        <a
          href="#/job"
          aria-label="Back to current job"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
        >
          <Icon name="arrow_back" className="text-[20px]" />
        </a>
        <div className="flex min-w-0 flex-col">
          <h1 className="text-title-md text-on-surface">Approve extra part</h1>
          <span className="truncate font-mono text-mono-sm text-on-surface-variant">
            {job.plate} · {job.vehicle}
          </span>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4 pb-8">
        {!approval ? (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <Icon name="task_alt" className="text-[32px] text-status-done" />
            <h2 className="text-headline-sm text-on-surface">No extra parts waiting</h2>
            <p className="text-body-md text-on-surface-variant">
              There is nothing for you to approve on this job right now.
            </p>
            <ButtonLink href="#/job" variant="secondary">
              Back to my job
            </ButtonLink>
          </Card>
        ) : (
          <>
            {approval.status === 'approved' && (
              <section
                role="region"
                aria-label="Approval confirmed"
                className="flex items-start gap-2 rounded border border-status-done bg-status-done-container p-3"
              >
                <Icon
                  name="check_circle"
                  className="shrink-0 text-[24px] text-on-status-done-container"
                />
                <div className="flex flex-col gap-1">
                  <h2 className="text-title-md text-on-status-done-container">Part approved</h2>
                  <p className="text-body-md text-on-status-done-container">
                    Thank you. A1 Car Service will go ahead with this repair.
                  </p>
                  <span className="font-mono text-mono-sm tabular-nums text-on-status-done-container">
                    Approved on {formatDateTime(approval.respondedAt ?? approval.sentAt)}
                  </span>
                </div>
              </section>
            )}

            {approval.status === 'declined' && (
              <section
                role="region"
                aria-label="Part declined"
                className="flex items-start gap-2 rounded border border-status-overdue bg-status-overdue-container p-3"
              >
                <Icon
                  name="cancel"
                  className="shrink-0 text-[24px] text-on-status-overdue-container"
                />
                <div className="flex flex-col gap-1">
                  <h2 className="text-title-md text-on-status-overdue-container">Part declined</h2>
                  <p className="text-body-md text-on-status-overdue-container">
                    We will not fit this part. A1 will contact you if needed.
                  </p>
                  <span className="font-mono text-mono-sm tabular-nums text-on-status-overdue-container">
                    Declined on {formatDateTime(approval.respondedAt ?? approval.sentAt)}
                  </span>
                </div>
              </section>
            )}

            <Card className="flex flex-col gap-3">
              <div className="flex aspect-[16/9] flex-col items-center justify-center gap-1 rounded border border-outline-variant bg-surface-container-low">
                <Icon name="photo_camera" className="text-[32px] text-on-surface-variant" />
                <span className="text-label-sm text-on-surface-variant">Part photo placeholder</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {approval.partCode}
                </span>
                <h2 className="text-headline-sm text-on-surface">{approval.description}</h2>
              </div>

              <dl className="flex flex-col gap-2 border-t border-outline-variant pt-2">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-body-md text-on-surface-variant">Quantity</dt>
                  <dd className="font-mono text-mono-md tabular-nums text-on-surface">
                    {approval.quantity}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-body-md text-on-surface-variant">Unit price</dt>
                  <dd className="font-mono text-mono-md tabular-nums text-on-surface">
                    {formatRand(approval.unitPrice)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-body-md text-on-surface-variant">Labour</dt>
                  <dd className="font-mono text-mono-md tabular-nums text-on-surface">
                    {formatRand(approval.labour)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-outline-variant pt-2">
                  <dt className="text-title-md text-on-surface">Total</dt>
                  <dd className="font-mono text-title-md font-bold tabular-nums text-primary">
                    {formatRand(approvalTotal(approval))}
                  </dd>
                </div>
              </dl>
            </Card>

            <Card className="flex flex-col gap-1">
              <h2 className="flex items-center gap-1 text-label-lg text-on-surface">
                <Icon name="engineering" className="text-[18px] text-primary" />
                <span>Why it&rsquo;s needed</span>
              </h2>
              <p className="text-pretty text-body-md text-on-surface-variant">{approval.note}</p>
            </Card>

            {approval.status === 'pending' && (
              <div className="flex flex-col gap-2">
                <Button
                  className="min-h-[52px] w-full"
                  onClick={() =>
                    dispatch({
                      type: 'decide-approval',
                      jobId: job.id,
                      approvalId: approval.id,
                      decision: 'approved',
                    })
                  }
                >
                  <Icon name="check_circle" className="text-[20px]" />
                  <span>Approve</span>
                </Button>
                <Button
                  variant="secondary"
                  className="min-h-[48px] w-full"
                  onClick={() =>
                    dispatch({
                      type: 'decide-approval',
                      jobId: job.id,
                      approvalId: approval.id,
                      decision: 'declined',
                    })
                  }
                >
                  <span>Decline</span>
                </Button>
              </div>
            )}

            <a
              href="tel:0123832158"
              className={cx(
                'flex items-center justify-between gap-2 rounded border border-outline-variant bg-surface-container-low p-3 hover:bg-surface-container',
              )}
            >
              <div className="flex items-center gap-2">
                <Icon name="call" className="text-[22px] text-primary" />
                <div className="flex flex-col">
                  <span className="text-label-lg text-on-surface">Unsure? Tap to call A1.</span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    012 383 2158
                  </span>
                </div>
              </div>
              <Icon name="chevron_right" className="text-[20px] text-on-surface-variant" />
            </a>
          </>
        )}
      </main>
    </CustomerLayout>
  );
}
