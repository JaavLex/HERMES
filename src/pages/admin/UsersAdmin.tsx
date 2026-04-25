import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';

interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'USER' | 'ADMIN';
  createdAt: string;
  updatedAt: string;
}

interface FormState {
  id?: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'USER' | 'ADMIN';
  password: string;
}

const blank: FormState = { email: '', firstName: '', lastName: '', role: 'USER', password: '' };

export default function UsersAdmin() {
  const { data: users, loading, error, refetch } = useApi<AdminUser[]>('/api/admin/users');
  const [editing, setEditing] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function save(form: FormState) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body: Record<string, unknown> = {
        email: form.email,
        firstName: form.firstName,
        lastName: form.lastName,
        role: form.role,
      };
      if (form.password) body.password = form.password;
      if (form.id) {
        await apiFetch(`/api/admin/users/${form.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(body) });
      }
      setEditing(null);
      await refetch();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(u: AdminUser) {
    if (!confirm(`Delete user ${u.email}?`)) return;
    try {
      await apiFetch(`/api/admin/users/${u.id}`, { method: 'DELETE' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load users: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Users</h1>
        <button className="btn btn-primary" onClick={() => setEditing({ ...blank })}>
          <Plus size={16} /> New user
        </button>
      </div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Email</th><th>Name</th><th>Role</th><th>Created</th><th></th>
          </tr>
        </thead>
        <tbody>
          {users?.map(u => (
            <tr key={u.id}>
              <td>{u.email}</td>
              <td>{u.firstName} {u.lastName}</td>
              <td><span className={`role-badge role-${u.role.toLowerCase()}`}>{u.role}</span></td>
              <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              <td className="row-actions">
                <button onClick={() => setEditing({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role, password: '' })}>
                  <Pencil size={14} />
                </button>
                <button onClick={() => remove(u)}>
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editing.id ? 'Edit user' : 'New user'}</h2>
            <form onSubmit={e => { e.preventDefault(); save(editing); }}>
              <label>Email <input required type="email" value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} /></label>
              <label>First name <input required value={editing.firstName} onChange={e => setEditing({ ...editing, firstName: e.target.value })} /></label>
              <label>Last name <input required value={editing.lastName} onChange={e => setEditing({ ...editing, lastName: e.target.value })} /></label>
              <label>Role
                <select value={editing.role} onChange={e => setEditing({ ...editing, role: e.target.value as 'USER' | 'ADMIN' })}>
                  <option value="USER">USER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </label>
              <label>Password {editing.id && <small>(leave blank to keep current)</small>}
                <input type="password" minLength={editing.id ? 0 : 8} required={!editing.id} value={editing.password} onChange={e => setEditing({ ...editing, password: e.target.value })} />
              </label>
              {submitError && <p className="error">{submitError}</p>}
              <div className="modal-actions">
                <button type="button" onClick={() => setEditing(null)} disabled={submitting}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
