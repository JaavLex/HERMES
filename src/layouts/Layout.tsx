import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth, useIsAdmin } from '../contexts/AuthContext';
import { APP_NAME, APP_VERSION } from '../version';
import {
	Map,
	Users,
	Package,
	BookOpen,
	Home,
	Truck,
	Shield,
	Sun,
	Moon,
	ClipboardList,
	Calendar,
	Network,
	History,
	PanelLeftClose,
	PanelLeft,
	MoreHorizontal,
	X,
	LogOut,
	Copy,
	Check,
	Settings,
	FileText,
} from 'lucide-react';
import logoSrc from '../assets/logo.svg';
import LanguageSelector from '../components/LanguageSelector';
import PlatoonSwitcher from '../components/PlatoonSwitcher';
import PlatoonManagementModal from '../components/PlatoonManagementModal';

interface LayoutProps {
	children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
	const { t } = useTranslation();
	const { user, currentPlatoon, logout } = useAuth();
	const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [isMobile, setIsMobile] = useState(false);
	const [inviteCodeCopied, setInviteCodeCopied] = useState(false);
	const [platoonModalOpen, setPlatoonModalOpen] = useState(false);

	useEffect(() => {
		const checkMobile = () => setIsMobile(window.innerWidth <= 768);
		checkMobile();
		window.addEventListener('resize', checkMobile);
		return () => window.removeEventListener('resize', checkMobile);
	}, []);

	const copyInviteCode = () => {
		if (currentPlatoon?.inviteCode) {
			navigator.clipboard.writeText(currentPlatoon.inviteCode);
			setInviteCodeCopied(true);
			setTimeout(() => setInviteCodeCopied(false), 2000);
		}
	};

	const handleLogout = async () => {
		if (confirm('Are you sure you want to log out?')) {
			await logout();
		}
	};

	const isAdmin = useIsAdmin();

	const [theme, setTheme] = useState<'light' | 'dark'>(
		(typeof document !== 'undefined' &&
			(document.documentElement.dataset.theme as 'light' | 'dark')) ||
			'light',
	);
	const toggleTheme = () => {
		const next = theme === 'light' ? 'dark' : 'light';
		document.documentElement.dataset.theme = next;
		localStorage.setItem('hermes-theme', next);
		setTheme(next);
	};

	// Primary nav items for mobile bottom bar (6 items - icons only)
	const primaryNavItems = [
		{ to: '/', icon: Home, label: 'nav.dashboard' },
		{ to: '/map', icon: Map, label: 'nav.map' },
		{ to: '/personnel', icon: Users, label: 'nav.personnel' },
		{ to: '/transport', icon: Truck, label: 'nav.transport' },
		{ to: '/orders', icon: ClipboardList, label: 'nav.orders' },
		{ to: '/calendar', icon: Calendar, label: 'nav.calendar' },
		{ to: '/recon', icon: FileText, label: 'nav.recon', desktopOnly: true },
	];

	// Secondary nav items for mobile "more" menu
	const secondaryNavItems = [
		{ to: '/organigram', icon: Network, label: 'nav.organigram' },
		{ to: '/supplies', icon: Package, label: 'nav.supplies' },
		{ to: '/journal', icon: BookOpen, label: 'nav.journal' },
		{ to: '/activity', icon: History, label: 'nav.history' },
		{ to: '/security', icon: Shield, label: 'security.title' },
		...(isAdmin ? [{ to: '/admindash', icon: Shield, label: 'admin.title' }] : []),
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
							<div
								style={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									gap: 10,
									flex: 1,
									minWidth: 0,
								}}
							>
								<div
									style={{
										width: 28,
										height: 28,
										background: 'var(--olive)',
										display: 'grid',
										placeItems: 'center',
										flexShrink: 0,
										borderRadius: 2,
									}}
								>
									<img
										src={logoSrc}
										alt="HERMES"
										style={{ width: 22, height: 22, display: 'block' }}
									/>
								</div>
								<span
									style={{
										fontWeight: 700,
										fontSize: 14,
										letterSpacing: '0.08em',
										textTransform: 'uppercase',
										fontFamily: "'IBM Plex Sans', sans-serif",
										flex: 1,
									}}
								>
									HERMES
								</span>
								{currentPlatoon && (
									<span
										style={{
											fontFamily: "'IBM Plex Mono', monospace",
											fontSize: 11,
											color: 'var(--muted)',
											letterSpacing: '0.04em',
											flexShrink: 0,
										}}
									>
										{currentPlatoon.name}
									</span>
								)}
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
								{primaryNavItems
									.filter(item => !item.desktopOnly)
									.map(item => (
										<li key={item.to} className="nav-item">
											<NavLink
												to={item.to}
												className="nav-link"
												title={t(item.label)}
											>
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
							{/* User Info Section */}
							{user && (
								<div className="mobile-menu-user-section">
									<div
										style={{
											fontSize: '10px',
											color: 'var(--muted)',
											marginBottom: '4px',
											fontWeight: 600,
											letterSpacing: '0.08em',
											textTransform: 'uppercase',
											fontFamily: "'IBM Plex Mono', monospace",
										}}
									>
										{t('auth.loggedInAs')}
									</div>
									<div
										style={{
											fontWeight: 700,
											marginBottom: '12px',
											fontSize: '15px',
											color: 'var(--text)',
										}}
									>
										{user.firstName} {user.lastName}
									</div>

									{/* Platoon Switcher */}
									{currentPlatoon && (
										<div style={{ marginBottom: '12px' }}>
											<PlatoonSwitcher />
										</div>
									)}

									{/* Platoon Management Button */}
									<button
										onClick={() => {
											setPlatoonModalOpen(true);
											setMobileMenuOpen(false);
										}}
										className="mobile-menu-btn"
										style={{
											width: '100%',
											padding: '10px 16px',
											background: 'var(--olive-soft)',
											border: '1px solid var(--olive)',
											borderRadius: '3px',
											color: 'var(--olive)',
											cursor: 'pointer',
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											gap: '8px',
											fontSize: '13px',
											fontWeight: 600,
											letterSpacing: '0.04em',
											textTransform: 'uppercase',
											fontFamily: "'IBM Plex Mono', monospace",
											marginBottom: '8px',
										}}
									>
										<Settings size={16} />
										{t('platoon.title')}
									</button>

									{/* Invite Code Section */}
									{currentPlatoon && (
										<div
											style={{
												display: 'flex',
												alignItems: 'center',
												gap: '8px',
												padding: '10px',
												background: 'var(--surface)',
												border: '1px solid var(--hairline)',
												borderRadius: '3px',
												marginBottom: '12px',
											}}
										>
											<div style={{ flex: 1, fontSize: '12px' }}>
												<div
													style={{
														color: 'var(--muted)',
														marginBottom: '4px',
														fontWeight: 600,
														fontSize: '10px',
														letterSpacing: '0.08em',
														textTransform: 'uppercase',
														fontFamily: "'IBM Plex Mono', monospace",
													}}
												>
													Invite Code
												</div>
												<div
													style={{
														fontWeight: 700,
														fontSize: '16px',
														letterSpacing: '2px',
														color: 'var(--text)',
														fontFamily: "'IBM Plex Mono', monospace",
													}}
												>
													{currentPlatoon.inviteCode}
												</div>
											</div>
											<div
												onClick={copyInviteCode}
												style={{
													padding: '8px',
													cursor: 'pointer',
													borderRadius: '3px',
													background: inviteCodeCopied
														? 'var(--olive-soft)'
														: 'var(--surface-2)',
													border: `1px solid ${inviteCodeCopied ? 'var(--olive)' : 'var(--hairline)'}`,
													color: inviteCodeCopied ? 'var(--olive)' : 'var(--text-2)',
													transition: 'all 0.15s ease',
												}}
											>
												{inviteCodeCopied ? <Check size={18} /> : <Copy size={18} />}
											</div>
										</div>
									)}

									<div
										style={{
											borderTop: '1px solid var(--hairline)',
											paddingTop: '12px',
											marginBottom: '12px',
										}}
									/>
								</div>
							)}

							{/* Secondary Nav Items */}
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

							{/* Logout Button */}
							{user && (
								<button
									onClick={() => {
										handleLogout();
										setMobileMenuOpen(false);
									}}
									className="mobile-menu-btn"
									style={{
										width: '100%',
										padding: '10px 16px',
										background: 'var(--red-soft)',
										border: '1px solid var(--red)',
										borderRadius: '3px',
										color: 'var(--red)',
										cursor: 'pointer',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										gap: '8px',
										fontSize: '13px',
										fontWeight: 600,
										letterSpacing: '0.04em',
										textTransform: 'uppercase',
										fontFamily: "'IBM Plex Mono', monospace",
										marginTop: '12px',
										gridColumn: '1 / -1',
									}}
								>
									<LogOut size={16} />
									{t('auth.logout')}
								</button>
							)}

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
					{/* Platoon Switcher */}
					{!sidebarCollapsed && user && currentPlatoon && (
						<div style={{ marginBottom: '16px' }}>
							<PlatoonSwitcher />
						</div>
					)}
					{/* Platoon Info & Invite Code */}
					{!sidebarCollapsed && user && currentPlatoon && (
						<div
							style={{
								marginBottom: '16px',
								padding: '12px',
								background: 'rgba(255,255,255,0.05)',
								borderRadius: '8px',
							}}
						>
							<div
								style={{
									marginBottom: '8px',
									fontSize: '11px',
									opacity: 0.7,
									textTransform: 'uppercase',
								}}
							>
								{t('platoon.name')}
							</div>
							<div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
								{currentPlatoon.name}
							</div>
							<div style={{ fontSize: '11px', opacity: 0.7, marginBottom: '4px' }}>
								{t('platoon.inviteCode')}
							</div>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									padding: '8px',
									background: 'rgba(255,255,255,0.1)',
									borderRadius: '6px',
									cursor: 'pointer',
									fontFamily: 'monospace',
									fontWeight: 'bold',
									letterSpacing: '2px',
								}}
								onClick={copyInviteCode}
								title="Click to copy"
							>
								<span style={{ flex: 1 }}>{currentPlatoon.inviteCode}</span>
								{inviteCodeCopied ? (
									<Check size={16} color="var(--success)" />
								) : (
									<Copy size={16} />
								)}
							</div>
						</div>
					)}{' '}
					{/* User Info & Actions */}
					{!sidebarCollapsed && user && (
						<div style={{ marginBottom: '16px' }}>
							{/* Avatar + name row */}
							<div
								style={{
									display: 'flex',
									gap: 10,
									alignItems: 'center',
									marginBottom: 10,
								}}
							>
								<div
									style={{
										width: 32,
										height: 32,
										flexShrink: 0,
										background: 'var(--surface-2)',
										border: '1px solid var(--hairline)',
										display: 'grid',
										placeItems: 'center',
										fontWeight: 700,
										fontSize: 12,
										color: 'var(--text-2)',
										fontFamily: "'IBM Plex Mono', monospace",
									}}
								>
									{(user.firstName?.[0] ?? '') + (user.lastName?.[0] ?? '')}
								</div>
								<div style={{ flex: 1, minWidth: 0 }}>
									<div
										style={{
											fontWeight: 600,
											fontSize: 13,
											color: 'var(--text)',
											whiteSpace: 'nowrap',
											overflow: 'hidden',
											textOverflow: 'ellipsis',
										}}
									>
										{user.firstName} {user.lastName}
									</div>
								</div>
								{/* Theme toggle */}
								<button
									className="btn-icon"
									onClick={toggleTheme}
									title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}
									style={{ flexShrink: 0 }}
								>
									{theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
								</button>
							</div>
							<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
								<button
									onClick={() => setPlatoonModalOpen(true)}
									style={{
										width: '100%',
										padding: '8px 12px',
										background: 'rgba(212, 175, 55, 0.15)',
										border: '1px solid rgba(212, 175, 55, 0.4)',
										borderRadius: '6px',
										color: '#d4af37',
										cursor: 'pointer',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										gap: '8px',
										fontSize: '13px',
										fontWeight: '500',
									}}
								>
									<Settings size={14} />
									{t('platoon.title')}
								</button>
								<button
									onClick={handleLogout}
									style={{
										width: '100%',
										padding: '8px 12px',
										background: 'rgba(255,0,0,0.1)',
										border: '1px solid rgba(255,0,0,0.3)',
										borderRadius: '6px',
										color: 'var(--error)',
										cursor: 'pointer',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										gap: '8px',
										fontSize: '13px',
										fontWeight: '500',
									}}
								>
									<LogOut size={14} />
									{t('auth.logout')}
								</button>
							</div>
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
								{APP_NAME.toUpperCase()} • {t('app.motto')}
							</div>
							<div style={{ opacity: 0.7 }}>{APP_VERSION}</div>
						</>
					)}
				</div>
			</aside>

			<main
				className={`main-content ${
					sidebarCollapsed ? 'main-content-collapsed' : ''
				}`}
			>
				{children}
			</main>

			<PlatoonManagementModal
				isOpen={platoonModalOpen}
				onClose={() => setPlatoonModalOpen(false)}
			/>
		</div>
	);
}
