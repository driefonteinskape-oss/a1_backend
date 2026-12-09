import {
  STAGES,
  approvalTotal,
  canSeePrices,
  historyStatus,
  jobTotal,
  stageMeta,
  type Job,
  type Role,
} from '../lib/data';
import { formatDate, formatDateTime, formatRand } from '../lib/format';
import { Card, Icon, PhotoTile, StatusChip, cx } from './ui';

export function CarSummary({ job }: { job: Job }) {
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-label-sm text-on-surface-variant">{job.customer}</span>
          <h2 className="font-headline text-headline-lg-mobile text-on-surface">{job.vehicle}</h2>
        </div>
        <span className="rounded border border-outline-variant bg-surface-container-low px-2 py-1 font-mono text-mono-sm text-on-surface">
          {job.year}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-2">
        <span className="font-mono text-mono-md text-on-surface">{job.plate}</span>
        <span className="text-label-sm text-on-surface-variant">
          Job {job.number} · In {formatDate(job.createdAt)}
        </span>
      </div>
    </Card>
  );
}

function approvedLines(job: Job) {
  return job.approvals.filter((approval) => approval.status === 'approved');
}

export function JobHistoryDetail({
  job,
  viewer,
  role,
}: {
  job: Job;
  viewer: 'customer' | 'staff';
  role?: Role;
}) {
  const showPrices = viewer === 'customer' || !role || canSeePrices(role);
  const status = historyStatus(job);
  const lines = approvedLines(job);
  const photos = job.photos.filter((photo) => viewer === 'staff' || photo.visibleToCustomer);
  const notes = job.notes.filter((note) => viewer === 'staff' || note.visibleToCustomer);
  const total = jobTotal(job);
  const reached = STAGES.filter((stage) => Boolean(job.history[stage]));

  return (
    <div className="flex flex-col gap-4">
      <CarSummary job={job} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-headline-sm text-on-surface">Final status</h2>
        <StatusChip tone={status.tone} icon="done_all" label={status.label} />
      </div>

      <section className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-3">
        <h2 className="text-title-md text-on-surface">Stage timeline</h2>
        <ol className="flex flex-col">
          {STAGES.map((stage, index) => {
            const at = job.history[stage];
            const info = stageMeta[stage];
            const isLast = index === STAGES.length - 1;
            return (
              <li key={stage} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={cx(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                      at
                        ? 'bg-status-done-container text-on-status-done-container'
                        : 'border border-outline-variant text-outline',
                    )}
                  >
                    <Icon name={at ? 'check' : info.icon} className="text-[14px]" />
                  </span>
                  {!isLast && <span className={cx('w-px flex-1', at ? 'bg-status-done' : 'bg-outline-variant')} />}
                </div>
                <div className={cx('flex flex-col', !isLast && 'pb-4')}>
                  <span className={cx('text-label-lg', at ? 'text-on-surface' : 'text-outline')}>
                    {info.customerLabel}
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                    {at ? formatDateTime(at) : 'Not reached'}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container-lowest p-3">
        <h2 className="text-title-md text-on-surface">Services done</h2>
        <ul className="flex flex-col gap-1">
          {job.services.map((service) => (
            <li key={service} className="flex items-start gap-2 text-body-md text-on-surface-variant">
              <Icon name="check" className="text-[18px] text-status-done" />
              <span>{service}</span>
            </li>
          ))}
        </ul>
        {reached.length === 0 && (
          <p className="text-body-md text-on-surface-variant">No stage updates recorded.</p>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container-lowest p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-title-md text-on-surface">Approved parts and labour</h2>
          <span className="text-label-sm text-on-surface-variant">{lines.length} approved</span>
        </div>
        {lines.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">No extra parts were approved on this job.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant text-label-sm text-on-surface-variant">
                  <th scope="col" className="py-2 pr-2 font-bold">Code</th>
                  <th scope="col" className="py-2 pr-2 font-bold">Description</th>
                  <th scope="col" className="py-2 pr-2 text-right font-bold">Qty</th>
                  {showPrices && (
                    <>
                      <th scope="col" className="py-2 pr-2 text-right font-bold">Price</th>
                      <th scope="col" className="py-2 pr-2 text-right font-bold">Labour</th>
                      <th scope="col" className="py-2 text-right font-bold">Total</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id} className="border-b border-outline-variant/60 last:border-0">
                    <td className="py-2 pr-2 font-mono text-mono-sm text-on-surface-variant">{line.partCode}</td>
                    <td className="py-2 pr-2 text-body-md text-on-surface">{line.description}</td>
                    <td className="py-2 pr-2 text-right font-mono text-mono-sm tabular-nums">{line.quantity}</td>
                    {showPrices && (
                      <>
                        <td className="py-2 pr-2 text-right font-mono text-mono-sm tabular-nums">
                          {formatRand(line.unitPrice)}
                        </td>
                        <td className="py-2 pr-2 text-right font-mono text-mono-sm tabular-nums">
                          {formatRand(line.labour)}
                        </td>
                        <td className="py-2 text-right font-mono text-mono-sm font-bold tabular-nums">
                          {formatRand(approvalTotal(line))}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {showPrices && (
          <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-2">
            <span className="text-title-md text-on-surface">Total</span>
            <span className="font-mono text-title-md font-bold tabular-nums text-primary">
              {formatRand(total)}
            </span>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded border border-outline-variant bg-surface-container-lowest p-3">
        <h2 className="text-title-md text-on-surface">Photos</h2>
        {photos.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">No photos on this job.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {photos.map((photo) => (
              <div key={photo.id} className="flex flex-col gap-1">
                <PhotoTile at={formatDateTime(photo.at)} />
                {viewer === 'staff' && (
                  <span className="text-label-sm text-on-surface-variant">
                    {photo.visibleToCustomer ? 'Visible to customer' : 'Internal only'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container-lowest p-3">
        <h2 className="text-title-md text-on-surface">Notes</h2>
        {notes.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">No notes on this job.</p>
        ) : (
          notes.map((note) => (
            <article
              key={note.id}
              className={cx(
                'flex flex-col gap-1 rounded border p-3',
                note.visibleToCustomer
                  ? 'border-outline-variant bg-surface-container-low'
                  : 'border-status-attention bg-status-attention-container',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-label-sm text-on-surface">
                  {note.author} · {note.role}
                </span>
                <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                  {formatDateTime(note.at)}
                </span>
              </div>
              <p className="text-body-md text-on-surface-variant">{note.text}</p>
              {viewer === 'staff' && !note.visibleToCustomer && (
                <span className="flex items-center gap-1 text-label-sm text-on-attention-container">
                  <Icon name="lock" className="text-[14px]" />
                  Internal note, not shown to the customer
                </span>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
