export type Stage =
  | 'checked-in'
  | 'diagnosis'
  | 'awaiting-approval'
  | 'awaiting-parts'
  | 'in-repair'
  | 'quality-check'
  | 'ready'
  | 'collected';

export type Tone = 'neutral' | 'progress' | 'attention' | 'done' | 'overdue';

export type Role = 'owner' | 'admin' | 'reception' | 'mechanic';

export const ROLES: Role[] = ['owner', 'admin', 'reception', 'mechanic'];

export const roleLabel: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Admin',
  reception: 'Reception',
  mechanic: 'Mechanic',
};

export const STAGES: Stage[] = [
  'checked-in',
  'diagnosis',
  'awaiting-approval',
  'awaiting-parts',
  'in-repair',
  'quality-check',
  'ready',
  'collected',
];

export const stageMeta: Record<
  Stage,
  { label: string; groupLabel: string; customerLabel: string; icon: string; tone: Tone }
> = {
  'checked-in': {
    label: 'Checked in',
    groupLabel: 'Checked in',
    customerLabel: 'Checked in',
    icon: 'check',
    tone: 'neutral',
  },
  diagnosis: {
    label: 'Diagnosis',
    groupLabel: 'Diagnosis',
    customerLabel: 'Diagnosis',
    icon: 'troubleshoot',
    tone: 'progress',
  },
  'awaiting-approval': {
    label: 'Needs approval',
    groupLabel: 'Awaiting your approval',
    customerLabel: 'Awaiting your approval',
    icon: 'warning',
    tone: 'attention',
  },
  'awaiting-parts': {
    label: 'Awaiting parts',
    groupLabel: 'Awaiting parts',
    customerLabel: 'Awaiting parts',
    icon: 'inventory_2',
    tone: 'attention',
  },
  'in-repair': {
    label: 'In repair',
    groupLabel: 'In repair',
    customerLabel: 'In repair',
    icon: 'build',
    tone: 'progress',
  },
  'quality-check': {
    label: 'Quality check',
    groupLabel: 'Quality check',
    customerLabel: 'Quality check',
    icon: 'fact_check',
    tone: 'progress',
  },
  ready: {
    label: 'Ready for collection',
    groupLabel: 'Ready for collection',
    customerLabel: 'Ready for collection',
    icon: 'check_circle',
    tone: 'done',
  },
  collected: {
    label: 'Collected',
    groupLabel: 'Collected',
    customerLabel: 'Collected',
    icon: 'done_all',
    tone: 'done',
  },
};

export interface ApprovalRequest {
  id: string;
  partCode: string;
  description: string;
  quantity: number;
  /** Integer cents. */
  unitPrice: number;
  /** Integer cents. */
  labour: number;
  note: string;
  status: 'pending' | 'approved' | 'declined';
  sentAt: string;
  respondedAt?: string;
}

export interface JobPhoto {
  id: string;
  at: string;
  visibleToCustomer: boolean;
}

export interface JobNote {
  id: string;
  author: string;
  role: Role;
  text: string;
  at: string;
  visibleToCustomer: boolean;
}

export interface Job {
  id: string;
  number: string;
  plate: string;
  customer: string;
  phone: string;
  vehicle: string;
  year: number;
  customerId?: string;
  vehicleId?: string;
  service: string;
  services: string[];
  mechanic: string;
  stage: Stage;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  collectedAt?: string;
  history: Partial<Record<Stage, string>>;
  approvals: ApprovalRequest[];
  photos: JobPhoto[];
  notes: JobNote[];
  /** Integer cents. */
  total: number;
}

export interface Part {
  code: string;
  description: string;
  /** Integer cents. */
  price: number;
  category: string;
  active: boolean;
  photoUrl?: string;
  updatedAt: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled';

export interface Booking {
  id: string;
  number: string;
  plate: string;
  customer: string;
  phone: string;
  vehicle: string;
  serviceType: string;
  /** YYYY-MM-DD, date only. */
  date: string;
  notes: string;
  status: BookingStatus;
  staffNote?: string;
  suggestedDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  make: string;
  model: string;
  year: number;
  customerId: string;
  vin?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface Settings {
  defaultDailyCapacity: number;
}

export interface CapacityOverride {
  date: string;
  capacity: number;
}

export interface CapacityDay {
  date: string;
  booked: number;
  capacity: number;
  override: boolean;
}

export type Capability =
  | 'create-job'
  | 'parts-manage'
  | 'bookings-edit'
  | 'customers-edit'
  | 'users-manage';

const capabilityRoles: Record<Capability, Role[]> = {
  'create-job': ['admin', 'owner', 'reception'],
  'parts-manage': ['admin', 'owner', 'reception'],
  'bookings-edit': ['admin', 'owner', 'reception'],
  'customers-edit': ['admin', 'owner', 'reception'],
  'users-manage': ['admin', 'owner'],
};

export function can(role: Role, capability: Capability): boolean {
  return capabilityRoles[capability].includes(role);
}

/** Mechanics never see prices or totals. */
export function canSeePrices(role: Role): boolean {
  return role !== 'mechanic';
}

export const SERVICE_TYPES = [
  'Minor service',
  'Major service',
  'Brake repair',
  'Clutch repair',
  'Suspension repair',
  'Aircon service',
  'Diagnostic check',
  'Battery replacement',
  'Tyre fitment',
  'Other',
];

export function normalisePlate(plate: string): string {
  return plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
}

export function jobsForPlate(jobs: Job[], plate: string): Job[] {
  const query = normalisePlate(plate);
  return jobs
    .filter((job) => normalisePlate(job.plate) === query)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function findJobByPlate(jobs: Job[], plate: string): Job | undefined {
  const matches = jobsForPlate(jobs, plate);
  return matches.find((job) => job.stage !== 'collected') ?? matches[0];
}

export function pendingApproval(job: Job): ApprovalRequest | undefined {
  return job.approvals.find((approval) => approval.status === 'pending');
}

export function latestApproval(job: Job): ApprovalRequest | undefined {
  return [...job.approvals].sort(
    (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime(),
  )[0];
}

export function approvalTotal(approval: ApprovalRequest): number {
  return approval.quantity * approval.unitPrice + approval.labour;
}

export function isApprovalOverdue(approval: ApprovalRequest): boolean {
  return (
    approval.status === 'pending' &&
    Date.now() - new Date(approval.sentAt).getTime() > 24 * 36e5
  );
}

export function jobNeedsAttention(job: Job): boolean {
  const approval = pendingApproval(job);
  return Boolean(approval && isApprovalOverdue(approval));
}

export function pendingApprovalsTotal(jobs: Job[]): number {
  return jobs.reduce((sum, job) => {
    const approval = pendingApproval(job);
    return approval ? sum + approvalTotal(approval) : sum;
  }, 0);
}

export function waitingOver24hCount(jobs: Job[]): number {
  return jobs.filter(jobNeedsAttention).length;
}

export function isHistoryJob(job: Job): boolean {
  return Boolean(job.completedAt || job.collectedAt) || job.stage === 'collected';
}

export function historyStatus(job: Job): { label: 'Completed' | 'Collected'; tone: Tone } {
  return job.collectedAt || job.stage === 'collected'
    ? { label: 'Collected', tone: 'done' }
    : { label: 'Completed', tone: 'done' };
}

export function jobTotal(job: Job): number {
  if (job.total > 0) return job.total;
  return job.approvals
    .filter((approval) => approval.status === 'approved')
    .reduce((sum, approval) => sum + approvalTotal(approval), 0);
}

export interface JobActivity {
  id: string;
  at: string;
  icon: string;
  text: string;
}

/** Activity log built from the job record. Newest first. */
export function activityFor(job: Job): JobActivity[] {
  const entries: JobActivity[] = [];

  (Object.entries(job.history) as Array<[Stage, string]>).forEach(([stage, at]) => {
    if (!at) return;
    entries.push({
      id: `stage-${stage}`,
      at,
      icon: stageMeta[stage].icon,
      text: `Stage set to ${stageMeta[stage].customerLabel}`,
    });
  });

  job.approvals.forEach((approval) => {
    entries.push({
      id: `approval-sent-${approval.id}`,
      at: approval.sentAt,
      icon: 'assignment',
      text: `${approval.description} sent for approval`,
    });
    if (approval.respondedAt) {
      entries.push({
        id: `approval-decided-${approval.id}`,
        at: approval.respondedAt,
        icon: approval.status === 'approved' ? 'check_circle' : 'cancel',
        text: `${approval.description} ${approval.status} by customer`,
      });
    }
  });

  job.notes.forEach((note) => {
    entries.push({
      id: `note-${note.id}`,
      at: note.at,
      icon: 'sticky_note_2',
      text: `Note added by ${note.author}`,
    });
  });

  job.photos.forEach((photo) => {
    entries.push({ id: `photo-${photo.id}`, at: photo.at, icon: 'add_a_photo', text: 'Photo added' });
  });

  return entries.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}
