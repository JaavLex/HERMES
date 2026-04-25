import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { useApi, apiFetch } from '../../hooks/useApi';
import { useLookups, type LookupTypeKey } from '../../contexts/LookupsContext';

type LookupSlug = 'rank' | 'function' | 'license' | 'vehicle-type' | 'trailer-type';

interface TabDef {
  slug: LookupSlug;
  label: string;
  lookupKey: LookupTypeKey;
}

const TABS: TabDef[] = [
  { slug: 'rank', label: 'Ranks', lookupKey: 'rank' },
  { slug: 'function', label: 'Functions', lookupKey: 'function' },
  { slug: 'license', label: 'Licenses', lookupKey: 'license' },
  { slug: 'vehicle-type', label: 'Vehicle types', lookupKey: 'vehicleType' },
  { slug: 'trailer-type', label: 'Trailer types', lookupKey: 'trailerType' },
];

interface LookupRow {
  id: string;
  key: string;
  label: string;
  labelFr: string | null;
  labelDe: string | null;
  labelIt: string | null;
  order: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

interface EditForm {
  id: string;
  key: string;
  label: string;
  labelFr: string;
  labelDe: string;
  labelIt: string;
  order: string;
}

interface NewForm {
  key: string;
  label: string;
  labelFr: string;
  labelDe: string;
  labelIt: string;
  order: string;
}

const blankNew: NewForm = { key: '', label: '', labelFr: '', labelDe: '', labelIt: '', order: '' };

export default function LookupsAdmin() {
  const [activeTab, setActiveTab] = useState<LookupSlug>('rank');
  const { data: rows, loading, error, refetch } = useApi<LookupRow[]>(
    `/api/admin/lookups/${activeTab}`
  );
  const { refresh: refreshLookups } = useLookups();

  const [creating, setCreating] = useState<NewForm | null>(null);
  const [editing, setEditing] = useState<EditForm | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sorted = useMemo(
    () => (rows ? [...rows].sort((a, b) => a.order - b.order) : []),
    [rows]
  );

  async function refreshAll() {
    await refetch();
    await refreshLookups();
  }

  async function move(row: LookupRow, direction: -1 | 1) {
    const idx = sorted.findIndex((r) => r.id === row.id);
    const swap = sorted[idx + direction];
    if (!swap) return;
    try {
      await apiFetch(`/api/admin/lookups/${activeTab}/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ order: swap.order }),
      });
      await apiFetch(`/api/admin/lookups/${activeTab}/${swap.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ order: row.order }),
      });
      await refreshAll();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Reorder failed');
    }
  }

  async function toggleArchive(row: LookupRow) {
    try {
      await apiFetch(`/api/admin/lookups/${activeTab}/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ archived: !row.archived }),
      });
      await refreshAll();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Toggle failed');
    }
  }

  async function remove(row: LookupRow) {
    if (!confirm(`Delete ${row.key}?`)) return;
    // Use raw fetch so we can read the 409 body's `usedBy` field.
    const res = await fetch(`/api/admin/lookups/${activeTab}/${row.id}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });
    if (res.status === 401) {
      window.location.href = '/';
      return;
    }
    if (res.status === 204) {
      await refreshAll();
      return;
    }
    if (res.status === 409) {
      let usedBy: number | undefined;
      try {
        const body = (await res.json()) as { usedBy?: number };
        usedBy = body?.usedBy;
      } catch {
        // ignore
      }
      const msg =
        typeof usedBy === 'number'
          ? `Cannot delete: used by ${usedBy} row${usedBy === 1 ? '' : 's'}. Archive instead?`
          : `Cannot delete ${row.key} — likely in use elsewhere. Archive instead?`;
      if (confirm(msg)) {
        try {
          await apiFetch(`/api/admin/lookups/${activeTab}/${row.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ archived: true }),
          });
          await refreshAll();
        } catch (e) {
          alert(e instanceof Error ? e.message : 'Archive failed');
        }
      }
      return;
    }
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore
    }
    alert(`Delete failed: ${message}`);
  }

  async function saveNew(form: NewForm) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body: Record<string, unknown> = {
        key: form.key.trim(),
        label: form.label,
      };
      if (form.labelFr.trim()) body.labelFr = form.labelFr;
      if (form.labelDe.trim()) body.labelDe = form.labelDe;
      if (form.labelIt.trim()) body.labelIt = form.labelIt;
      if (form.order.trim()) {
        const n = Number(form.order);
        if (!Number.isFinite(n)) {
          setSubmitError('Order must be a number');
          setSubmitting(false);
          return;
        }
        body.order = n;
      }
      await apiFetch(`/api/admin/lookups/${activeTab}`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setCreating(null);
      await refreshAll();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Create failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function saveEdit(form: EditForm) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body: Record<string, unknown> = {
        label: form.label,
        labelFr: form.labelFr.trim() ? form.labelFr : null,
        labelDe: form.labelDe.trim() ? form.labelDe : null,
        labelIt: form.labelIt.trim() ? form.labelIt : null,
      };
      if (form.order.trim()) {
        const n = Number(form.order);
        if (!Number.isFinite(n)) {
          setSubmitError('Order must be a number');
          setSubmitting(false);
          return;
        }
        body.order = n;
      }
      await apiFetch(`/api/admin/lookups/${activeTab}/${form.id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      setEditing(null);
      await refreshAll();
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSubmitting(false);
    }
  }

  function openEdit(row: LookupRow) {
    setSubmitError(null);
    setEditing({
      id: row.id,
      key: row.key,
      label: row.label,
      labelFr: row.labelFr ?? '',
      labelDe: row.labelDe ?? '',
      labelIt: row.labelIt ?? '',
      order: String(row.order),
    });
  }

  function openCreate() {
    setSubmitError(null);
    setCreating({ ...blankNew });
  }

  return (
    <div>
      <div className="page-toolbar">
        <h1>Lookups</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> New entry
        </button>
      </div>

      <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid #e5e7eb' }}>
        {TABS.map((t) => (
          <button
            key={t.slug}
            onClick={() => setActiveTab(t.slug)}
            style={{
              background: 'none',
              border: 'none',
              padding: '8px 14px',
              cursor: 'pointer',
              borderBottom: activeTab === t.slug ? '2px solid #2563eb' : '2px solid transparent',
              color: activeTab === t.slug ? '#2563eb' : '#374151',
              fontWeight: activeTab === t.slug ? 600 : 500,
              marginBottom: -1,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <p>Loading…</p>}
      {error && <p className="error">Failed to load lookups: {error.message}</p>}

      {!loading && !error && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Key</th>
              <th>Label</th>
              <th>FR</th>
              <th>DE</th>
              <th>IT</th>
              <th>Order</th>
              <th>Archived</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => (
              <tr key={row.id} style={row.archived ? { opacity: 0.55 } : undefined}>
                <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{row.key}</td>
                <td>{row.label}</td>
                <td>{row.labelFr ?? <span style={{ color: '#9ca3af' }}>—</span>}</td>
                <td>{row.labelDe ?? <span style={{ color: '#9ca3af' }}>—</span>}</td>
                <td>{row.labelIt ?? <span style={{ color: '#9ca3af' }}>—</span>}</td>
                <td>{row.order}</td>
                <td>
                  <input
                    type="checkbox"
                    checked={row.archived}
                    onChange={() => toggleArchive(row)}
                    title={row.archived ? 'Unarchive' : 'Archive'}
                  />
                </td>
                <td className="row-actions">
                  <button
                    title="Move up"
                    onClick={() => move(row, -1)}
                    disabled={i === 0}
                    style={i === 0 ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    title="Move down"
                    onClick={() => move(row, 1)}
                    disabled={i === sorted.length - 1}
                    style={i === sorted.length - 1 ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button title="Edit" onClick={() => openEdit(row)}>
                    <Pencil size={14} />
                  </button>
                  <button title="Delete" onClick={() => remove(row)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: '#6b7280', padding: 24 }}>
                  No entries yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {/* Create modal */}
      {creating && (
        <div className="modal-overlay" onClick={() => setCreating(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New {TABS.find((t) => t.slug === activeTab)?.label.replace(/s$/, '').toLowerCase()}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveNew(creating);
              }}
            >
              <label>
                Key <span style={{ color: '#6b7280', fontWeight: 400 }}>(UPPERCASE_SNAKE)</span>
                <input
                  required
                  autoFocus
                  value={creating.key}
                  onChange={(e) => setCreating({ ...creating, key: e.target.value.toUpperCase() })}
                  style={{ fontFamily: 'monospace' }}
                  placeholder="MY_KEY"
                />
              </label>
              <label>
                Label (English)
                <input
                  required
                  value={creating.label}
                  onChange={(e) => setCreating({ ...creating, label: e.target.value })}
                />
              </label>
              <label>
                Label FR
                <input
                  value={creating.labelFr}
                  onChange={(e) => setCreating({ ...creating, labelFr: e.target.value })}
                />
              </label>
              <label>
                Label DE
                <input
                  value={creating.labelDe}
                  onChange={(e) => setCreating({ ...creating, labelDe: e.target.value })}
                />
              </label>
              <label>
                Label IT
                <input
                  value={creating.labelIt}
                  onChange={(e) => setCreating({ ...creating, labelIt: e.target.value })}
                />
              </label>
              <label>
                Order <span style={{ color: '#6b7280', fontWeight: 400 }}>(blank = auto)</span>
                <input
                  type="number"
                  value={creating.order}
                  onChange={(e) => setCreating({ ...creating, order: e.target.value })}
                />
              </label>
              {submitError && <p className="error">{submitError}</p>}
              <div className="modal-actions">
                <button type="button" onClick={() => setCreating(null)} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Edit lookup</h2>
            <p style={{ margin: '0 0 12px', color: '#6b7280', fontSize: '0.85rem' }}>
              Key (immutable):{' '}
              <span style={{ fontFamily: 'monospace', color: '#111827' }}>{editing.key}</span>
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveEdit(editing);
              }}
            >
              <label>
                Label (English)
                <input
                  required
                  autoFocus
                  value={editing.label}
                  onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                />
              </label>
              <label>
                Label FR
                <input
                  value={editing.labelFr}
                  onChange={(e) => setEditing({ ...editing, labelFr: e.target.value })}
                />
              </label>
              <label>
                Label DE
                <input
                  value={editing.labelDe}
                  onChange={(e) => setEditing({ ...editing, labelDe: e.target.value })}
                />
              </label>
              <label>
                Label IT
                <input
                  value={editing.labelIt}
                  onChange={(e) => setEditing({ ...editing, labelIt: e.target.value })}
                />
              </label>
              <label>
                Order
                <input
                  type="number"
                  value={editing.order}
                  onChange={(e) => setEditing({ ...editing, order: e.target.value })}
                />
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
    </div>
  );
}
