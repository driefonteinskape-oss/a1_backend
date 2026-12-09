# A1 Car Service Tracker

Customer repair tracker and workshop portal for A1 Car Service, Pretoria North.

React 18 + Vite + TypeScript, Tailwind with the A1 design tokens. All data goes through one typed data layer. No Supabase project is linked yet, so the app runs on a local mock adapter.

## Run it

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # tsc --noEmit + vite build
npm test           # Vitest, 28 tests
npm run test:e2e   # Playwright (browsers not installed yet)
```

## Data layer and environment

| File | Purpose |
| --- | --- |
| `src/lib/api/contract.ts` | `Api` interface, input types, `ApiError`, booking and capacity states |
| `src/lib/api/mock.ts` | Local adapter. Persists to `localStorage` key `a1-car-service-tracker-v2` |
| `src/lib/api/seed.ts` | Development seed data. Only imported by the mock adapter |
| `src/lib/api/supabase.ts` | Adapter placeholder. Fails with a clear message until Supabase is linked |
| `src/lib/api/index.ts` | Picks the adapter from the environment |
| `src/lib/store.tsx` | Loads data, actions, session, realtime subscriptions |

Environment variables (`.env.example`):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

When both are set, the app selects the Supabase adapter. When either is missing, it uses the mock adapter. Screens never import seed data.

Money is stored as **integer cents**. `formatRand` turns cents into `R 1 250.00`. Dates show as `9 Dec 2026`.

## Routes

Customer:

| Route | Screen |
| --- | --- |
| `#/` | Plate login |
| `#/job` | Current job, stage timeline, photos, notes |
| `#/approve` | Approve or decline an extra part |
| `#/history` | Service history list, newest first, load more |
| `#/history/:jobId` | Service record with timeline, approved lines, photos and notes |
| `#/book` | Book a service: month calendar, request form, my bookings |

Staff:

| Route | Screen | Who |
| --- | --- | --- |
| `#/staff` | Active jobs dashboard | All roles |
| `#/staff/job/:id` | Job card: stage, approvals, photos, notes, activity | All roles |
| `#/staff/create` | Create job, old or new car, link a confirmed booking | Admin, owner, reception |
| `#/staff/parts` | Parts database, photo upload, CSV import | All roles; manage: admin, owner, reception; mechanic: search and view, no prices |
| `#/staff/bookings` | Booking requests, month and week calendar, capacity | All roles; edit: admin, owner, reception; mechanic: read-only |
| `#/staff/customers` | Customers and cars | Admin, owner, reception; mechanic sees cars they work on |
| `#/staff/customers/:vehicleId` | Customer, car and full service history, edit details | Same as above |
| `#/staff/customers/:vehicleId/job/:jobId` | Staff service record, includes internal notes and prices | Same as above |
| `#/staff/users` | Users and roles, invite, activate | Admin, owner only |

Navigation is role-aware in `src/components/StaffLayout.tsx`. Mechanics never get prices or totals in the DOM. The mock API also rejects actions a role cannot do. RLS must enforce the same rules when the backend is linked.

## Roles and actions

| Action | Owner | Admin | Reception | Mechanic |
| --- | --- | --- | --- | --- |
| Create job | Yes | Yes | Yes | No |
| Manage parts | Yes | Yes | Yes | Search only, no prices |
| Edit bookings and capacity | Yes | Yes | Yes | No |
| Edit customers and cars | Yes | Yes | Yes | No |
| Users and roles | Yes | Yes | No | No |
| Change default daily capacity | Yes | Yes | No | No |

## Part B removals

Removed from the front end:

- Customer Quote and Chat tab items, routes, badges and links. The bottom bar is now Job, History, Book.
- Staff message thread, message composer, `JobMessage`, `messages[]`, `add-message`, message seeds.
- "Quote" wording on the dashboard and job card. The approval flow keeps its own line items and totals.

Backend pieces now unused (not touched, listed for your decision):

- `messages` table and message notifications.
- Any quote or invoice only views.
- Message-related settings and push templates.

A search of `src/` finds no quote, invoice, chat or message UI strings. Only the standard JavaScript `Error.message` property and `message` parameter names remain.

## Backend, not built

No `supabase/` folder exists. The approved plan expects these tables and Edge Functions when you link the project:

- Tables: `profiles`, `customers`, `vehicles`, `jobs`, `job_stage_history`, `parts`, `part_prices`, `job_lines`, `job_line_amounts`, `job_photos`, `job_notes`, `notifications`, `push_subscriptions`, `bookings`, `settings`, `capacity_overrides`, `audit_log`.
- Functions: `customer-login`, `create-job`, `send-quote`, `decide-quote`, `booking-decide`, `capacity-range`, `push-send`, `staff-invite`.

The front-end calls map to these through `Api`.

## Demo data

Mock adapter only. Reset with `localStorage.removeItem('a1-car-service-tracker-v2')` and `removeItem('a1-session-v1')`, then reload.

- Plates: `BC 12 XY GP` (active job, pending brake pads, past services), `KT 88 LM GP` (pending shock absorber), `DZ 03 KL GP` (active job, empty history).
- Staff portal: `#/staff`. Use the role select to preview each role.

## NOT YET VERIFIED

- Supabase is not linked. No RLS, Edge Function, storage upload, realtime channel or push notification has run against a real project.
- The Supabase adapter is a placeholder. It throws a clear "not linked" error on every call.
- Part photo upload compresses in the browser, but no storage bucket is connected.
- Staff invite does not send an email yet.
- CSV import runs in the mock adapter only. No server validation has run.
- Playwright specs are written. Browsers are not installed, so they have not run.
- Realtime is simulated with an in-process event emitter. Cross-device updates are not tested.
- No Cloudflare Pages build or PWA manifest/service worker exists in this repo.
