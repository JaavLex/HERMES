import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { renderToString } from 'react-dom/server';
import { NATOSymbol } from '../NATOSymbols';
import type { Route } from '../../types/route';

// Fix Leaflet default icon paths
L.Icon.Default.mergeOptions({
	iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
	iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
	shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface Props {
	route: Route;
	isOpen: boolean;
}

export default function RouteViewerMap({ route, isOpen }: Props) {
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);

	useEffect(() => {
		if (!isOpen || !mapRef.current) return;

		const map = L.map(mapRef.current, {
			zoomControl: true,
			attributionControl: true,
		});

		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution:
				'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);

		mapInstance.current = map;

		if (route.geometry?.coordinates?.length) {
			const routeCoords = route.geometry.coordinates.map(
				coord => [coord[1], coord[0]] as [number, number]
			);

			const routeLine = L.polyline(routeCoords, {
				color: '#2563eb',
				weight: 4,
				opacity: 0.8,
			}).addTo(map);

			map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });

			// Start marker — NATO PEN
			if (route.fromPoint) {
				const penSvg = renderToString(<NATOSymbol type="PEN" size={44} />);
				L.marker([route.fromPoint.lat, route.fromPoint.lng], {
					icon: L.divIcon({
						html: penSvg,
						className: '',
						iconSize: [44, 44],
						iconAnchor: [22, 44],
						popupAnchor: [0, -44],
					}),
				})
					.addTo(map)
					.bindPopup(
						`<strong>PEN: ${route.fromPoint.name}</strong><br/>Type: ${route.fromPoint.type}`
					);
			}

			// End marker — NATO PEC
			// For DECOY routes the marker sits at the actual route end (fake destination).
			const coords = route.geometry.coordinates;
			const endMarkerLocation =
				route.type === 'DECOY' && coords.length > 0
					? { lat: coords[coords.length - 1][1], lng: coords[coords.length - 1][0] }
					: route.toPoint;

			if (endMarkerLocation) {
				const pecSvg = renderToString(<NATOSymbol type="PEC" size={44} />);
				const endLabel = route.toPoint?.name ?? 'Destination';
				L.marker([endMarkerLocation.lat, endMarkerLocation.lng], {
					icon: L.divIcon({
						html: pecSvg,
						className: '',
						iconSize: [44, 44],
						iconAnchor: [22, 44],
						popupAnchor: [0, -44],
					}),
				})
					.addTo(map)
					.bindPopup(
						`<strong>PEC: ${endLabel}</strong>${
							route.toPoint ? `<br/>Type: ${route.toPoint.type}` : ''
						}`
					);
			}

			// Avoid areas — hidden for DECOY
			if (route.avoidAreas && route.type !== 'DECOY') {
				route.avoidAreas.forEach((area, index) => {
					const [[swLat, swLng], [neLat, neLng]] = area.bounds;
					const areaCoords: [number, number][] = [
						[swLat, swLng],
						[neLat, swLng],
						[neLat, neLng],
						[swLat, neLng],
						[swLat, swLng],
					];
					L.polygon(areaCoords, {
						color: '#ef4444',
						fillColor: '#ef4444',
						fillOpacity: 0.2,
						weight: 2,
						opacity: 0.8,
					})
						.addTo(map)
						.bindPopup(
							`<strong>AVOID AREA ${index + 1}</strong><br/>Name: ${area.name}<br/>Reason: ${area.reason}`
						);
				});
			}

			// Must-go points — hidden for DECOY
			if (route.mustGoPoints && route.type !== 'DECOY') {
				route.mustGoPoints.forEach((point, index) => {
					L.marker([point.lat, point.lng], {
						icon: L.divIcon({
							html: `<div style="background:#f59e0b;color:white;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:10px;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);">M</div>`,
							className: 'mustgo-marker',
							iconSize: [20, 20],
							iconAnchor: [10, 10],
							popupAnchor: [0, -10],
						}),
					})
						.addTo(map)
						.bindPopup(`<strong>MUST-GO POINT ${index + 1}</strong><br/>Required waypoint`);
				});
			}
		}

		return () => {
			if (mapInstance.current) {
				mapInstance.current.remove();
				mapInstance.current = null;
			}
		};
	}, [isOpen, route]);

	return (
		<div
			style={{
				flex: 2,
				display: 'flex',
				flexDirection: 'column',
				padding: '20px',
				paddingRight: '10px',
			}}
		>
			<div
				style={{
					flex: 1,
					border: '2px solid #e5e7eb',
					borderRadius: '8px',
					position: 'relative',
					minHeight: '400px',
				}}
			>
				<div ref={mapRef} style={{ width: '100%', height: '100%', borderRadius: '6px' }} />
			</div>
		</div>
	);
}
