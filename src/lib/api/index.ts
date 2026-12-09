import type { Api } from './contract';
import { mockApi } from './mock';
import { createSupabaseApi } from './supabase';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True when the app is using the local mock adapter. */
export const usingMockData = !url || !anonKey;

/**
 * Single data entry point. Screens never import mock data.
 * Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to switch adapters.
 */
export const api: Api = usingMockData ? mockApi : createSupabaseApi();

export { ApiError } from './contract';
export type { Api } from './contract';
