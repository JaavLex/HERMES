import { useState, useEffect } from 'react';
import { Plus, Route, Download, Trash2, List, MapPin, Eye, ChevronDown, ChevronRight, Truck } from 'lucide-react';
import LeafletMap from './LeafletMap';
import RouteViewerModal from './RouteViewerModal';
import RoutePlannerModal from './RoutePlannerModal';
import ConvoyPlannerModal from './ConvoyPlannerModal';
import ConvoyViewerModal from './ConvoyViewerModal';
import RouteGenerationModal from './RouteGenerationModal';
import { NATOSymbol } from './NATOSymbols';
import { wgs84ToSwiss, swissToWgs84, formatSwissCoordinates } from '../utils/swissCoordinates';
import { format } from 'date-fns';
interface MapPoint {
  id: string;
  name: string;
  type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';
  lat: number;
  lng: number;
  metadata?: string;
}

interface Route {
  id: string;
  name: string;
  type: 'PRIMARY' | 'WAITING_LOOP' | 'DECOY';
  geometry: {
    type: string;
    coordinates: [number, number][];
  };
  fromPoint?: MapPoint;
  toPoint?: MapPoint;
  avoidAreas?: AvoidArea[];
  mustGoPoints?: MustGoPoint[];
  createdAt?: string;
}

interface AvoidArea {
  id: string;
  name: string;
  bounds: [[number, number], [number, number]];
  reason: string;
}

interface MustGoPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  priority: number;
}

interface ConvoyPath {
  name: 'ALPHA' | 'BRAVO' | 'CHARLIE';
  color: string;
  coordinates: [number, number][];
  description: string;
}

interface PhaseLine {
  name: string;
  coordinates: { lat: number; lng: number }[];
  distanceFromStart: number;
  checkpoints: { path: string; lat: number; lng: number }[];
}

interface RallyPoint {
  name: string;
  lat: number;
  lng: number;
  description: string;
  distanceFromStart: number;
}

interface ConvoyItinerary {
  id: string;
  name: string;
  pen: { lat: number; lng: number; name: string };
  pec: { lat: number; lng: number; name: string };
  paths: ConvoyPath[];
  phaseLines: PhaseLine[];
  rallyPoints: RallyPoint[];
  avoidAreas: AvoidArea[];
  totalDistance: number;
  createdAt: Date | string;
}

export default function MapView() {
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [selectedLogPoint, setSelectedLogPoint] = useState<string>('');
  const [selectedILT, setSelectedILT] = useState<string>('');
  const [isAddingPoint, setIsAddingPoint] = useState(false);
  const [newPointType, setNewPointType] = useState<MapPoint['type']>('LOG_POINT');
  const [newPointName, setNewPointName] = useState('');
  const [showPointsList, setShowPointsList] = useState(false);
  const [useSwissCoords, setUseSwissCoords] = useState(false);
  const [swissEast, setSwissEast] = useState('');
  const [swissNorth, setSwissNorth] = useState('');
  const [isGeneratingRoutes, setIsGeneratingRoutes] = useState(false);
  const [isRouteGenModalOpen, setIsRouteGenModalOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
  const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState(false);
  const [isConvoyPlannerOpen, setIsConvoyPlannerOpen] = useState(false);
  const [convoys, setConvoys] = useState<ConvoyItinerary[]>([]);
  const [selectedConvoy, setSelectedConvoy] = useState<ConvoyItinerary | null>(null);
  const [isConvoyViewerOpen, setIsConvoyViewerOpen] = useState(false);

  const fetchPoints = async () => {
    console.log('Fetching points...');
    try {
      const response = await fetch('/api/points');
      console.log('Response status:', response.status);
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched points:', data);
        setPoints(data);
      } else {
        console.log('API failed, using mock data');
        // Mock data for development
        setPoints([
          { id: '1', name: 'EARL Thun', type: 'EARL', lat: 46.7588, lng: 7.6278 },
          { id: '2', name: 'LOG Point Alpha', type: 'LOG_POINT', lat: 46.9481, lng: 7.4474 },
          { id: '3', name: 'ILT Bravo', type: 'ILT', lat: 46.8182, lng: 8.2275 },
        ]);
      }
    } catch (error) {
      console.error('Error fetching points:', error);
      // Mock data
      console.log('Using fallback mock data');
      setPoints([
        { id: '1', name: 'EARL Thun', type: 'EARL', lat: 46.7588, lng: 7.6278 },
        { id: '2', name: 'LOG Point Alpha', type: 'LOG_POINT', lat: 46.9481, lng: 7.4474 },
        { id: '3', name: 'ILT Bravo', type: 'ILT', lat: 46.8182, lng: 8.2275 },
      ]);
    }
  };

  const fetchRoutes = async () => {
    try {
      const response = await fetch('/api/routes');
      if (response.ok) {
        const data = await response.json();
        setRoutes(data);
      }
    } catch (error) {
      console.error('Error fetching routes:', error);
    }
  };

  const fetchConvoys = async () => {
    console.log('Fetching convoys...');
    try {
      // Try to load from localStorage first (convoys are stored locally)
      const savedConvoys = localStorage.getItem('convoyItineraries');
      if (savedConvoys) {
        const parsed = JSON.parse(savedConvoys);
        console.log('Loaded convoys from localStorage:', parsed.length);
        setConvoys(parsed);
      }
    } catch (error) {
      console.error('Error fetching convoys:', error);
    }
  };

  const handleConvoyCreated = (convoy: ConvoyItinerary) => {
    setConvoys(prev => {
      const updated = [...prev, convoy];
      localStorage.setItem('convoyItineraries', JSON.stringify(updated));
      return updated;
    });
  };

  const deleteConvoy = (id: string) => {
    if (!confirm('Delete this convoy itinerary?')) return;
    setConvoys(prev => {
      const updated = prev.filter(c => c.id !== id);
      localStorage.setItem('convoyItineraries', JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    console.log('MapView component mounted');
    fetchPoints();
    fetchRoutes();
    fetchConvoys();
  }, []);

  useEffect(() => {
    console.log('Points updated:', points.length, points);
  }, [points]);

  const handleAddPoint = async (lat: number, lng: number) => {
    if (!newPointName.trim()) {
      alert('Please enter a point name');
      return;
    }

    // EARL restriction: only one EARL can exist
    if (newPointType === 'EARL') {
      const existingEARL = points.find(p => p.type === 'EARL');
      if (existingEARL) {
        const replace = confirm(`An EARL already exists (${existingEARL.name}). Only one EARL can exist.\n\nDo you want to replace it with the new one?`);
        if (!replace) return;
        
        // Delete the existing EARL
        try {
          await fetch(`/api/points/${existingEARL.id}`, { method: 'DELETE' });
          setPoints(prev => prev.filter(p => p.id !== existingEARL.id));
        } catch (error) {
          console.error('Error deleting existing EARL:', error);
        }
      }
    }

    try {
      const response = await fetch('/api/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPointName,
          type: newPointType,
          lat,
          lng,
        }),
      });

      if (response.ok) {
        const newPoint = await response.json();
        setPoints(prev => [...prev, newPoint]);
      } else {
        // Mock add for development
        const newPoint = {
          id: Date.now().toString(),
          name: newPointName,
          type: newPointType,
          lat,
          lng,
        };
        setPoints(prev => [...prev, newPoint]);
      }

      setNewPointName('');
      setIsAddingPoint(false);
    } catch (error) {
      console.error('Error adding point:', error);
    }
  };

  const handleAddSwissPoint = async () => {
    if (!newPointName.trim() || !swissEast.trim() || !swissNorth.trim()) {
      alert('Please enter point name and both Swiss coordinates');
      return;
    }

    // Parse Swiss coordinates - support formats like "2'571'390.44" or "2571390.44"
    const parseSwissCoord = (str: string): number => {
      // Remove all apostrophes/quotes and whitespace, keep numbers and decimal points
      const cleaned = str.replace(/['\s]/g, '');
      return parseFloat(cleaned);
    };

    const east = parseSwissCoord(swissEast);
    const north = parseSwissCoord(swissNorth);
    
    if (isNaN(east) || isNaN(north)) {
      alert('Please enter valid numeric coordinates');
      return;
    }

    // Convert Swiss coordinates to WGS84
    const { lat, lng } = swissToWgs84(east, north);
    
    // Use the existing handleAddPoint function with converted coordinates
    await handleAddPoint(lat, lng);
    
    // Clear Swiss coordinate inputs
    setSwissEast('');
    setSwissNorth('');
  };

  // Handle paste of Swiss coordinates in format "2'571'390.44, 1'142'595.76"
  const handleSwissCoordPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text').trim();
    
    // Check if it looks like a pair of coordinates (contains a comma or semicolon separator)
    if (pastedText.includes(',') || pastedText.includes(';')) {
      e.preventDefault();
      
      // Split by comma or semicolon
      const parts = pastedText.split(/[,;]/).map(s => s.trim());
      
      if (parts.length >= 2) {
        // Parse and set both coordinates
        const cleanCoord = (str: string) => str.replace(/['\s]/g, '');
        setSwissEast(cleanCoord(parts[0]));
        setSwissNorth(cleanCoord(parts[1]));
      }
    }
  };

  const deletePoint = async (pointId: string) => {
    if (!confirm('Are you sure you want to delete this point?')) return;

    try {
      const response = await fetch(`/api/points/${pointId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setPoints(prev => prev.filter(p => p.id !== pointId));
      } else {
        // Mock delete for development
        setPoints(prev => prev.filter(p => p.id !== pointId));
      }
    } catch (error) {
      console.error('Error deleting point:', error);
      // Fallback to local delete
      setPoints(prev => prev.filter(p => p.id !== pointId));
    }
  };

  const generateRoutes = async () => {
    if (!selectedLogPoint || !selectedILT) {
      alert('Please select both a LOG Point and an ILT');
      return;
    }

    // Open the route planner modal
    setIsRoutePlannerOpen(true);
  };

  const handleGenerateRoutesWithConstraints = async (avoidAreas: AvoidArea[], mustGoPoints: MustGoPoint[]) => {
    setIsGeneratingRoutes(true);
    setIsRouteGenModalOpen(true); // Open the log modal
    
    try {
      console.log('Generating realistic road-based routes with constraints...');
      console.log('Avoid areas:', avoidAreas);
      console.log('Must-go points:', mustGoPoints);
      
      const response = await fetch('/api/routes/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logPointId: selectedLogPoint,
          iltId: selectedILT,
          routeTypes: ['PRIMARY', 'WAITING_LOOP', 'DECOY'],
          avoidAreas: avoidAreas,
          mustGoPoints: mustGoPoints,
        }),
      });

      if (response.ok) {
        const newRoutes = await response.json();
        setRoutes(prev => [...prev, ...newRoutes]);
        // Modal will show completion via SSE logs
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        console.error('Error generating routes:', errorData.error);
        // Modal will show error via SSE logs
      }
    } catch (error) {
      console.error('Error generating routes:', error);
      // Modal will show error via SSE logs
    } finally {
      setIsGeneratingRoutes(false);
    }
  };

  const handleRouteGenModalClose = () => {
    setIsRouteGenModalOpen(false);
  };

  const handleRouteGenModalConfirm = () => {
    setIsRouteGenModalOpen(false);
    fetchRoutes();
  };

  const exportRoute = async (routeId: string, format: string = 'geojson') => {
    try {
      console.log(`Attempting to export route ${routeId} as ${format}`);
      const response = await fetch(`/api/routes/${routeId}/export?format=${format}`);
      console.log('Export response status:', response.status);
      console.log('Export response headers:', response.headers);
      
      if (response.ok) {
        const blob = await response.blob();
        console.log('Blob size:', blob.size, 'bytes');
        
        if (blob.size === 0) {
          alert('Export failed: Received empty file. The route may have invalid data.');
          return;
        }
        
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `route.${format}`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        // Show success message
        alert(`Route exported successfully as ${format.toUpperCase()}`);
      } else {
        let errorMessage = 'Unknown server error';
        try {
          const errorText = await response.text();
          console.log('Error response body:', errorText);
          
          // Try to parse as JSON first
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error || errorData.message || 'Server returned an error';
          } catch {
            // If not JSON, use the raw text
            errorMessage = errorText || `HTTP ${response.status}: ${response.statusText}`;
          }
        } catch {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        console.error('Export failed:', response.status, errorMessage);
        alert(`Failed to export route: ${errorMessage}\n\nTips:\n- Make sure the backend server is running\n- Check that routes exist in the database\n- Try generating routes first`);
      }
    } catch (error) {
      console.error('Network error exporting route:', error);
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      alert(`Failed to export route: ${errorMessage}\n\nTips:\n- Check if the backend server is running (npm start)\n- Make sure the API endpoint /api/routes/${routeId}/export is accessible`);
    }
  };

  const deleteRoute = async (routeId: string) => {
    if (!confirm('Are you sure you want to delete this route?')) return;

    try {
      const response = await fetch(`/api/routes/${routeId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setRoutes(prev => prev.filter(r => r.id !== routeId));
      }
    } catch (error) {
      console.error('Error deleting route:', error);
    }
  };

  const viewRoute = (route: Route) => {
    setSelectedRoute(route);
    setIsRouteModalOpen(true);
  };

  // Group routes by from/to point pairs AND route type (PRIMARY vs DECOY vs WAITING_LOOP)
  const groupedRoutes = routes.reduce((acc, route) => {
    const fromName = route.fromPoint?.name || 'Unknown';
    const toName = route.toPoint?.name || 'Unknown';
    const routeType = route.type;
    const key = `${fromName}→${toName}|${routeType}`;
    
    if (!acc[key]) {
      acc[key] = {
        fromPoint: fromName,
        toPoint: toName,
        routeType: routeType,
        routes: []
      };
    }
    acc[key].routes.push(route);
    return acc;
  }, {} as Record<string, { fromPoint: string; toPoint: string; routeType: string; routes: Route[] }>);

  // Count duplicates for numbering (same from→to AND same type)
  const pairTypeCounts: Record<string, number> = {};
  Object.entries(groupedRoutes).forEach(([key]) => {
    pairTypeCounts[key] = (pairTypeCounts[key] || 0) + 1;
  });

  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const formatRouteDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      return format(new Date(dateStr), 'dd.MM.yyyy HH:mm');
    } catch {
      return '';
    }
  };

  const logPoints = points.filter(p => p.type === 'LOG_POINT');
  const ilts = points.filter(p => p.type === 'ILT');

  return (
    <div>
      <div className="page-header">
        <h1>Swiss Logistics Overview Map</h1>
        <p>Operational points and route management across Switzerland</p>
        <p style={{ color: 'blue', fontSize: '12px' }}>Debug: Points loaded: {points.length}, Routes loaded: {routes.length}</p>
        <p style={{ color: 'green', fontSize: '12px', fontStyle: 'italic' }}>
          💡 Routes now use real road data via OSRM for realistic convoy navigation
        </p>
      </div>

      <div className="map-controls">
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setShowPointsList(!showPointsList)}
          >
            <List size={16} />
            {showPointsList ? 'Hide' : 'Show'} Points List
          </button>
          
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', border: '1px solid #ccc', padding: '8px', borderRadius: '4px' }}>
            <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Add Point Mode:</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px' }}>
              <input
                type="radio"
                checked={!useSwissCoords}
                onChange={() => setUseSwissCoords(false)}
              />
              Map Click
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px' }}>
              <input
                type="radio"
                checked={useSwissCoords}
                onChange={() => setUseSwissCoords(true)}
              />
              Swiss Coordinates
            </label>
          </div>
        </div>

        {!useSwissCoords ? (
          // Original map-click mode
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Point name..."
              value={newPointName}
              onChange={(e) => setNewPointName(e.target.value)}
              className="form-input"
              style={{ width: '150px' }}
            />
            <select
              value={newPointType}
              onChange={(e) => setNewPointType(e.target.value as MapPoint['type'])}
              className="form-select"
              style={{ width: '120px' }}
            >
              <option value="EARL">EARL</option>
              <option value="LOG_POINT">LOG Point</option>
              <option value="ILT">ILT</option>
              <option value="FAKE_ILT">Fake ILT</option>
            </select>
            <button
              className={`btn ${isAddingPoint ? 'btn-warning' : 'btn-primary'}`}
              onClick={() => setIsAddingPoint(!isAddingPoint)}
            >
              <Plus size={16} />
              {isAddingPoint ? 'Cancel Add' : 'Add Point'}
            </button>
          </div>
        ) : (
          // Swiss coordinates mode
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Point name..."
              value={newPointName}
              onChange={(e) => setNewPointName(e.target.value)}
              className="form-input"
              style={{ width: '150px' }}
            />
            <select
              value={newPointType}
              onChange={(e) => setNewPointType(e.target.value as MapPoint['type'])}
              className="form-select"
              style={{ width: '120px' }}
            >
              <option value="EARL">EARL</option>
              <option value="LOG_POINT">LOG Point</option>
              <option value="ILT">ILT</option>
              <option value="FAKE_ILT">Fake ILT</option>
            </select>
            <input
              type="text"
              placeholder="Swiss East (e.g. 2'571'390)"
              value={swissEast}
              onChange={(e) => setSwissEast(e.target.value)}
              onPaste={handleSwissCoordPaste}
              className="form-input"
              style={{ width: '180px' }}
            />
            <input
              type="text"
              placeholder="Swiss North (e.g. 1'142'595)"
              value={swissNorth}
              onChange={(e) => setSwissNorth(e.target.value)}
              onPaste={handleSwissCoordPaste}
              className="form-input"
              style={{ width: '180px' }}
            />
            <button
              className="btn btn-success"
              onClick={handleAddSwissPoint}
            >
              <MapPin size={16} />
              Add Swiss Point
            </button>
          </div>
        )}
      </div>

      {showPointsList && (
        <div className="card" style={{ marginBottom: '16px' }}>
          <div className="card-header">
            <h2 className="card-title">Operational Points List</h2>
            <p>All points with WGS84 and Swiss LV95 coordinates</p>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Name</th>
                <th>Type</th>
                <th>WGS84 Coordinates</th>
                <th>Swiss LV95 Coordinates</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {points.map(point => {
                const swissCoords = wgs84ToSwiss(point.lat, point.lng);
                return (
                  <tr key={point.id}>
                    <td style={{ textAlign: 'center', padding: '8px' }}>
                      <NATOSymbol 
                        type={point.type} 
                        size={32} 
                      />
                    </td>
                    <td><strong>{point.name}</strong></td>
                    <td>
                      <span className={`status ${
                        point.type === 'EARL' ? 'status-operational' : 
                        point.type === 'LOG_POINT' ? 'status-present' : 
                        point.type === 'ILT' ? 'status-absent' : 'status-repair'
                      }`}>
                        {point.type}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
                        <div>Lat: {point.lat.toFixed(6)}°</div>
                        <div>Lng: {point.lng.toFixed(6)}°</div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
                        <div>East: {formatSwissCoordinates(swissCoords.east, 0).split(' / ')[0]}</div>
                        <div>North: {formatSwissCoordinates(0, swissCoords.north).split(' / ')[1]}</div>
                      </div>
                    </td>
                    <td>
                      <button
                        className="btn btn-small btn-danger"
                        onClick={() => deletePoint(point.id)}
                        title="Delete point"
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {points.length === 0 && (
            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
              No operational points loaded yet.
            </div>
          )}
        </div>
      )}

      <div style={{ 
        height: '600px', 
        width: '100%', 
        border: '2px solid red',
        position: 'relative',
        backgroundColor: '#f0f0f0'
      }}>
        <div style={{ 
          position: 'absolute',
          top: '10px',
          left: '10px',
          background: 'white',
          padding: '5px',
          zIndex: 1000,
          fontSize: '12px'
        }}>
          Map Container Ready - Points: {points.length}
        </div>
        
        <LeafletMap points={points} />
      </div>

      {/* Route Generation Controls - Below Map */}
      <div className="card" style={{ marginTop: '16px', padding: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <strong style={{ marginRight: '8px' }}>🛣️ Generate Routes:</strong>
          <select
            value={selectedLogPoint}
            onChange={(e) => setSelectedLogPoint(e.target.value)}
            className="form-select"
            style={{ width: '180px' }}
          >
            <option value="">Select LOG Point...</option>
            {logPoints.map(point => (
              <option key={point.id} value={point.id}>{point.name}</option>
            ))}
          </select>
          <span style={{ fontWeight: 'bold' }}>→</span>
          <select
            value={selectedILT}
            onChange={(e) => setSelectedILT(e.target.value)}
            className="form-select"
            style={{ width: '180px' }}
          >
            <option value="">Select ILT...</option>
            {ilts.map(point => (
              <option key={point.id} value={point.id}>{point.name}</option>
            ))}
          </select>
          <button
            className="btn btn-success"
            onClick={generateRoutes}
            disabled={!selectedLogPoint || !selectedILT || isGeneratingRoutes}
            style={{ marginLeft: '8px' }}
          >
            <Route size={16} />
            {isGeneratingRoutes ? 'Generating Routes...' : 'Plan Smart Routes'}
          </button>
          
          <div style={{ borderLeft: '2px solid #4a5d23', height: '30px', margin: '0 16px' }} />
          
          <button
            className="btn btn-primary"
            onClick={() => setIsConvoyPlannerOpen(true)}
            style={{ backgroundColor: '#1e3a5f', borderColor: '#1e3a5f' }}
          >
            <Truck size={16} />
            Convoy Itinerary Planner
          </button>
        </div>
      </div>

      {routes.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Generated Routes</h2>
            <p style={{ fontSize: '12px', color: '#666' }}>{routes.length} route(s) in {Object.keys(groupedRoutes).length} group(s)</p>
          </div>
          
          <div style={{ padding: '16px' }}>
            {(() => {
              // Count how many groups have the same from→to pair AND type for numbering
              const pairTypeKey = (fromPoint: string, toPoint: string, routeType: string) => 
                `${fromPoint}→${toPoint}|${routeType}`;
              
              const pairTypeCounts: Record<string, number> = {};
              const pairTypeIndexes: Record<string, number> = {};
              
              // First pass: count duplicates
              Object.values(groupedRoutes).forEach(group => {
                const ptKey = pairTypeKey(group.fromPoint, group.toPoint, group.routeType);
                pairTypeCounts[ptKey] = (pairTypeCounts[ptKey] || 0) + 1;
              });
              
              // Sort groups: PRIMARY first, then DECOY, then WAITING_LOOP
              const sortedGroups = Object.entries(groupedRoutes).sort(([, a], [, b]) => {
                const typeOrder = { 'PRIMARY': 0, 'DECOY': 1, 'WAITING_LOOP': 2 };
                const orderA = typeOrder[a.routeType as keyof typeof typeOrder] ?? 3;
                const orderB = typeOrder[b.routeType as keyof typeof typeOrder] ?? 3;
                if (orderA !== orderB) return orderA - orderB;
                // Then by from→to name
                return `${a.fromPoint}→${a.toPoint}`.localeCompare(`${b.fromPoint}→${b.toPoint}`);
              });
              
              return sortedGroups.map(([key, group]) => {
                const ptKey = pairTypeKey(group.fromPoint, group.toPoint, group.routeType);
                
                // Track index for duplicate pairs
                if (!pairTypeIndexes[ptKey]) {
                  pairTypeIndexes[ptKey] = 1;
                }
                const currentIndex = pairTypeIndexes[ptKey];
                pairTypeIndexes[ptKey]++;
                
                const isExpanded = expandedGroups.has(key);
                const hasDuplicates = group.routes.length > 1;
                
                // Get type styling
                const typeColors: Record<string, { bg: string; text: string; label: string }> = {
                  'PRIMARY': { bg: '#22c55e', text: 'white', label: '🛡️ PRIMARY' },
                  'DECOY': { bg: '#ef4444', text: 'white', label: '🎭 DECOY' },
                  'WAITING_LOOP': { bg: '#3b82f6', text: 'white', label: '🔄 LOOP' }
                };
                const typeStyle = typeColors[group.routeType] || { bg: '#6b7280', text: 'white', label: group.routeType };
                
                // Display name with type and numbering if there are multiple groups with same endpoints+type
                const displayName = `${group.fromPoint} → ${group.toPoint}${pairTypeCounts[ptKey] > 1 ? ` #${currentIndex}` : ''}`;
                
                return (
                  <div key={key} style={{ 
                    marginBottom: '12px', 
                    border: '1px solid #d1d5db', 
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}>
                    {/* Group Header */}
                    <div 
                      onClick={() => toggleGroup(key)}
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '8px',
                        padding: '12px 16px',
                        backgroundColor: '#f9fafb',
                        cursor: 'pointer',
                        userSelect: 'none',
                        borderBottom: isExpanded ? '1px solid #d1d5db' : 'none'
                      }}
                    >
                      {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                      <span style={{ 
                        backgroundColor: typeStyle.bg, 
                        color: typeStyle.text, 
                        padding: '2px 8px', 
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 'bold'
                      }}>
                        {typeStyle.label}
                      </span>
                      <strong style={{ flex: 1 }}>{displayName}</strong>
                      <span style={{ 
                        backgroundColor: '#4b5320', 
                        color: 'white', 
                        padding: '2px 8px', 
                        borderRadius: '12px',
                        fontSize: '12px'
                      }}>
                        {group.routes.length} route{group.routes.length > 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    {/* Routes List (when expanded) */}
                    {isExpanded && (
                      <div style={{ padding: '8px' }}>
                        <table className="table" style={{ marginBottom: 0 }}>
                          <thead>
                            <tr>
                              <th>Route Name</th>
                              <th>Type</th>
                              <th>Created</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.routes.map((route, idx) => (
                              <tr key={route.id}>
                                <td>
                                  {route.name}
                                  {hasDuplicates && <span style={{ color: '#666', marginLeft: '4px' }}>#{idx + 1}</span>}
                                </td>
                                <td>
                                  <span className={`status ${route.type === 'PRIMARY' ? 'status-operational' : route.type === 'DECOY' ? 'status-repair' : 'status-present'}`}>
                                    {route.type}
                                  </span>
                                </td>
                                <td style={{ fontSize: '12px', color: '#666' }}>
                                  {formatRouteDate(route.createdAt)}
                                </td>
                                <td>
                                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                    <button
                                      className="btn btn-small btn-primary"
                                      onClick={() => viewRoute(route)}
                                      title="View route on map"
                                    >
                                      <Eye size={12} /> View
                                    </button>
                                    <button
                                      className="btn btn-small btn-secondary"
                                      onClick={() => {
                                        console.log('Exporting route:', route.id, route.name);
                                        exportRoute(route.id, 'geojson');
                                      }}
                                    >
                                      <Download size={12} /> GeoJSON
                                    </button>
                                    <button
                                      className="btn btn-small btn-secondary"
                                      onClick={() => {
                                        console.log('Exporting route:', route.id, route.name);
                                        exportRoute(route.id, 'gpx');
                                      }}
                                    >
                                      <Download size={12} /> GPX
                                    </button>
                                    <button
                                      className="btn btn-small btn-danger"
                                      onClick={() => deleteRoute(route.id)}
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* Saved Convoy Itineraries */}
      {convoys.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Truck size={20} style={{ marginRight: '8px' }} />
              Saved Convoy Itineraries
            </h2>
            <p style={{ fontSize: '12px', color: '#666' }}>{convoys.length} convoy itinerary(ies)</p>
          </div>
          
          <div style={{ padding: '16px' }}>
            {convoys.map(convoy => (
              <div 
                key={convoy.id}
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '16px',
                  marginBottom: '12px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold' }}>
                      🚛 {convoy.name || 'Unnamed Convoy'}
                    </h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
                      Created: {typeof convoy.createdAt === 'string' 
                        ? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
                        : format(convoy.createdAt, 'dd MMM yyyy HH:mm')}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-small btn-primary"
                      onClick={() => {
                        setSelectedConvoy(convoy);
                        setIsConvoyViewerOpen(true);
                      }}
                    >
                      <Eye size={12} /> View
                    </button>
                    <button
                      className="btn btn-small btn-danger"
                      onClick={() => deleteConvoy(convoy.id)}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '24px', fontSize: '13px' }}>
                  <div>
                    <span style={{ color: '#16a34a', fontWeight: 'bold' }}>🚩 PEN:</span>{' '}
                    {convoy.pen.lat.toFixed(4)}, {convoy.pen.lng.toFixed(4)}
                  </div>
                  <div>
                    <span style={{ color: '#dc2626', fontWeight: 'bold' }}>🏁 PEC:</span>{' '}
                    {convoy.pec.lat.toFixed(4)}, {convoy.pec.lng.toFixed(4)}
                  </div>
                  <div>
                    <span style={{ fontWeight: 'bold' }}>📏 Distance:</span>{' '}
                    {convoy.totalDistance.toFixed(1)} km
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px', marginTop: '8px', fontSize: '12px', color: '#666' }}>
                  <span>
                    <span style={{ backgroundColor: '#2563eb', color: 'white', padding: '2px 6px', borderRadius: '3px', marginRight: '4px' }}>ALPHA</span>
                    <span style={{ backgroundColor: '#ec4899', color: 'white', padding: '2px 6px', borderRadius: '3px', marginRight: '4px' }}>BRAVO</span>
                    <span style={{ backgroundColor: '#8b5cf6', color: 'white', padding: '2px 6px', borderRadius: '3px' }}>CHARLIE</span>
                  </span>
                  <span>• {convoy.phaseLines.length} Phase Lines</span>
                  <span>• {convoy.rallyPoints.length} Rally Points</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isAddingPoint && !useSwissCoords && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Add New Point</h2>
          </div>
          <p>Click on the map to place a new {newPointType} point named "{newPointName}"</p>
        </div>
      )}

      {/* Route Viewer Modal */}
      <RouteViewerModal
        isOpen={isRouteModalOpen}
        onClose={() => setIsRouteModalOpen(false)}
        route={selectedRoute}
      />

      {/* Route Planner Modal */}
      <RoutePlannerModal
        isOpen={isRoutePlannerOpen}
        onClose={() => setIsRoutePlannerOpen(false)}
        points={points}
        logPointId={selectedLogPoint}
        iltId={selectedILT}
        onGenerateRoutes={handleGenerateRoutesWithConstraints}
      />

      {/* Convoy Itinerary Planner Modal */}
      <ConvoyPlannerModal
        isOpen={isConvoyPlannerOpen}
        onClose={() => setIsConvoyPlannerOpen(false)}
        existingPoints={points}
        onItineraryCreated={handleConvoyCreated}
      />

      {/* Convoy Viewer Modal */}
      <ConvoyViewerModal
        isOpen={isConvoyViewerOpen}
        onClose={() => setIsConvoyViewerOpen(false)}
        convoy={selectedConvoy}
      />

      {/* Route Generation Log Modal */}
      <RouteGenerationModal
        isOpen={isRouteGenModalOpen}
        onClose={handleRouteGenModalClose}
        onConfirm={handleRouteGenModalConfirm}
      />
    </div>
  );
}
