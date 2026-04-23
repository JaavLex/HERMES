import { useApi } from '../../hooks/useApi';

interface Stats {
  counts: { users: number; admins: number; platoons: number; personnel: number; vehicles: number; trailers: number; supplies: number; orders: number };
  recentActivity: Array<{ id: string; module: string; action: string; description: string; timestamp: string; user?: { email: string }; platoon?: { name: string } }>;
}

export default function StatsAdmin() {
  const { data, loading, error } = useApi<Stats>('/api/admin/stats');
  if (loading) return <p>Loading…</p>;
  if (error) return <p className="error">Failed to load stats: {error.message}</p>;
  if (!data) return null;
  return (
    <div>
      <h1>Overview</h1>
      <section className="stat-grid">
        {Object.entries(data.counts).map(([k, v]) => (
          <div className="stat-card" key={k}>
            <div className="stat-value">{v}</div>
            <div className="stat-label">{k}</div>
          </div>
        ))}
      </section>
      <h2>Recent activity</h2>
      <ul className="recent-activity">
        {data.recentActivity.map(a => (
          <li key={a.id}>
            <time>{new Date(a.timestamp).toLocaleString()}</time>
            <span>{a.user?.email ?? 'system'}</span>
            <span>{a.platoon?.name ?? '-'}</span>
            <span>{a.module}/{a.action}</span>
            <span>{a.description}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
