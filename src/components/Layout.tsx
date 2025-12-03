import { NavLink } from 'react-router-dom';
import { 
  Map, 
  Users, 
  Package, 
  BookOpen, 
  Home,
  Truck,
  Shield,
  ClipboardList,
  Calendar,
  Network
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>🇨🇭 SwissLog</h1>
          <p>Military Logistics Manager</p>
        </div>
        <nav>
          <ul className="nav-menu">
            <li className="nav-item">
              <NavLink to="/" className="nav-link">
                <Home size={16} />
                Dashboard
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/map" className="nav-link">
                <Map size={16} />
                Logistics Map
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/personnel" className="nav-link">
                <Users size={16} />
                Personnel
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/organigram" className="nav-link">
                <Network size={16} />
                Organigram
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/transport" className="nav-link">
                <Truck size={16} />
                Transport Central
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/orders" className="nav-link">
                <ClipboardList size={16} />
                Logistical Orders
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/supplies" className="nav-link">
                <Package size={16} />
                Supply Inventory
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/journal" className="nav-link">
                <BookOpen size={16} />
                Company Journal
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/calendar" className="nav-link">
                <Calendar size={16} />
                Mission Calendar
              </NavLink>
            </li>
          </ul>
        </nav>
        
        <div style={{ marginTop: 'auto', padding: '20px', fontSize: '12px', opacity: 0.7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Shield size={14} />
            Swiss Army Supply Platoon
          </div>
          <div>Logistics Management System v1.0</div>
        </div>
      </aside>
      
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
