import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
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
	isAddingPoint?: boolean;
	onMapClick?: (lat: number, lng: number) => void;
}

export default function LeafletMap({
	points = [],
	isAddingPoint = false,
	onMapClick,
}: LeafletMapProps) {
	const { t } = useTranslation();
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);
	const isAddingPointRef = useRef(isAddingPoint);
	const onMapClickRef = useRef(onMapClick);

	// Keep refs in sync with props
	useEffect(() => {
		isAddingPointRef.current = isAddingPoint;
		onMapClickRef.current = onMapClick;
	}, [isAddingPoint, onMapClick]);

	useEffect(() => {
		if (!mapRef.current) return;

		// Create map
		const map = L.map(mapRef.current).setView([46.8182, 8.2275], 8);

		// Add tile layer
		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution:
				'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);

		// Add click handler for adding points
		map.on('click', (e: L.LeafletMouseEvent) => {
			if (isAddingPointRef.current && onMapClickRef.current) {
				onMapClickRef.current(e.latlng.lat, e.latlng.lng);
			}
		});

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

	// Handle map locking when adding points
	useEffect(() => {
		if (!mapInstance.current) return;

		if (isAddingPoint) {
			// Lock map interactions for cleaner point placement
			mapInstance.current.dragging.disable();
			mapInstance.current.doubleClickZoom.disable();
		} else {
			// Re-enable map interactions
			mapInstance.current.dragging.enable();
			mapInstance.current.doubleClickZoom.enable();
		}
	}, [isAddingPoint]);

	// Update markers when points change
	useEffect(() => {
		if (!mapInstance.current) return;

		// Clear existing markers (you could store them in a ref to be more efficient)
		mapInstance.current.eachLayer(layer => {
			if (layer instanceof L.Marker) {
				mapInstance.current!.removeLayer(layer);
			}
		});

		// Add new markers
		points.forEach(point => {
			// Create custom NATO symbol icon
			const natoIcon = L.divIcon({
				html: createNATOSymbolHTML(
					point.type as 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT',
					32
				),
				className: 'nato-marker',
				iconSize: [32, 32],
				iconAnchor: [16, 16],
				popupAnchor: [0, -16],
			});

			L.marker([point.lat, point.lng], { icon: natoIcon })
				.addTo(mapInstance.current!)
				.bindPopup(
					`<strong>${point.name}</strong><br/>${t('map.type')}: ${
						point.type
					}<br/>${t('map.coordinates')}: ${point.lat.toFixed(
						4
					)}, ${point.lng.toFixed(4)}`
				);
		});

		console.log(`Added ${points.length} markers to map`);
	}, [points, t]);

	return (
		<div style={{ width: '100%', height: '100%', position: 'relative' }}>
			<div
				ref={mapRef}
				style={{
					width: '100%',
					height: '600px',
					cursor: isAddingPoint ? 'crosshair' : 'grab',
				}}
			/>

			{/* Adding point mode indicator */}
			{isAddingPoint && (
				<div
					style={{
						position: 'absolute',
						top: '10px',
						left: '50%',
						transform: 'translateX(-50%)',
						backgroundColor: '#f59e0b',
						color: 'white',
						padding: '10px 20px',
						borderRadius: '8px',
						fontWeight: 'bold',
						fontSize: '14px',
						boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
						zIndex: 1000,
						animation: 'pulse 2s infinite',
					}}
				>
					📍 {t('map.clickOnMapToPlacePoint')}
				</div>
			)}
		</div>
	);
}
