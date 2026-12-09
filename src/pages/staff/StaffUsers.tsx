import { useState, type FormEvent } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { AccessDenied, Modal } from '../../components/feedback';
import { Labeled, fieldClasses } from '../../components/fields';
import { Button, Card, EmptyState, Icon, StatusChip, cx } from '../../components/ui';
import { ROLES, can, roleLabel, type Role, type StaffUser } from '../../lib/data';
import { useStore } from '../../lib/store';
import { api, ApiError } from '../../lib/api';

export default function StaffUsers() {
  const { state, dispatch } = useStore();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('reception');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setRole = (role: Role) => dispatch({ type: 'set-role', role });
  const allowed = can(state.role, 'users-manage');

  if (!allowed) {
    return (
      <StaffLayout role={state.role} onRoleChange={setRole}>
        <header className="border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
          <h1 className="font-headline text-headline-lg text-on-surface">Users &amp; roles</h1>
        </header>
        <AccessDenied area="Users & roles" />
      </StaffLayout>
    );
  }

  const activeAdmins = state.staff.filter(
    (user) => user.active && (user.role === 'owner' || user.role === 'admin'),
  );

  const changeRole = async (user: StaffUser, role: Role) => {
    setError(null);
    setFeedback(null);
    setBusyId(user.id);
    try {
      await api.updateStaffRole(user.id, role, state.role);
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      dispatch({ type: 'reload' });
      setFeedback(`${user.name} is now ${roleLabel[role]}.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not change the role.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (user: StaffUser) => {
    setError(null);
    setFeedback(null);
    setBusyId(user.id);
    try {
      await api.setStaffActive(user.id, !user.active, state.role);
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      dispatch({ type: 'reload' });
      setFeedback(`${user.name} is now ${user.active ? 'deactivated' : 'active'}.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not change access.');
    } finally {
      setBusyId(null);
    }
  };

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.inviteStaff({ name, email, role: inviteRole }, state.role);
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      dispatch({ type: 'reload' });
      setInviteOpen(false);
      setName('');
      setEmail('');
      setInviteRole('reception');
      setFeedback(`Invite prepared for ${email}.`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not invite the user.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StaffLayout role={state.role} onRoleChange={setRole}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 py-3 sm:px-6">
        <div className="flex flex-col">
          <h1 className="font-headline text-headline-lg text-on-surface">Users &amp; roles</h1>
          <p className="text-body-md text-on-surface-variant">
            Invite staff, change roles and control access.
          </p>
        </div>
        <Button onClick={() => setInviteOpen(true)}>
          <Icon name="person_add" className="text-[18px]" />
          Invite user
        </Button>
      </header>

      <main className="flex flex-1 flex-col gap-3 p-4 sm:p-6">
        {(error || feedback) && (
          <div
            role={error ? 'alert' : 'status'}
            className={cx(
              'flex items-start justify-between gap-2 rounded border p-3 text-body-md',
              error
                ? 'border-status-overdue bg-status-overdue-container text-on-overdue-container'
                : 'border-status-done bg-status-done-container text-on-done-container',
            )}
          >
            <span className="flex items-start gap-2">
              <Icon name={error ? 'error' : 'check_circle'} className="text-[20px]" />
              {error ?? feedback}
            </span>
            <button
              type="button"
              className="underline"
              onClick={() => {
                setError(null);
                setFeedback(null);
              }}
            >
              Close
            </button>
          </div>
        )}

        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead className="bg-surface-container-low">
                <tr className="text-label-sm text-on-surface-variant">
                  <th scope="col" className="px-3 py-3 font-bold">Name</th>
                  <th scope="col" className="px-3 py-3 font-bold">Email</th>
                  <th scope="col" className="px-3 py-3 font-bold">Role</th>
                  <th scope="col" className="px-3 py-3 font-bold">Status</th>
                  <th scope="col" className="px-3 py-3 text-right font-bold">Access</th>
                </tr>
              </thead>
              <tbody>
                {state.staff.map((user) => {
                  const isLastAdmin =
                    activeAdmins.length === 1 &&
                    activeAdmins[0].id === user.id &&
                    user.active &&
                    (user.role === 'owner' || user.role === 'admin');
                  return (
                    <tr key={user.id} className="border-t border-outline-variant/70">
                      <td className="px-3 py-2">
                        <span className="text-body-md text-on-surface">{user.name}</span>
                        {user.id === state.currentUserId && (
                          <span className="ml-2 rounded-full bg-surface-container-high px-2 py-0.5 text-label-sm text-on-surface-variant">
                            You
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-mono-sm text-on-surface-variant">
                        {user.email}
                      </td>
                      <td className="px-3 py-2">
                        <label className="sr-only" htmlFor={`role-${user.id}`}>
                          Role for {user.name}
                        </label>
                        <select
                          id={`role-${user.id}`}
                          value={user.role}
                          disabled={busyId === user.id || isLastAdmin}
                          onChange={(event) => void changeRole(user, event.target.value as Role)}
                          className="min-h-[40px] rounded border border-outline bg-surface-container-lowest px-2 text-label-sm text-on-surface disabled:bg-surface-container-high disabled:text-outline"
                        >
                          {ROLES.map((role) => (
                            <option key={role} value={role}>
                              {roleLabel[role]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <StatusChip
                          tone={user.active ? 'done' : 'neutral'}
                          icon={user.active ? 'check_circle' : 'block'}
                          label={user.active ? 'Active' : 'Inactive'}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end">
                          <Button
                            variant="secondary"
                            className="min-h-[36px] px-3 text-label-sm"
                            disabled={busyId === user.id || isLastAdmin}
                            onClick={() => void toggleActive(user)}
                          >
                            {user.active ? 'Deactivate' : 'Reactivate'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {state.staff.length === 0 && (
          <EmptyState
            icon="manage_accounts"
            title="No staff yet"
            body="Invite the first user to the workshop portal."
          />
        )}

        <p className="text-label-sm text-on-surface-variant">
          You cannot remove the last owner or admin. The server enforces the same rule with row-level
          security.
        </p>
      </main>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a user"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="invite-form" disabled={saving}>
              {saving ? 'Sending…' : 'Send invite'}
            </Button>
          </>
        }
      >
        <form id="invite-form" onSubmit={invite} className="flex flex-col gap-3" noValidate>
          <Labeled label="Full name" htmlFor="invite-name">
            <input
              id="invite-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={fieldClasses}
              required
            />
          </Labeled>
          <Labeled label="Work email" htmlFor="invite-email">
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClasses}
              required
            />
          </Labeled>
          <Labeled label="Role" htmlFor="invite-role">
            <select
              id="invite-role"
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value as Role)}
              className={fieldClasses}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {roleLabel[role]}
                </option>
              ))}
            </select>
          </Labeled>
          <p className="rounded border border-outline-variant bg-surface-container-low p-3 text-body-md text-on-surface-variant">
            The invite email is not sent yet. The backend will send it when Supabase is linked.
          </p>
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
