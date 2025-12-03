import { useEffect, useRef } from 'react';
import { X, MapPin, Navigation, Clock, Route as RouteIcon } from 'lucide-react';
import L from 'leaflet';
import { wgs84ToSwiss, formatSwissCoordinates } from '../utils/swissCoordinates';

// Fix Leaflet default icon paths
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface RouteViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  route: {
    id: string;
    name: string;
    type: string;
    geometry: {
      type: string;
      coordinates: [number, number][];
    };
    fromPoint?: {
      id: string;
      name: string;
      type: string;
      lat: number;
      lng: number;
    };
    toPoint?: {
      id: string;
      name: string;
      type: string;
      lat: number;
      lng: number;
    };
    avoidAreas?: Array<{
      id: string;
      name: string;
      bounds: [[number, number], [number, number]]; // SW and NE corners
      reason: string;
    }>;
    mustGoPoints?: Array<{
      id: string;
      name: string;
      lat: number;
      lng: number;
      priority: number;
    }>;
  } | null;
}

interface Waypoint {
  lat: number;
  lng: number;
  instruction?: string;
  distance?: number;
}

export default function RouteViewerModal({ isOpen, onClose, route }: RouteViewerModalProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!isOpen || !route || !mapRef.current) return;

    // Create map
    const map = L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: true
    });

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Store map instance
    mapInstance.current = map;

    // Draw the route
    if (route.geometry && route.geometry.coordinates) {
      // Convert coordinates to Leaflet format (lat, lng)
      const routeCoords = route.geometry.coordinates.map(coord => [coord[1], coord[0]] as [number, number]);
      
      // Create route line in blue
      const routeLine = L.polyline(routeCoords, {
        color: '#2563eb',
        weight: 4,
        opacity: 0.8
      }).addTo(map);

      // Fit map to route bounds
      map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });

      // Add start marker
      if (route.fromPoint) {
        const startIcon = L.divIcon({
          html: `
            <div style="background: #22c55e; color: white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
              S
            </div>
          `,
          className: 'start-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          popupAnchor: [0, -12],
        });

        L.marker([route.fromPoint.lat, route.fromPoint.lng], { icon: startIcon })
          .addTo(map)
          .bindPopup(`<strong>START: ${route.fromPoint.name}</strong><br/>Type: ${route.fromPoint.type}`);
      }

      // Add end marker
      if (route.toPoint) {
        const endIcon = L.divIcon({
          html: `
            <div style="background: #ef4444; color: white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
              E
            </div>
          `,
          className: 'end-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          popupAnchor: [0, -12],
        });

        L.marker([route.toPoint.lat, route.toPoint.lng], { icon: endIcon })
          .addTo(map)
          .bindPopup(`<strong>END: ${route.toPoint.name}</strong><br/>Type: ${route.toPoint.type}`);
      }

      // Add avoid areas (only if not a decoy route for security)
      if (route.avoidAreas && route.type !== 'DECOY') {
        route.avoidAreas.forEach((area, index) => {
          // Convert bounds to polygon coordinates
          const [[swLat, swLng], [neLat, neLng]] = area.bounds;
          const areaCoords: [number, number][] = [
            [swLat, swLng], // SW corner
            [neLat, swLng], // NW corner
            [neLat, neLng], // NE corner
            [swLat, neLng], // SE corner
            [swLat, swLng]  // Back to SW corner to close polygon
          ];
          
          L.polygon(areaCoords, {
            color: '#ef4444',
            fillColor: '#ef4444',
            fillOpacity: 0.2,
            weight: 2,
            opacity: 0.8
          }).addTo(map)
          .bindPopup(`<strong>AVOID AREA ${index + 1}</strong><br/>Name: ${area.name}<br/>Reason: ${area.reason}`);
        });
      }

      // Add must-go points (only if not a decoy route for security)
      if (route.mustGoPoints && route.type !== 'DECOY') {
        route.mustGoPoints.forEach((point, index) => {
          const mustGoIcon = L.divIcon({
            html: `
              <div style="background: #f59e0b; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 10px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                M
              </div>
            `,
            className: 'mustgo-marker',
            iconSize: [20, 20],
            iconAnchor: [10, 10],
            popupAnchor: [0, -10],
          });

          L.marker([point.lat, point.lng], { icon: mustGoIcon })
            .addTo(map)
            .bindPopup(`<strong>MUST-GO POINT ${index + 1}</strong><br/>Required waypoint`);
        });
      }

      // Only show start and end markers, no NATO symbols on modal map
    }

    // Cleanup function
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, [isOpen, route]);

  if (!isOpen || !route) return null;

  // Calculate route statistics
  const coordinates = route.geometry?.coordinates || [];
  const distance = coordinates.length > 1 ? 
    coordinates.reduce((acc, coord, i) => {
      if (i === 0) return 0;
      const prev = coordinates[i - 1];
      const curr = coord;
      // Rough distance calculation (not precise but good for display)
      const latDiff = curr[1] - prev[1];
      const lngDiff = curr[0] - prev[0];
      return acc + Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111; // Rough km conversion
    }, 0) : 0;

  // Create waypoints for itinerary
  const waypoints: Waypoint[] = coordinates.map((coord, index) => ({
    lat: coord[1],
    lng: coord[0],
    instruction: index === 0 ? 'Start point' : 
                 index === coordinates.length - 1 ? 'End point' :
                 `Waypoint ${index}`,
    distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1))
  }));

  const getRouteTypeColor = (type: string) => {
    switch (type) {
      case 'PRIMARY': return '#22c55e';
      case 'WAITING_LOOP': return '#f59e0b';
      case 'DECOY': return '#ef4444';
      default: return '#6b7280';
    }
  };

  return (
    <div className="modal-overlay" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="modal-content" style={{
        backgroundColor: 'white',
        borderRadius: '8px',
        width: '90%',
        maxWidth: '1200px',
        height: '90%',
        maxHeight: '800px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}>
        {/* Header */}
        <div className="modal-header" style={{
          padding: '20px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h2 style={{ margin: 0, color: '#1f2937', fontSize: '24px', fontWeight: 'bold' }}>
              <RouteIcon size={24} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              {route.name}
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '8px' }}>
              <span 
                className={`status route-type-badge ${route.type === 'PRIMARY' ? 'status-operational' : route.type === 'DECOY' ? 'status-repair' : 'status-present'}`}
                style={{ backgroundColor: getRouteTypeColor(route.type) }}
              >
                {route.type}
              </span>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>
                <Navigation size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                {distance.toFixed(1)} km
              </span>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>
                <Clock size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                ~{Math.round(distance * 1.5)} min (convoy speed)
              </span>
            </div>
          </div>
          <button
            className="close-button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '4px',
              color: '#6b7280'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div style={{ 
          display: 'flex', 
          flex: 1, 
          minHeight: 0 
        }}>
          {/* Map Section */}
          <div style={{ 
            flex: 2, 
            display: 'flex', 
            flexDirection: 'column',
            padding: '20px',
            paddingRight: '10px'
          }}>
            <h3 style={{ margin: '0 0 16px 0', color: '#374151', fontSize: '18px' }}>Route Visualization</h3>
            <div style={{ 
              flex: 1, 
              border: '2px solid #e5e7eb', 
              borderRadius: '8px',
              position: 'relative',
              minHeight: '400px'
            }}>
              <div ref={mapRef} style={{ width: '100%', height: '100%', borderRadius: '6px' }} />
            </div>
          </div>

          {/* Itinerary Section */}
          <div style={{ 
            flex: 1, 
            padding: '20px',
            paddingLeft: '10px',
            borderLeft: '1px solid #e5e7eb',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <h3 style={{ margin: '0 0 16px 0', color: '#374151', fontSize: '18px' }}>Route Itinerary</h3>
            
            {/* Route Summary */}
            <div className="route-summary" style={{ 
              backgroundColor: '#f9fafb', 
              padding: '16px', 
              borderRadius: '8px', 
              marginBottom: '16px',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: 'bold' }}>From:</span>
                <span className="start-location">{route.fromPoint?.name || 'Unknown'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: 'bold' }}>To:</span>
                <span className="end-location">{route.toPoint?.name || 'Unknown'}</span>
              </div>
              <div className="start-coordinates" style={{ marginBottom: '8px', fontSize: '12px', color: '#6b7280' }}>
                <strong>Start:</strong> {route.fromPoint ? 
                  `${formatSwissCoordinates(wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east, wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north)}` : 
                  'Unknown'}
              </div>
              <div className="end-coordinates" style={{ marginBottom: '8px', fontSize: '12px', color: '#6b7280' }}>
                <strong>End:</strong> {route.toPoint ? 
                  `${formatSwissCoordinates(wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).east, wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).north)}` : 
                  'Unknown'}
              </div>
              
              {/* Constraint Information - Only show for non-decoy routes */}
              {route.type !== 'DECOY' && (
                <>
                  {route.avoidAreas && route.avoidAreas.length > 0 && (
                    <div style={{ marginBottom: '8px', fontSize: '12px', color: '#ef4444' }}>
                      <strong>Avoid Areas:</strong> {route.avoidAreas.length} constraint zone(s)
                    </div>
                  )}
                  {route.mustGoPoints && route.mustGoPoints.length > 0 && (
                    <div style={{ marginBottom: '8px', fontSize: '12px', color: '#f59e0b' }}>
                      <strong>Must-Go Points:</strong> {route.mustGoPoints.length} required waypoint(s)
                    </div>
                  )}
                </>
              )}
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontWeight: 'bold' }}>Distance:</span>
                <span>{distance.toFixed(1)} km</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 'bold' }}>Est. Time:</span>
                <span>{Math.round(distance * 1.5)} min</span>
              </div>
            </div>

            {/* Constraint Details - Only show for non-decoy routes */}
            {route.type !== 'DECOY' && (route.avoidAreas?.length || route.mustGoPoints?.length) && (
              <div className="constraints-section" style={{ 
                backgroundColor: '#fef3c7', 
                padding: '16px', 
                borderRadius: '8px', 
                marginBottom: '16px',
                border: '1px solid #fbbf24'
              }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#92400e', fontSize: '16px' }}>Route Constraints</h4>
                
                {/* Avoid Areas */}
                {route.avoidAreas && route.avoidAreas.length > 0 && (
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontWeight: 'bold', color: '#ef4444', marginBottom: '8px', fontSize: '14px' }}>
                      🚫 Avoid Areas ({route.avoidAreas.length}):
                    </div>
                    {route.avoidAreas.map((area, index) => (
                      <div key={area.id} style={{ 
                        marginLeft: '16px', 
                        marginBottom: '4px', 
                        fontSize: '12px', 
                        color: '#374151' 
                      }}>
                        • Area {index + 1}: {area.name} - {area.reason}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Must-Go Points */}
                {route.mustGoPoints && route.mustGoPoints.length > 0 && (
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#f59e0b', marginBottom: '8px', fontSize: '14px' }}>
                      📍 Must-Go Points ({route.mustGoPoints.length}):
                    </div>
                    {route.mustGoPoints.map((point, index) => (
                      <div key={point.id} style={{ 
                        marginLeft: '16px', 
                        marginBottom: '4px', 
                        fontSize: '12px', 
                        color: '#374151' 
                      }}>
                        • Point {index + 1}: {point.name} - Priority {point.priority} - {formatSwissCoordinates(
                          wgs84ToSwiss(point.lat, point.lng).east, 
                          wgs84ToSwiss(point.lat, point.lng).north
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Print version of constraints - detailed for military documentation */}
            {route.type !== 'DECOY' && (route.avoidAreas?.length || route.mustGoPoints?.length) && (
              <div className="constraints-print print-only" style={{ 
                display: 'none',
                backgroundColor: '#fef3c7', 
                padding: '12px', 
                borderRadius: '6px', 
                marginBottom: '16px',
                border: '1px solid #fbbf24',
                pageBreakInside: 'avoid'
              }}>
                <h4 style={{ margin: '0 0 8px 0', color: '#92400e', fontSize: '14px', fontWeight: 'bold' }}>ROUTE CONSTRAINTS</h4>
                
                {/* Print Avoid Areas */}
                {route.avoidAreas && route.avoidAreas.length > 0 && (
                  <div style={{ marginBottom: '8px' }}>
                    <div style={{ fontWeight: 'bold', color: '#ef4444', marginBottom: '4px', fontSize: '12px' }}>
                      🚫 AVOID AREAS ({route.avoidAreas.length}):
                    </div>
                    {route.avoidAreas.map((area, index) => (
                      <div key={area.id} style={{ 
                        marginLeft: '8px', 
                        marginBottom: '2px', 
                        fontSize: '10px', 
                        color: '#000',
                        lineHeight: '1.3'
                      }}>
                        {index + 1}. <strong>{area.name}</strong> - {area.reason}
                        <div style={{ marginLeft: '12px', fontSize: '9px', color: '#666', fontStyle: 'italic' }}>
                          Boundaries: SW({area.bounds[0][0].toFixed(4)}, {area.bounds[0][1].toFixed(4)}) 
                          NE({area.bounds[1][0].toFixed(4)}, {area.bounds[1][1].toFixed(4)})
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Print Must-Go Points */}
                {route.mustGoPoints && route.mustGoPoints.length > 0 && (
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#f59e0b', marginBottom: '4px', fontSize: '12px' }}>
                      📍 MUST-GO POINTS ({route.mustGoPoints.length}):
                    </div>
                    {route.mustGoPoints.map((point, index) => (
                      <div key={point.id} style={{ 
                        marginLeft: '8px', 
                        marginBottom: '2px', 
                        fontSize: '10px', 
                        color: '#000',
                        lineHeight: '1.3'
                      }}>
                        {index + 1}. <strong>{point.name}</strong> (Priority: {point.priority})
                        <div style={{ marginLeft: '12px', fontSize: '9px', color: '#666', fontStyle: 'italic' }}>
                          Coordinates: {formatSwissCoordinates(
                            wgs84ToSwiss(point.lat, point.lng).east, 
                            wgs84ToSwiss(point.lat, point.lng).north
                          )} | WGS84: {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Waypoints */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <h4 style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '16px' }}>Route Itinerary</h4>
              
              {/* Screen version - limited waypoints */}
              <div className="waypoint-list screen-only" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {waypoints.slice(0, 10).map((waypoint, index) => {
                  const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
                  return (
                    <div 
                      key={index}
                      style={{
                        padding: '12px',
                        backgroundColor: index === 0 ? '#dcfce7' : 
                                         index === waypoints.length - 1 ? '#fecaca' : '#f3f4f6',
                        borderRadius: '6px',
                        border: '1px solid',
                        borderColor: index === 0 ? '#22c55e' : 
                                     index === waypoints.length - 1 ? '#ef4444' : '#d1d5db'
                      }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <MapPin size={14} color={
                          index === 0 ? '#22c55e' : 
                          index === waypoints.length - 1 ? '#ef4444' : '#6b7280'
                        } />
                        <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
                          {waypoint.instruction}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280', fontFamily: 'monospace' }}>
                        <div>WGS84: {waypoint.lat.toFixed(5)}, {waypoint.lng.toFixed(5)}</div>
                        <div>Swiss: {formatSwissCoordinates(swissCoords.east, swissCoords.north)}</div>
                        {waypoint.distance !== undefined && (
                          <div>Distance: {waypoint.distance.toFixed(1)} km</div>
                        )}
                      </div>
                    </div>
                  );
                })}
                
                {waypoints.length > 10 && (
                  <div style={{
                    padding: '8px',
                    textAlign: 'center',
                    color: '#6b7280',
                    fontSize: '14px',
                    fontStyle: 'italic'
                  }}>
                    ... and {waypoints.length - 10} more waypoints (all visible when printed)
                  </div>
                )}
              </div>
              
              {/* Print version - all waypoints */}
              <div className="waypoint-list print-only" style={{ display: 'none', flexDirection: 'column', gap: '6px' }}>
                {waypoints.map((waypoint, index) => {
                  const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
                  return (
                    <div 
                      key={index}
                      style={{
                        padding: '6px',
                        backgroundColor: index === 0 ? '#dcfce7' : 
                                         index === waypoints.length - 1 ? '#fecaca' : '#f3f4f6',
                        border: '1px solid',
                        borderColor: index === 0 ? '#22c55e' : 
                                     index === waypoints.length - 1 ? '#ef4444' : '#d1d5db'
                      }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                        <span style={{ fontWeight: 'bold', fontSize: '11px' }}>
                          {index + 1}. {waypoint.instruction}
                        </span>
                      </div>
                      <div style={{ fontSize: '9px', color: '#000', fontFamily: 'monospace' }}>
                        <div>Swiss: {formatSwissCoordinates(swissCoords.east, swissCoords.north)}</div>
                        {waypoint.distance !== undefined && (
                          <div>Distance: {waypoint.distance.toFixed(1)} km</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Print Button */}
            <div className="print-button-container" style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  // Create a new window for printing
                  const printWindow = window.open('', '_blank', 'width=800,height=600');
                  if (printWindow && route) {
                    const coordinates = route.geometry?.coordinates || [];
                    const distance = coordinates.length > 1 ? 
                      coordinates.reduce((acc, coord, i) => {
                        if (i === 0) return 0;
                        const prev = coordinates[i - 1];
                        const curr = coord;
                        const latDiff = curr[1] - prev[1];
                        const lngDiff = curr[0] - prev[0];
                        return acc + Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111;
                      }, 0) : 0;

                    // Select only key waypoints - start, end, and evenly spaced intermediate points
                    const maxWaypoints = 15; // Maximum total waypoints including start/end
                    const allWaypoints = coordinates.map((coord, index) => ({
                      lat: coord[1],
                      lng: coord[0],
                      originalIndex: index,
                      distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1))
                    }));

                    let selectedWaypoints = [];
                    if (allWaypoints.length <= maxWaypoints) {
                      selectedWaypoints = allWaypoints;
                    } else {
                      // Always include start and end
                      selectedWaypoints = [allWaypoints[0]];
                      
                      // Add evenly spaced intermediate points
                      const intermediateCount = maxWaypoints - 2; // Subtract start and end
                      const step = Math.floor((allWaypoints.length - 2) / intermediateCount);
                      
                      for (let i = 1; i < intermediateCount + 1; i++) {
                        const index = Math.min(i * step, allWaypoints.length - 2);
                        if (index > 0 && index < allWaypoints.length - 1) {
                          selectedWaypoints.push(allWaypoints[index]);
                        }
                      }
                      
                      // Always include end
                      selectedWaypoints.push(allWaypoints[allWaypoints.length - 1]);
                    }

                    // Add instruction labels
                    const waypoints = selectedWaypoints.map((wp, index) => ({
                      ...wp,
                      instruction: index === 0 ? 'START' : 
                                   index === selectedWaypoints.length - 1 ? 'END' :
                                   `Checkpoint ${index}`
                    }));

                    // Get route display name (clean title based on route type)
                    const getDisplayName = (routeName: string, routeType: string) => {
                      if (routeType === 'WAITING_LOOP') {
                        return 'WAITING LOOP';
                      }
                      
                      // For PRIMARY and DECOY routes, show clean "From to To" format
                      if (route.fromPoint && route.toPoint) {
                        return `${route.fromPoint.name} to ${route.toPoint.name}`;
                      }
                      
                      // Fallback: clean up the route name
                      return routeName
                        .replace(/ - (Primary Route|Decoy Route|Waiting Loop).*$/i, '')
                        .replace(/(Primary|Decoy|Waiting Loop) Route/i, 'Route')
                        .replace(/^(Primary|Decoy|Waiting Loop)\s+/i, '')
                        .trim();
                    };

                    const printContent = `
                      <!DOCTYPE html>
                      <html>
                      <head>
                        <title>Route: ${getDisplayName(route.name, route.type)}</title>
                        <meta charset="utf-8">
                        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
                        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
                        <style>
                          @page {
                            size: landscape;
                            margin: 0.3in;
                          }
                          
                          body { 
                            font-family: Arial, sans-serif; 
                            margin: 0; 
                            padding: 8px;
                            line-height: 1.2;
                            color: #000;
                            font-size: 10px;
                          }
                          
                          .header { 
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                            border-bottom: 2px solid #000; 
                            padding-bottom: 5px; 
                            margin-bottom: 8px;
                          }
                          
                          .header h1 { 
                            margin: 0; 
                            font-size: 16px;
                            font-weight: bold;
                          }
                          
                          .header .meta {
                            text-align: right;
                            font-size: 9px;
                            color: #666;
                          }
                          
                          .container {
                            display: flex;
                            gap: 12px;
                            height: calc(100vh - 60px);
                          }
                          
                          .map-section {
                            flex: 2.2;
                            display: flex;
                            flex-direction: column;
                          }
                          
                          .itinerary-section {
                            flex: 1;
                            border-left: 1px solid #000;
                            padding-left: 12px;
                            overflow-y: auto;
                          }
                          
                          .route-info { 
                            background: #f8f9fa; 
                            border: 1px solid #000; 
                            padding: 6px; 
                            margin-bottom: 8px;
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            gap: 4px;
                            font-size: 9px;
                          }
                          
                          .route-info .full-width {
                            grid-column: 1 / -1;
                          }
                          
                          .coordinates { 
                            font-weight: bold; 
                            font-size: 8px;
                            font-family: monospace;
                            color: #333;
                          }
                          
                          #map {
                            flex: 1;
                            min-height: 450px;
                            border: 1px solid #000;
                          }
                          
                          .map-caption {
                            font-size: 8px; 
                            text-align: center; 
                            color: #666; 
                            margin-top: 3px;
                            font-style: italic;
                          }
                          
                          .waypoints-title {
                            font-size: 12px;
                            font-weight: bold;
                            margin: 0 0 6px 0;
                            border-bottom: 1px solid #000;
                            padding-bottom: 3px;
                          }
                          
                          .waypoint { 
                            border: 1px solid #ccc; 
                            padding: 4px; 
                            margin-bottom: 3px;
                            font-size: 8px;
                            break-inside: avoid;
                          }
                          
                          .waypoint:first-child { 
                            background: #e8f5e8; 
                            border-color: #22c55e; 
                            font-weight: bold;
                          }
                          
                          .waypoint:last-child { 
                            background: #ffe8e8; 
                            border-color: #ef4444; 
                            font-weight: bold;
                          }
                          
                          .waypoint-header {
                            display: flex;
                            justify-content: space-between;
                            font-weight: bold;
                            margin-bottom: 2px;
                          }
                          
                          .waypoint-coords {
                            font-family: monospace;
                            font-size: 7px;
                            color: #333;
                            line-height: 1.1;
                          }
                          
                          .nav-notes {
                            margin-top: 8px; 
                            padding: 4px; 
                            border: 1px solid #ccc; 
                            background: #f9f9f9; 
                            font-size: 7px;
                          }
                          
                          @media print {
                            body { 
                              margin: 0; 
                              padding: 8px;
                              print-color-adjust: exact;
                              -webkit-print-color-adjust: exact;
                            }
                            .container { 
                              break-inside: avoid;
                              height: auto;
                              max-height: none;
                            }
                            .waypoint { break-inside: avoid; }
                            .itinerary-section { overflow-y: visible; }
                          }
                        </style>
                      </head>
                      <body>
                        <div class="header">
                          <h1>${getDisplayName(route.name, route.type)}</h1>
                          <div class="meta">
                            <div>Military Route Documentation</div>
                            <div>${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</div>
                          </div>
                        </div>
                        
                        <div class="container">
                          <div class="map-section">
                            <div class="route-info">
                              <div><strong>From:</strong> ${route.fromPoint?.name || 'Unknown'}</div>
                              <div><strong>To:</strong> ${route.toPoint?.name || 'Unknown'}</div>
                              <div><strong>Distance:</strong> ${distance.toFixed(1)} km</div>
                              <div><strong>Est. Time:</strong> ${Math.round(distance * 1.5)} min</div>
                              ${route.fromPoint ? `<div class="coordinates full-width"><strong>Start Swiss:</strong> ${formatSwissCoordinates(wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east, wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north)}</div>` : ''}
                              ${route.toPoint ? `<div class="coordinates full-width"><strong>End Swiss:</strong> ${formatSwissCoordinates(wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).east, wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).north)}</div>` : ''}
                            </div>
                            
                            ${route.type !== 'DECOY' && (route.avoidAreas?.length || route.mustGoPoints?.length) ? `
                            <div class="constraints-info" style="background: #fff3cd; border: 1px solid #fbbf24; padding: 6px; margin-bottom: 8px; font-size: 8px;">
                              <div style="font-weight: bold; margin-bottom: 4px; font-size: 9px;">🚨 ROUTE CONSTRAINTS</div>
                              
                              ${route.avoidAreas && route.avoidAreas.length > 0 ? `
                              <div style="margin-bottom: 4px;">
                                <div style="font-weight: bold; color: #dc2626;">🚫 AVOID AREAS (${route.avoidAreas.length}):</div>
                                ${route.avoidAreas.map((area, index) => `
                                  <div style="margin-left: 8px; margin-bottom: 1px; line-height: 1.2;">
                                    ${index + 1}. <strong>${area.name}</strong> - ${area.reason}
                                  </div>
                                `).join('')}
                              </div>
                              ` : ''}
                              
                              ${route.mustGoPoints && route.mustGoPoints.length > 0 ? `
                              <div>
                                <div style="font-weight: bold; color: #d97706;">📍 MUST-GO POINTS (${route.mustGoPoints.length}):</div>
                                ${route.mustGoPoints.map((point, index) => {
                                  const swissCoords = wgs84ToSwiss(point.lat, point.lng);
                                  return `
                                    <div style="margin-left: 8px; margin-bottom: 1px; line-height: 1.2;">
                                      ${index + 1}. <strong>${point.name}</strong> (Priority: ${point.priority})
                                      <br/><span style="margin-left: 12px; font-size: 7px; color: #666;">
                                        Swiss: ${formatSwissCoordinates(swissCoords.east, swissCoords.north)}
                                      </span>
                                    </div>
                                  `;
                                }).join('')}
                              </div>
                              ` : ''}
                            </div>
                            ` : ''}
                            
                            <div id="map"></div>
                            <div class="map-caption">
                              Route visualization with START (green) and END (red) markers
                            </div>
                          </div>
                          
                          <div class="itinerary-section">
                            <h3 class="waypoints-title">Itinerary (${waypoints.length} points)</h3>
                            
                            ${waypoints.map((waypoint, index) => {
                              const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
                              return `
                                <div class="waypoint">
                                  <div class="waypoint-header">
                                    <span>${index + 1}. ${waypoint.instruction}</span>
                                    <span>${waypoint.distance?.toFixed(1)} km</span>
                                  </div>
                                  <div class="waypoint-coords">
                                    Swiss: ${formatSwissCoordinates(swissCoords.east, swissCoords.north)}
                                  </div>
                                  <div class="waypoint-coords">
                                    WGS84: ${waypoint.lat.toFixed(5)}, ${waypoint.lng.toFixed(5)}
                                  </div>
                                </div>
                              `;
                            }).join('')}
                            
                            <div class="nav-notes">
                              <strong>Navigation Notes:</strong><br/>
                              • Follow blue route line on GPS<br/>
                              • Verify coordinates at checkpoints<br/>
                              • Report deviations to command<br/>
                              • Maintain convoy speed/spacing
                            </div>
                          </div>
                        </div>
                        
                        <script>
                          // Initialize map after DOM loads
                          document.addEventListener('DOMContentLoaded', function() {
                            const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${coordinates.length > 0 ? coordinates[0][1] : 46.8}, ${coordinates.length > 0 ? coordinates[0][0] : 8.2}], 10);
                            
                            // Add tile layer
                            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                              attribution: '© OpenStreetMap contributors'
                            }).addTo(map);
                            
                            // Add route line
                            const routeCoords = ${JSON.stringify(coordinates.map(coord => [coord[1], coord[0]]))};
                            if (routeCoords.length > 0) {
                              const routeLine = L.polyline(routeCoords, {
                                color: '#2563eb',
                                weight: 4,
                                opacity: 0.8
                              }).addTo(map);
                              
                              map.fitBounds(routeLine.getBounds(), { padding: [10, 10] });
                            }
                            
                            // Add start marker
                            ${route.fromPoint ? `
                              L.marker([${route.fromPoint.lat}, ${route.fromPoint.lng}], {
                                icon: L.divIcon({
                                  html: '<div style="background: #22c55e; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 2px solid white;">S</div>',
                                  iconSize: [20, 20],
                                  iconAnchor: [10, 10]
                                })
                              }).addTo(map);
                            ` : ''}
                            
                            // Add end marker
                            ${route.toPoint ? `
                              L.marker([${route.toPoint.lat}, ${route.toPoint.lng}], {
                                icon: L.divIcon({
                                  html: '<div style="background: #ef4444; color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 12px; border: 2px solid white;">E</div>',
                                  iconSize: [20, 20],
                                  iconAnchor: [10, 10]
                                })
                              }).addTo(map);
                            ` : ''}
                            
                            ${route.type !== 'DECOY' && route.avoidAreas && route.avoidAreas.length > 0 ? `
                            // Add avoid areas
                            ${route.avoidAreas.map((area) => {
                              const [[swLat, swLng], [neLat, neLng]] = area.bounds;
                              const areaCoords = [
                                [swLat, swLng], // SW corner
                                [neLat, swLng], // NW corner  
                                [neLat, neLng], // NE corner
                                [swLat, neLng], // SE corner
                                [swLat, swLng]  // Back to SW corner
                              ];
                              return `
                                L.polygon(${JSON.stringify(areaCoords)}, {
                                  color: '#ef4444',
                                  fillColor: '#ef4444',
                                  fillOpacity: 0.3,
                                  weight: 2
                                }).addTo(map).bindPopup('🚫 ${area.name}: ${area.reason}');
                              `;
                            }).join('')}
                            ` : ''}
                            
                            ${route.type !== 'DECOY' && route.mustGoPoints && route.mustGoPoints.length > 0 ? `
                            // Add must-go points  
                            ${route.mustGoPoints.map((point) => `
                              L.marker([${point.lat}, ${point.lng}], {
                                icon: L.divIcon({
                                  html: '<div style="background: #f59e0b; color: white; border-radius: 50%; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 10px; border: 2px solid white;">M</div>',
                                  iconSize: [16, 16],
                                  iconAnchor: [8, 8]
                                })
                              }).addTo(map).bindPopup('📍 ${point.name} (Priority: ${point.priority})');
                            `).join('')}
                            ` : ''}
                            
                            // Wait for map to load, then print
                            setTimeout(() => {
                              window.print();
                            }, 2000);
                          });
                        </script>
                      </body>
                      </html>
                    `;
                    
                    printWindow.document.write(printContent);
                    printWindow.document.close();
                    printWindow.focus();
                    
                    // Close the print window after printing
                    printWindow.addEventListener('afterprint', () => {
                      printWindow.close();
                    });
                  }
                }}
                style={{ width: '100%' }}
              >
                🖨️ Print Route
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Basic print styles for the modal itself */}
      <style>{`
        @media print {
          .close-button,
          .print-button-container {
            display: none !important;
          }
          
          .print-only {
            display: block !important;
          }
          
          .constraints-print {
            display: block !important;
          }
          
          .waypoint-list.print-only {
            display: flex !important;
            flex-direction: column !important;
          }
          
          .screen-only {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
