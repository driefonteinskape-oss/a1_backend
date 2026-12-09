import { useState, type FormEvent } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { Modal } from '../../components/feedback';
import { Labeled, fieldClasses } from '../../components/fields';
import { Button, Card, EmptyState, Icon, StatusChip, cx } from '../../components/ui';
import {
  can,
  canSeePrices,
  historyStatus,
  isHistoryJob,
  jobTotal,
  jobsForPlate,
  type Role,
} from '../../lib/data';
import { formatDate, formatRand } from '../../lib/format';
import { useStore } from '../../lib/store';
import { api, ApiError } from '../../lib/api';

export default function StaffCustomerDetail({ vehicleId }: { vehicleId: string }) {
  const { state, dispatch } = useStore();
  const vehicle = state.vehicles.find((entry) => entry.id === vehicleId);
  const customer = vehicle
    ? state.customers.find((entry) => entry.id === vehicle.customerId)
    : undefined;
  const currentUser = state.staff.find((user) => user.id === state.currentUserId);
  const isMechanic = state.role === 'mechanic';

  const jobs = vehicle
    ? jobsForPlate(state.jobs, vehicle.plate).filter((job) =>
        isMechanic ? job.mechanic === currentUser?.name : true,
      )
    : [];

  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    plate: '',
    make: '',
    model: '',
    year: '',
    vin: '',
  });

  const setRole = (role: Role) => dispatch({ type: 'set-role', role });
  const editable = can(state.role, 'customers-edit') && !isMechanic;
  const showPrices = canSeePrices(state.role);

  if (!vehicle || !customer) {
    return (
      <StaffLayout role={state.role} onRoleChange={setRole}>
        <main className="p-4 sm:p-6">
          <EmptyState
            icon="search_off"
            title="We can't find that car"
            body="The car may have been removed. Go back to the customer list."
          >
            <a
              href="#/staff/customers"
              className="inline-flex min-h-[44px] items-center rounded border border-outline-variant px-4 text-label-lg text-on-surface"
            >
              Back to customers
            </a>
          </EmptyState>
        </main>
      </StaffLayout>
    );
  }

  const openEdit = () => {
    setForm({
      name: customer.name,
      phone: customer.phone,
      email: customer.email ?? '',
      plate: vehicle.plate,
      make: vehicle.make,
      model: vehicle.model,
      year: String(vehicle.year),
      vin: vehicle.vin ?? '',
    });
    setError(null);
    setOpen(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Customer name and cell number are required.');
      return;
    }
    if (!form.plate.trim() || !form.make.trim() || !form.model.trim()) {
      setError('Plate, make and model are required.');
      return;
    }
    setSaving(true);
    try {
      await api.updateCustomer(
        customer.id,
        { name: form.name, phone: form.phone, email: form.email },
        state.role,
      );
      await api.updateVehicle(
        vehicle.id,
        {
          plate: form.plate,
          make: form.make,
          model: form.model,
          year: Number(form.year) || vehicle.year,
          vin: form.vin,
        },
        state.role,
      );
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      dispatch({ type: 'reload' });
      setOpen(false);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not save the details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <a
            href="#/staff/customers"
            aria-label="Back to customers and cars"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="arrow_back" className="text-[20px]" />
          </a>
          <div className="flex min-w-0 flex-col">
            <h1 className="font-headline text-headline-lg-mobile text-on-surface sm:text-headline-lg">
              {vehicle.plate}
            </h1>
            <p className="text-body-md text-on-surface-variant">
              {vehicle.make} {vehicle.model} ({vehicle.year}) · {customer.name}
            </p>
          </div>
        </div>
        {editable && (
          <Button variant="secondary" onClick={openEdit}>
            <Icon name="edit" className="text-[18px]" />
            Edit details
          </Button>
        )}
      </header>

      <main className="grid flex-1 grid-cols-1 items-start gap-4 p-4 sm:p-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card className="flex flex-col gap-2 p-4">
            <h2 className="text-headline-sm text-on-surface">Customer</h2>
            <span className="text-title-md text-on-surface">{customer.name}</span>
            <a
              href={`tel:${customer.phone.replace(/\s/g, '')}`}
              className="inline-flex min-h-[40px] items-center gap-2 text-body-md text-primary underline"
            >
              <Icon name="call" className="text-[18px]" />
              {customer.phone}
            </a>
            {customer.email && (
              <a
                href={`mailto:${customer.email}`}
                className="inline-flex items-center gap-2 text-body-md text-primary underline"
              >
                <Icon name="mail" className="text-[18px]" />
                {customer.email}
              </a>
            )}
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <h2 className="text-headline-sm text-on-surface">Car</h2>
            <dl className="grid grid-cols-2 gap-2 text-body-md">
              <dt className="text-on-surface-variant">Plate</dt>
              <dd className="font-mono text-on-surface">{vehicle.plate}</dd>
              <dt className="text-on-surface-variant">Make</dt>
              <dd className="text-on-surface">{vehicle.make}</dd>
              <dt className="text-on-surface-variant">Model</dt>
              <dd className="text-on-surface">{vehicle.model}</dd>
              <dt className="text-on-surface-variant">Year</dt>
              <dd className="text-on-surface">{vehicle.year}</dd>
              <dt className="text-on-surface-variant">VIN</dt>
              <dd className="font-mono text-on-surface">{vehicle.vin ?? 'Not recorded'}</dd>
            </dl>
          </Card>
        </div>

        <div className="flex flex-col gap-3 lg:col-span-8">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-headline-sm text-on-surface">Service history</h2>
            <span className="text-label-sm text-on-surface-variant">
              {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
            </span>
          </div>

          {jobs.length === 0 ? (
            <EmptyState
              icon="history"
              title="No service history yet"
              body={isMechanic ? 'You have no jobs on this car yet.' : 'This car has no jobs yet.'}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {jobs.map((job) => {
                const status = historyStatus(job);
                return (
                  <li key={job.id}>
                    <a href={`#/staff/customers/${vehicle.id}/job/${job.id}`} className="block rounded">
                      <Card className="flex flex-col gap-2 transition-colors hover:border-primary hover:bg-surface-container-low">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-mono-sm text-on-surface-variant">
                            Job {job.number} · In {formatDate(job.createdAt)}
                          </span>
                          {isHistoryJob(job) ? (
                            <StatusChip tone={status.tone} icon="done_all" label={status.label} />
                          ) : (
                            <StatusChip tone="progress" icon="build" label="Active job" />
                          )}
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-title-md text-on-surface">{job.service}</span>
                          {showPrices && (
                            <span className="whitespace-nowrap font-mono text-title-md font-bold tabular-nums text-on-surface">
                              {formatRand(jobTotal(job))}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-2">
                          <span className="truncate text-body-md text-on-surface-variant">
                            {job.services.join(' · ')}
                          </span>
                          <Icon name="chevron_right" className="text-[20px] text-on-surface-variant" />
                        </div>
                      </Card>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Edit customer and car"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="customer-form" disabled={saving}>
              {saving ? 'Saving…' : 'Save details'}
            </Button>
          </>
        }
      >
        <form id="customer-form" onSubmit={save} className="flex flex-col gap-3" noValidate>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Labeled label="Customer name" htmlFor="cust-name">
              <input
                id="cust-name"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                className={fieldClasses}
                required
              />
            </Labeled>
            <Labeled label="Cell number" htmlFor="cust-phone">
              <input
                id="cust-phone"
                type="tel"
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                className={fieldClasses}
                required
              />
            </Labeled>
          </div>
          <Labeled label="Email" htmlFor="cust-email" hint="Optional.">
            <input
              id="cust-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              className={fieldClasses}
            />
          </Labeled>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Labeled label="Plate" htmlFor="cust-plate">
              <input
                id="cust-plate"
                value={form.plate}
                onChange={(event) => setForm((current) => ({ ...current, plate: event.target.value.toUpperCase() }))}
                className={cx(fieldClasses, 'font-mono uppercase')}
                required
              />
            </Labeled>
            <Labeled label="Year" htmlFor="cust-year">
              <input
                id="cust-year"
                type="number"
                min="1950"
                max="2100"
                value={form.year}
                onChange={(event) => setForm((current) => ({ ...current, year: event.target.value }))}
                className={fieldClasses}
              />
            </Labeled>
            <Labeled label="Make" htmlFor="cust-make">
              <input
                id="cust-make"
                value={form.make}
                onChange={(event) => setForm((current) => ({ ...current, make: event.target.value }))}
                className={fieldClasses}
                required
              />
            </Labeled>
            <Labeled label="Model" htmlFor="cust-model">
              <input
                id="cust-model"
                value={form.model}
                onChange={(event) => setForm((current) => ({ ...current, model: event.target.value }))}
                className={fieldClasses}
                required
              />
            </Labeled>
          </div>
          <Labeled label="VIN" htmlFor="cust-vin" hint="Optional.">
            <input
              id="cust-vin"
              value={form.vin}
              onChange={(event) => setForm((current) => ({ ...current, vin: event.target.value.toUpperCase() }))}
              className={cx(fieldClasses, 'font-mono uppercase')}
            />
          </Labeled>

          {error && (
            <p role="alert" className="rounded border border-status-overdue bg-status-overdue-container p-3 text-body-md text-on-overdue-container">
              {error}
            </p>
          )}
        </form>
      </Modal>
    </StaffLayout>
  );
}
