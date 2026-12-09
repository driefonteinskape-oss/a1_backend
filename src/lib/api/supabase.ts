import { ApiError, type Api } from './contract';

/**
 * Placeholder adapter. The front end only uses this when both
 * VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.
 *
 * No Supabase project is linked yet, so every call fails with a clear message
 * instead of pretending to save data.
 */
export function createSupabaseApi(): Api {
  const fail = async () => {
    throw new ApiError(
      'Supabase is not linked yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then connect the schema.',
      'not-linked',
    );
  };

  return {
    listJobs: fail,
    createJob: fail,
    updateStage: fail,
    sendApproval: fail,
    decideApproval: fail,
    addNote: fail,
    addPhoto: fail,
    listBookings: fail,
    createBooking: fail,
    decideBooking: fail,
    capacityRange: fail,
    setCapacity: fail,
    resetCapacity: fail,
    setDefaultCapacity: fail,
    listParts: fail,
    savePart: fail,
    deactivatePart: fail,
    importParts: fail,
    listCustomers: fail,
    listVehicles: fail,
    updateCustomer: fail,
    updateVehicle: fail,
    listStaff: fail,
    inviteStaff: fail,
    updateStaffRole: fail,
    setStaffActive: fail,
    getSettings: fail,
    subscribe: () => () => {},
  };
}
