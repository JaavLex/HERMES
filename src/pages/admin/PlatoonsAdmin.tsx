import { useState } from 'react';
import { Plus, Pencil, Trash2, RefreshCw, Users, Copy } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';

interface Platoon {
  id: string;
  name: string;
  inviteCode: string;
  invitesEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  _count: { memberships: number; personnel: number; vehicles: number };
}

interface PlatoonMember {
  id: string;
  userId: string;
  platoonId: string;
  isOwner: boolean;
  user: { id: string; email: string; firstName: string; lastName: string; role: 'USER' | 'ADMIN' };
}

interface PlatoonDetail extends Omit<Platoon, '_count'> {
  memberships: PlatoonMember[];
  _count: { personnel: number; vehicles: number; trailers: number; supplies: number };
}

interface EditForm {
  id?: string;
  name: string;
  invitesEnabled: boolean;
}

const blankForm: EditForm = { name: '', invitesEnabled: true };

export default function PlatoonsAdmin() {
  const { data: platoons, loading, error, refetch } = useApi<Platoon[]>('/api/admin/platoons');

  // Edit modal
  const [editing, setEditing] = useState<EditForm | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Members modal
  const [membersOpen, setMembersOpen] = useState<string | null>(null); // platoon id
  const [memberDetail, setMemberDetail] = useState<PlatoonDetail | null>(null);
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [addUserId, setAddUserId] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  async function openMembers(platoonId: string) {
    setMembersOpen(platoonId);
    setMemberDetail(null);
    setMemberError(null);
    setAddUserId('');
    setMemberLoading(true);
    try {
      const detail = await apiFetch<PlatoonDetail>(`/api/admin/platoons/${platoonId}`);
      setMemberDetail(detail);
    } catch (e) {
      setMemberError(e instanceof Error ? e.message : 'Failed to load members');
    } finally {
      setMemberLoading(false);
    }
  }

  function closeMembers() {
    setMembersOpen(null);
    setMemberDetail(null);
    setMemberError(null);
    setAddUserId('');
  }

  async function addMember() {
    if (!membersOpen || !addUserId.trim()) return;
    setAddingMember(true);
    try {
      await apiFetch(`/api/admin/platoons/${membersOpen}/members`, {
        method: 'POST',
        body: JSON.stringify({ userId: addUserId.trim(), isOwner: false }),
      });
      setAddUserId('');
      await openMembers(membersOpen);
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to add member');
    } finally {
      setAddingMember(false);
    }
  }

  async function removeMember(platoonId: string, userId: string) {
    if (!confirm('Remove this member from the platoon?')) return;
    try {
      await apiFetch(`/api/admin/platoons/${platoonId}/members/${userId}`, { method: 'DELETE' });
      await openMembers(platoonId);
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to remove member');
    }
  }

  async function save(form: EditForm) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body = { name: form.name, invitesEnabled: form.invitesEnabled };
      if (form.id) {
        await apiFetch(`/api/admin/platoons/${form.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/api/admin/platoons', { method: 'POST', body: JSON.stringify(body) });
      }
      setEditing(null);
      await refetch();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleInvites(p: Platoon) {
    try {
      await apiFetch(`/api/admin/platoons/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ invitesEnabled: !p.invitesEnabled }),
      });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Toggle failed');
    }
  }

  async function regenerateInvite(p: Platoon) {
    if (!confirm(`Regenerate invite code for "${p.name}"? The old code will stop working.`)) return;
    try {
      await apiFetch(`/api/admin/platoons/${p.id}/regenerate-invite`, { method: 'POST' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Regenerate failed');
    }
  }

  async function remove(p: Platoon) {
    if (
      !confirm(
        `Delete platoon "${p.name}"?\n\nThis will permanently delete ALL platoon data including members, personnel, vehicles, trailers, and supplies.`
      )
    )
      return;
    try {
      await apiFetch(`/api/admin/platoons/${p.id}`, { method: 'DELETE' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load platoons: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Platoons</h1>
        <button className="btn btn-primary" onClick={() => setEditing({ ...blankForm })}>
          <Plus size={16} /> New platoon
        </button>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Invite code</th>
            <th>Invites</th>
            <th>Members</th>
            <th>Personnel</th>
            <th>Created</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {platoons?.map(p => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>
                <span style={{ fontFamily: 'monospace', marginRight: 6 }}>{p.inviteCode}</span>
                <button
                  title="Copy invite code"
                  onClick={() => navigator.clipboard.writeText(p.inviteCode)}
                  style={{ padding: '2px 6px' }}
                >
                  <Copy size={13} />
                </button>
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={p.invitesEnabled}
                  onChange={() => toggleInvites(p)}
                  title="Toggle invites enabled"
                />
              </td>
              <td>{p._count.memberships}</td>
              <td>{p._count.personnel}</td>
              <td>{new Date(p.createdAt).toLocaleDateString()}</td>
              <td className="row-actions">
                <button title="Edit" onClick={() => setEditing({ id: p.id, name: p.name, invitesEnabled: p.invitesEnabled })}>
                  <Pencil size={14} />
                </button>
                <button title="Regenerate invite code" onClick={() => regenerateInvite(p)}>
                  <RefreshCw size={14} />
                </button>
                <button title="View members" onClick={() => openMembers(p.id)}>
                  <Users size={14} />
                </button>
                <button title="Delete platoon" onClick={() => remove(p)}>
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Edit / Create modal */}
      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editing.id ? 'Edit platoon' : 'New platoon'}</h2>
            <form
              onSubmit={e => {
                e.preventDefault();
                save(editing);
              }}
            >
              <label>
                Name
                <input
                  required
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                />
              </label>
              <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={editing.invitesEnabled}
                  onChange={e => setEditing({ ...editing, invitesEnabled: e.target.checked })}
                />
                Invites enabled
              </label>
              {submitError && <p className="error">{submitError}</p>}
              <div className="modal-actions">
                <button type="button" onClick={() => setEditing(null)} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Members modal */}
      {membersOpen && (
        <div className="modal-overlay" onClick={closeMembers}>
          <div className="modal" style={{ minWidth: 480 }} onClick={e => e.stopPropagation()}>
            <h2>
              Members —{' '}
              {platoons?.find(p => p.id === membersOpen)?.name ?? membersOpen}
            </h2>

            {memberLoading && <p>Loading…</p>}
            {memberError && <p className="error">{memberError}</p>}

            {memberDetail && (
              <>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Email</th>
                      <th>Name</th>
                      <th>Role</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberDetail.memberships.map(m => (
                      <tr key={m.id}>
                        <td>{m.user.email}</td>
                        <td>
                          {m.user.firstName} {m.user.lastName}
                          {m.isOwner && (
                            <span
                              className="role-badge role-admin"
                              style={{ marginLeft: 6 }}
                            >
                              owner
                            </span>
                          )}
                        </td>
                        <td>
                          <span className={`role-badge role-${m.user.role.toLowerCase()}`}>
                            {m.user.role}
                          </span>
                        </td>
                        <td className="row-actions">
                          <button
                            title="Remove member"
                            onClick={() => removeMember(membersOpen, m.userId)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ marginTop: 16 }}>
                  <strong>Add member by user ID</strong>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <input
                      placeholder="User ID"
                      value={addUserId}
                      onChange={e => setAddUserId(e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <button
                      className="btn btn-primary"
                      onClick={addMember}
                      disabled={addingMember || !addUserId.trim()}
                    >
                      {addingMember ? 'Adding…' : 'Add'}
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="modal-actions" style={{ marginTop: 16 }}>
              <button onClick={closeMembers}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
