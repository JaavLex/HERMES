import { useState } from 'react';
import { useApi } from '../../hooks/useApi';

interface Platoon {
  id: string;
  name: string;
}

interface Order {
  id: string;
  platoonId: string;
  orderDate: string;
  platoonName: string;
  company?: string;
  personInChargeName: string;
  status: string;
  orderItems: string;
  platoon: Platoon;
}

function itemCount(orderItems: string): number {
  try {
    const parsed = JSON.parse(orderItems);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export default function OrdersAdmin() {
  const [platoonFilter, setPlatoonFilter] = useState('');
  const { data: platoons } = useApi<Platoon[]>('/api/admin/platoons');
  const url = `/api/admin/orders${platoonFilter ? `?platoonId=${platoonFilter}` : ''}`;
  const { data: orders, loading, error } = useApi<Order[]>(url);

  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load orders: {error.message}</p>;

  return (
    <div>
      <div className="page-toolbar">
        <h1>Orders</h1>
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
            <th>Date</th>
            <th>Recipient</th>
            <th>Status</th>
            <th>Items</th>
            <th>Platoon</th>
          </tr>
        </thead>
        <tbody>
          {orders?.map(o => (
            <tr key={o.id}>
              <td>{new Date(o.orderDate).toLocaleDateString()}</td>
              <td>
                {o.personInChargeName}
                {(o.platoonName || o.company) && (
                  <span style={{ color: '#6b7280', marginLeft: 4 }}>
                    ({[o.platoonName, o.company].filter(Boolean).join('/')})
                  </span>
                )}
              </td>
              <td>{o.status}</td>
              <td>{itemCount(o.orderItems)}</td>
              <td>{o.platoon.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
