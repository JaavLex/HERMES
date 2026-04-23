import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';

interface Platoon {
  id: string;
  name: string;
}

interface Personnel {
  id: string;
  platoonId: string;
  firstName: string;
  lastName: string;
  rank: string;
  function?: string;
  licenses?: string[];
  presence?: boolean;
  medicalExemption?: boolean;
  weaponRestriction?: boolean;
  readiness?: string;
  notes?: string;
  platoon: Platoon;
}

type Rank = 'SOLDIER' | 'CORPORAL' | 'SERGEANT' | 'STAFF_SERGEANT' | 'LIEUTENANT' | 'CAPTAIN' | 'MAJOR';

interface FormState {
  id?: string;
  platoonId: string;
  firstName: string;
  lastName: string;
  rank: Rank;
  function: string;
  licenses: string;
}

const blank = (platoonId = ''): FormState => ({
  platoonId,
  firstName: '',
  lastName: '',
  rank: 'SOLDIER',
  function: '',
  licenses: '',
});

export default function PersonnelAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = `/api/admin/personnel${platoonFilter ? `?platoonId=${platoonFilter}` : ''}`;
  const { data: personnel, loading, error, refetch } = useApi<Personnel[]>(url);

  const [editing, setEditing] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function save(form: FormState) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body: Record<string, unknown> = {
        platoonId: form.platoonId,
        firstName: form.firstName,
        lastName: form.lastName,
        rank: form.rank,
      };
      if (form.function) body.function = form.function;
      if (form.licenses.trim()) {
        body.licenses = form.licenses.split(',').map(l => l.trim()).filter(Boolean);
      }
      if (form.id) {
        await apiFetch(`/api/admin/personnel/${form.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/api/admin/personnel', { method: 'POST', body: JSON.stringify(body) });
      }
      setEditing(null);
      await refetch();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(p: Personnel) {
    if (!confirm(`Delete ${p.firstName} ${p.lastName}?`)) return;
    try {
      await apiFetch(`/api/admin/personnel/${p.id}`, { method: 'DELETE' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load personnel: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Personnel</h1>
        <button className="btn btn-primary" onClick={() => setEditing(blank(platoonFilter))}>
          <Plus size={16} /> New member
        </button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <select value={platoonFilter} onChange={e => setPlatoonFilter(e.target.value)}>
          <option value="">All platoons</option>
          {platoons?.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>First</th>
            <th>Last</th>
            <th>Rank</th>
            <th>Function</th>
            <th>Platoon</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {personnel?.map(p => (
            <tr key={p.id}>
              <td>{p.firstName}</td>
              <td>{p.lastName}</td>
              <td>{p.rank}</td>
              <td>{p.function ?? '—'}</td>
              <td>{p.platoon.name}</td>
              <td className="row-actions">
                <button
                  title="Edit"
                  onClick={() =>
                    setEditing({
                      id: p.id,
                      platoonId: p.platoonId,
                      firstName: p.firstName,
                      lastName: p.lastName,
                      rank: p.rank as Rank,
                      function: p.function ?? '',
                      licenses: (p.licenses ?? []).join(', '),
                    })
                  }
                >
                  <Pencil size={14} />
                </button>
                <button title="Delete" onClick={() => remove(p)}>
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
            <h2>{editing.id ? 'Edit member' : 'New member'}</h2>
            <form onSubmit={e => { e.preventDefault(); save(editing); }}>
              <label>
                Platoon
                <select
                  required
                  value={editing.platoonId}
                  onChange={e => setEditing({ ...editing, platoonId: e.target.value })}
                >
                  <option value="">Select platoon…</option>
                  {platoons?.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </label>
              <label>
                First name
                <input
                  required
                  value={editing.firstName}
                  onChange={e => setEditing({ ...editing, firstName: e.target.value })}
                />
              </label>
              <label>
                Last name
                <input
                  required
                  value={editing.lastName}
                  onChange={e => setEditing({ ...editing, lastName: e.target.value })}
                />
              </label>
              <label>
                Rank
                <select
                  value={editing.rank}
                  onChange={e => setEditing({ ...editing, rank: e.target.value as Rank })}
                >
                  {(['SOLDIER', 'CORPORAL', 'SERGEANT', 'STAFF_SERGEANT', 'LIEUTENANT', 'CAPTAIN', 'MAJOR'] as Rank[]).map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label>
                Function <small>(optional)</small>
                <input
                  value={editing.function}
                  onChange={e => setEditing({ ...editing, function: e.target.value })}
                />
              </label>
              <label>
                Licenses <small>(optional, comma-separated)</small>
                <input
                  value={editing.licenses}
                  onChange={e => setEditing({ ...editing, licenses: e.target.value })}
                />
              </label>
              {submitError && <p className="error">{submitError}</p>}
              <div className="modal-actions">
                <button type="button" onClick={() => setEditing(null)} disabled={submitting}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
