import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
	Network,
	History,
} from 'lucide-react';
import Logo from '../assets/logo.svg';
import LanguageSelector from './LanguageSelector';

interface LayoutProps {
	children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
	const { t } = useTranslation();

	return (
		<div className="layout">
			<aside className="sidebar">
				<div className="sidebar-header">
					<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
						<div>
							<h1 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
								<img src={Logo} alt="HERMES" style={{ height: 20 }} />
								{t('app.name')}
							</h1>
							<p style={{ margin: '4px 0 0 0', fontSize: 12 }}>{t('app.motto')}</p>
						</div>
						<LanguageSelector />
					</div>
				</div>
				<nav>
					<ul className="nav-menu">
						<li className="nav-item">
							<NavLink to="/" className="nav-link">
								<Home size={16} />
								{t('nav.dashboard')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/map" className="nav-link">
								<Map size={16} />
								{t('nav.map')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/personnel" className="nav-link">
								<Users size={16} />
								{t('nav.personnel')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/organigram" className="nav-link">
								<Network size={16} />
								{t('nav.organigram')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/transport" className="nav-link">
								<Truck size={16} />
								{t('nav.transport')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/orders" className="nav-link">
								<ClipboardList size={16} />
								{t('nav.orders')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/supplies" className="nav-link">
								<Package size={16} />
								{t('nav.supplies')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/journal" className="nav-link">
								<BookOpen size={16} />
								{t('nav.journal')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/calendar" className="nav-link">
								<Calendar size={16} />
								{t('nav.calendar')}
							</NavLink>
						</li>
						<li className="nav-item">
							<NavLink to="/activity" className="nav-link">
								<History size={16} />
								{t('nav.history')}
							</NavLink>
						</li>
					</ul>
				</nav>

				<div
					style={{
						marginTop: 'auto',
						padding: '20px',
						fontSize: '12px',
						opacity: 0.7,
					}}
				>
					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							marginBottom: '8px',
						}}
					>
						<Shield size={14} />
						{t('app.name')} • {t('app.motto')}
					</div>
					<div>{t('app.version')}</div>
				</div>
			</aside>

			<main className="main-content">{children}</main>
		</div>
	);
}
