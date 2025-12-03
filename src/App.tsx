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
import LogViewer from './components/LogViewer';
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
        </Routes>
      </Layout>
      <LogViewer />
    </Router>
  );
}

export default App;
