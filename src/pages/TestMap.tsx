import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';

export default function TestMap() {
  return (
    <div style={{ 
      height: '400px', 
      width: '100%', 
      border: '3px solid blue',
      background: 'yellow'
    }}>
      <h3>Test Map Component</h3>
      <div style={{ height: '350px', width: '100%' }}>
        <MapContainer
          center={[46.8182, 8.2275]}
          zoom={8}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[46.7588, 7.6278]}>
            <Popup>
              Test marker at Thun
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
}
