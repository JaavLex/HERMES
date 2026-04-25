import type { TFunction } from 'i18next';
import { getCurrentLocale } from '../../i18n';
import { wgs84ToSwiss, formatSwissCoordinates } from '../swissCoordinates';
import type { Route } from '../../types/route';

const MAX_PRINT_WAYPOINTS = 15;

function calcDistance(coordinates: [number, number][]): number {
	if (coordinates.length <= 1) return 0;
	return coordinates.reduce((acc, coord, i) => {
		if (i === 0) return 0;
		const prev = coordinates[i - 1];
		const latDiff = coord[1] - prev[1];
		const lngDiff = coord[0] - prev[0];
		return acc + Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111;
	}, 0);
}

function getDisplayName(route: Route): string {
	if (route.type === 'WAITING_LOOP') return 'WAITING LOOP';
	if (route.fromPoint && route.toPoint) {
		return `${route.fromPoint.name} to ${route.toPoint.name}`;
	}
	return route.name
		.replace(/ - (Primary Route|Decoy Route|Waiting Loop).*$/i, '')
		.replace(/(Primary|Decoy|Waiting Loop) Route/i, 'Route')
		.replace(/^(Primary|Decoy|Waiting Loop)\s+/i, '')
		.trim();
}

export function printRoute(route: Route, t: TFunction): void {
	const coordinates = route.geometry?.coordinates || [];
	const distance = calcDistance(coordinates);

	const allWaypoints = coordinates.map((coord, index) => ({
		lat: coord[1],
		lng: coord[0],
		distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1)),
	}));

	let selected: typeof allWaypoints;
	if (allWaypoints.length <= MAX_PRINT_WAYPOINTS) {
		selected = allWaypoints;
	} else {
		selected = [allWaypoints[0]];
		const intermediateCount = MAX_PRINT_WAYPOINTS - 2;
		const step = Math.floor((allWaypoints.length - 2) / intermediateCount);
		for (let i = 1; i < intermediateCount + 1; i++) {
			const index = Math.min(i * step, allWaypoints.length - 2);
			if (index > 0 && index < allWaypoints.length - 1) {
				selected.push(allWaypoints[index]);
			}
		}
		selected.push(allWaypoints[allWaypoints.length - 1]);
	}

	const waypoints = selected.map((wp, index) => ({
		...wp,
		instruction:
			index === 0
				? t('map.routeViewer.start').toUpperCase()
				: index === selected.length - 1
				? t('map.routeViewer.end').toUpperCase()
				: `${t('map.checkpoint')} ${index}`,
	}));

	const translations = {
		militaryRouteDoc: t('map.print.militaryRouteDocumentation'),
		from: t('map.print.from'),
		to: t('map.print.to'),
		distance: t('map.print.distance'),
		estTime: t('map.print.estTime'),
		min: t('map.print.min'),
		startSwiss: t('map.print.startSwiss'),
		endSwiss: t('map.print.endSwiss'),
		routeConstraints: t('map.print.routeConstraints'),
		avoidAreas: t('map.print.avoidAreas'),
		mustGoPoints: t('map.print.mustGoPoints'),
		priority: t('map.print.priority'),
		swissCoords: t('map.swissCoords'),
		wgs84: t('map.wgs84'),
		itinerary: t('map.print.itinerary'),
		points: t('map.print.points'),
		navigationNotes: t('map.print.navigationNotes'),
		followBlueRoute: t('map.print.followBlueRoute'),
		verifyCoordinates: t('map.print.verifyCoordinates'),
		reportDeviations: t('map.print.reportDeviations'),
		maintainConvoy: t('map.print.maintainConvoy'),
		routeVisualization: t('map.print.routeVisualization'),
	};

	// Pre-compute PEC marker JS
	let pecMarkerHtml = '';
	if (route.type === 'DECOY' && coordinates.length > 0) {
		const endCoord = coordinates[coordinates.length - 1];
		pecMarkerHtml = `L.marker([${endCoord[1]}, ${endCoord[0]}], {
  icon: L.divIcon({ html: pecSvg, iconSize: [36, 36], iconAnchor: [18, 36], className: '' })
}).addTo(map);`;
	} else if (route.toPoint) {
		pecMarkerHtml = `L.marker([${route.toPoint.lat}, ${route.toPoint.lng}], {
  icon: L.divIcon({ html: pecSvg, iconSize: [36, 36], iconAnchor: [18, 36], className: '' })
}).addTo(map);`;
	}

	// Pre-compute coordinate info HTML
	const startSwissHtml = route.fromPoint
		? `<div class="coordinates full-width"><strong>${translations.startSwiss}</strong> ${formatSwissCoordinates(
				wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east,
				wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north
			)}</div>`
		: '';

	let endSwissHtml = '';
	if (route.type === 'DECOY' && route.geometry?.coordinates?.length > 0) {
		const endCoord = route.geometry.coordinates[route.geometry.coordinates.length - 1];
		endSwissHtml = `<div class="coordinates full-width"><strong>${translations.endSwiss}</strong> ${formatSwissCoordinates(
			wgs84ToSwiss(endCoord[1], endCoord[0]).east,
			wgs84ToSwiss(endCoord[1], endCoord[0]).north
		)}</div>`;
	} else if (route.toPoint) {
		endSwissHtml = `<div class="coordinates full-width"><strong>${translations.endSwiss}</strong> ${formatSwissCoordinates(
			wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).east,
			wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).north
		)}</div>`;
	}

	// Pre-compute constraints HTML
	let constraintsHtml = '';
	if (route.type !== 'DECOY' && (route.avoidAreas?.length || route.mustGoPoints?.length)) {
		const avoidHtml =
			route.avoidAreas && route.avoidAreas.length > 0
				? `<div style="margin-bottom:4px;">
					<div style="font-weight:bold;color:#dc2626;">${translations.avoidAreas} (${route.avoidAreas.length}):</div>
					${route.avoidAreas
						.map(
							(area, index) =>
								`<div style="margin-left:8px;margin-bottom:1px;line-height:1.2;">${index + 1}. <strong>${area.name}</strong> - ${area.reason}</div>`
						)
						.join('')}
				</div>`
				: '';

		const mustGoHtml =
			route.mustGoPoints && route.mustGoPoints.length > 0
				? `<div>
					<div style="font-weight:bold;color:#d97706;">📍 ${translations.mustGoPoints} (${route.mustGoPoints.length}):</div>
					${route.mustGoPoints
						.map((point, index) => {
							const swissCoords = wgs84ToSwiss(point.lat, point.lng);
							return `<div style="margin-left:8px;margin-bottom:1px;line-height:1.2;">
								${index + 1}. <strong>${point.name}</strong> (${translations.priority}: ${point.priority})
								<br/><span style="margin-left:12px;font-size:7px;color:#666;">
									${translations.swissCoords}: ${formatSwissCoordinates(swissCoords.east, swissCoords.north)}
								</span>
							</div>`;
						})
						.join('')}
				</div>`
				: '';

		constraintsHtml = `<div class="constraints-info" style="background:#fff3cd;border:1px solid #fbbf24;padding:6px;margin-bottom:8px;font-size:8px;">
			<div style="font-weight:bold;margin-bottom:4px;font-size:9px;">${translations.routeConstraints}</div>
			${avoidHtml}
			${mustGoHtml}
		</div>`;
	}

	// Pre-compute avoid area draw JS
	const avoidAreaDrawJs =
		route.type !== 'DECOY' && route.avoidAreas && route.avoidAreas.length > 0
			? route.avoidAreas
					.map(area => {
						const [[swLat, swLng], [neLat, neLng]] = area.bounds;
						const areaCoords = [
							[swLat, swLng],
							[neLat, swLng],
							[neLat, neLng],
							[swLat, neLng],
							[swLat, swLng],
						];
						const escapedName = area.name.replace(/'/g, "\\'").replace(/"/g, '\\"');
						const escapedReason = area.reason.replace(/'/g, "\\'").replace(/"/g, '\\"');
						return `L.polygon(${JSON.stringify(areaCoords)}, {
  color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 2
}).addTo(map).bindPopup('${escapedName}: ${escapedReason}');`;
					})
					.join('\n')
			: '';

	// Pre-compute must-go point draw JS
	const mustGoDrawJs =
		route.type !== 'DECOY' && route.mustGoPoints && route.mustGoPoints.length > 0
			? route.mustGoPoints
					.map(point => {
						const escapedName = point.name.replace(/'/g, "\\'").replace(/"/g, '\\"');
						return `L.marker([${point.lat}, ${point.lng}], {
  icon: L.divIcon({
    html: '<div style="background:#f59e0b;color:white;border-radius:50%;width:16px;height:16px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:10px;border:2px solid white;">M</div>',
    iconSize: [16, 16], iconAnchor: [8, 8]
  })
}).addTo(map).bindPopup('📍 ${escapedName} (Priority: ${point.priority})');`;
					})
					.join('\n')
			: '';

	// Waypoints itinerary HTML
	const waypointsHtml = waypoints
		.map((waypoint, index) => {
			const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
			return `<div class="waypoint">
				<div class="waypoint-header">
					<span>${index + 1}. ${waypoint.instruction}</span>
					<span>${waypoint.distance?.toFixed(1)} km</span>
				</div>
				<div class="waypoint-coords">${translations.swissCoords}: ${formatSwissCoordinates(swissCoords.east, swissCoords.north)}</div>
				<div class="waypoint-coords">${translations.wgs84}: ${waypoint.lat.toFixed(5)}, ${waypoint.lng.toFixed(5)}</div>
			</div>`;
		})
		.join('');

	const displayName = getDisplayName(route);
	const startView = coordinates.length > 0 ? `[${coordinates[0][1]}, ${coordinates[0][0]}]` : '[46.8, 8.2]';
	const penMarkerJs = route.fromPoint
		? `L.marker([${route.fromPoint.lat}, ${route.fromPoint.lng}], {
  icon: L.divIcon({ html: penSvg, iconSize: [36, 36], iconAnchor: [18, 36], className: '' })
}).addTo(map);`
		: '';

	const printContent = `<!DOCTYPE html>
<html>
<head>
	<title>Route: ${displayName}</title>
	<meta charset="utf-8">
	<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
	<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
	<style>
		@page { size: A4 landscape; margin: 8mm; }
		* { box-sizing: border-box; }
		body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.2; color: #000; font-size: 10px; }
		.page { width: 277mm; height: 190mm; padding: 4mm; overflow: hidden; }
		.header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 8px; }
		.header h1 { margin: 0; font-size: 16px; font-weight: bold; }
		.header .meta { text-align: right; font-size: 9px; color: #666; }
		.container { display: flex; gap: 12px; height: calc(100% - 35px); }
		.map-section { flex: 2.2; display: flex; flex-direction: column; }
		.itinerary-section { flex: 1; border-left: 1px solid #000; padding-left: 12px; overflow-y: auto; }
		.route-info { background: #f8f9fa; border: 1px solid #000; padding: 6px; margin-bottom: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 9px; }
		.route-info .full-width { grid-column: 1 / -1; }
		.coordinates { font-weight: bold; font-size: 8px; font-family: monospace; color: #333; }
		#map { flex: 1; border: 1px solid #000; min-height: 120mm; }
		.map-caption { font-size: 8px; text-align: center; color: #666; margin-top: 3px; font-style: italic; }
		.waypoints-title { font-size: 12px; font-weight: bold; margin: 0 0 6px 0; border-bottom: 1px solid #000; padding-bottom: 3px; }
		.waypoint { border: 1px solid #ccc; padding: 4px; margin-bottom: 3px; font-size: 8px; break-inside: avoid; }
		.waypoint:first-child { background: #e8f5e8; border-color: #22c55e; font-weight: bold; }
		.waypoint:last-child { background: #ffe8e8; border-color: #ef4444; font-weight: bold; }
		.waypoint-header { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 2px; }
		.waypoint-coords { font-family: monospace; font-size: 7px; color: #333; line-height: 1.1; }
		.nav-notes { margin-top: 8px; padding: 4px; border: 1px solid #ccc; background: #f9f9f9; font-size: 7px; }
		@media print {
			body { margin: 0; padding: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
			.page { page-break-after: avoid; }
			.waypoint { break-inside: avoid; }
			.itinerary-section { overflow-y: visible; }
		}
	</style>
</head>
<body>
	<div class="page">
		<div class="header">
			<h1>${displayName}</h1>
			<div class="meta">
				<div>${translations.militaryRouteDoc}</div>
				<div>${new Date().toLocaleDateString(getCurrentLocale())} ${new Date().toLocaleTimeString(getCurrentLocale())}</div>
			</div>
		</div>
		<div class="container">
			<div class="map-section">
				<div class="route-info">
					<div><strong>${translations.from}</strong> ${route.fromPoint?.name || 'Unknown'}</div>
					<div><strong>${translations.to}</strong> ${route.toPoint?.name || 'Unknown'}</div>
					<div><strong>${translations.distance}</strong> ${distance.toFixed(1)} km</div>
					<div><strong>${translations.estTime}</strong> ${Math.round(distance * 1.5)} ${translations.min}</div>
					${startSwissHtml}
					${endSwissHtml}
				</div>
				${constraintsHtml}
				<div id="map"></div>
				<div class="map-caption">${translations.routeVisualization}</div>
			</div>
			<div class="itinerary-section">
				<h3 class="waypoints-title">${translations.itinerary} (${waypoints.length} ${translations.points})</h3>
				${waypointsHtml}
				<div class="nav-notes">
					<strong>${translations.navigationNotes}</strong><br/>
					• ${translations.followBlueRoute}<br/>
					• ${translations.verifyCoordinates}<br/>
					• ${translations.reportDeviations}<br/>
					• ${translations.maintainConvoy}
				</div>
			</div>
		</div>
	</div>
	<script>
		document.addEventListener('DOMContentLoaded', function() {
			const map = L.map('map', { zoomControl: false, attributionControl: false }).setView(${startView}, 10);
			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

			const routeCoords = ${JSON.stringify(coordinates.map(coord => [coord[1], coord[0]]))};
			if (routeCoords.length > 0) {
				const routeLine = L.polyline(routeCoords, { color: '#2563eb', weight: 4, opacity: 0.8 }).addTo(map);
				map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
				setTimeout(function() {
					map.invalidateSize();
					map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
				}, 300);
			}

			const penSvg = '<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text></svg>';
			const pecSvg = '<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text></svg>';

			${penMarkerJs}
			${pecMarkerHtml}
			${avoidAreaDrawJs}
			${mustGoDrawJs}

			setTimeout(function() { map.invalidateSize(); }, 200);
			setTimeout(function() { map.invalidateSize(); }, 1000);
			setTimeout(function() { map.invalidateSize(); window.print(); }, 2500);
		});
		window.addEventListener('afterprint', function() { window.close(); });
	<\/script>
</body>
</html>`;

	const blob = new Blob([printContent], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const printWindow = window.open(url, '_blank', 'width=1200,height=800');
	if (printWindow) {
		printWindow.addEventListener('load', () => URL.revokeObjectURL(url));
	} else {
		URL.revokeObjectURL(url);
	}
}
