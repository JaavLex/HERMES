import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';
import { useLookups } from '../../contexts/LookupsContext';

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

interface FormState {
  id?: string;
  platoonId: string;
  firstName: string;
  lastName: string;
  rank: string;
  function: string;
  licenses: string[];
}

const blank = (platoonId = '', defaultRank = ''): FormState => ({
  platoonId,
  firstName: '',
  lastName: '',
  rank: defaultRank,
  function: '',
  licenses: [],
});

export default function PersonnelAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = `/api/admin/personnel${platoonFilter ? `?platoonId=${platoonFilter}` : ''}`;
  const { data: personnel, loading, error, refetch } = useApi<Personnel[]>(url);
  const { rank: rankDefs, function: functionDefs, license: licenseDefs, getLabel } = useLookups();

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
      if (form.licenses.length > 0) body.licenses = form.licenses;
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
        <button
          className="btn btn-primary"
          onClick={() => setEditing(blank(platoonFilter, rankDefs[0]?.key ?? ''))}
        >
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
              <td>{getLabel('rank', p.rank)}</td>
              <td>{p.function ? getLabel('function', p.function) : '—'}</td>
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
                      rank: p.rank,
                      function: p.function ?? '',
                      licenses: p.licenses ?? [],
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
                  required
                  value={editing.rank}
                  onChange={e => setEditing({ ...editing, rank: e.target.value })}
                >
                  <option value="">Select rank…</option>
                  {rankDefs.map(r => (
                    <option key={r.key} value={r.key}>{getLabel('rank', r.key)}</option>
                  ))}
                </select>
              </label>
              <label>
                Function <small>(optional)</small>
                <select
                  value={editing.function}
                  onChange={e => setEditing({ ...editing, function: e.target.value })}
                >
                  <option value="">—</option>
                  {functionDefs.map(f => (
                    <option key={f.key} value={f.key}>{getLabel('function', f.key)}</option>
                  ))}
                </select>
              </label>
              <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                <legend>Licenses <small>(optional)</small></legend>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {licenseDefs.map(l => (
                    <label key={l.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={editing.licenses.includes(l.key)}
                        onChange={e => {
                          const next = e.target.checked
                            ? [...editing.licenses, l.key]
                            : editing.licenses.filter(k => k !== l.key);
                          setEditing({ ...editing, licenses: next });
                        }}
                      />
                      {getLabel('license', l.key)}
                    </label>
                  ))}
                </div>
              </fieldset>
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
