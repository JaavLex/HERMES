import { useTranslation } from 'react-i18next';
import { MapPin, Printer } from 'lucide-react';
import { wgs84ToSwiss, formatSwissCoordinates } from '../../utils/swissCoordinates';
import type { Route } from '../../types/route';
import type { RouteWaypoint } from '../../hooks/route/useRouteViewer';

interface Props {
	route: Route;
	distance: number;
	estimatedMinutes: number;
	waypoints: RouteWaypoint[];
	onPrint: () => void;
}

export default function RouteViewerDetails({
	route,
	distance,
	estimatedMinutes,
	waypoints,
	onPrint,
}: Props) {
	const { t } = useTranslation();

	// End coordinates: DECOY uses last geometry point, others use toPoint
	const endCoords = (() => {
		if (route.type === 'DECOY' && route.geometry?.coordinates?.length > 0) {
			const last = route.geometry.coordinates[route.geometry.coordinates.length - 1];
			return { lat: last[1], lng: last[0] };
		}
		return route.toPoint ?? null;
	})();

	return (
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
				<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
					<span style={{ fontWeight: 'bold' }}>{t('map.routeViewer.from')}:</span>
					<span className="start-location">
						{route.fromPoint?.name ?? t('map.routeViewer.unknown')}
					</span>
				</div>
				<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
					<span style={{ fontWeight: 'bold' }}>{t('map.routeViewer.to')}:</span>
					<span className="end-location">
						{route.toPoint?.name ?? t('map.routeViewer.unknown')}
					</span>
				</div>
				<div
					className="start-coordinates"
					style={{ marginBottom: '8px', fontSize: '12px', color: '#6b7280' }}
				>
					<strong>{t('map.routeViewer.start')}:</strong>{' '}
					{route.fromPoint
						? formatSwissCoordinates(
								wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east,
								wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north
						  )
						: 'Unknown'}
				</div>
				<div
					className="end-coordinates"
					style={{ marginBottom: '8px', fontSize: '12px', color: '#6b7280' }}
				>
					<strong>{t('map.routeViewer.end')}:</strong>{' '}
					{endCoords
						? formatSwissCoordinates(
								wgs84ToSwiss(endCoords.lat, endCoords.lng).east,
								wgs84ToSwiss(endCoords.lat, endCoords.lng).north
						  )
						: t('map.routeViewer.unknown')}
				</div>

				{/* Constraint counts — hidden for DECOY */}
				{route.type !== 'DECOY' && (
					<>
						{(route.avoidAreas?.length ?? 0) > 0 && (
							<div style={{ marginBottom: '8px', fontSize: '12px', color: '#ef4444' }}>
								<strong>{t('map.avoidAreas')}:</strong> {route.avoidAreas!.length}{' '}
								{t('map.routeViewer.constraintZones')}
							</div>
						)}
						{(route.mustGoPoints?.length ?? 0) > 0 && (
							<div style={{ marginBottom: '8px', fontSize: '12px', color: '#f59e0b' }}>
								<strong>{t('map.routePlanner.mustGoPoint')}:</strong>{' '}
								{route.mustGoPoints!.length} {t('map.routeViewer.requiredWaypoints')}
							</div>
						)}
					</>
				)}

				<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
					<span style={{ fontWeight: 'bold' }}>{t('map.routeViewer.distance')}:</span>
					<span>{distance.toFixed(1)} km</span>
				</div>
				<div style={{ display: 'flex', justifyContent: 'space-between' }}>
					<span style={{ fontWeight: 'bold' }}>{t('map.routeViewer.estTime')}:</span>
					<span>{estimatedMinutes} min</span>
				</div>
			</div>

			{/* Constraint Details — only for non-DECOY routes */}
			{route.type !== 'DECOY' &&
				((route.avoidAreas?.length ?? 0) > 0 || (route.mustGoPoints?.length ?? 0) > 0) && (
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
						<h4 style={{ margin: '0 0 12px 0', color: '#92400e', fontSize: '16px' }}>
							{t('map.routeViewer.routeConstraints')}
						</h4>

						{(route.avoidAreas?.length ?? 0) > 0 && (
							<div style={{ marginBottom: '12px' }}>
								<div
									style={{
										fontWeight: 'bold',
										color: '#ef4444',
										marginBottom: '8px',
										fontSize: '14px',
									}}
								>
									{t('map.avoidAreas')} ({route.avoidAreas!.length}):
								</div>
								{route.avoidAreas!.map((area, index) => (
									<div
										key={area.id}
										style={{
											marginLeft: '16px',
											marginBottom: '4px',
											fontSize: '12px',
											color: '#374151',
										}}
									>
										• {t('map.routeViewer.area')} {index + 1}: {area.name} — {area.reason}
									</div>
								))}
							</div>
						)}

						{(route.mustGoPoints?.length ?? 0) > 0 && (
							<div>
								<div
									style={{
										fontWeight: 'bold',
										color: '#f59e0b',
										marginBottom: '8px',
										fontSize: '14px',
									}}
								>
									{t('map.routePlanner.mustGoPoint')} ({route.mustGoPoints!.length}):
								</div>
								{route.mustGoPoints!.map((point, index) => (
									<div
										key={point.id}
										style={{
											marginLeft: '16px',
											marginBottom: '4px',
											fontSize: '12px',
											color: '#374151',
										}}
									>
										• {t('map.routeViewer.point')} {index + 1}: {point.name} —{' '}
										{t('map.routePlanner.priority')} {point.priority} —{' '}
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

			{/* Waypoints list */}
			<div style={{ flex: 1, overflowY: 'auto' }}>
				<h4 style={{ margin: '0 0 12px 0', color: '#374151', fontSize: '16px' }}>
					Route Itinerary
				</h4>

				<div
					className="waypoint-list screen-only"
					style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
				>
					{waypoints.slice(0, 10).map((waypoint, index) => {
						const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
						const isFirst = index === 0;
						const isLast = index === waypoints.length - 1;
						return (
							<div
								key={index}
								style={{
									padding: '12px',
									backgroundColor: isFirst ? '#dcfce7' : isLast ? '#fecaca' : '#f3f4f6',
									borderRadius: '6px',
									border: '1px solid',
									borderColor: isFirst ? '#22c55e' : isLast ? '#ef4444' : '#d1d5db',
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
										color={isFirst ? '#22c55e' : isLast ? '#ef4444' : '#6b7280'}
									/>
									<span style={{ fontWeight: 'bold', fontSize: '14px' }}>
										{waypoint.instruction}
									</span>
								</div>
								<div
									style={{ fontSize: '12px', color: '#6b7280', fontFamily: 'monospace' }}
								>
									<div>
										WGS84: {waypoint.lat.toFixed(5)}, {waypoint.lng.toFixed(5)}
									</div>
									<div>
										Swiss:{' '}
										{formatSwissCoordinates(swissCoords.east, swissCoords.north)}
									</div>
									<div>Distance: {waypoint.distance.toFixed(1)} km</div>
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
							... and {waypoints.length - 10} more waypoints (all visible when printed)
						</div>
					)}
				</div>

				{/* Print version — all waypoints */}
				<div
					className="waypoint-list print-only"
					style={{ display: 'none', flexDirection: 'column', gap: '6px' }}
				>
					{waypoints.map((waypoint, index) => {
						const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
						const isFirst = index === 0;
						const isLast = index === waypoints.length - 1;
						return (
							<div
								key={index}
								style={{
									padding: '6px',
									backgroundColor: isFirst ? '#dcfce7' : isLast ? '#fecaca' : '#f3f4f6',
									border: '1px solid',
									borderColor: isFirst ? '#22c55e' : isLast ? '#ef4444' : '#d1d5db',
								}}
							>
								<div style={{ marginBottom: '2px' }}>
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
										{formatSwissCoordinates(swissCoords.east, swissCoords.north)}
									</div>
									<div>Distance: {waypoint.distance.toFixed(1)} km</div>
								</div>
							</div>
						);
					})}
				</div>
			</div>

			{/* Print button */}
			<div
				className="print-button-container"
				style={{
					marginTop: '16px',
					paddingTop: '16px',
					borderTop: '1px solid #e5e7eb',
				}}
			>
				<button className="btn btn-secondary" onClick={onPrint} style={{ width: '100%' }}>
					<Printer size={14} /> {t('map.routeViewer.print')}
				</button>
			</div>
		</div>
	);
}
