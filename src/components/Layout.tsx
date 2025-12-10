import { useState, useEffect } from 'react';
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
	PanelLeftClose,
	PanelLeft,
	MoreHorizontal,
	X,
} from 'lucide-react';
import Logo from '../assets/logo.svg';
import LanguageSelector from './LanguageSelector';

interface LayoutProps {
	children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
	const { t } = useTranslation();
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [isMobile, setIsMobile] = useState(false);

	useEffect(() => {
		const checkMobile = () => setIsMobile(window.innerWidth <= 768);
		checkMobile();
		window.addEventListener('resize', checkMobile);
		return () => window.removeEventListener('resize', checkMobile);
	}, []);

	// Primary nav items for mobile bottom bar (6 items - icons only)
	const primaryNavItems = [
		{ to: '/', icon: Home, label: 'nav.dashboard' },
		{ to: '/map', icon: Map, label: 'nav.map' },
		{ to: '/personnel', icon: Users, label: 'nav.personnel' },
		{ to: '/transport', icon: Truck, label: 'nav.transport' },
		{ to: '/orders', icon: ClipboardList, label: 'nav.orders' },
		{ to: '/calendar', icon: Calendar, label: 'nav.calendar' },
	];

	// Secondary nav items for mobile "more" menu
	const secondaryNavItems = [
		{ to: '/organigram', icon: Network, label: 'nav.organigram' },
		{ to: '/supplies', icon: Package, label: 'nav.supplies' },
		{ to: '/journal', icon: BookOpen, label: 'nav.journal' },
		{ to: '/activity', icon: History, label: 'nav.history' },
	];

	return (
		<div className="layout">
			<aside className={`sidebar ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
				<div className="sidebar-header">
					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							width: '100%',
						}}
					>
						{!sidebarCollapsed && (
							<div>
								<h1
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: 8,
										margin: 0,
									}}
								>
									<img src={Logo} alt="HERMES" style={{ height: 20 }} />
									{t('app.name')}
								</h1>
								<p style={{ margin: '4px 0 0 0', fontSize: 12 }}>{t('app.motto')}</p>
							</div>
						)}
						<button
							onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
							className="sidebar-toggle"
							title={
								sidebarCollapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')
							}
						>
							{sidebarCollapsed ? (
								<PanelLeft size={20} />
							) : (
								<PanelLeftClose size={20} />
							)}
						</button>
					</div>
				</div>
				<nav className="sidebar-nav">
					<ul className="nav-menu">
						{/* Desktop: Show all items */}
						{!isMobile && (
							<>
								{[...primaryNavItems, ...secondaryNavItems].map(item => (
									<li key={item.to} className="nav-item">
										<NavLink to={item.to} className="nav-link" title={t(item.label)}>
											<item.icon size={18} />
											{!sidebarCollapsed && <span>{t(item.label)}</span>}
										</NavLink>
									</li>
								))}
							</>
						)}
						{/* Mobile: Show primary items + More button */}
						{isMobile && (
							<>
								{primaryNavItems.map(item => (
									<li key={item.to} className="nav-item">
										<NavLink to={item.to} className="nav-link" title={t(item.label)}>
											<item.icon size={24} />
										</NavLink>
									</li>
								))}
								<li className="nav-item">
									<button
										className={`nav-link mobile-more-btn ${
											mobileMenuOpen ? 'active' : ''
										}`}
										onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
										title={t('nav.more')}
									>
										{mobileMenuOpen ? <X size={24} /> : <MoreHorizontal size={24} />}
									</button>
								</li>
							</>
						)}
					</ul>
				</nav>

				{/* Mobile More Menu Overlay */}
				{isMobile && mobileMenuOpen && (
					<div
						className="mobile-menu-overlay"
						onClick={() => setMobileMenuOpen(false)}
					>
						<div className="mobile-menu-popup" onClick={e => e.stopPropagation()}>
							{secondaryNavItems.map(item => (
								<NavLink
									key={item.to}
									to={item.to}
									className="mobile-menu-item"
									onClick={() => setMobileMenuOpen(false)}
								>
									<item.icon size={20} />
									<span>{t(item.label)}</span>
								</NavLink>
							))}
							<div className="mobile-menu-footer">
								<LanguageSelector variant="light" />
							</div>
						</div>
					</div>
				)}

				<div
					className="sidebar-footer"
					style={{
						padding: sidebarCollapsed ? '16px 10px' : undefined,
						fontSize: '12px',
					}}
				>
					{!sidebarCollapsed && (
						<div style={{ marginBottom: '16px' }}>
							<LanguageSelector />
						</div>
					)}
					{!sidebarCollapsed && (
						<>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									marginBottom: '8px',
									opacity: 0.7,
								}}
							>
								<Shield size={14} />
								{t('app.name')} • {t('app.motto')}
							</div>
							<div style={{ opacity: 0.7 }}>{t('app.version')}</div>
						</>
					)}
				</div>
			</aside>

			<main className={`main-content ${sidebarCollapsed ? 'main-content-collapsed' : ''}`}>{children}</main>
		</div>
	);
}
