import { format } from 'date-fns';
import type { TFunction } from 'i18next';
import { wgs84ToSwiss, formatSwissCoordinates } from '../swissCoordinates';
import type { ConvoyItinerary } from '../../types/convoy';

const PEN_SVG =
	'<svg width="32" height="32" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text></svg>';
const PEC_SVG =
	'<svg width="32" height="32" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text></svg>';
const RLY_SVG =
	'<svg width="28" height="28" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">RLY</text></svg>';

export function printConvoyItinerary(convoy: ConvoyItinerary, t: TFunction): void {
	const penSwiss = wgs84ToSwiss(convoy.pen.lat, convoy.pen.lng);
	const pecSwiss = wgs84ToSwiss(convoy.pec.lat, convoy.pec.lng);

	const allCoords: [number, number][] = [];
	convoy.paths.forEach(path => {
		path.coordinates.forEach(c => allCoords.push([c[1], c[0]]));
	});
	allCoords.push([convoy.pen.lat, convoy.pen.lng]);
	allCoords.push([convoy.pec.lat, convoy.pec.lng]);

	const rallyPointsHtml =
		convoy.rallyPoints.length > 0
			? convoy.rallyPoints
					.map(rp => {
						const rpSwiss = wgs84ToSwiss(rp.lat, rp.lng);
						return `
					<div class="rally-item">
						<span class="rally-name">${rp.name}</span> - ${rp.distanceFromStart.toFixed(1)} km<br/>
						<span class="coords">Swiss: ${formatSwissCoordinates(rpSwiss.east, rpSwiss.north)}</span><br/>
						<span style="color: #666;">${rp.description}</span>
					</div>`;
					})
					.join('')
			: `<div style="color: #666; font-size: 8px;">${t('map.convoyViewer.noRallyPointsDefined')}</div>`;

	const avoidAreasHtml =
		convoy.avoidAreas.length > 0
			? `<div class="info-box avoid-box">
				<h3>${t('map.convoyViewer.avoidAreas')} (${convoy.avoidAreas.length})</h3>
				${convoy.avoidAreas
					.map(area => {
						const sw = wgs84ToSwiss(area.bounds[0][0], area.bounds[0][1]);
						const ne = wgs84ToSwiss(area.bounds[1][0], area.bounds[1][1]);
						return `<div class="avoid-item">
							<strong>${area.name}</strong>: ${area.reason}<br/>
							<span class="coords">SW: ${formatSwissCoordinates(sw.east, sw.north)} | NE: ${formatSwissCoordinates(ne.east, ne.north)}</span>
						</div>`;
					})
					.join('')}
			</div>`
			: '';

	const phaseLineDrawJs = (convoy.phaseLines || [])
		.map(pl => {
			if (pl.coordinates.length < 2) return '';
			const start = pl.coordinates[0];
			const end = pl.coordinates[pl.coordinates.length - 1];
			return `L.polyline([[${start.lat}, ${start.lng}], [${end.lat}, ${end.lng}]], {
				color: '#f59e0b', weight: 2, opacity: 0.8
			}).addTo(map);`;
		})
		.join('\n');

	const pathDrawJs = convoy.paths
		.map(
			path => `L.polyline(${JSON.stringify(path.coordinates.map(c => [c[1], c[0]]))}, {
			color: '${path.color}',
			weight: ${path.name === 'ALPHA' ? 4 : 3},
			opacity: 0.8,
			dashArray: ${path.name === 'CHARLIE' ? '"8, 8"' : 'null'}
		}).addTo(map);`
		)
		.join('\n');

	const avoidAreaDrawJs = convoy.avoidAreas
		.map(
			area => `L.rectangle(${JSON.stringify(area.bounds)}, {
			color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.2, weight: 2
		}).addTo(map);`
		)
		.join('\n');

	const rallyMarkersJs = convoy.rallyPoints
		.map(
			rp => `L.marker([${rp.lat}, ${rp.lng}], {
			icon: L.divIcon({
				html: '<div style="display:flex;flex-direction:column;align-items:center;">${RLY_SVG.replace(/'/g, "\\'")}<div style="background:rgba(0,0,0,0.8);color:white;padding:1px 4px;font-size:9px;font-weight:bold;border-radius:2px;margin-top:1px;">${rp.name}</div></div>',
				iconSize: [28, 40], iconAnchor: [14, 28], className: ''
			})
		}).addTo(map);`
		)
		.join('\n');

	const printContent = `<!DOCTYPE html>
<html>
<head>
	<title>Convoy: ${convoy.name}</title>
	<meta charset="utf-8">
	<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
	<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
	<style>
		@page { size: A4 landscape; margin: 8mm; }
		* { box-sizing: border-box; }
		body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.2; color: #000; font-size: 9px; }
		.page { width: 277mm; height: 190mm; padding: 4mm; overflow: hidden; }
		.header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 4px; margin-bottom: 6px; }
		.header h1 { margin: 0; font-size: 16px; font-weight: bold; }
		.header .meta { text-align: right; font-size: 8px; color: #444; }
		.container { display: flex; gap: 8px; height: calc(100% - 35px); }
		.map-section { flex: 1.8; display: flex; flex-direction: column; }
		.info-section { flex: 1; display: flex; flex-direction: column; gap: 6px; }
		#map { flex: 1; border: 1px solid #000; min-height: 120mm; }
		.info-box { border: 1px solid #333; padding: 6px; background: #f9fafb; }
		.info-box h3 { margin: 0 0 4px 0; font-size: 10px; border-bottom: 1px solid #333; padding-bottom: 2px; }
		.points-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
		.point-box { padding: 4px; background: white; border: 1px solid #ccc; }
		.point-box.pen { border-left: 3px solid #22c55e; }
		.point-box.pec { border-left: 3px solid #ef4444; }
		.point-label { font-weight: bold; font-size: 10px; margin-bottom: 2px; }
		.coords { font-family: monospace; font-size: 8px; color: #333; }
		.rally-list { max-height: 45mm; overflow: hidden; }
		.rally-item { padding: 3px 0; border-bottom: 1px solid #eee; font-size: 8px; }
		.rally-item:last-child { border-bottom: none; }
		.rally-name { font-weight: bold; color: #0ea5e9; }
		.avoid-box { background: #fef2f2; border-color: #ef4444; }
		.avoid-item { padding: 2px 0; font-size: 8px; }
		.legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 7px; margin-top: 4px; padding: 4px; background: #f3f4f6; border: 1px solid #ccc; }
		.legend-item { display: flex; align-items: center; gap: 4px; }
		.legend-line { width: 16px; height: 3px; }
		@media print {
			body { margin: 0; padding: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
			.page { page-break-after: avoid; }
		}
	</style>
</head>
<body>
	<div class="page">
		<div class="header">
			<h1>${convoy.name}</h1>
			<div class="meta">
				<div>${t('map.convoyViewer.document')}</div>
				<div>${format(new Date(), 'dd MMM yyyy HH:mm')}</div>
				<div><strong>${t('map.convoyViewer.totalDistance')}:</strong> ${convoy.totalDistance.toFixed(1)} km</div>
			</div>
		</div>
		<div class="container">
			<div class="map-section">
				<div id="map"></div>
				<div class="legend">
					<div class="legend-item"><div class="legend-line" style="background:#2563eb;"></div><span>ALPHA (${t('map.convoyViewer.primary')})</span></div>
					<div class="legend-item"><div class="legend-line" style="background:#ec4899;"></div><span>BRAVO (${t('map.convoyViewer.secondary')})</span></div>
					<div class="legend-item"><div class="legend-line" style="background:#8b5cf6;border-top:2px dashed #8b5cf6;height:0;"></div><span>CHARLIE (${t('map.convoyViewer.tertiary')})</span></div>
					<div class="legend-item"><div class="legend-line" style="background:#f59e0b;"></div><span>${t('map.convoyViewer.phaseLines')}</span></div>
					<div class="legend-item"><div style="width:12px;height:12px;background:#0ea5e9;border-radius:2px;"></div><span>${t('map.convoyViewer.rallyPoints')}</span></div>
					<div class="legend-item"><div style="width:12px;height:12px;background:rgba(239,68,68,0.3);border:1px solid #ef4444;"></div><span>${t('map.convoyViewer.avoidAreas')}</span></div>
				</div>
			</div>
			<div class="info-section">
				<div class="info-box">
					<h3>${t('map.convoyViewer.startEndPoints')}</h3>
					<div class="points-grid">
						<div class="point-box pen">
							<div class="point-label">PEN (Start)</div>
							<div class="coords">
								Swiss: ${formatSwissCoordinates(penSwiss.east, penSwiss.north)}<br/>
								WGS84: ${convoy.pen.lat.toFixed(5)}, ${convoy.pen.lng.toFixed(5)}
							</div>
						</div>
						<div class="point-box pec">
							<div class="point-label">PEC (End)</div>
							<div class="coords">
								Swiss: ${formatSwissCoordinates(pecSwiss.east, pecSwiss.north)}<br/>
								WGS84: ${convoy.pec.lat.toFixed(5)}, ${convoy.pec.lng.toFixed(5)}
							</div>
						</div>
					</div>
				</div>
				<div class="info-box">
					<h3>${t('map.convoyViewer.rallyPoints')} (${convoy.rallyPoints.length})</h3>
					<div class="rally-list">${rallyPointsHtml}</div>
				</div>
				${avoidAreasHtml}
				<div class="info-box" style="flex:1;">
					<h3>${t('map.convoyViewer.phaseLines')} (${(convoy.phaseLines || []).length})</h3>
					<div style="font-size:8px;">
						${(convoy.phaseLines || [])
							.map(
								pl => `<div style="margin-bottom:2px;"><strong>PL ${pl.name}</strong> @ ${pl.distanceFromStart.toFixed(1)} km</div>`
							)
							.join('')}
					</div>
				</div>
			</div>
		</div>
	</div>
	<script>
		document.addEventListener('DOMContentLoaded', function() {
			const map = L.map('map', { zoomControl: false, attributionControl: false });
			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
			const bounds = L.latLngBounds(${JSON.stringify(allCoords)});
			map.fitBounds(bounds, { padding: [20, 20] });
			${pathDrawJs}
			${phaseLineDrawJs}
			${avoidAreaDrawJs}
			L.marker([${convoy.pen.lat}, ${convoy.pen.lng}], {
				icon: L.divIcon({ html: '${PEN_SVG.replace(/'/g, "\\'")}', iconSize: [32, 32], iconAnchor: [16, 32], className: '' })
			}).addTo(map);
			L.marker([${convoy.pec.lat}, ${convoy.pec.lng}], {
				icon: L.divIcon({ html: '${PEC_SVG.replace(/'/g, "\\'")}', iconSize: [32, 32], iconAnchor: [16, 32], className: '' })
			}).addTo(map);
			${rallyMarkersJs}
			setTimeout(function() { window.print(); }, 1500);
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

export function exportConvoyToGeoJSON(convoy: ConvoyItinerary): void {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const features: any[] = [];

	convoy.paths.forEach(path => {
		if (path.coordinates.length > 0) {
			features.push({
				type: 'Feature',
				properties: {
					name: `Path ${path.name}`,
					description: path.description,
					pathType: path.name,
					color: path.color,
				},
				geometry: { type: 'LineString', coordinates: path.coordinates },
			});
		}
	});

	features.push({
		type: 'Feature',
		properties: { name: 'PEN (Start)', type: 'pen' },
		geometry: { type: 'Point', coordinates: [convoy.pen.lng, convoy.pen.lat] },
	});
	features.push({
		type: 'Feature',
		properties: { name: 'PEC (End)', type: 'pec' },
		geometry: { type: 'Point', coordinates: [convoy.pec.lng, convoy.pec.lat] },
	});

	convoy.rallyPoints.forEach(rp => {
		features.push({
			type: 'Feature',
			properties: { name: `Rally Point ${rp.name}`, description: rp.description, type: 'rallyPoint' },
			geometry: { type: 'Point', coordinates: [rp.lng, rp.lat] },
		});
	});

	const geojson = {
		type: 'FeatureCollection',
		properties: { name: convoy.name, totalDistance: convoy.totalDistance, createdAt: convoy.createdAt },
		features,
	};

	const blob = new Blob([JSON.stringify(geojson, null, 2)], { type: 'application/json' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = `convoy-${convoy.name.replace(/\s+/g, '-').toLowerCase()}.geojson`;
	a.click();
	URL.revokeObjectURL(url);
}
