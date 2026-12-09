import { useEffect, useState } from 'react';
import { StaffLayout } from '../components/StaffLayout';
import { Labeled, fieldClasses } from '../components/fields';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Icon,
  PhotoTile,
  StatusChip,
  buttonClasses,
  cx,
} from '../components/ui';
import {
  STAGES,
  activityFor,
  approvalTotal,
  canSeePrices,
  pendingApproval,
  stageMeta,
  type Role,
  type Stage,
} from '../lib/data';
import { formatDateTime, formatRand, randToCents } from '../lib/format';
import { useStore } from '../lib/store';

const approvalStyles: Record<
  'pending' | 'approved' | 'declined',
  { wrapper: string; label: string; text: string; icon: string; title: string }
> = {
  pending: {
    wrapper: 'border-status-attention bg-status-attention-container',
    label: 'Pending customer response',
    text: 'text-on-attention-container',
    icon: 'warning',
    title: 'Pending customer response',
  },
  approved: {
    wrapper: 'border-status-done bg-status-done-container',
    label: 'Approved',
    text: 'text-on-status-done-container',
    icon: 'check_circle',
    title: 'Approved by customer',
  },
  declined: {
    wrapper: 'border-status-overdue bg-status-overdue-container',
    label: 'Declined',
    text: 'text-on-status-overdue-container',
    icon: 'cancel',
    title: 'Declined by customer',
  },
};

export default function StaffJobDetail({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const [partQuery, setPartQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [quantity, setQuantity] = useState('1');
  const [labour, setLabour] = useState('');
  const [reason, setReason] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteVisible, setNoteVisible] = useState(true);
  const [flash, setFlash] = useState('');

  const job = state.jobs.find((entry) => entry.id === id);
  const showPrices = canSeePrices(state.role);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(''), 5000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const setRole = (role: Role) => dispatch({ type: 'set-role', role });

  if (!job) {
    return (
      <StaffLayout role={state.role} onRoleChange={setRole}>
        <header className="border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
          <h1 className="font-headline text-headline-lg text-on-surface">Job not found</h1>
        </header>
        <main className="p-4 sm:p-6">
          <EmptyState
            icon="search_off"
            title="We can't find that job"
            body="The job may have been collected and closed, or the link is out of date."
          >
            <ButtonLink href="#/staff" variant="secondary">
              Back to active jobs
            </ButtonLink>
          </EmptyState>
        </main>
      </StaffLayout>
    );
  }

  const pending = pendingApproval(job);
  const meta = stageMeta[job.stage];
  const currentIndex = STAGES.indexOf(job.stage);
  const activeParts = state.parts.filter((part) => part.active);
  const selectedPart = activeParts.find((part) => part.code === selectedCode);
  const partMatches = partQuery.trim()
    ? activeParts
        .filter((part) =>
          `${part.code} ${part.description}`.toLowerCase().includes(partQuery.trim().toLowerCase()),
        )
        .slice(0, 5)
    : [];
  const activity = activityFor(job).slice(0, 10);

  const sendPart = () => {
    if (!selectedPart) return;
    dispatch({
      type: 'send-approval',
      jobId: job.id,
      partCode: selectedPart.code,
      quantity: Number(quantity) || 1,
      labour: randToCents(labour),
      note: reason,
    });
    setSelectedCode(null);
    setPartQuery('');
    setQuantity('1');
    setLabour('');
    setReason('');
    setFlash(`Sent to ${job.customer} for approval.`);
  };

  const addNote = () => {
    if (!noteText.trim()) return;
    dispatch({
      type: 'add-note',
      jobId: job.id,
      text: noteText,
      visibleToCustomer: noteVisible,
    });
    setNoteText('');
    setNoteVisible(true);
  };

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <a
            href="#/staff"
            aria-label="Back to active jobs"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="arrow_back" className="text-[20px]" />
          </a>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-headline text-headline-lg-mobile text-on-surface sm:text-headline-lg">
                {job.plate}
              </h1>
              <StatusChip
                tone={pending ? 'attention' : meta.tone}
                icon={pending ? 'warning' : meta.icon}
                label={pending ? 'Awaiting your approval' : meta.label}
              />
            </div>
            <p className="text-body-md text-on-surface-variant">
              {job.vehicle} ({job.year}) · {job.customer} · {job.phone} · Job {job.number}
            </p>
          </div>
        </div>
        <a
          href={`tel:${job.phone.replace(/\s/g, '')}`}
          className={buttonClasses('secondary', 'shrink-0')}
        >
          <Icon name="call" className="text-[20px] text-primary" />
          <span>Call customer</span>
        </a>
      </header>

      <main className="grid flex-1 grid-cols-1 items-start gap-4 p-4 sm:p-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-sm text-on-surface">Change stage</h2>
              <span className="text-label-sm text-on-surface-variant">One-tap update</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STAGES.map((stage, index) => {
                const current = index === currentIndex;
                const done = index < currentIndex;
                return (
                  <button
                    key={stage}
                    type="button"
                    aria-pressed={current}
                    onClick={() => {
                      dispatch({ type: 'set-stage', jobId: job.id, stage });
                      setFlash(`Stage updated to ${stageMeta[stage].label}.`);
                    }}
                    className={cx(
                      'flex min-h-[44px] items-center justify-center gap-1 rounded px-2 text-label-sm transition-colors duration-state',
                      current
                        ? 'bg-primary text-on-primary'
                        : done
                          ? 'border border-status-done bg-status-done-container text-on-status-done-container hover:bg-status-done-container/70'
                          : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
                    )}
                  >
                    {done && <Icon name="check" className="text-[16px]" />}
                    <span>{stageMeta[stage].customerLabel}</span>
                  </button>
                );
              })}
            </div>
            {flash && (
              <div
                role="status"
                className="flex items-center gap-2 rounded border border-status-progress bg-status-progress-container p-2 text-label-sm text-on-progress-container"
              >
                <Icon name="check_circle" className="text-[18px]" />
                <span>{flash}</span>
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-sm text-on-surface">Work requested</h2>
              <span className="font-mono text-mono-sm text-on-surface-variant">
                In {formatDateTime(job.createdAt)}
              </span>
            </div>
            <ul className="flex flex-wrap gap-2">
              {job.services.map((service) => (
                <li
                  key={service}
                  className="rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 text-label-sm text-on-surface"
                >
                  {service}
                </li>
              ))}
            </ul>
            <p className="text-body-md text-on-surface-variant">
              Mechanic: {job.mechanic || 'Not assigned yet'}
            </p>
          </Card>

          <Card className="flex flex-col gap-3 p-4">
            <h2 className="text-headline-sm text-on-surface">Add part for approval</h2>

            <Labeled label="Search parts database by code or name" htmlFor="part-search">
              <div className="relative flex items-center">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3 text-[20px] text-on-surface-variant"
                />
                <input
                  id="part-search"
                  type="search"
                  placeholder="Part code or part description"
                  value={partQuery}
                  onChange={(event) => setPartQuery(event.target.value)}
                  className={cx(fieldClasses, 'pl-10')}
                />
              </div>
            </Labeled>

            {partQuery.trim() && !selectedPart && (
              <ul className="divide-y divide-outline-variant overflow-hidden rounded border border-outline-variant">
                {partMatches.length > 0 ? (
                  partMatches.map((part) => (
                    <li key={part.code}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCode(part.code);
                          setPartQuery('');
                          setQuantity('1');
                        }}
                        className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-surface-container-low"
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="font-mono text-mono-sm text-on-surface-variant">
                            {part.code}
                          </span>
                          <span className="truncate text-body-md text-on-surface">
                            {part.description}
                          </span>
                        </span>
                        {showPrices && (
                          <span className="whitespace-nowrap font-mono text-mono-md tabular-nums text-on-surface">
                            {formatRand(part.price)}
                          </span>
                        )}
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="p-3 text-body-md text-on-surface-variant">
                    No parts match that search.
                  </li>
                )}
              </ul>
            )}

            <div className="flex items-center gap-3 rounded border border-outline-variant bg-surface-container-low p-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-outline-variant bg-surface-container-lowest">
                {selectedPart?.photoUrl ? (
                  <img
                    src={selectedPart.photoUrl}
                    alt={selectedPart.description}
                    className="h-full w-full rounded object-cover"
                  />
                ) : (
                  <Icon name="photo_camera" className="text-[24px] text-on-surface-variant" />
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {selectedPart ? selectedPart.code : 'Part code'}
                </span>
                <span className="truncate text-title-md text-on-surface">
                  {selectedPart ? selectedPart.description : 'No part selected yet'}
                </span>
              </div>
              {selectedPart && (
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {showPrices && (
                    <span className="font-mono text-mono-md font-bold tabular-nums text-on-surface">
                      {formatRand(selectedPart.price)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedCode(null)}
                    className="text-label-sm text-on-surface-variant underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <div className={cx('grid gap-3', showPrices ? 'grid-cols-2' : 'grid-cols-1')}>
              <Labeled label="Quantity" htmlFor="part-qty">
                <input
                  id="part-qty"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className={cx(fieldClasses, 'font-mono tabular-nums')}
                />
              </Labeled>
              {showPrices && (
                <Labeled label="Labour (R)" htmlFor="part-labour">
                  <input
                    id="part-labour"
                    type="number"
                    min="0"
                    step="0.01"
                    value={labour}
                    onChange={(event) => setLabour(event.target.value)}
                    placeholder="0.00"
                    className={cx(fieldClasses, 'font-mono tabular-nums')}
                  />
                </Labeled>
              )}
            </div>

            <Labeled
              label="Reason for the customer"
              htmlFor="part-reason"
              hint="Optional. Shown on the approval screen."
            >
              <textarea
                id="part-reason"
                rows={2}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why this part is needed"
                className={cx(fieldClasses, 'py-2')}
              />
            </Labeled>

            <Button className="w-full" disabled={!selectedPart} onClick={sendPart}>
              <Icon name="send" className="text-[20px]" />
              <span>Send to customer for approval</span>
            </Button>
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <h2 className="text-headline-sm text-on-surface">Customer approval status</h2>
            {job.approvals.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">
                No extra parts have been sent for approval on this job.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {[...job.approvals]
                  .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
                  .map((approval) => {
                    const style = approvalStyles[approval.status];
                    return (
                      <div
                        key={approval.id}
                        className={cx('flex flex-col gap-2 rounded border p-3', style.wrapper)}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <Icon name={style.icon} className={cx('text-[20px]', style.text)} />
                            <div className="flex flex-col">
                              <span className={cx('text-title-md', style.text)}>
                                {approval.description}
                                {showPrices ? ` · ${formatRand(approvalTotal(approval))}` : ''}
                              </span>
                              <span className={cx('text-body-md', style.text)}>{style.title}</span>
                            </div>
                          </div>
                          <span className={cx('font-mono text-mono-sm tabular-nums', style.text)}>
                            Sent {formatDateTime(approval.sentAt)}
                          </span>
                        </div>
                        {approval.respondedAt && (
                          <span className={cx('font-mono text-mono-sm tabular-nums', style.text)}>
                            Responded {formatDateTime(approval.respondedAt)}
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <h2 className="text-headline-sm text-on-surface">Activity log</h2>
            {activity.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">No activity recorded yet.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {activity.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-2">
                    <Icon name={entry.icon} className="mt-0.5 text-[18px] text-on-surface-variant" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-body-md text-on-surface">{entry.text}</span>
                      <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                        {formatDateTime(entry.at)}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-sm text-on-surface">Job photos</h2>
              <Button
                variant="secondary"
                className="min-h-[40px] px-3 text-label-sm"
                onClick={() => dispatch({ type: 'add-photo', jobId: job.id })}
              >
                <Icon name="add_a_photo" className="text-[18px]" />
                <span>Add photo</span>
              </Button>
            </div>
            {job.photos.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {job.photos.map((photo) => (
                  <PhotoTile key={photo.id} at={formatDateTime(photo.at)} />
                ))}
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant">
                No photos yet. Add one when the vehicle arrives.
              </p>
            )}
          </Card>

          <Card className="flex flex-col gap-3 p-4">
            <h2 className="text-headline-sm text-on-surface">Workshop notes</h2>
            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                addNote();
              }}
            >
              <input
                type="text"
                aria-label="Add workshop note"
                placeholder="Add a note"
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                className={fieldClasses}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-label-sm text-on-surface">
                  <input
                    type="checkbox"
                    checked={noteVisible}
                    onChange={(event) => setNoteVisible(event.target.checked)}
                    className="h-4 w-4 accent-primary"
                  />
                  Visible to customer
                </label>
                <Button type="submit" disabled={!noteText.trim()}>
                  Add note
                </Button>
              </div>
            </form>
            {job.notes.length === 0 ? (
              <p className="text-body-md text-on-surface-variant">No notes on this job yet.</p>
            ) : (
              job.notes.map((note) => (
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
                  <span className="text-label-sm text-on-surface-variant">
                    {note.visibleToCustomer ? 'Visible to customer' : 'Internal note'}
                  </span>
                </article>
              ))
            )}
          </Card>
        </div>
      </main>
    </StaffLayout>
  );
}
