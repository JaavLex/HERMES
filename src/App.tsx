import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SplashScreen } from './components/SplashScreen';
import { AuthPage } from './components/AuthPage';
import NoPlatoonPage from './components/NoPlatoonPage';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import MapView from './components/MapView';
import TestMap from './components/TestMap';
import PersonnelManager from './components/PersonnelManager';
import TransportCentral from './components/TransportCentral';
import SuppliesManager from './components/SuppliesManager';
import LogisticalOrders from './components/LogisticalOrders';
import JournalManager from './components/JournalManager';
import CalendarView from './components/CalendarView';
import Organigram from './components/Organigram';
import ActivityLogViewer from './components/ActivityLogViewer';
import ReconReports from './components/ReconReports';
import './App.css';

function App() {
	const [showSplash, setShowSplash] = useState(true);

	if (showSplash) {
		return <SplashScreen onComplete={() => setShowSplash(false)} />;
	}

	return (
		<AuthProvider>
			<AuthGuard>
				<Router>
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
						</Routes>
					</Layout>
				</Router>
			</AuthGuard>
		</AuthProvider>
	);
}

// Auth guard to show login if not authenticated
function AuthGuard({ children }: { children: React.ReactNode }) {
	const { user, currentPlatoon, loading } = useAuth();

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
		return <AuthPage />;
	}

	if (!currentPlatoon) {
		return <NoPlatoonPage />;
	}

	return <>{children}</>;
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
