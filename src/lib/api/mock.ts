import {
  approvalTotal,
  can,
  normalisePlate,
  type Booking,
  type CapacityDay,
  type CapacityOverride,
  type Customer,
  type Job,
  type Part,
  type Role,
  type Settings,
  type StaffUser,
  type Vehicle,
} from '../data';
import { addDays, todayKey } from '../format';
import {
  ApiError,
  type Api,
  type BookingDecision,
  type BookingDecisionInput,
  type CreateBookingInput,
  type CreateJobInput,
  type PartImportRow,
  type PartInput,
  type RealtimeChannel,
  type StaffInput,
} from './contract';
import { seedData, type SeedData } from './seed';

const STORAGE_KEY = 'a1-car-service-tracker-v2';

interface MockDb extends SeedData {
  seq: number;
}

let db: MockDb | null = null;
const listeners = new Map<RealtimeChannel, Set<() => void>>();

function load(): MockDb {
  if (db) return db;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb;
      if (Array.isArray(parsed.jobs) && Array.isArray(parsed.bookings) && parsed.settings) {
        db = parsed;
        return db;
      }
    }
  } catch {
    // Fall back to a fresh seed.
  }
  db = { ...seedData(), seq: 500 };
  persist();
  return db;
}

function persist(): void {
  if (!db) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage can be full. The session still works in memory.
  }
  window.dispatchEvent(new Event('a1-mock-change'));
}

function emit(channel: RealtimeChannel): void {
  listeners.get(channel)?.forEach((listener) => listener());
}

function subscribe(channel: RealtimeChannel, listener: () => void): () => void {
  const set = listeners.get(channel) ?? new Set();
  set.add(listener);
  listeners.set(channel, set);
  return () => {
    set.delete(listener);
  };
}

function wait(ms = 50): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function nextNumber(prefix: string): string {
  const data = load();
  data.seq += 1;
  return `${prefix}-${todayKey().slice(2, 4)}${todayKey().slice(5, 7)}-${data.seq}`;
}

function id(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function requireCapability(role: Role, capability: Parameters<typeof can>[1]): void {
  if (!can(role, capability)) {
    throw new ApiError('Your role cannot do this. Ask an owner or admin.', 'forbidden');
  }
}

function findJob(jobId: string): Job {
  const job = load().jobs.find((entry) => entry.id === jobId);
  if (!job) throw new ApiError('That job no longer exists.', 'not-found');
  return job;
}

function vehicleForPlate(plate: string): Vehicle | undefined {
  const query = normalisePlate(plate);
  return load().vehicles.find((vehicle) => normalisePlate(vehicle.plate) === query);
}

function customerForVehicle(vehicle?: Vehicle): Customer | undefined {
  if (!vehicle) return undefined;
  return load().customers.find((customer) => customer.id === vehicle.customerId);
}

function capacityFor(date: string): { booked: number; capacity: number; override: boolean } {
  const data = load();
  const booked = data.bookings.filter(
    (booking) => booking.date === date && booking.status === 'confirmed',
  ).length;
  const override = data.overrides.find((entry) => entry.date === date);
  return {
    booked,
    capacity: override ? override.capacity : data.settings.defaultDailyCapacity,
    override: Boolean(override),
  };
}

function assertBookable(date: string, override = false): void {
  if (!date || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) {
    throw new ApiError('Pick a valid date.', 'invalid-date');
  }
  if (date < todayKey()) {
    throw new ApiError('That date has passed. Pick a date from today onwards.', 'past-date');
  }
  const { booked, capacity } = capacityFor(date);
  if (!override && booked >= capacity) {
    throw new ApiError(
      `That date is now full (${booked} of ${capacity} cars booked). Please pick another date.`,
      'full-date',
    );
  }
}

function sortJobs(jobs: Job[]): Job[] {
  return [...jobs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function recalcTotal(job: Job): void {
  job.total = job.approvals
    .filter((approval) => approval.status === 'approved')
    .reduce((sum, approval) => sum + approvalTotal(approval), 0);
}

function touchBooking(booking: Booking): void {
  booking.updatedAt = nowIso();
}

export const mockApi: Api = {
  async listJobs() {
    const data = load();
    return copy(sortJobs(data.jobs));
  },

  async createJob(input: CreateJobInput) {
    await wait();
    const data = load();
    const plate = input.plate.trim().toUpperCase();
    if (!normalisePlate(plate)) throw new ApiError('Enter a plate number.', 'invalid-plate');

    let vehicle = vehicleForPlate(plate);
    let customer = customerForVehicle(vehicle);

    if (!vehicle) {
      if (!input.name?.trim() || !input.phone?.trim() || !input.make?.trim() || !input.model?.trim()) {
        throw new ApiError('New cars need a customer name, cell number, make and model.', 'missing-details');
      }
      customer = {
        id: id('cus'),
        name: input.name.trim(),
        phone: input.phone.trim(),
      };
      data.customers.push(customer);
      vehicle = {
        id: id('veh'),
        plate,
        make: input.make.trim(),
        model: input.model.trim(),
        year: input.year ?? new Date().getFullYear(),
        customerId: customer.id,
      };
      data.vehicles.push(vehicle);
    }

    if (!customer) throw new ApiError('We could not load the customer for that plate.', 'not-found');

    const services = input.services.length > 0 ? input.services : ['Service'];
    const at = input.dateIn ? new Date(`${input.dateIn}T08:00:00+02:00`).toISOString() : nowIso();
    const job: Job = {
      id: id('job'),
      number: nextNumber('A1'),
      plate: vehicle.plate,
      customer: customer.name,
      phone: customer.phone,
      vehicle: `${vehicle.make} ${vehicle.model}`,
      year: vehicle.year,
      customerId: customer.id,
      vehicleId: vehicle.id,
      service: services.join(', '),
      services,
      mechanic: input.mechanic ?? '',
      stage: 'checked-in',
      createdAt: at,
      updatedAt: nowIso(),
      history: { 'checked-in': at },
      approvals: [],
      photos: [],
      notes: input.notes.trim()
        ? [
            {
              id: id('note'),
              author: 'Reception',
              role: 'reception',
              text: input.notes.trim(),
              at: nowIso(),
              visibleToCustomer: false,
            },
          ]
        : [],
      total: 0,
    };
    data.jobs.push(job);

    if (input.bookingId) {
      const booking = data.bookings.find((entry) => entry.id === input.bookingId);
      if (booking) {
        booking.status = 'confirmed';
        touchBooking(booking);
        emit('bookings');
      }
    }

    persist();
    emit('jobs');
    return copy(job);
  },

  async updateStage(jobId, stage) {
    await wait(40);
    const job = findJob(jobId);
    const at = nowIso();
    job.stage = stage;
    job.updatedAt = at;
    job.history[stage] = at;
    if (stage === 'ready' && !job.completedAt) job.completedAt = at;
    if (stage === 'collected') {
      job.collectedAt = at;
      job.completedAt = job.completedAt ?? at;
    }
    persist();
    emit('jobs');
  },

  async sendApproval(input) {
    await wait();
    const data = load();
    const job = findJob(input.jobId);
    const part = data.parts.find((entry) => entry.code === input.partCode);
    if (!part) throw new ApiError('That part is not in the database.', 'not-found');

    const at = nowIso();
    job.approvals.push({
      id: id('appr'),
      partCode: part.code,
      description: part.description,
      quantity: Math.max(1, Math.round(input.quantity)),
      unitPrice: part.price,
      labour: Math.max(0, Math.round(input.labour)),
      note:
        input.note.trim() ||
        `The ${part.description.toLowerCase()} is worn and needs replacement. We recommend fitting it before the vehicle is released.`,
      status: 'pending',
      sentAt: at,
    });
    if (job.stage !== 'collected') {
      job.stage = 'awaiting-approval';
      job.history['awaiting-approval'] = at;
    }
    job.updatedAt = at;
    persist();
    emit('jobs');
  },

  async decideApproval(jobId, approvalId, decision) {
    await wait();
    const job = findJob(jobId);
    const approval = job.approvals.find((entry) => entry.id === approvalId);
    if (!approval) throw new ApiError('That approval request no longer exists.', 'not-found');
    if (approval.status !== 'pending') {
      throw new ApiError('This request was already answered.', 'already-decided');
    }
    const at = nowIso();
    approval.status = decision;
    approval.respondedAt = at;
    if (job.stage === 'awaiting-approval') {
      job.stage = decision === 'approved' ? 'awaiting-parts' : 'in-repair';
      job.history[job.stage] = at;
    }
    job.updatedAt = at;
    recalcTotal(job);
    persist();
    emit('jobs');
  },

  async addNote(input) {
    await wait(40);
    const text = input.text.trim();
    if (!text) throw new ApiError('Write a note first.', 'empty');
    const job = findJob(input.jobId);
    job.notes.unshift({
      id: id('note'),
      author: input.author,
      role: input.role,
      text,
      at: nowIso(),
      visibleToCustomer: input.visibleToCustomer,
    });
    job.updatedAt = nowIso();
    persist();
    emit('jobs');
  },

  async addPhoto(jobId, visibleToCustomer) {
    await wait(40);
    const job = findJob(jobId);
    job.photos.push({ id: id('ph'), at: nowIso(), visibleToCustomer });
    job.updatedAt = nowIso();
    persist();
    emit('jobs');
  },

  async listBookings() {
    const data = load();
    return copy(
      [...data.bookings].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    );
  },

  async createBooking(input: CreateBookingInput) {
    await wait();
    assertBookable(input.date);
    const data = load();
    const vehicle = vehicleForPlate(input.plate);
    const customer = customerForVehicle(vehicle);
    const latestJob = data.jobs.find(
      (job) => normalisePlate(job.plate) === normalisePlate(input.plate),
    );
    if (!input.serviceType.trim()) {
      throw new ApiError('Choose a service type.', 'missing-service');
    }
    const booking: Booking = {
      id: id('bk'),
      number: nextNumber('B'),
      plate: vehicle?.plate ?? input.plate.trim().toUpperCase(),
      customer: customer?.name ?? latestJob?.customer ?? 'Customer',
      phone: customer?.phone ?? latestJob?.phone ?? '',
      vehicle: vehicle ? `${vehicle.make} ${vehicle.model}` : latestJob?.vehicle ?? '',
      serviceType: input.serviceType.trim(),
      date: input.date,
      notes: input.notes.trim(),
      status: 'pending',
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    data.bookings.push(booking);
    persist();
    emit('bookings');
    return copy(booking);
  },

  async decideBooking(bookingId: string, action: BookingDecision, input: BookingDecisionInput) {
    await wait();
    const data = load();
    const booking = data.bookings.find((entry) => entry.id === bookingId);
    if (!booking) throw new ApiError('That booking no longer exists.', 'not-found');
    const at = nowIso();

    if (action === 'confirm') {
      assertBookable(booking.date, input.override);
      booking.status = 'confirmed';
      booking.suggestedDate = undefined;
    } else if (action === 'suggest') {
      if (!input.date) throw new ApiError('Pick the date you want to suggest.', 'invalid-date');
      if (input.date < todayKey()) throw new ApiError('Pick a date from today onwards.', 'past-date');
      booking.suggestedDate = input.date;
      booking.staffNote = input.note?.trim() || undefined;
      booking.status = 'pending';
    } else if (action === 'decline') {
      booking.status = 'declined';
      booking.staffNote = input.note?.trim() || undefined;
      booking.suggestedDate = undefined;
    } else if (action === 'cancel') {
      if (booking.status !== 'pending' && booking.status !== 'confirmed') {
        throw new ApiError('Only pending or confirmed bookings can be cancelled.', 'invalid-state');
      }
      booking.status = 'cancelled';
    } else if (action === 'accept') {
      if (!booking.suggestedDate) throw new ApiError('There is no new date to accept.', 'invalid-state');
      assertBookable(booking.suggestedDate);
      booking.date = booking.suggestedDate;
      booking.suggestedDate = undefined;
      booking.status = 'confirmed';
    }

    booking.updatedAt = at;
    persist();
    emit('bookings');
  },

  async capacityRange(from, to) {
    const data = load();
    const days: CapacityDay[] = [];
    if (to < from) return days;
    let cursor = from;
    let guard = 0;
    while (cursor <= to && guard < 400) {
      const capacity = capacityFor(cursor);
      days.push({ date: cursor, ...capacity });
      cursor = addDays(cursor, 1);
      guard += 1;
    }
    void data;
    return days;
  },

  async setCapacity(date, capacity, asRole) {
    await wait();
    requireCapability(asRole, 'bookings-edit');
    const value = Math.max(0, Math.round(capacity));
    const data = load();
    const existing = data.overrides.find((entry) => entry.date === date);
    if (existing) existing.capacity = value;
    else data.overrides.push({ date, capacity: value });
    persist();
    emit('bookings');
  },

  async resetCapacity(date, asRole) {
    await wait();
    requireCapability(asRole, 'bookings-edit');
    const data = load();
    data.overrides = data.overrides.filter((entry: CapacityOverride) => entry.date !== date);
    persist();
    emit('bookings');
  },

  async setDefaultCapacity(capacity, asRole) {
    await wait();
    if (asRole !== 'owner' && asRole !== 'admin') {
      throw new ApiError('Only an owner or admin can change the default capacity.', 'forbidden');
    }
    const data = load();
    data.settings = { ...data.settings, defaultDailyCapacity: Math.max(1, Math.round(capacity)) } satisfies Settings;
    persist();
    emit('settings');
    emit('bookings');
  },

  async listParts() {
    const data = load();
    return copy([...data.parts].sort((a, b) => a.code.localeCompare(b.code)));
  },

  async savePart(input: PartInput, asRole) {
    await wait();
    requireCapability(asRole, 'parts-manage');
    const data = load();
    const code = input.code.trim().toUpperCase();
    if (!code || !input.description.trim()) {
      throw new ApiError('A part needs a code and a description.', 'missing-fields');
    }
    if (!Number.isFinite(input.price) || input.price < 0) {
      throw new ApiError('Enter a valid price.', 'invalid-price');
    }
    const existing = data.parts.find((part) => part.code.toUpperCase() === code);
    if (existing) {
      existing.description = input.description.trim();
      existing.price = Math.round(input.price);
      existing.category = input.category.trim() || 'Other';
      existing.active = input.active;
      existing.photoUrl = input.photoUrl ?? existing.photoUrl;
      existing.updatedAt = nowIso();
    } else {
      data.parts.push({
        code,
        description: input.description.trim(),
        price: Math.round(input.price),
        category: input.category.trim() || 'Other',
        active: input.active,
        photoUrl: input.photoUrl,
        updatedAt: nowIso(),
      });
    }
    persist();
    emit('parts');
  },

  async deactivatePart(code, asRole) {
    await wait();
    requireCapability(asRole, 'parts-manage');
    const data = load();
    const part = data.parts.find((entry) => entry.code === code);
    if (!part) throw new ApiError('That part no longer exists.', 'not-found');
    part.active = false;
    part.updatedAt = nowIso();
    persist();
    emit('parts');
  },

  async importParts(rows: PartImportRow[], asRole) {
    await wait(80);
    requireCapability(asRole, 'parts-manage');
    const data = load();
    let imported = 0;
    rows.forEach((row) => {
      const code = row.code.trim().toUpperCase();
      if (!code || !row.description.trim()) return;
      const existing = data.parts.find((part) => part.code.toUpperCase() === code);
      if (existing) {
        existing.description = row.description.trim();
        existing.price = Math.round(row.price);
        existing.category = row.category.trim() || 'Other';
        existing.updatedAt = nowIso();
      } else {
        data.parts.push({
          code,
          description: row.description.trim(),
          price: Math.round(row.price),
          category: row.category.trim() || 'Other',
          active: true,
          updatedAt: nowIso(),
        });
      }
      imported += 1;
    });
    persist();
    emit('parts');
    return { imported };
  },

  async listCustomers() {
    const data = load();
    return copy(data.customers);
  },

  async listVehicles() {
    const data = load();
    return copy(data.vehicles);
  },

  async updateCustomer(customerId, patch, asRole) {
    await wait();
    requireCapability(asRole, 'customers-edit');
    const data = load();
    const customer = data.customers.find((entry) => entry.id === customerId);
    if (!customer) throw new ApiError('That customer no longer exists.', 'not-found');
    if (patch.name !== undefined && !patch.name.trim()) {
      throw new ApiError('Customer name cannot be empty.', 'invalid');
    }
    Object.assign(customer, {
      name: patch.name?.trim() ?? customer.name,
      phone: patch.phone?.trim() ?? customer.phone,
      email: patch.email?.trim() || undefined,
    });
    data.jobs.forEach((job) => {
      if (job.customerId === customer.id) {
        job.customer = customer.name;
        job.phone = customer.phone;
      }
    });
    persist();
    emit('jobs');
  },

  async updateVehicle(vehicleId, patch, asRole) {
    await wait();
    requireCapability(asRole, 'customers-edit');
    const data = load();
    const vehicle = data.vehicles.find((entry) => entry.id === vehicleId);
    if (!vehicle) throw new ApiError('That car no longer exists.', 'not-found');
    const plate = patch.plate?.trim().toUpperCase() ?? vehicle.plate;
    if (!normalisePlate(plate)) throw new ApiError('Enter a plate number.', 'invalid-plate');
    const clash = data.vehicles.find(
      (entry) => entry.id !== vehicle.id && normalisePlate(entry.plate) === normalisePlate(plate),
    );
    if (clash) throw new ApiError('Another car already uses that plate.', 'duplicate');
    const oldPlate = vehicle.plate;
    vehicle.plate = plate;
    vehicle.make = patch.make?.trim() || vehicle.make;
    vehicle.model = patch.model?.trim() || vehicle.model;
    vehicle.year = patch.year ?? vehicle.year;
    data.jobs.forEach((job) => {
      if (job.vehicleId === vehicle.id) {
        job.plate = vehicle.plate;
        job.vehicle = `${vehicle.make} ${vehicle.model}`;
        job.year = vehicle.year;
      }
    });
    data.bookings.forEach((booking) => {
      if (normalisePlate(booking.plate) === normalisePlate(oldPlate)) booking.plate = vehicle.plate;
    });
    persist();
    emit('jobs');
    emit('bookings');
  },

  async listStaff() {
    const data = load();
    return copy(data.staff);
  },

  async inviteStaff(input: StaffInput, asRole) {
    await wait();
    if (asRole !== 'owner' && asRole !== 'admin') {
      throw new ApiError('Only an owner or admin can invite staff.', 'forbidden');
    }
    const data = load();
    const email = input.email.trim().toLowerCase();
    if (!input.name.trim() || !email.includes('@')) {
      throw new ApiError('Enter a name and a valid email address.', 'invalid');
    }
    if (data.staff.some((user) => user.email.toLowerCase() === email)) {
      throw new ApiError('That email is already on the team.', 'duplicate');
    }
    data.staff.push({
      id: id('usr'),
      name: input.name.trim(),
      email,
      role: input.role,
      active: true,
    });
    persist();
    emit('staff');
  },

  async updateStaffRole(userId, role, asRole) {
    await wait();
    if (asRole !== 'owner' && asRole !== 'admin') {
      throw new ApiError('Only an owner or admin can change roles.', 'forbidden');
    }
    const data = load();
    const user = data.staff.find((entry) => entry.id === userId);
    if (!user) throw new ApiError('That user no longer exists.', 'not-found');
    const admins = data.staff.filter(
      (entry) => entry.active && (entry.role === 'owner' || entry.role === 'admin'),
    );
    const isLastAdmin =
      admins.length === 1 && admins[0].id === user.id && role !== 'owner' && role !== 'admin';
    if (isLastAdmin) {
      throw new ApiError('You cannot remove the last owner or admin.', 'last-admin');
    }
    user.role = role;
    persist();
    emit('staff');
  },

  async setStaffActive(userId, active, asRole) {
    await wait();
    if (asRole !== 'owner' && asRole !== 'admin') {
      throw new ApiError('Only an owner or admin can change access.', 'forbidden');
    }
    const data = load();
    const user = data.staff.find((entry) => entry.id === userId);
    if (!user) throw new ApiError('That user no longer exists.', 'not-found');
    const admins = data.staff.filter(
      (entry) => entry.active && (entry.role === 'owner' || entry.role === 'admin'),
    );
    if (!active && admins.length === 1 && admins[0].id === user.id) {
      throw new ApiError('You cannot remove the last owner or admin.', 'last-admin');
    }
    user.active = active;
    persist();
    emit('staff');
  },

  async getSettings() {
    const data = load();
    return copy(data.settings);
  },

  subscribe,
};

/** Test and development helper. Never called by UI components. */
export function resetMockData(): void {
  db = null;
  window.localStorage.removeItem(STORAGE_KEY);
}
