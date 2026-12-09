import { useMemo, useState, type FormEvent } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { AccessDenied } from '../../components/feedback';
import { Labeled, fieldClasses } from '../../components/fields';
import { Button, Card, Icon, cx } from '../../components/ui';
import { can, normalisePlate, SERVICE_TYPES, type Role } from '../../lib/data';
import { formatDayKey, todayKey } from '../../lib/format';
import { navigate } from '../../lib/router';
import { useStore } from '../../lib/store';
import { api, ApiError } from '../../lib/api';

export default function StaffCreateJob() {
  const { state, dispatch } = useStore();
  const [plate, setPlate] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [services, setServices] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [mechanic, setMechanic] = useState('');
  const [dateIn, setDateIn] = useState(todayKey());
  const [bookingId, setBookingId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const vehicle = useMemo(
    () =>
      state.vehicles.find(
        (entry) => normalisePlate(entry.plate) === normalisePlate(plate) && plate.trim().length > 0,
      ),
    [state.vehicles, plate],
  );
  const customer = vehicle
    ? state.customers.find((entry) => entry.id === vehicle.customerId)
    : undefined;

  const mechanics = state.staff.filter((user) => user.role === 'mechanic' && user.active);
  const confirmedBookings = state.bookings
    .filter((booking) => booking.status === 'confirmed' && booking.date >= todayKey())
    .sort((a, b) => a.date.localeCompare(b.date));

  const setRole = (role: Role) => dispatch({ type: 'set-role', role });

  if (!can(state.role, 'create-job')) {
    return (
      <StaffLayout role={state.role} onRoleChange={setRole}>
        <header className="border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
          <h1 className="font-headline text-headline-lg text-on-surface">Create job</h1>
        </header>
        <AccessDenied area="Create job" />
      </StaffLayout>
    );
  }

  const toggleService = (service: string) => {
    setServices((current) =>
      current.includes(service) ? current.filter((entry) => entry !== service) : [...current, service],
    );
  };

  const applyBooking = (id: string) => {
    setBookingId(id);
    const booking = state.bookings.find((entry) => entry.id === id);
    if (!booking) return;
    setPlate(booking.plate);
    setDateIn(booking.date);
    setNotes(booking.notes);
    setServices(booking.serviceType ? [booking.serviceType] : []);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!normalisePlate(plate)) {
      setError('Enter a plate number.');
      return;
    }
    if (services.length === 0) {
      setError('Choose at least one service.');
      return;
    }
    if (!vehicle && (!name.trim() || !phone.trim() || !make.trim() || !model.trim())) {
      setError('New cars need a customer name, cell number, make and model.');
      return;
    }
    setSaving(true);
    try {
      const job = await api.createJob({
        plate,
        name,
        phone,
        make,
        model,
        year: year ? Number(year) : undefined,
        services,
        notes,
        mechanic,
        dateIn,
        bookingId: bookingId || undefined,
      });
      await Promise.resolve();
      navigate(`/staff/job/${job.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create the job.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <a
            href="#/staff"
            aria-label="Back to active jobs"
            className="inline-flex h-11 w-11 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container-low"
          >
            <Icon name="arrow_back" className="text-[20px]" />
          </a>
          <div className="flex flex-col">
            <h1 className="font-headline text-headline-lg text-on-surface">Create job</h1>
            <p className="text-body-md text-on-surface-variant">
              Check in a car at reception. Existing cars load by plate.
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6">
        <form onSubmit={submit} className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12" noValidate>
          <div className="flex flex-col gap-4 lg:col-span-7">
            <Card className="flex flex-col gap-3 p-4">
              <h2 className="text-headline-sm text-on-surface">Car and customer</h2>

              <Labeled label="Plate number" htmlFor="job-plate" hint="Spaces are ignored.">
                <input
                  id="job-plate"
                  value={plate}
                  onChange={(event) => setPlate(event.target.value.toUpperCase())}
                  placeholder="Plate number"
                  className={cx(fieldClasses, 'font-mono uppercase')}
                  autoComplete="off"
                  required
                />
              </Labeled>

              {plate.trim() && vehicle && customer ? (
                <div className="flex flex-col gap-1 rounded border border-status-done bg-status-done-container p-3">
                  <span className="flex items-center gap-1 text-label-sm text-on-done-container">
                    <Icon name="check_circle" className="text-[16px]" />
                    Existing customer
                  </span>
                  <span className="text-title-md text-on-done-container">{customer.name}</span>
                  <span className="text-body-md text-on-done-container">
                    {customer.phone} · {vehicle.make} {vehicle.model} ({vehicle.year})
                  </span>
                </div>
              ) : plate.trim() ? (
                <div className="flex flex-col gap-2 rounded border border-status-attention bg-status-attention-container p-3">
                  <span className="flex items-center gap-1 text-label-sm text-on-attention-container">
                    <Icon name="person_add" className="text-[16px]" />
                    New car. Add the customer and car details.
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Labeled label="Customer name" htmlFor="job-name">
                      <input
                        id="job-name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        className={fieldClasses}
                        required
                      />
                    </Labeled>
                    <Labeled label="Cell number" htmlFor="job-phone">
                      <input
                        id="job-phone"
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        className={fieldClasses}
                        required
                      />
                    </Labeled>
                    <Labeled label="Make" htmlFor="job-make">
                      <input
                        id="job-make"
                        value={make}
                        onChange={(event) => setMake(event.target.value)}
                        className={fieldClasses}
                        required
                      />
                    </Labeled>
                    <Labeled label="Model" htmlFor="job-model">
                      <input
                        id="job-model"
                        value={model}
                        onChange={(event) => setModel(event.target.value)}
                        className={fieldClasses}
                        required
                      />
                    </Labeled>
                    <Labeled label="Year" htmlFor="job-year">
                      <input
                        id="job-year"
                        type="number"
                        min="1950"
                        max="2100"
                        value={year}
                        onChange={(event) => setYear(event.target.value)}
                        className={fieldClasses}
                      />
                    </Labeled>
                  </div>
                </div>
              ) : null}

              <Labeled label="Link a confirmed booking" htmlFor="job-booking" hint="Optional. The form fills from the booking.">
                <select
                  id="job-booking"
                  value={bookingId}
                  onChange={(event) => applyBooking(event.target.value)}
                  className={fieldClasses}
                >
                  <option value="">No booking</option>
                  {confirmedBookings.map((booking) => (
                    <option key={booking.id} value={booking.id}>
                      {booking.number} · {booking.plate} · {formatDayKey(booking.date)}
                    </option>
                  ))}
                </select>
              </Labeled>
            </Card>

            <Card className="flex flex-col gap-3 p-4">
              <h2 className="text-headline-sm text-on-surface">Services</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SERVICE_TYPES.map((service) => {
                  const checked = services.includes(service);
                  return (
                    <label
                      key={service}
                      className={cx(
                        'flex min-h-[44px] cursor-pointer items-center gap-2 rounded border px-3 text-body-md',
                        checked
                          ? 'border-primary bg-primary/5 text-on-surface'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleService(service)}
                        className="h-4 w-4 accent-primary"
                      />
                      <span>{service}</span>
                    </label>
                  );
                })}
              </div>

              <Labeled label="Reception notes" htmlFor="job-notes" hint="Internal note. Not shown to the customer.">
                <textarea
                  id="job-notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="What the customer reported"
                  className={cx(fieldClasses, 'py-2')}
                />
              </Labeled>
            </Card>
          </div>

          <div className="flex flex-col gap-4 lg:col-span-5">
            <Card className="flex flex-col gap-3 p-4">
              <h2 className="text-headline-sm text-on-surface">Workshop</h2>
              <Labeled label="Date in" htmlFor="job-date">
                <input
                  id="job-date"
                  type="date"
                  value={dateIn}
                  onChange={(event) => setDateIn(event.target.value)}
                  className={fieldClasses}
                  required
                />
              </Labeled>
              <Labeled label="Mechanic" htmlFor="job-mechanic" hint="Optional. You can assign later.">
                <select
                  id="job-mechanic"
                  value={mechanic}
                  onChange={(event) => setMechanic(event.target.value)}
                  className={fieldClasses}
                >
                  <option value="">Not assigned</option>
                  {mechanics.map((entry) => (
                    <option key={entry.id} value={entry.name}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </Labeled>

              {error && (
                <div role="alert" className="flex items-start gap-2 rounded border border-status-overdue bg-status-overdue-container p-3">
                  <Icon name="error" className="shrink-0 text-[20px] text-on-overdue-container" />
                  <p className="text-body-md text-on-overdue-container">{error}</p>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={saving}>
                <Icon name="add_circle" className="text-[20px]" />
                {saving ? 'Creating job…' : 'Create job'}
              </Button>
            </Card>
          </div>
        </form>
      </main>
    </StaffLayout>
  );
}
