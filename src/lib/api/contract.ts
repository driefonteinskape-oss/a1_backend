import type {
  Booking,
  BookingStatus,
  CapacityDay,
  Customer,
  Job,
  Part,
  Role,
  Settings,
  Stage,
  StaffUser,
  Vehicle,
} from '../data';

export class ApiError extends Error {
  code: string;

  constructor(message: string, code = 'error') {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export type RealtimeChannel = 'jobs' | 'bookings' | 'parts' | 'staff' | 'settings';

export interface CreateJobInput {
  plate: string;
  name?: string;
  phone?: string;
  make?: string;
  model?: string;
  year?: number;
  services: string[];
  notes: string;
  mechanic?: string;
  dateIn: string;
  bookingId?: string;
}

export interface SendApprovalInput {
  jobId: string;
  partCode: string;
  quantity: number;
  /** Integer cents. */
  labour: number;
  note: string;
  author: string;
}

export interface AddNoteInput {
  jobId: string;
  text: string;
  author: string;
  role: Role;
  visibleToCustomer: boolean;
}

export interface CreateBookingInput {
  plate: string;
  date: string;
  serviceType: string;
  notes: string;
}

export type BookingDecision = 'confirm' | 'suggest' | 'decline' | 'cancel' | 'accept';

export interface BookingDecisionInput {
  date?: string;
  note?: string;
  override?: boolean;
}

export interface PartInput {
  code: string;
  description: string;
  price: number;
  category: string;
  active: boolean;
  photoUrl?: string;
}

export type PartImportRow = Pick<PartInput, 'code' | 'description' | 'price' | 'category'>;

export interface StaffInput {
  name: string;
  email: string;
  role: Role;
}

export interface Api {
  listJobs(): Promise<Job[]>;
  createJob(input: CreateJobInput): Promise<Job>;
  updateStage(jobId: string, stage: Stage, author: string): Promise<void>;
  sendApproval(input: SendApprovalInput): Promise<void>;
  decideApproval(
    jobId: string,
    approvalId: string,
    decision: 'approved' | 'declined',
  ): Promise<void>;
  addNote(input: AddNoteInput): Promise<void>;
  addPhoto(jobId: string, visibleToCustomer: boolean): Promise<void>;

  listBookings(): Promise<Booking[]>;
  createBooking(input: CreateBookingInput): Promise<Booking>;
  decideBooking(id: string, action: BookingDecision, input: BookingDecisionInput): Promise<void>;
  capacityRange(from: string, to: string): Promise<CapacityDay[]>;
  setCapacity(date: string, capacity: number, asRole: Role): Promise<void>;
  resetCapacity(date: string, asRole: Role): Promise<void>;
  setDefaultCapacity(capacity: number, asRole: Role): Promise<void>;

  listParts(): Promise<Part[]>;
  savePart(input: PartInput, asRole: Role): Promise<void>;
  deactivatePart(code: string, asRole: Role): Promise<void>;
  importParts(rows: PartImportRow[], asRole: Role): Promise<{ imported: number }>;

  listCustomers(): Promise<Customer[]>;
  listVehicles(): Promise<Vehicle[]>;
  updateCustomer(id: string, patch: Partial<Customer>, asRole: Role): Promise<void>;
  updateVehicle(id: string, patch: Partial<Vehicle>, asRole: Role): Promise<void>;

  listStaff(): Promise<StaffUser[]>;
  inviteStaff(input: StaffInput, asRole: Role): Promise<void>;
  updateStaffRole(id: string, role: Role, asRole: Role): Promise<void>;
  setStaffActive(id: string, active: boolean, asRole: Role): Promise<void>;

  getSettings(): Promise<Settings>;

  subscribe(channel: RealtimeChannel, listener: () => void): () => void;
}

export interface BookingStatusMeta {
  label: string;
  tone: 'neutral' | 'progress' | 'attention' | 'done' | 'overdue';
  icon: string;
}

export const bookingStatusMeta: Record<BookingStatus, BookingStatusMeta> = {
  pending: { label: 'Pending', tone: 'attention', icon: 'schedule' },
  confirmed: { label: 'Confirmed', tone: 'done', icon: 'check_circle' },
  declined: { label: 'Declined', tone: 'overdue', icon: 'cancel' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: 'block' },
};

export function bookingStateLabel(booking: Booking): string {
  if (booking.status === 'pending' && booking.suggestedDate) {
    return 'A1 suggests another date';
  }
  if (booking.status === 'pending') return 'Request received, A1 will confirm';
  if (booking.status === 'confirmed') return 'Confirmed';
  return bookingStatusMeta[booking.status].label;
}

export function capacityState(day: CapacityDay): {
  key: 'available' | 'nearly' | 'full' | 'over';
  label: string;
  icon: string;
} {
  const remaining = day.capacity - day.booked;
  if (remaining < 0) return { key: 'over', label: 'Over capacity', icon: 'error' };
  if (remaining === 0) return { key: 'full', label: 'Fully booked', icon: 'event_busy' };
  if (remaining === 1) return { key: 'nearly', label: 'Nearly full', icon: 'warning' };
  return { key: 'available', label: 'Available', icon: 'event_available' };
}

export function capacityTone(day: CapacityDay): 'neutral' | 'progress' | 'attention' | 'overdue' | 'done' {
  const remaining = day.capacity - day.booked;
  if (remaining < 0) return 'overdue';
  if (remaining === 0) return 'overdue';
  if (remaining === 1) return 'attention';
  return 'progress';
}
