import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';
import { useLookups } from '../../contexts/LookupsContext';

interface Platoon {
  id: string;
  name: string;
}

interface Trailer {
  id: string;
  platoonId: string;
  licensePlate: string;
  name: string;
  trailerType: string;
  platoon: Platoon;
}

interface FormState {
  id?: string;
  platoonId: string;
  licensePlate: string;
  name: string;
  trailerType: string;
}

const blank = (platoonId = ''): FormState => ({
  platoonId,
  licensePlate: '',
  name: '',
  trailerType: '',
});

export default function TrailersAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = `/api/admin/trailers${platoonFilter ? `?platoonId=${platoonFilter}` : ''}`;
  const { data: trailers, loading, error, refetch } = useApi<Trailer[]>(url);
  const { trailerType: trailerTypeDefs, getLabel } = useLookups();

  const [editing, setEditing] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function save(form: FormState) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body = {
        platoonId: form.platoonId,
        licensePlate: form.licensePlate,
        name: form.name,
        trailerType: form.trailerType,
      };
      if (form.id) {
        await apiFetch(`/api/admin/trailers/${form.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/api/admin/trailers', { method: 'POST', body: JSON.stringify(body) });
      }
      setEditing(null);
      await refetch();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(t: Trailer) {
    if (!confirm(`Delete trailer ${t.licensePlate} (${t.name})?`)) return;
    try {
      await apiFetch(`/api/admin/trailers/${t.id}`, { method: 'DELETE' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load trailers: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Trailers</h1>
        <button className="btn btn-primary" onClick={() => setEditing(blank(platoonFilter))}>
          <Plus size={16} /> New trailer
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
            <th>License plate</th>
            <th>Name</th>
            <th>Type</th>
            <th>Platoon</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {trailers?.map(t => (
            <tr key={t.id}>
              <td>{t.licensePlate}</td>
              <td>{t.name}</td>
              <td>{getLabel('trailerType', t.trailerType)}</td>
              <td>{t.platoon.name}</td>
              <td className="row-actions">
                <button
                  title="Edit"
                  onClick={() =>
                    setEditing({
                      id: t.id,
                      platoonId: t.platoonId,
                      licensePlate: t.licensePlate,
                      name: t.name,
                      trailerType: t.trailerType,
                    })
                  }
                >
                  <Pencil size={14} />
                </button>
                <button title="Delete" onClick={() => remove(t)}>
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
            <h2>{editing.id ? 'Edit trailer' : 'New trailer'}</h2>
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
                License plate
                <input
                  required
                  value={editing.licensePlate}
                  onChange={e => setEditing({ ...editing, licensePlate: e.target.value })}
                />
              </label>
              <label>
                Name
                <input
                  required
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                />
              </label>
              <label>
                Trailer type
                <select
                  required
                  value={editing.trailerType}
                  onChange={e => setEditing({ ...editing, trailerType: e.target.value })}
                >
                  <option value="">Select type…</option>
                  {trailerTypeDefs.map(tt => (
                    <option key={tt.key} value={tt.key}>{getLabel('trailerType', tt.key)}</option>
                  ))}
                </select>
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
