import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../i18n';
import {
	X,
	MapPin,
	Navigation,
	Clock,
	Route as RouteIcon,
	Printer,
} from 'lucide-react';
import L from 'leaflet';
import { renderToString } from 'react-dom/server';
import { wgs84ToSwiss, formatSwissCoordinates } from '../utils/swissCoordinates';
import { NATOSymbol } from './NATOSymbols';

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

export default function RouteViewerModal({
	isOpen,
	onClose,
	route,
}: RouteViewerModalProps) {
	const { t } = useTranslation();
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);

	useEffect(() => {
		if (!isOpen || !route || !mapRef.current) return;

		// Create map
		const map = L.map(mapRef.current, {
			zoomControl: true,
			attributionControl: true,
		});

		// Add tile layer
		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution:
				'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		}).addTo(map);

		// Store map instance
		mapInstance.current = map;

		// Draw the route
		if (route.geometry && route.geometry.coordinates) {
			// Convert coordinates to Leaflet format (lat, lng)
			const routeCoords = route.geometry.coordinates.map(
				coord => [coord[1], coord[0]] as [number, number]
			);

			// Create route line in blue
			const routeLine = L.polyline(routeCoords, {
				color: '#2563eb',
				weight: 4,
				opacity: 0.8,
			}).addTo(map);

			// Fit map to route bounds
			map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });

			// Add start marker with NATO PEN symbol
			if (route.fromPoint) {
				const penSvg = renderToString(<NATOSymbol type="PEN" size={44} />);
				const startIcon = L.divIcon({
					html: penSvg,
					className: '',
					iconSize: [44, 44],
					iconAnchor: [22, 44], // Bottom center (pentagon point)
					popupAnchor: [0, -44],
				});

				L.marker([route.fromPoint.lat, route.fromPoint.lng], { icon: startIcon })
					.addTo(map)
					.bindPopup(
						`<strong>PEN: ${route.fromPoint.name}</strong><br/>Type: ${route.fromPoint.type}`
					);
			}

			// Add end marker with NATO PEC symbol
			// For DECOY routes, place marker at the END of the route geometry (fake destination)
			// For other routes, place at the toPoint location
			const endMarkerLocation =
				route.type === 'DECOY' && route.geometry.coordinates.length > 0
					? {
							lat: route.geometry.coordinates[
								route.geometry.coordinates.length - 1
							][1],
							lng: route.geometry.coordinates[
								route.geometry.coordinates.length - 1
							][0],
					  }
					: route.toPoint;

			if (endMarkerLocation) {
				const pecSvg = renderToString(<NATOSymbol type="PEC" size={44} />);
				const endIcon = L.divIcon({
					html: pecSvg,
					className: '',
					iconSize: [44, 44],
					iconAnchor: [22, 44], // Bottom center (pentagon point)
					popupAnchor: [0, -44],
				});

				// For DECOY, show the "official" destination name but marker is at fake location
				const endLabel = route.toPoint?.name || 'Destination';
				L.marker([endMarkerLocation.lat, endMarkerLocation.lng], { icon: endIcon })
					.addTo(map)
					.bindPopup(
						`<strong>PEC: ${endLabel}</strong>${
							route.toPoint ? `<br/>Type: ${route.toPoint.type}` : ''
						}`
					);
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
						[swLat, swLng], // Back to SW corner to close polygon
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
							`<strong>AVOID AREA ${index + 1}</strong><br/>Name: ${
								area.name
							}<br/>Reason: ${area.reason}`
						);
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
						.bindPopup(
							`<strong>MUST-GO POINT ${index + 1}</strong><br/>Required waypoint`
						);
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
	const distance =
		coordinates.length > 1
			? coordinates.reduce((acc, coord, i) => {
					if (i === 0) return 0;
					const prev = coordinates[i - 1];
					const curr = coord;
					// Rough distance calculation (not precise but good for display)
					const latDiff = curr[1] - prev[1];
					const lngDiff = curr[0] - prev[0];
					return acc + Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111; // Rough km conversion
			  }, 0)
			: 0;

	// Create waypoints for itinerary
	const waypoints: Waypoint[] = coordinates.map((coord, index) => ({
		lat: coord[1],
		lng: coord[0],
		instruction:
			index === 0
				? t('map.routeViewer.startPoint')
				: index === coordinates.length - 1
				? t('map.routeViewer.endPoint')
				: `${t('map.routeViewer.waypoint')} ${index}`,
		distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1)),
	}));

	const getRouteTypeColor = (type: string) => {
		switch (type) {
			case 'PRIMARY':
				return '#22c55e';
			case 'WAITING_LOOP':
				return '#f59e0b';
			case 'DECOY':
				return '#ef4444';
			default:
				return '#6b7280';
		}
	};

	return (
		<div
			className="modal-overlay"
			style={{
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
				padding: '20px',
			}}
		>
			<div
				className="modal-content"
				style={{
					backgroundColor: 'white',
					borderRadius: '8px',
					width: '90%',
					maxWidth: '1200px',
					height: '90%',
					maxHeight: '800px',
					display: 'flex',
					flexDirection: 'column',
					boxShadow:
						'0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
				}}
			>
				{/* Header */}
				<div
					className="modal-header"
					style={{
						padding: '20px',
						borderBottom: '1px solid #e5e7eb',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
					}}
				>
					<div>
						<h2
							style={{
								margin: 0,
								color: '#1f2937',
								fontSize: '24px',
								fontWeight: 'bold',
							}}
						>
							<RouteIcon
								size={24}
								style={{ marginRight: '8px', verticalAlign: 'middle' }}
							/>
							{route.name}
						</h2>
						<div
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: '16px',
								marginTop: '8px',
							}}
						>
							<span
								className={`status route-type-badge ${
									route.type === 'PRIMARY'
										? 'status-operational'
										: route.type === 'DECOY'
										? 'status-repair'
										: 'status-present'
								}`}
								style={{ backgroundColor: getRouteTypeColor(route.type) }}
							>
								{t(`map.routeTypes.${route.type}`)}
							</span>
							<span style={{ color: '#6b7280', fontSize: '14px' }}>
								<Navigation
									size={14}
									style={{ marginRight: '4px', verticalAlign: 'middle' }}
								/>
								{distance.toFixed(1)} km
							</span>
							<span style={{ color: '#6b7280', fontSize: '14px' }}>
								<Clock
									size={14}
									style={{ marginRight: '4px', verticalAlign: 'middle' }}
								/>
								~{Math.round(distance * 1.5)} min ({t('map.routeViewer.convoySpeed')}
								)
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
							color: '#6b7280',
						}}
						onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
						onMouseLeave={e =>
							(e.currentTarget.style.backgroundColor = 'transparent')
						}
					>
						<X size={24} />
					</button>
				</div>

				{/* Content */}
				<div
					style={{
						display: 'flex',
						flex: 1,
						minHeight: 0,
					}}
				>
					{/* Map Section */}
					<div
						style={{
							flex: 2,
							display: 'flex',
							flexDirection: 'column',
							padding: '20px',
							paddingRight: '10px',
						}}
					>
						<h3 style={{ margin: '0 0 16px 0', color: '#374151', fontSize: '18px' }}>
							{t('map.routeViewer.routeVisualization')}
						</h3>
						<div
							style={{
								flex: 1,
								border: '2px solid #e5e7eb',
								borderRadius: '8px',
								position: 'relative',
								minHeight: '400px',
							}}
						>
							<div
								ref={mapRef}
								style={{ width: '100%', height: '100%', borderRadius: '6px' }}
							/>
						</div>
					</div>

					{/* Itinerary Section */}
					<div
						style={{
							flex: 1,
							padding: '20px',
							paddingLeft: '10px',
							borderLeft: '1px solid #e5e7eb',
							display: 'flex',
							flexDirection: 'column',
						}}
					>
						<h3 style={{ margin: '0 0 16px 0', color: '#374151', fontSize: '18px' }}>
							{t('map.routeViewer.routeItinerary')}
						</h3>

						{/* Route Summary */}
						<div
							className="route-summary"
							style={{
								backgroundColor: '#f9fafb',
								padding: '16px',
								borderRadius: '8px',
								marginBottom: '16px',
								border: '1px solid #e5e7eb',
							}}
						>
							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									marginBottom: '8px',
								}}
							>
								<span style={{ fontWeight: 'bold' }}>
									{t('map.routeViewer.from')}:
								</span>
								<span className="start-location">
									{route.fromPoint?.name || t('map.routeViewer.unknown')}
								</span>
							</div>
							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									marginBottom: '8px',
								}}
							>
								<span style={{ fontWeight: 'bold' }}>
									{t('map.routeViewer.to')}:
								</span>
								<span className="end-location">
									{route.toPoint?.name || t('map.routeViewer.unknown')}
								</span>
							</div>
							<div
								className="start-coordinates"
								style={{ marginBottom: '8px', fontSize: '12px', color: '#6b7280' }}
							>
								<strong>{t('map.routeViewer.start')}:</strong>{' '}
								{route.fromPoint
									? `${formatSwissCoordinates(
											wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east,
											wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north
									  )}`
									: 'Unknown'}
							</div>
							<div
								className="end-coordinates"
								style={{ marginBottom: '8px', fontSize: '12px', color: '#6b7280' }}
							>
								<strong>{t('map.routeViewer.end')}:</strong>{' '}
								{(() => {
									// For DECOY routes, show coordinates of actual route end (fake destination)
									if (
										route.type === 'DECOY' &&
										route.geometry?.coordinates?.length > 0
									) {
										const endCoord =
											route.geometry.coordinates[
												route.geometry.coordinates.length - 1
											];
										const endLat = endCoord[1];
										const endLng = endCoord[0];
										return formatSwissCoordinates(
											wgs84ToSwiss(endLat, endLng).east,
											wgs84ToSwiss(endLat, endLng).north
										);
									}
									// For other routes, show toPoint coordinates
									if (route.toPoint) {
										return formatSwissCoordinates(
											wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).east,
											wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).north
										);
									}
									return t('map.routeViewer.unknown');
								})()}
							</div>

							{/* Constraint Information - Only show for non-decoy routes */}
							{route.type !== 'DECOY' && (
								<>
									{route.avoidAreas && route.avoidAreas.length > 0 && (
										<div
											style={{
												marginBottom: '8px',
												fontSize: '12px',
												color: '#ef4444',
											}}
										>
											<strong>{t('map.avoidAreas')}:</strong>{' '}
											{route.avoidAreas.length}{' '}
											{t('map.routeViewer.constraintZones')}
										</div>
									)}
									{route.mustGoPoints && route.mustGoPoints.length > 0 && (
										<div
											style={{
												marginBottom: '8px',
												fontSize: '12px',
												color: '#f59e0b',
											}}
										>
											<strong>{t('map.routePlanner.mustGoPoint')}:</strong>{' '}
											{route.mustGoPoints.length}{' '}
											{t('map.routeViewer.requiredWaypoints')}
										</div>
									)}
								</>
							)}

							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									marginBottom: '8px',
								}}
							>
								<span style={{ fontWeight: 'bold' }}>
									{t('map.routeViewer.distance')}:
								</span>
								<span>{distance.toFixed(1)} km</span>
							</div>
							<div style={{ display: 'flex', justifyContent: 'space-between' }}>
								<span style={{ fontWeight: 'bold' }}>
									{t('map.routeViewer.estTime')}:
								</span>
								<span>{Math.round(distance * 1.5)} min</span>
							</div>
						</div>

						{/* Constraint Details - Only show for non-decoy routes */}
						{route.type !== 'DECOY' &&
							(route.avoidAreas?.length || route.mustGoPoints?.length) && (
								<div
									className="constraints-section"
									style={{
										backgroundColor: '#fef3c7',
										padding: '16px',
										borderRadius: '8px',
										marginBottom: '16px',
										border: '1px solid #fbbf24',
									}}
								>
									<h4
										style={{
											margin: '0 0 12px 0',
											color: '#92400e',
											fontSize: '16px',
										}}
									>
										{t('map.routeViewer.routeConstraints')}
									</h4>

									{/* Avoid Areas */}
									{route.avoidAreas && route.avoidAreas.length > 0 && (
										<div style={{ marginBottom: '12px' }}>
											<div
												style={{
													fontWeight: 'bold',
													color: '#ef4444',
													marginBottom: '8px',
													fontSize: '14px',
												}}
											>
												{t('map.avoidAreas')} ({route.avoidAreas.length}):
											</div>
											{route.avoidAreas.map((area, index) => (
												<div
													key={area.id}
													style={{
														marginLeft: '16px',
														marginBottom: '4px',
														fontSize: '12px',
														color: '#374151',
													}}
												>
													• {t('map.routeViewer.area')} {index + 1}: {area.name} -{' '}
													{area.reason}
												</div>
											))}
										</div>
									)}

									{/* Must-Go Points */}
									{route.mustGoPoints && route.mustGoPoints.length > 0 && (
										<div>
											<div
												style={{
													fontWeight: 'bold',
													color: '#f59e0b',
													marginBottom: '8px',
													fontSize: '14px',
												}}
											>
												📍 {t('map.routePlanner.mustGoPoint')} (
												{route.mustGoPoints.length}):
											</div>
											{route.mustGoPoints.map((point, index) => (
												<div
													key={point.id}
													style={{
														marginLeft: '16px',
														marginBottom: '4px',
														fontSize: '12px',
														color: '#374151',
													}}
												>
													• {t('map.routeViewer.point')} {index + 1}: {point.name} -{' '}
													{t('map.routePlanner.priority')} {point.priority} -{' '}
													{formatSwissCoordinates(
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
						{route.type !== 'DECOY' &&
							(route.avoidAreas?.length || route.mustGoPoints?.length) && (
								<div
									className="constraints-print print-only"
									style={{
										display: 'none',
										backgroundColor: '#fef3c7',
										padding: '12px',
										borderRadius: '6px',
										marginBottom: '16px',
										border: '1px solid #fbbf24',
										pageBreakInside: 'avoid',
									}}
								>
									<h4
										style={{
											margin: '0 0 8px 0',
											color: '#92400e',
											fontSize: '14px',
											fontWeight: 'bold',
										}}
									>
										{t('map.routeViewer.routeConstraints').toUpperCase()}
									</h4>

									{/* Print Avoid Areas */}
									{route.avoidAreas && route.avoidAreas.length > 0 && (
										<div style={{ marginBottom: '8px' }}>
											<div
												style={{
													fontWeight: 'bold',
													color: '#ef4444',
													marginBottom: '4px',
													fontSize: '12px',
												}}
											>
												{t('map.avoidAreas').toUpperCase()} (
												{route.avoidAreas.length}):
											</div>
											{route.avoidAreas.map((area, index) => (
												<div
													key={area.id}
													style={{
														marginLeft: '8px',
														marginBottom: '2px',
														fontSize: '10px',
														color: '#000',
														lineHeight: '1.3',
													}}
												>
													{index + 1}. <strong>{area.name}</strong> - {area.reason}
													<div
														style={{
															marginLeft: '12px',
															fontSize: '9px',
															color: '#666',
															fontStyle: 'italic',
														}}
													>
														{t('map.routeViewer.boundaries')}: SW(
														{area.bounds[0][0].toFixed(4)},{' '}
														{area.bounds[0][1].toFixed(4)}) NE(
														{area.bounds[1][0].toFixed(4)},{' '}
														{area.bounds[1][1].toFixed(4)})
													</div>
												</div>
											))}
										</div>
									)}

									{/* Print Must-Go Points */}
									{route.mustGoPoints && route.mustGoPoints.length > 0 && (
										<div>
											<div
												style={{
													fontWeight: 'bold',
													color: '#f59e0b',
													marginBottom: '4px',
													fontSize: '12px',
												}}
											>
												📍 {t('map.routePlanner.mustGoPointsTitle').toUpperCase()} (
												{route.mustGoPoints.length}):
											</div>
											{route.mustGoPoints.map((point, index) => (
												<div
													key={point.id}
													style={{
														marginLeft: '8px',
														marginBottom: '2px',
														fontSize: '10px',
														color: '#000',
														lineHeight: '1.3',
													}}
												>
													{index + 1}. <strong>{point.name}</strong> (
													{t('map.routeViewer.priority')}: {point.priority})
													<div
														style={{
															marginLeft: '12px',
															fontSize: '9px',
															color: '#666',
															fontStyle: 'italic',
														}}
													>
														{t('map.routeViewer.coordinates')}:{' '}
														{formatSwissCoordinates(
															wgs84ToSwiss(point.lat, point.lng).east,
															wgs84ToSwiss(point.lat, point.lng).north
														)}{' '}
														| WGS84: {point.lat.toFixed(6)}, {point.lng.toFixed(6)}
													</div>
												</div>
											))}
										</div>
									)}
								</div>
							)}

						{/* Waypoints */}
						<div style={{ flex: 1, overflowY: 'auto' }}>
							<h4
								style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '16px' }}
							>
								Route Itinerary
							</h4>

							{/* Screen version - limited waypoints */}
							<div
								className="waypoint-list screen-only"
								style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
							>
								{waypoints.slice(0, 10).map((waypoint, index) => {
									const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
									return (
										<div
											key={index}
											style={{
												padding: '12px',
												backgroundColor:
													index === 0
														? '#dcfce7'
														: index === waypoints.length - 1
														? '#fecaca'
														: '#f3f4f6',
												borderRadius: '6px',
												border: '1px solid',
												borderColor:
													index === 0
														? '#22c55e'
														: index === waypoints.length - 1
														? '#ef4444'
														: '#d1d5db',
											}}
										>
											<div
												style={{
													display: 'flex',
													alignItems: 'center',
													gap: '8px',
													marginBottom: '4px',
												}}
											>
												<MapPin
													size={14}
													color={
														index === 0
															? '#22c55e'
															: index === waypoints.length - 1
															? '#ef4444'
															: '#6b7280'
													}
												/>
												<span style={{ fontWeight: 'bold', fontSize: '14px' }}>
													{waypoint.instruction}
												</span>
											</div>
											<div
												style={{
													fontSize: '12px',
													color: '#6b7280',
													fontFamily: 'monospace',
												}}
											>
												<div>
													WGS84: {waypoint.lat.toFixed(5)}, {waypoint.lng.toFixed(5)}
												</div>
												<div>
													Swiss:{' '}
													{formatSwissCoordinates(
														swissCoords.east,
														swissCoords.north
													)}
												</div>
												{waypoint.distance !== undefined && (
													<div>Distance: {waypoint.distance.toFixed(1)} km</div>
												)}
											</div>
										</div>
									);
								})}

								{waypoints.length > 10 && (
									<div
										style={{
											padding: '8px',
											textAlign: 'center',
											color: '#6b7280',
											fontSize: '14px',
											fontStyle: 'italic',
										}}
									>
										... and {waypoints.length - 10} more waypoints (all visible when
										printed)
									</div>
								)}
							</div>

							{/* Print version - all waypoints */}
							<div
								className="waypoint-list print-only"
								style={{ display: 'none', flexDirection: 'column', gap: '6px' }}
							>
								{waypoints.map((waypoint, index) => {
									const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
									return (
										<div
											key={index}
											style={{
												padding: '6px',
												backgroundColor:
													index === 0
														? '#dcfce7'
														: index === waypoints.length - 1
														? '#fecaca'
														: '#f3f4f6',
												border: '1px solid',
												borderColor:
													index === 0
														? '#22c55e'
														: index === waypoints.length - 1
														? '#ef4444'
														: '#d1d5db',
											}}
										>
											<div
												style={{
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
													marginBottom: '2px',
												}}
											>
												<span style={{ fontWeight: 'bold', fontSize: '11px' }}>
													{index + 1}. {waypoint.instruction}
												</span>
											</div>
											<div
												style={{
													fontSize: '9px',
													color: '#000',
													fontFamily: 'monospace',
												}}
											>
												<div>
													Swiss:{' '}
													{formatSwissCoordinates(
														swissCoords.east,
														swissCoords.north
													)}
												</div>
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
						<div
							className="print-button-container"
							style={{
								marginTop: '16px',
								paddingTop: '16px',
								borderTop: '1px solid #e5e7eb',
							}}
						>
							<button
								className="btn btn-secondary"
								onClick={() => {
									if (!route) return;

									// Open popup window like ConvoyViewerModal
									const printWindow = window.open(
										'',
										'_blank',
										'width=1200,height=800'
									);
									if (!printWindow) return;

									const coordinates = route.geometry?.coordinates || [];
									const distance =
										coordinates.length > 1
											? coordinates.reduce((acc, coord, i) => {
													if (i === 0) return 0;
													const prev = coordinates[i - 1];
													const curr = coord;
													const latDiff = curr[1] - prev[1];
													const lngDiff = curr[0] - prev[0];
													return (
														acc +
														Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111
													);
											  }, 0)
											: 0;

									// Select only key waypoints - start, end, and evenly spaced intermediate points
									const maxWaypoints = 15; // Maximum total waypoints including start/end
									const allWaypoints = coordinates.map((coord, index) => ({
										lat: coord[1],
										lng: coord[0],
										originalIndex: index,
										distance:
											index === 0
												? 0
												: distance * (index / (coordinates.length - 1)),
									}));

									let selectedWaypoints = [];
									if (allWaypoints.length <= maxWaypoints) {
										selectedWaypoints = allWaypoints;
									} else {
										// Always include start and end
										selectedWaypoints = [allWaypoints[0]];

										// Add evenly spaced intermediate points
										const intermediateCount = maxWaypoints - 2; // Subtract start and end
										const step = Math.floor(
											(allWaypoints.length - 2) / intermediateCount
										);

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
										instruction:
											index === 0
												? 'START'
												: index === selectedWaypoints.length - 1
												? 'END'
												: `Checkpoint ${index}`,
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

									// Pre-compute PEC marker HTML
									let pecMarkerHtml = '';
									if (route.type === 'DECOY' && coordinates.length > 0) {
										const endCoord = coordinates[coordinates.length - 1];
										pecMarkerHtml = `L.marker([${endCoord[1]}, ${endCoord[0]}], {
  icon: L.divIcon({
    html: pecSvg,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    className: ''
  })
}).addTo(map);`;
									} else if (route.toPoint) {
										pecMarkerHtml = `L.marker([${route.toPoint.lat}, ${route.toPoint.lng}], {
  icon: L.divIcon({
    html: pecSvg,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    className: ''
  })
}).addTo(map);`;
									}

									const printContent = `
                      <!DOCTYPE html>
                      <html>
                      <head>
                        <title>Route: ${getDisplayName(
													route.name,
													route.type
												)}</title>
                        <meta charset="utf-8">
                        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
                        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
                        <style>
                          @page {
                            size: A4 landscape;
                            margin: 8mm;
                          }
                          
                          * {
                            box-sizing: border-box;
                          }
                          
                          body { 
                            font-family: Arial, sans-serif; 
                            margin: 0; 
                            padding: 0;
                            line-height: 1.2;
                            color: #000;
                            font-size: 10px;
                          }
                          
                          .page {
                            width: 277mm;
                            height: 190mm;
                            padding: 4mm;
                            overflow: hidden;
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
                            height: calc(100% - 35px);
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
                            border: 1px solid #000;
                            min-height: 120mm;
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
                        <div class="page">
                        <div class="header">
                          <h1>${getDisplayName(route.name, route.type)}</h1>
                          <div class="meta">
                            <div>Military Route Documentation</div>
                            <div>${new Date().toLocaleDateString(
															getCurrentLocale()
														)} ${new Date().toLocaleTimeString(
										getCurrentLocale()
									)}</div>
                          </div>
                        </div>
                        
                        <div class="container">
                          <div class="map-section">
                            <div class="route-info">
                              <div><strong>From:</strong> ${
																route.fromPoint?.name || 'Unknown'
															}</div>
                              <div><strong>To:</strong> ${
																route.toPoint?.name || 'Unknown'
															}</div>
                              <div><strong>Distance:</strong> ${distance.toFixed(
																1
															)} km</div>
                              <div><strong>Est. Time:</strong> ${Math.round(
																distance * 1.5
															)} min</div>
                              ${
																route.fromPoint
																	? `<div class="coordinates full-width"><strong>Start Swiss:</strong> ${formatSwissCoordinates(
																			wgs84ToSwiss(
																				route.fromPoint.lat,
																				route.fromPoint.lng
																			).east,
																			wgs84ToSwiss(
																				route.fromPoint.lat,
																				route.fromPoint.lng
																			).north
																	  )}</div>`
																	: ''
															}
                              ${(() => {
																// For DECOY routes, show coordinates of actual route end (fake destination)
																if (
																	route.type === 'DECOY' &&
																	route.geometry?.coordinates?.length > 0
																) {
																	const endCoord =
																		route.geometry.coordinates[
																			route.geometry.coordinates.length - 1
																		];
																	const endLat = endCoord[1];
																	const endLng = endCoord[0];
																	return `<div class="coordinates full-width"><strong>End Swiss:</strong> ${formatSwissCoordinates(
																		wgs84ToSwiss(endLat, endLng).east,
																		wgs84ToSwiss(endLat, endLng).north
																	)}</div>`;
																}
																// For other routes, show toPoint coordinates
																if (route.toPoint) {
																	return `<div class="coordinates full-width"><strong>End Swiss:</strong> ${formatSwissCoordinates(
																		wgs84ToSwiss(
																			route.toPoint.lat,
																			route.toPoint.lng
																		).east,
																		wgs84ToSwiss(
																			route.toPoint.lat,
																			route.toPoint.lng
																		).north
																	)}</div>`;
																}
																return '';
															})()}
                            </div>
                            
                            ${
															route.type !== 'DECOY' &&
															(route.avoidAreas?.length ||
																route.mustGoPoints?.length)
																? `
                            <div class="constraints-info" style="background: #fff3cd; border: 1px solid #fbbf24; padding: 6px; margin-bottom: 8px; font-size: 8px;">
                              <div style="font-weight: bold; margin-bottom: 4px; font-size: 9px;">ROUTE CONSTRAINTS</div>
                              
                              ${
																route.avoidAreas && route.avoidAreas.length > 0
																	? `
                              <div style="margin-bottom: 4px;">
                                <div style="font-weight: bold; color: #dc2626;">AVOID AREAS (${
																	route.avoidAreas.length
																}):</div>
                                ${route.avoidAreas
																	.map(
																		(area, index) => `
                                  <div style="margin-left: 8px; margin-bottom: 1px; line-height: 1.2;">
                                    ${index + 1}. <strong>${area.name}</strong> - ${
																			area.reason
																		}
                                  </div>
                                `
																	)
																	.join('')}
                              </div>
                              `
																	: ''
															}
                              
                              ${
																route.mustGoPoints && route.mustGoPoints.length > 0
																	? `
                              <div>
                                <div style="font-weight: bold; color: #d97706;">📍 MUST-GO POINTS (${
																	route.mustGoPoints.length
																}):</div>
                                ${route.mustGoPoints
																	.map((point, index) => {
																		const swissCoords = wgs84ToSwiss(
																			point.lat,
																			point.lng
																		);
																		return `
                                    <div style="margin-left: 8px; margin-bottom: 1px; line-height: 1.2;">
                                      ${index + 1}. <strong>${
																			point.name
																		}</strong> (Priority: ${point.priority})
                                      <br/><span style="margin-left: 12px; font-size: 7px; color: #666;">
                                        Swiss: ${formatSwissCoordinates(
																					swissCoords.east,
																					swissCoords.north
																				)}
                                      </span>
                                    </div>
                                  `;
																	})
																	.join('')}
                              </div>
                              `
																	: ''
															}
                            </div>
                            `
																: ''
														}
                            
                            <div id="map"></div>
                            <div class="map-caption">
                              Route visualization with NATO PEN and PEC symbols
                            </div>
                          </div>
                          
                          <div class="itinerary-section">
                            <h3 class="waypoints-title">Itinerary (${
															waypoints.length
														} points)</h3>
                            
                            ${waypoints
															.map((waypoint, index) => {
																const swissCoords = wgs84ToSwiss(
																	waypoint.lat,
																	waypoint.lng
																);
																return `
                                <div class="waypoint">
                                  <div class="waypoint-header">
                                    <span>${index + 1}. ${
																	waypoint.instruction
																}</span>
                                    <span>${waypoint.distance?.toFixed(1)} km</span>
                                  </div>
                                  <div class="waypoint-coords">
                                    Swiss: ${formatSwissCoordinates(
																			swissCoords.east,
																			swissCoords.north
																		)}
                                  </div>
                                  <div class="waypoint-coords">
                                    WGS84: ${waypoint.lat.toFixed(
																			5
																		)}, ${waypoint.lng.toFixed(5)}
                                  </div>
                                </div>
                              `;
															})
															.join('')}
                            
                            <div class="nav-notes">
                              <strong>Navigation Notes:</strong><br/>
                              • Follow blue route line on GPS<br/>
                              • Verify coordinates at checkpoints<br/>
                              • Report deviations to command<br/>
                              • Maintain convoy speed/spacing
                            </div>
                          </div>
                        </div>
                        </div>
                        
                        <script>
                          // Initialize map immediately (don't wait for DOMContentLoaded in iframe)
                          function initMap() {
                            if (typeof L === 'undefined') {
                              // Leaflet not loaded yet, wait and retry
                              setTimeout(initMap, 100);
                              return;
                            }
                            
                            // Check if map element exists
                            const mapElement = document.getElementById('map');
                            if (!mapElement) {
                              setTimeout(initMap, 100);
                              return;
                            }
                            
                            const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${
															coordinates.length > 0 ? coordinates[0][1] : 46.8
														}, ${
										coordinates.length > 0 ? coordinates[0][0] : 8.2
									}], 10);
                            
                            // Add tile layer
                            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                              attribution: '© OpenStreetMap contributors'
                            }).addTo(map);
                            
                            // Add route line
                            const routeCoords = ${JSON.stringify(
															coordinates.map(coord => [coord[1], coord[0]])
														)};
                            if (routeCoords.length > 0) {
                              const routeLine = L.polyline(routeCoords, {
                                color: '#2563eb',
                                weight: 4,
                                opacity: 0.8
                              }).addTo(map);
                              
                              map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
                              
                              // Invalidate size after fitting bounds
                              setTimeout(function() {
                                map.invalidateSize();
                                map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
                              }, 300);
                            }
                            
                            // NATO PEN symbol SVG (pentagon shape)
                            const penSvg = '<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text></svg>';
                            
                            // NATO PEC symbol SVG (pentagon shape)
                            const pecSvg = '<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text></svg>';
                            
                            // Add start marker with NATO PEN symbol
                            ${
															route.fromPoint
																? `
                              L.marker([${route.fromPoint.lat}, ${route.fromPoint.lng}], {
                                icon: L.divIcon({
                                  html: penSvg,
                                  iconSize: [36, 36],
                                  iconAnchor: [18, 36],
                                  className: ''
                                })
                              }).addTo(map);
                            `
																: ''
														}
                            
                            // Add end marker with NATO PEC symbol
                            ${pecMarkerHtml}
                            
                            ${
															route.type !== 'DECOY' &&
															route.avoidAreas &&
															route.avoidAreas.length > 0
																? `
                            // Add avoid areas
                            ${route.avoidAreas
															.map(function (area) {
																const [[swLat, swLng], [neLat, neLng]] = area.bounds;
																const areaCoords = [
																	[swLat, swLng], // SW corner
																	[neLat, swLng], // NW corner
																	[neLat, neLng], // NE corner
																	[swLat, neLng], // SE corner
																	[swLat, swLng], // Back to SW corner
																];
																// Escape apostrophes and quotes for JavaScript string
																const escapedName = area.name
																	.replace(/'/g, "\\'")
																	.replace(/"/g, '\\"');
																const escapedReason = area.reason
																	.replace(/'/g, "\\'")
																	.replace(/"/g, '\\"');
																return `
                                L.polygon(${JSON.stringify(areaCoords)}, {
                                  color: '#ef4444',
                                  fillColor: '#ef4444',
                                  fillOpacity: 0.3,
                                  weight: 2
                                }).addTo(map).bindPopup('${escapedName}: ${escapedReason}');
                              `;
															})
															.join('')}
                            `
																: ''
														}
                            
                            ${
															route.type !== 'DECOY' &&
															route.mustGoPoints &&
															route.mustGoPoints.length > 0
																? `
                            // Add must-go points  
                            ${route.mustGoPoints
															.map(function (point) {
																// Escape apostrophes and quotes for JavaScript string
																const escapedName = point.name
																	.replace(/'/g, "\\'")
																	.replace(/"/g, '\\"');
																return `
                              L.marker([${point.lat}, ${point.lng}], {
                                icon: L.divIcon({
                                  html: '<div style="background: #f59e0b; color: white; border-radius: 50%; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 10px; border: 2px solid white;">M</div>',
                                  iconSize: [16, 16],
                                  iconAnchor: [8, 8]
                                })
                              }).addTo(map).bindPopup('📍 ${escapedName} (Priority: ${point.priority})');
                            `;
															})
															.join('')}
                            `
																: ''
														}
                            
                            // Final map resize
                            setTimeout(function() {
                              map.invalidateSize();
                            }, 200);
                            
                            // Second resize at 1 second
                            setTimeout(function() {
                              map.invalidateSize();
                            }, 1000);
                            
                            // Print after map loads
                            setTimeout(function() {
                              map.invalidateSize();
                              window.print();
                            }, 2500);
                          }
                          
                          // Close window after printing
                          window.addEventListener('afterprint', function() {
                            window.close();
                          });
                          
                          // Start initialization
                          document.addEventListener('DOMContentLoaded', initMap);
                        <\/script>
                      </body>
                      </html>
                    `;

									printWindow.document.write(printContent);
									printWindow.document.close();
								}}
								style={{ width: '100%' }}
							>
								<Printer size={14} /> {t('map.routeViewer.print')}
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
