import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { createNATOSymbolHTML } from '../utils/natoSymbolsHTML';

// Fix Leaflet default icon paths
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface LeafletMapProps {
  points?: Array<{
    id: string;
    name: string;
    type: string;
    lat: number;
    lng: number;
  }>;
}

export default function LeafletMap({ points = [] }: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Create map
    const map = L.map(mapRef.current).setView([46.8182, 8.2275], 8);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Store map instance
    mapInstance.current = map;

    console.log('Manual Leaflet map created successfully!');

    // Cleanup function
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // Update markers when points change
  useEffect(() => {
    if (!mapInstance.current) return;

    // Clear existing markers (you could store them in a ref to be more efficient)
    mapInstance.current.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        mapInstance.current!.removeLayer(layer);
      }
    });

    // Add new markers
    points.forEach(point => {
      // Create custom NATO symbol icon
      const natoIcon = L.divIcon({
        html: createNATOSymbolHTML(point.type as 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT', 32),
        className: 'nato-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16],
      });

      L.marker([point.lat, point.lng], { icon: natoIcon })
        .addTo(mapInstance.current!)
        .bindPopup(`<strong>${point.name}</strong><br/>Type: ${point.type}<br/>Coordinates: ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`);
    });

    console.log(`Added ${points.length} markers to map`);
  }, [points]);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <div 
        ref={mapRef} 
        style={{ 
          width: '100%', 
          height: '600px',
          border: '2px solid green'
        }}
      />
    </div>
  );
}
