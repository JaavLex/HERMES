import { useState } from 'react';
import { useApi } from '../../hooks/useApi';

interface Platoon {
  id: string;
  name: string;
}

interface ActivityLog {
  id: string;
  createdAt: string;
  userEmail: string;
  platoonId?: string;
  platoonName?: string;
  module: string;
  action: string;
  description?: string;
}

interface ActivityResponse {
  logs: ActivityLog[];
  total: number;
  limit: number;
  offset: number;
}

type Module =
  | 'AUTH'
  | 'PERSONNEL'
  | 'VEHICLES'
  | 'TRAILERS'
  | 'SUPPLIES'
  | 'ORDERS'
  | 'BOOKINGS'
  | 'JOURNAL'
  | 'CALENDAR'
  | 'MAP'
  | 'RECON';

type Action = 'CREATE' | 'UPDATE' | 'DELETE' | 'RELEASE';

const MODULES: Module[] = [
  'AUTH', 'PERSONNEL', 'VEHICLES', 'TRAILERS', 'SUPPLIES',
  'ORDERS', 'BOOKINGS', 'JOURNAL', 'CALENDAR', 'MAP', 'RECON',
];

const ACTIONS: Action[] = ['CREATE', 'UPDATE', 'DELETE', 'RELEASE'];

const LIMIT = 100;

function buildUrl(platoonId: string, module: string, action: string, offset: number): string {
  const params = new URLSearchParams();
  if (platoonId) params.set('platoonId', platoonId);
  if (module) params.set('module', module);
  if (action) params.set('action', action);
  params.set('limit', String(LIMIT));
  params.set('offset', String(offset));
  return `/api/admin/activity?${params.toString()}`;
}

export default function ActivityAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [offset, setOffset] = useState(0);

  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = buildUrl(platoonFilter, moduleFilter, actionFilter, offset);
  const { data, loading, error } = useApi<ActivityResponse>(url);

  function applyFilters(newPlatoon: string, newModule: string, newAction: string) {
    setPlatoonFilter(newPlatoon);
    setModuleFilter(newModule);
    setActionFilter(newAction);
    setOffset(0);
  }

  const total = data?.total ?? 0;
  const hasNext = offset + LIMIT < total;
  const hasPrev = offset > 0;

  if (loading && !data) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load activity: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Activity log</h1>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <select
          value={platoonFilter}
          onChange={e => applyFilters(e.target.value, moduleFilter, actionFilter)}
        >
          <option value="">All platoons</option>
          {platoons?.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <select
          value={moduleFilter}
          onChange={e => applyFilters(platoonFilter, e.target.value, actionFilter)}
        >
          <option value="">All modules</option>
          {MODULES.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <select
          value={actionFilter}
          onChange={e => applyFilters(platoonFilter, moduleFilter, e.target.value)}
        >
          <option value="">All actions</option>
          {ACTIONS.map(a => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>User</th>
            <th>Platoon</th>
            <th>Module / Action</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {data?.logs.map(log => (
            <tr key={log.id}>
              <td style={{ whiteSpace: 'nowrap' }}>
                {new Date(log.createdAt).toLocaleString()}
              </td>
              <td>{log.userEmail}</td>
              <td>{log.platoonName ?? '—'}</td>
              <td>{log.module} / {log.action}</td>
              <td>{log.description ?? '—'}</td>
            </tr>
          ))}
          {data?.logs.length === 0 && (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', color: '#6b7280' }}>No activity found</td>
            </tr>
          )}
        </tbody>
      </table>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
        <button
          className="btn btn-secondary"
          disabled={!hasPrev || loading}
          onClick={() => setOffset(o => Math.max(0, o - LIMIT))}
        >
          Previous
        </button>
        <span style={{ fontSize: '0.9rem', color: '#6b7280' }}>
          {total === 0
            ? 'No results'
            : `${offset + 1}–${Math.min(offset + LIMIT, total)} of ${total}`}
        </span>
        <button
          className="btn btn-secondary"
          disabled={!hasNext || loading}
          onClick={() => setOffset(o => o + LIMIT)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
