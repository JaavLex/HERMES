import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LookupsProvider } from './contexts/LookupsContext';
import {
	MemberVaultProvider,
	useMemberVault,
} from './contexts/MemberVaultContext';
import { AdminGuard } from './components/admin/AdminGuard';
import AdminLayout from './layouts/AdminLayout';
import { SplashScreen } from './components/SplashScreen';
import Layout from './layouts/Layout';
import { AuthPage } from './pages/AuthPage';
import NoPlatoonPage from './pages/NoPlatoonPage';
import Dashboard from './pages/Dashboard';
import MapView from './pages/MapView';
import TestMap from './pages/TestMap';
import PersonnelManager from './pages/PersonnelManager';
import TransportCentral from './pages/TransportCentral';
import SuppliesManager from './pages/SuppliesManager';
import LogisticalOrders from './pages/LogisticalOrders';
import JournalManager from './pages/JournalManager';
import CalendarView from './pages/CalendarView';
import Organigram from './pages/Organigram';
import ReconReports from './pages/ReconReports';
import ActivityLogViewer from './components/ActivityLogViewer';
import Watermark from './components/Watermark';
import SecuritySettings from './pages/SecuritySettings';
import RecoverVault from './pages/RecoverVault';
import StatsAdmin from './pages/admin/StatsAdmin';
import UsersAdmin from './pages/admin/UsersAdmin';
import PlatoonsAdmin from './pages/admin/PlatoonsAdmin';
import PersonnelAdmin from './pages/admin/PersonnelAdmin';
import VehiclesAdmin from './pages/admin/VehiclesAdmin';
import TrailersAdmin from './pages/admin/TrailersAdmin';
import SuppliesAdmin from './pages/admin/SuppliesAdmin';
import OrdersAdmin from './pages/admin/OrdersAdmin';
import LookupsAdmin from './pages/admin/LookupsAdmin';
import ActivityAdmin from './pages/admin/ActivityAdmin';
import './App.css';

function App() {
	const [showSplash, setShowSplash] = useState(true);

	if (showSplash) {
		return <SplashScreen onComplete={() => setShowSplash(false)} />;
	}

	return (
		<MemberVaultProvider>
		<AuthProvider>
			<LookupsProvider>
				<AuthGuard>
					<Router>
					<Routes>
						<Route
							path="/admindash"
							element={
								<AdminGuard>
									<AdminLayout />
								</AdminGuard>
							}
						>
							<Route index element={<Navigate to="stats" replace />} />
							<Route path="stats" element={<StatsAdmin />} />
							<Route path="users" element={<UsersAdmin />} />
							<Route path="platoons" element={<PlatoonsAdmin />} />
							<Route path="personnel" element={<PersonnelAdmin />} />
							<Route path="vehicles" element={<VehiclesAdmin />} />
							<Route path="trailers" element={<TrailersAdmin />} />
							<Route path="supplies" element={<SuppliesAdmin />} />
							<Route path="orders" element={<OrdersAdmin />} />
							<Route path="lookups" element={<LookupsAdmin />} />
							<Route path="activity" element={<ActivityAdmin />} />
						</Route>
						<Route
							path="/*"
							element={
								<Layout>
									<Routes>
										<Route path="/" element={<Dashboard />} />
										<Route path="/map" element={<MapView />} />
										<Route path="/test-map" element={<TestMap />} />
										<Route path="/personnel" element={<PersonnelManager />} />
										<Route path="/organigram" element={<Organigram />} />
										<Route path="/recon" element={<ReconReports />} />
										<Route path="/transport" element={<TransportCentral />} />
										<Route path="/orders" element={<LogisticalOrders />} />
										<Route path="/supplies" element={<SuppliesManager />} />
										<Route path="/journal" element={<JournalManager />} />
										<Route path="/calendar" element={<CalendarView />} />
										<Route path="/activity" element={<ActivityLogPage />} />
										<Route path="/security" element={<SecuritySettings />} />
									</Routes>
								</Layout>
							}
						/>
					</Routes>
					</Router>
				</AuthGuard>
			</LookupsProvider>
		</AuthProvider>
		</MemberVaultProvider>
	);
}

// Auth guard to show login if not authenticated
function AuthGuard({ children }: { children: React.ReactNode }) {
	const { user, currentPlatoon, loading } = useAuth();
	const vault = useMemberVault();
	useEffect(() => {
		// Whenever the active platoon changes (from /verify on mount, or
		// switchPlatoon, or join), re-bind the member vault so
		// `useMemberVault().platoonKey` reflects the current platoon's
		// master key. If the keypair isn't unlocked yet (page reload after
		// session-cookie auth), bind will resolve to 'locked' and the user
		// will be prompted to unlock when they touch encrypted content.
		(async () => {
			await vault.bindPlatoon(currentPlatoon?.id ?? null);
		})();
		// vault.bindPlatoon is stable (useCallback); referenced via vault.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [currentPlatoon?.id]);

	if (loading) {
		return (
			<div
				style={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					minHeight: '100vh',
					background: 'var(--background-secondary)',
				}}
			>
				<div style={{ textAlign: 'center' }}>
					<div
						style={{
							width: '60px',
							height: '60px',
							border: '4px solid rgba(0,0,0,0.1)',
							borderTop: '4px solid var(--military-olive)',
							borderRadius: '50%',
							margin: '0 auto 16px',
							animation: 'spin 1s linear infinite',
						}}
					/>
					<p style={{ color: 'var(--text-secondary)' }}>Loading HERMES...</p>
				</div>
			</div>
		);
	}

	if (!user) {
		// Allow the unauthenticated recovery flow at /recover-vault. The
		// rest of the app still routes through AuthPage when no session.
		if (
			typeof window !== 'undefined' &&
			window.location.pathname.startsWith('/recover-vault')
		) {
			return <RecoverVault />;
		}
		return <AuthPage />;
	}

	if (!currentPlatoon) {
		return (
			<>
				<Watermark />
				<NoPlatoonPage />
			</>
		);
	}

	return (
		<>
			<Watermark />
			{children}
		</>
	);
}

// Wrapper component for Activity Log page
function ActivityLogPage() {
	return (
		<div className="page-container">
			<div className="page-header">
				<h1>Activity Log</h1>
				<p>Track all changes and modifications across all modules</p>
			</div>
			<div style={{ height: 'calc(100vh - 180px)' }}>
				<ActivityLogViewer limit={100} />
			</div>
		</div>
	);
}

export default App;
