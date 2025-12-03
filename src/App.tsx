import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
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
import './App.css';

function App() {
	return (
		<Router>
			<Layout>
				<Routes>
					<Route path="/" element={<Dashboard />} />
					<Route path="/map" element={<MapView />} />
					<Route path="/test-map" element={<TestMap />} />
					<Route path="/personnel" element={<PersonnelManager />} />
					<Route path="/organigram" element={<Organigram />} />
					<Route path="/transport" element={<TransportCentral />} />
					<Route path="/orders" element={<LogisticalOrders />} />
					<Route path="/supplies" element={<SuppliesManager />} />
					<Route path="/journal" element={<JournalManager />} />
					<Route path="/calendar" element={<CalendarView />} />
					<Route path="/activity" element={<ActivityLogPage />} />
				</Routes>
			</Layout>
		</Router>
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
