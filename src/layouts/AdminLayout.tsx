import { NavLink, Outlet } from 'react-router-dom';
import { Users, Building2, UserSquare2, Truck, Package, Boxes, ClipboardList, Activity, BarChart3, Tags } from 'lucide-react';

const links = [
  { to: '/admindash/stats', icon: BarChart3, label: 'Overview' },
  { to: '/admindash/users', icon: Users, label: 'Users' },
  { to: '/admindash/platoons', icon: Building2, label: 'Platoons' },
  { to: '/admindash/personnel', icon: UserSquare2, label: 'Personnel' },
  { to: '/admindash/vehicles', icon: Truck, label: 'Vehicles' },
  { to: '/admindash/trailers', icon: Package, label: 'Trailers' },
  { to: '/admindash/supplies', icon: Boxes, label: 'Supplies' },
  { to: '/admindash/orders', icon: ClipboardList, label: 'Orders' },
  { to: '/admindash/lookups', icon: Tags, label: 'Lookups' },
  { to: '/admindash/activity', icon: Activity, label: 'Activity' },
];

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>Admin</h2>
        <nav>
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon size={18} /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
