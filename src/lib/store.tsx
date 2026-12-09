/* @refresh reset */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  findJobByPlate,
  type Booking,
  type Customer,
  type Job,
  type Part,
  type Role,
  type Settings,
  type Stage,
  type StaffUser,
  type Vehicle,
} from './data';
import { api, ApiError } from './api';

const SESSION_KEY = 'a1-session-v1';
const LEGACY_KEY = 'a1-car-service-tracker-v1';

export interface State {
  jobs: Job[];
  bookings: Booking[];
  parts: Part[];
  customers: Customer[];
  vehicles: Vehicle[];
  staff: StaffUser[];
  settings: Settings;
  sessionPlate: string | null;
  sessionJobId: string | null;
  role: Role;
  currentUserId: string;
  loading: boolean;
  error: string | null;
}

interface Session {
  plate: string | null;
  jobId: string | null;
  role: Role;
  currentUserId: string;
}

export type Action =
  | { type: 'customer-login'; plate: string; jobId: string }
  | { type: 'customer-logout' }
  | { type: 'set-role'; role: Role }
  | { type: 'set-stage'; jobId: string; stage: Stage }
  | { type: 'send-approval'; jobId: string; partCode: string; quantity: number; labour: number; note: string }
  | { type: 'decide-approval'; jobId: string; approvalId: string; decision: 'approved' | 'declined' }
  | { type: 'add-note'; jobId: string; text: string; visibleToCustomer: boolean }
  | { type: 'add-photo'; jobId: string }
  | { type: 'reload' }
  | { type: 'clear-error' };

const initialSession: Session = {
  plate: null,
  jobId: null,
  role: 'owner',
  currentUserId: 'usr-annelie',
};

function readSession(): Session {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return initialSession;
    const parsed = JSON.parse(raw) as Partial<Session>;
    return {
      plate: parsed.plate ?? null,
      jobId: parsed.jobId ?? null,
      role: parsed.role ?? 'owner',
      currentUserId: parsed.currentUserId ?? 'usr-annelie',
    };
  } catch {
    return initialSession;
  }
}

function saveSession(state: State): void {
  try {
    window.localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        plate: state.sessionPlate,
        jobId: state.sessionJobId,
        role: state.role,
        currentUserId: state.currentUserId,
      }),
    );
  } catch {
    // Session stays in memory when storage is blocked.
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

interface StoreValue {
  state: State;
  dispatch: (action: Action) => void;
  login: (plate: string) => Promise<boolean>;
  logout: () => void;
  reload: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const session = useMemo(readSession, []);
  const [state, setState] = useState<State>(() => ({
    jobs: [],
    bookings: [],
    parts: [],
    customers: [],
    vehicles: [],
    staff: [],
    settings: { defaultDailyCapacity: 10 },
    sessionPlate: session.plate,
    sessionJobId: session.jobId,
    role: session.role,
    currentUserId: session.currentUserId,
    loading: true,
    error: null,
  }));

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_KEY);
    } catch {
      // Ignore blocked storage.
    }
  }, []);

  const reload = useCallback(async () => {
    try {
      const [jobs, bookings, parts, customers, vehicles, staff, settings] = await Promise.all([
        api.listJobs(),
        api.listBookings(),
        api.listParts(),
        api.listCustomers(),
        api.listVehicles(),
        api.listStaff(),
        api.getSettings(),
      ]);
      setState((current) => ({
        ...current,
        jobs,
        bookings,
        parts,
        customers,
        vehicles,
        staff,
        settings,
        loading: false,
        error: null,
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: errorMessage(error),
      }));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const unsubscribers = [
      api.subscribe('jobs', () => void reload()),
      api.subscribe('bookings', () => void reload()),
      api.subscribe('parts', () => void reload()),
      api.subscribe('staff', () => void reload()),
      api.subscribe('settings', () => void reload()),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [reload]);

  useEffect(() => {
    saveSession(state);
  }, [state.sessionPlate, state.sessionJobId, state.role, state.currentUserId]);

  const login = useCallback(async (plate: string) => {
    const current = stateRef.current;
    const job = findJobByPlate(current.jobs, plate);
    if (!job) return false;
    setState((value) => ({
      ...value,
      sessionPlate: job.plate,
      sessionJobId: job.id,
      error: null,
    }));
    return true;
  }, []);

  const logout = useCallback(() => {
    setState((current) => ({ ...current, sessionPlate: null, sessionJobId: null }));
  }, []);

  const currentUser = useCallback((role: Role) => {
    const current = stateRef.current;
    return (
      current.staff.find((user) => user.role === role && user.active) ??
      current.staff.find((user) => user.active)
    );
  }, []);

  const dispatch = useCallback(
    (action: Action) => {
      const run = async () => {
        const current = stateRef.current;
        try {
          switch (action.type) {
            case 'customer-login': {
              setState((value) => ({
                ...value,
                sessionPlate: current.jobs.find((job) => job.id === action.jobId)?.plate ?? value.sessionPlate,
                sessionJobId: action.jobId,
              }));
              return;
            }
            case 'customer-logout': {
              setState((value) => ({ ...value, sessionPlate: null, sessionJobId: null }));
              return;
            }
            case 'set-role': {
              const user = currentUser(action.role);
              setState((value) => ({
                ...value,
                role: action.role,
                currentUserId: user?.id ?? value.currentUserId,
              }));
              return;
            }
            case 'set-stage': {
              const user = current.staff.find((entry) => entry.id === current.currentUserId);
              await api.updateStage(action.jobId, action.stage, user?.name ?? 'Staff');
              await reload();
              return;
            }
            case 'send-approval': {
              const user = current.staff.find((entry) => entry.id === current.currentUserId);
              await api.sendApproval({
                jobId: action.jobId,
                partCode: action.partCode,
                quantity: action.quantity,
                labour: action.labour,
                note: action.note,
                author: user?.name ?? 'Staff',
              });
              await reload();
              return;
            }
            case 'decide-approval': {
              await api.decideApproval(action.jobId, action.approvalId, action.decision);
              await reload();
              return;
            }
            case 'add-note': {
              const user = current.staff.find((entry) => entry.id === current.currentUserId);
              await api.addNote({
                jobId: action.jobId,
                text: action.text,
                author: user?.name ?? 'Staff',
                role: current.role,
                visibleToCustomer: action.visibleToCustomer,
              });
              await reload();
              return;
            }
            case 'add-photo': {
              await api.addPhoto(action.jobId, true);
              await reload();
              return;
            }
            case 'reload': {
              await reload();
              return;
            }
            case 'clear-error': {
              setState((value) => ({ ...value, error: null }));
              return;
            }
            default:
              return;
          }
        } catch (error) {
          setState((value) => ({ ...value, error: errorMessage(error) }));
        }
      };
      void run();
    },
    [currentUser, reload],
  );

  const value = useMemo(
    () => ({ state, dispatch, login, logout, reload }),
    [state, dispatch, login, logout, reload],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside StoreProvider');
  return value;
}
