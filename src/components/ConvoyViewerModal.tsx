/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react';
import { X, Printer, Download, MapPin, Radio, Users, Navigation } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { format } from 'date-fns';
import { renderToString } from 'react-dom/server';
import { NATOSymbol } from './NATOSymbols';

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

interface AvoidArea {
  id: string;
  name: string;
  bounds: [[number, number], [number, number]];
  reason: string;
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

interface Props {
  isOpen: boolean;
  onClose: () => void;
  convoy: ConvoyItinerary | null;
}

export default function ConvoyViewerModal({ isOpen, onClose, convoy }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!isOpen || !mapRef.current || !convoy) return;

    // Clean up existing map
    if (mapInstance.current) {
      mapInstance.current.remove();
      mapInstance.current = null;
    }

    // Create map
    const map = L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: false
    }).setView([convoy.pen.lat, convoy.pen.lng], 10);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(map);

    mapInstance.current = map;

    // Add PEN marker with NATO symbol - point at coordinate
    const penSvg = renderToString(<NATOSymbol type="PEN" size={44} />);
    L.marker([convoy.pen.lat, convoy.pen.lng], {
      icon: L.divIcon({
        html: penSvg,
        iconSize: [44, 44],
        iconAnchor: [22, 44] // Bottom center (pentagon point)
      })
    }).addTo(map);

    // Add PEC marker with NATO symbol - point at coordinate
    const pecSvg = renderToString(<NATOSymbol type="PEC" size={44} />);
    L.marker([convoy.pec.lat, convoy.pec.lng], {
      icon: L.divIcon({
        html: pecSvg,
        iconSize: [44, 44],
        iconAnchor: [22, 44] // Bottom center (pentagon point)
      })
    }).addTo(map);

    // Draw paths
    convoy.paths.forEach(path => {
      if (path.coordinates.length > 0) {
        const polyline = L.polyline(
          path.coordinates.map(c => [c[1], c[0]]),
          {
            color: path.color,
            weight: path.name === 'ALPHA' ? 5 : 4,
            opacity: 0.8,
            dashArray: path.name === 'CHARLIE' ? '10, 10' : undefined
          }
        ).addTo(map);
        polyline.bindPopup(`<strong>Path ${path.name}</strong><br/>${path.description}`);
      }
    });

    // Draw phase lines - single straight line cutting across all paths
    convoy.phaseLines.forEach(phaseLine => {
      if (phaseLine.coordinates.length >= 2) {
        // Draw a single straight line from first to last coordinate
        const startCoord = phaseLine.coordinates[0];
        const endCoord = phaseLine.coordinates[phaseLine.coordinates.length - 1];
        
        L.polyline(
          [[startCoord.lat, startCoord.lng], [endCoord.lat, endCoord.lng]],
          { color: '#f59e0b', weight: 3, opacity: 0.85 }
        ).addTo(map);

        // Add phase line label - clean military style
        const midLat = (startCoord.lat + endCoord.lat) / 2;
        const midLng = (startCoord.lng + endCoord.lng) / 2;
        L.marker([midLat, midLng], {
          icon: L.divIcon({
            html: `<div style="color: #b45309; font-size: 12px; font-weight: bold; text-shadow: 1px 1px 2px white, -1px -1px 2px white, 1px -1px 2px white, -1px 1px 2px white; white-space: nowrap;">PL ${phaseLine.name}</div>`,
            iconSize: [0, 0],
            iconAnchor: [20, 8]
          })
        }).addTo(map);
      }
    });

    // Draw rally points with NATO RLY symbol - point at coordinate, name below
    convoy.rallyPoints.forEach(rp => {
      const rlySvg = renderToString(<NATOSymbol type="RALLY_POINT" size={40} />);
      L.marker([rp.lat, rp.lng], {
        icon: L.divIcon({
          html: `<div style="display: flex; flex-direction: column; align-items: center; transform: translateY(-100%);">
            ${rlySvg}
            <div style="background: rgba(0,0,0,0.85); color: white; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: bold; margin-top: 2px; white-space: nowrap;">${rp.name}</div>
          </div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        })
      }).addTo(map).bindPopup(`<strong>Rally Point ${rp.name}</strong><br/>${rp.description}<br/>Distance: ${rp.distanceFromStart.toFixed(1)} km`);
    });

    // Draw avoid areas
    convoy.avoidAreas.forEach(area => {
      L.rectangle(area.bounds, {
        color: '#ef4444',
        fillColor: '#ef4444',
        fillOpacity: 0.2,
        weight: 2
      }).addTo(map).bindPopup(`🚫 ${area.name}<br/>${area.reason}`);
    });

    // Fit bounds
    const bounds = L.latLngBounds([convoy.pen.lat, convoy.pen.lng], [convoy.pec.lat, convoy.pec.lng]);
    map.fitBounds(bounds, { padding: [50, 50] });

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, [isOpen, convoy]);

  const handlePrint = () => {
    window.print();
  };

  const exportToGeoJSON = () => {
    if (!convoy) return;

    const features: any[] = [];

    // Add paths as LineStrings
    convoy.paths.forEach(path => {
      if (path.coordinates.length > 0) {
        features.push({
          type: 'Feature',
          properties: {
            name: `Path ${path.name}`,
            description: path.description,
            pathType: path.name,
            color: path.color
          },
          geometry: {
            type: 'LineString',
            coordinates: path.coordinates
          }
        });
      }
    });

    // Add PEN
    features.push({
      type: 'Feature',
      properties: { name: 'PEN (Start)', type: 'pen' },
      geometry: { type: 'Point', coordinates: [convoy.pen.lng, convoy.pen.lat] }
    });

    // Add PEC
    features.push({
      type: 'Feature',
      properties: { name: 'PEC (End)', type: 'pec' },
      geometry: { type: 'Point', coordinates: [convoy.pec.lng, convoy.pec.lat] }
    });

    // Add rally points
    convoy.rallyPoints.forEach(rp => {
      features.push({
        type: 'Feature',
        properties: { name: `Rally Point ${rp.name}`, description: rp.description, type: 'rallyPoint' },
        geometry: { type: 'Point', coordinates: [rp.lng, rp.lat] }
      });
    });

    const geojson = {
      type: 'FeatureCollection',
      properties: {
        name: convoy.name,
        totalDistance: convoy.totalDistance,
        createdAt: convoy.createdAt
      },
      features
    };

    const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `convoy-${convoy.name.replace(/\s+/g, '-').toLowerCase()}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen || !convoy) return null;

  const createdDate = typeof convoy.createdAt === 'string' 
    ? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
    : format(convoy.createdAt, 'dd MMM yyyy HH:mm');

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        width: '95vw',
        height: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#1e3a5f'
        }}>
          <div>
            <h2 style={{ margin: 0, color: 'white', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Navigation size={24} />
              {convoy.name || 'Convoy Itinerary'}
            </h2>
            <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '13px' }}>
              Created: {createdDate} • Total Distance: {convoy.totalDistance.toFixed(1)} km
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button className="btn btn-secondary" onClick={exportToGeoJSON} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Download size={16} /> Export GeoJSON
            </button>
            <button className="btn btn-secondary" onClick={handlePrint} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Printer size={16} /> Print
            </button>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '8px',
                color: 'white'
              }}
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left panel - Info */}
          <div style={{
            width: '320px',
            borderRight: '1px solid #e5e7eb',
            overflow: 'auto',
            padding: '16px',
            backgroundColor: '#f9fafb'
          }}>
            {/* Points */}
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={16} /> Start & End Points
              </h3>
              <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '12px', border: '1px solid #e5e7eb' }}>
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ color: '#16a34a', fontWeight: 'bold' }}>🚩 PEN:</span>
                  <br />
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    {convoy.pen.lat.toFixed(5)}, {convoy.pen.lng.toFixed(5)}
                  </span>
                </div>
                <div>
                  <span style={{ color: '#dc2626', fontWeight: 'bold' }}>🏁 PEC:</span>
                  <br />
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    {convoy.pec.lat.toFixed(5)}, {convoy.pec.lng.toFixed(5)}
                  </span>
                </div>
              </div>
            </div>

            {/* Paths */}
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Navigation size={16} /> Convoy Paths
              </h3>
              <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '12px', border: '1px solid #e5e7eb' }}>
                {convoy.paths.map(path => (
                  <div key={path.name} style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    marginBottom: '8px',
                    padding: '6px',
                    borderRadius: '4px',
                    backgroundColor: '#f8fafc'
                  }}>
                    <div style={{ 
                      width: '24px', 
                      height: '4px', 
                      backgroundColor: path.color,
                      borderRadius: '2px'
                    }} />
                    <span style={{ fontWeight: 'bold', fontSize: '13px' }}>{path.name}</span>
                    <span style={{ fontSize: '11px', color: '#666' }}>{path.description}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Phase Lines */}
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Radio size={16} /> Phase Lines ({convoy.phaseLines.length})
              </h3>
              <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '12px', border: '1px solid #e5e7eb', maxHeight: '150px', overflow: 'auto' }}>
                {convoy.phaseLines.map((pl, idx) => (
                  <div key={idx} style={{ 
                    fontSize: '12px', 
                    padding: '4px 0',
                    borderBottom: idx < convoy.phaseLines.length - 1 ? '1px solid #f1f5f9' : 'none'
                  }}>
                    <span style={{ 
                      backgroundColor: '#f59e0b', 
                      color: 'white', 
                      padding: '2px 6px', 
                      borderRadius: '3px',
                      marginRight: '8px',
                      fontSize: '10px',
                      fontWeight: 'bold'
                    }}>
                      PL {pl.name}
                    </span>
                    <span style={{ color: '#666' }}>{pl.distanceFromStart.toFixed(1)} km</span>
                    <span style={{ color: '#8b5cf6', marginLeft: '8px' }}>
                      📻 {pl.checkpoints.length} checkpoints
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rally Points */}
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={16} /> Rally Points ({convoy.rallyPoints.length})
              </h3>
              <div style={{ backgroundColor: 'white', borderRadius: '8px', padding: '12px', border: '1px solid #e5e7eb', maxHeight: '150px', overflow: 'auto' }}>
                {convoy.rallyPoints.map((rp, idx) => (
                  <div key={idx} style={{ 
                    fontSize: '12px', 
                    padding: '4px 0',
                    borderBottom: idx < convoy.rallyPoints.length - 1 ? '1px solid #f1f5f9' : 'none'
                  }}>
                    <span style={{ 
                      backgroundColor: '#0ea5e9', 
                      color: 'white', 
                      padding: '2px 6px', 
                      borderRadius: '3px',
                      marginRight: '8px',
                      fontSize: '10px',
                      fontWeight: 'bold'
                    }}>
                      🅿️ {rp.name}
                    </span>
                    <span style={{ color: '#666' }}>{rp.distanceFromStart.toFixed(1)} km</span>
                    <br />
                    <span style={{ color: '#888', fontSize: '11px', marginLeft: '4px' }}>
                      {rp.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Avoid Areas */}
            {convoy.avoidAreas.length > 0 && (
              <div>
                <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#dc2626' }}>
                  🚫 Avoid Areas ({convoy.avoidAreas.length})
                </h3>
                <div style={{ backgroundColor: '#fef2f2', borderRadius: '8px', padding: '12px', border: '1px solid #fecaca' }}>
                  {convoy.avoidAreas.map((area, idx) => (
                    <div key={idx} style={{ fontSize: '12px', marginBottom: '4px' }}>
                      <strong>{area.name}</strong>: {area.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right panel - Map */}
          <div style={{ flex: 1, position: 'relative' }}>
            <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
            
            {/* Map Legend */}
            <div style={{
              position: 'absolute',
              bottom: '20px',
              right: '20px',
              backgroundColor: 'white',
              padding: '12px',
              borderRadius: '8px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
              fontSize: '11px',
              zIndex: 1000
            }}>
              <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>Legend</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <div style={{ width: '20px', height: '4px', backgroundColor: '#2563eb' }}></div>
                <span>Path ALPHA (Primary)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <div style={{ width: '20px', height: '4px', backgroundColor: '#ec4899' }}></div>
                <span>Path BRAVO (Secondary)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <div style={{ width: '20px', height: '4px', backgroundColor: '#8b5cf6', borderTop: '2px dashed #8b5cf6' }}></div>
                <span>Path CHARLIE (Tertiary)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <div style={{ width: '20px', height: '2px', backgroundColor: '#f59e0b', borderTop: '2px dashed #f59e0b' }}></div>
                <span>Phase Lines</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '14px', height: '14px', backgroundColor: '#0ea5e9', borderRadius: '3px', fontSize: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>🅿️</div>
                <span>Rally Points</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
