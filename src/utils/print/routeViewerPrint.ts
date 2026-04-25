import { getCurrentLocale } from '../../i18n';
import { wgs84ToSwiss, formatSwissCoordinates } from '../swissCoordinates';
import type { Route } from '../../types/route';

const PEN_SVG =
	'<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text></svg>';
const PEC_SVG =
	'<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text></svg>';

const MAX_PRINT_WAYPOINTS = 15;

/** Select a representative subset: always include start + end, evenly space intermediates. */
function selectPrintWaypoints(
	coordinates: [number, number][],
	distance: number
): Array<{ lat: number; lng: number; distance: number; instruction: string }> {
	const all = coordinates.map((coord, index) => ({
		lat: coord[1],
		lng: coord[0],
		distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1)),
	}));

	let selected: typeof all;
	if (all.length <= MAX_PRINT_WAYPOINTS) {
		selected = all;
	} else {
		selected = [all[0]];
		const intermediateCount = MAX_PRINT_WAYPOINTS - 2;
		const step = Math.floor((all.length - 2) / intermediateCount);
		for (let i = 1; i <= intermediateCount; i++) {
			const idx = Math.min(i * step, all.length - 2);
			if (idx > 0 && idx < all.length - 1) selected.push(all[idx]);
		}
		selected.push(all[all.length - 1]);
	}

	return selected.map((wp, i) => ({
		...wp,
		instruction:
			i === 0 ? 'START' : i === selected.length - 1 ? 'END' : `Checkpoint ${i}`,
	}));
}

function buildPecMarkerJs(route: Route): string {
	const coords = route.geometry?.coordinates ?? [];
	if (route.type === 'DECOY' && coords.length > 0) {
		const last = coords[coords.length - 1];
		return `L.marker([${last[1]}, ${last[0]}], { icon: L.divIcon({ html: pecSvg, iconSize: [36, 36], iconAnchor: [18, 36], className: '' }) }).addTo(map);`;
	}
	if (route.toPoint) {
		return `L.marker([${route.toPoint.lat}, ${route.toPoint.lng}], { icon: L.divIcon({ html: pecSvg, iconSize: [36, 36], iconAnchor: [18, 36], className: '' }) }).addTo(map);`;
	}
	return '';
}

function buildConstraintsHtml(route: Route): string {
	if (
		route.type === 'DECOY' ||
		(!(route.avoidAreas?.length) && !(route.mustGoPoints?.length))
	) {
		return '';
	}

	const avoidHtml =
		route.avoidAreas && route.avoidAreas.length > 0
			? `<div style="margin-bottom:4px;">
					<div style="font-weight:bold;color:#dc2626;">AVOID AREAS (${route.avoidAreas.length}):</div>
					${route.avoidAreas
						.map(
							(area, i) =>
								`<div style="margin-left:8px;line-height:1.2;">${i + 1}. <strong>${area.name}</strong> - ${area.reason}</div>`
						)
						.join('')}
				</div>`
			: '';

	const mustGoHtml =
		route.mustGoPoints && route.mustGoPoints.length > 0
			? `<div>
					<div style="font-weight:bold;color:#d97706;">MUST-GO POINTS (${route.mustGoPoints.length}):</div>
					${route.mustGoPoints
						.map((point, i) => {
							const sw = wgs84ToSwiss(point.lat, point.lng);
							return `<div style="margin-left:8px;line-height:1.2;">${i + 1}. <strong>${point.name}</strong> (Priority: ${point.priority})<br/><span style="margin-left:12px;font-size:7px;color:#666;">Swiss: ${formatSwissCoordinates(sw.east, sw.north)}</span></div>`;
						})
						.join('')}
				</div>`
			: '';

	return `<div class="constraints-info" style="background:#fff3cd;border:1px solid #fbbf24;padding:6px;margin-bottom:8px;font-size:8px;">
		<div style="font-weight:bold;margin-bottom:4px;font-size:9px;">ROUTE CONSTRAINTS</div>
		${avoidHtml}${mustGoHtml}
	</div>`;
}

function buildAvoidAreaMapJs(route: Route): string {
	if (route.type === 'DECOY' || !route.avoidAreas?.length) return '';
	return route.avoidAreas
		.map(area => {
			const [[swLat, swLng], [neLat, neLng]] = area.bounds;
			const coords = JSON.stringify([
				[swLat, swLng],
				[neLat, swLng],
				[neLat, neLng],
				[swLat, neLng],
				[swLat, swLng],
			]);
			const eName = area.name.replace(/'/g, "\\'").replace(/"/g, '\\"');
			const eReason = area.reason.replace(/'/g, "\\'").replace(/"/g, '\\"');
			return `L.polygon(${coords}, { color:'#ef4444', fillColor:'#ef4444', fillOpacity:0.3, weight:2 }).addTo(map).bindPopup('${eName}: ${eReason}');`;
		})
		.join('\n');
}

function buildMustGoMapJs(route: Route): string {
	if (route.type === 'DECOY' || !route.mustGoPoints?.length) return '';
	return route.mustGoPoints
		.map(point => {
			const eName = point.name.replace(/'/g, "\\'").replace(/"/g, '\\"');
			return `L.marker([${point.lat}, ${point.lng}], { icon: L.divIcon({ html: '<div style="background:#f59e0b;color:white;border-radius:50%;width:16px;height:16px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:10px;border:2px solid white;">M</div>', iconSize:[16,16], iconAnchor:[8,8] }) }).addTo(map).bindPopup('${eName} (Priority: ${point.priority})');`;
		})
		.join('\n');
}

export function printRouteViewer(route: Route, distance: number): void {
	const coordinates = route.geometry?.coordinates ?? [];
	const waypoints = selectPrintWaypoints(coordinates, distance);
	const locale = getCurrentLocale();
	const now = new Date();

	const startSwiss = route.fromPoint
		? formatSwissCoordinates(
				wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east,
				wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north
		  )
		: null;

	const endCoord: { lat: number; lng: number } | null =
		route.type === 'DECOY' && coordinates.length > 0
			? { lat: coordinates[coordinates.length - 1][1], lng: coordinates[coordinates.length - 1][0] }
			: route.toPoint ?? null;

	const endSwiss = endCoord
		? formatSwissCoordinates(
				wgs84ToSwiss(endCoord.lat, endCoord.lng).east,
				wgs84ToSwiss(endCoord.lat, endCoord.lng).north
		  )
		: null;

	const waypointsHtml = waypoints
		.map(
			(wp, i) => `
		<div class="waypoint">
			<div class="waypoint-header">
				<span>${i + 1}. ${wp.instruction}</span>
				<span>${wp.distance.toFixed(1)} km</span>
			</div>
			<div class="waypoint-coords">
				Swiss: ${formatSwissCoordinates(wgs84ToSwiss(wp.lat, wp.lng).east, wgs84ToSwiss(wp.lat, wp.lng).north)}
			</div>
			<div class="waypoint-coords">WGS84: ${wp.lat.toFixed(5)}, ${wp.lng.toFixed(5)}</div>
		</div>`
		)
		.join('');

	const printContent = `<!DOCTYPE html>
<html>
<head>
	<title>Route: ${route.name}</title>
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
			body { margin: 0; padding: 8px; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
			.container { break-inside: avoid; height: auto; max-height: none; }
			.waypoint { break-inside: avoid; }
			.itinerary-section { overflow-y: visible; }
		}
	</style>
</head>
<body>
	<div class="page">
		<div class="header">
			<h1>${route.name}</h1>
			<div class="meta">
				<div>Military Route Documentation</div>
				<div>${now.toLocaleDateString(locale)} ${now.toLocaleTimeString(locale)}</div>
			</div>
		</div>
		<div class="container">
			<div class="map-section">
				<div class="route-info">
					<div><strong>From:</strong> ${route.fromPoint?.name ?? 'Unknown'}</div>
					<div><strong>To:</strong> ${route.toPoint?.name ?? 'Unknown'}</div>
					<div><strong>Distance:</strong> ${distance.toFixed(1)} km</div>
					<div><strong>Est. Time:</strong> ${Math.round(distance * 1.5)} min</div>
					${startSwiss ? `<div class="coordinates full-width"><strong>Start Swiss:</strong> ${startSwiss}</div>` : ''}
					${endSwiss ? `<div class="coordinates full-width"><strong>End Swiss:</strong> ${endSwiss}</div>` : ''}
				</div>
				${buildConstraintsHtml(route)}
				<div id="map"></div>
				<div class="map-caption">Route visualization with NATO PEN and PEC symbols</div>
			</div>
			<div class="itinerary-section">
				<h3 class="waypoints-title">Itinerary (${waypoints.length} points)</h3>
				${waypointsHtml}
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
		function initMap() {
			if (typeof L === 'undefined' || !document.getElementById('map')) {
				setTimeout(initMap, 100); return;
			}
			const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${
				coordinates.length > 0 ? coordinates[0][1] : 46.8
			}, ${coordinates.length > 0 ? coordinates[0][0] : 8.2}], 10);
			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(map);
			const routeCoords = ${JSON.stringify(coordinates.map(c => [c[1], c[0]]))};
			if (routeCoords.length > 0) {
				const routeLine = L.polyline(routeCoords, { color: '#2563eb', weight: 4, opacity: 0.8 }).addTo(map);
				map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
				setTimeout(function() { map.invalidateSize(); map.fitBounds(routeLine.getBounds(), { padding: [20, 20] }); }, 300);
			}
			const penSvg = '${PEN_SVG.replace(/'/g, "\\'")}';
			const pecSvg = '${PEC_SVG.replace(/'/g, "\\'")}';
			${route.fromPoint ? `L.marker([${route.fromPoint.lat}, ${route.fromPoint.lng}], { icon: L.divIcon({ html: penSvg, iconSize: [36, 36], iconAnchor: [18, 36], className: '' }) }).addTo(map);` : ''}
			${buildPecMarkerJs(route)}
			${buildAvoidAreaMapJs(route)}
			${buildMustGoMapJs(route)}
			setTimeout(function() { map.invalidateSize(); }, 200);
			setTimeout(function() { map.invalidateSize(); window.print(); }, 2500);
		}
		document.addEventListener('DOMContentLoaded', initMap);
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
