import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';
import { useLookups } from '../../contexts/LookupsContext';

interface Platoon {
  id: string;
  name: string;
}

interface Vehicle {
  id: string;
  platoonId: string;
  licensePlate: string;
  name: string;
  vehicleType: string;
  isFunctional: boolean;
  fuelCapacity?: number;
  platoon: Platoon;
}

interface FormState {
  id?: string;
  platoonId: string;
  licensePlate: string;
  name: string;
  vehicleType: string;
  fuelCapacity: string;
  isFunctional: boolean;
}

const blank = (platoonId = ''): FormState => ({
  platoonId,
  licensePlate: '',
  name: '',
  vehicleType: '',
  fuelCapacity: '',
  isFunctional: true,
});

export default function VehiclesAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = `/api/admin/vehicles${platoonFilter ? `?platoonId=${platoonFilter}` : ''}`;
  const { data: vehicles, loading, error, refetch } = useApi<Vehicle[]>(url);
  const { vehicleType: vehicleTypeDefs, getLabel } = useLookups();

  const [editing, setEditing] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function save(form: FormState) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body: Record<string, unknown> = {
        platoonId: form.platoonId,
        licensePlate: form.licensePlate,
        name: form.name,
        vehicleType: form.vehicleType,
        isFunctional: form.isFunctional,
      };
      if (form.fuelCapacity !== '') body.fuelCapacity = Number(form.fuelCapacity);
      if (form.id) {
        await apiFetch(`/api/admin/vehicles/${form.id}`, { method: 'PATCH', body: JSON.stringify(body) });
      } else {
        await apiFetch('/api/admin/vehicles', { method: 'POST', body: JSON.stringify(body) });
      }
      setEditing(null);
      await refetch();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(v: Vehicle) {
    if (!confirm(`Delete vehicle ${v.licensePlate} (${v.name})?`)) return;
    try {
      await apiFetch(`/api/admin/vehicles/${v.id}`, { method: 'DELETE' });
      await refetch();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load vehicles: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Vehicles</h1>
        <button className="btn btn-primary" onClick={() => setEditing(blank(platoonFilter))}>
          <Plus size={16} /> New vehicle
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
            <th>Functional</th>
            <th>Platoon</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {vehicles?.map(v => (
            <tr key={v.id}>
              <td>{v.licensePlate}</td>
              <td>{v.name}</td>
              <td>{getLabel('vehicleType', v.vehicleType)}</td>
              <td>{v.isFunctional ? 'Yes' : 'No'}</td>
              <td>{v.platoon.name}</td>
              <td className="row-actions">
                <button
                  title="Edit"
                  onClick={() =>
                    setEditing({
                      id: v.id,
                      platoonId: v.platoonId,
                      licensePlate: v.licensePlate,
                      name: v.name,
                      vehicleType: v.vehicleType,
                      fuelCapacity: v.fuelCapacity != null ? String(v.fuelCapacity) : '',
                      isFunctional: v.isFunctional,
                    })
                  }
                >
                  <Pencil size={14} />
                </button>
                <button title="Delete" onClick={() => remove(v)}>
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
            <h2>{editing.id ? 'Edit vehicle' : 'New vehicle'}</h2>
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
                Vehicle type
                <select
                  required
                  value={editing.vehicleType}
                  onChange={e => setEditing({ ...editing, vehicleType: e.target.value })}
                >
                  <option value="">Select type…</option>
                  {vehicleTypeDefs.map(vt => (
                    <option key={vt.key} value={vt.key}>{getLabel('vehicleType', vt.key)}</option>
                  ))}
                </select>
              </label>
              <label>
                Fuel capacity <small>(optional)</small>
                <input
                  type="number"
                  min={0}
                  value={editing.fuelCapacity}
                  onChange={e => setEditing({ ...editing, fuelCapacity: e.target.value })}
                />
              </label>
              {editing.id && (
                <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={editing.isFunctional}
                    onChange={e => setEditing({ ...editing, isFunctional: e.target.checked })}
                  />
                  Functional
                </label>
              )}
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
