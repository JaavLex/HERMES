import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';

interface Platoon {
  id: string;
  name: string;
}

interface Supply {
  id: string;
  platoonId: string;
  name: string;
  natoClass: string;
  quantity: number;
  unit: string;
  platoon: Platoon;
}

type NatoClass =
  | 'CLASS_I'
  | 'CLASS_II'
  | 'CLASS_III'
  | 'CLASS_IV'
  | 'CLASS_V'
  | 'CLASS_VI'
  | 'CLASS_VII'
  | 'CLASS_VIII'
  | 'CLASS_IX'
  | 'CLASS_X';

interface FormState {
  id?: string;
  platoonId: string;
  name: string;
  natoClass: NatoClass;
  quantity: string;
  unit: string;
}

const blank = (platoonId = ''): FormState => ({
  platoonId,
  name: '',
  natoClass: 'CLASS_I',
  quantity: '',
  unit: '',
});

const NATO_CLASSES: NatoClass[] = [
  'CLASS_I', 'CLASS_II', 'CLASS_III', 'CLASS_IV', 'CLASS_V',
  'CLASS_VI', 'CLASS_VII', 'CLASS_VIII', 'CLASS_IX', 'CLASS_X',
];

export default function SuppliesAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = `/api/admin/supplies${platoonFilter ? `?platoonId=${platoonFilter}` : ''}`;
  const { data: supplies, loading, error, refetch } = useApi<Supply[]>(url);

  const [editing, setEditing] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function save(form: FormState) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body = {
        platoonId: form.platoonId,
        name: form.name,
        natoClass: form.natoClass,
        quantity: Number(form.quantity),
        unit: form.unit,
      };
      if (form.id) {
        await apiFetch(`/api/admin/supplies/${form.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/api/admin/supplies', { method: 'POST', body: JSON.stringify(body) });
      }
      setEditing(null);
      await refetch();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(s: Supply) {
    if (!confirm(`Delete supply "${s.name}"?`)) return;
    try {
      await apiFetch(`/api/admin/supplies/${s.id}`, { method: 'DELETE' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load supplies: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Supplies</h1>
        <button className="btn btn-primary" onClick={() => setEditing(blank(platoonFilter))}>
          <Plus size={16} /> New supply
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
            <th>Name</th>
            <th>NATO class</th>
            <th>Quantity</th>
            <th>Unit</th>
            <th>Platoon</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {supplies?.map(s => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.natoClass}</td>
              <td>{s.quantity}</td>
              <td>{s.unit}</td>
              <td>{s.platoon.name}</td>
              <td className="row-actions">
                <button
                  title="Edit"
                  onClick={() =>
                    setEditing({
                      id: s.id,
                      platoonId: s.platoonId,
                      name: s.name,
                      natoClass: s.natoClass as NatoClass,
                      quantity: String(s.quantity),
                      unit: s.unit,
                    })
                  }
                >
                  <Pencil size={14} />
                </button>
                <button title="Delete" onClick={() => remove(s)}>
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
            <h2>{editing.id ? 'Edit supply' : 'New supply'}</h2>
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
                Name
                <input
                  required
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                />
              </label>
              <label>
                NATO class
                <select
                  value={editing.natoClass}
                  onChange={e => setEditing({ ...editing, natoClass: e.target.value as NatoClass })}
                >
                  {NATO_CLASSES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Quantity
                <input
                  required
                  type="number"
                  min={0}
                  value={editing.quantity}
                  onChange={e => setEditing({ ...editing, quantity: e.target.value })}
                />
              </label>
              <label>
                Unit
                <input
                  required
                  value={editing.unit}
                  onChange={e => setEditing({ ...editing, unit: e.target.value })}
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
