/* eslint-disable no-useless-escape */
import { format } from 'date-fns';
import { wgs84ToSwiss, formatSwissCoordinates } from './swissCoordinates';
import { getCurrentLocale } from '../i18n';

// Types
interface MapPoint {
	id: string;
	name: string;
	type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';
	lat: number;
	lng: number;
	metadata?: string;
}

interface AvoidArea {
	id: string;
	name: string;
	bounds: [[number, number], [number, number]];
	reason: string;
}

interface MustGoPoint {
	id: string;
	name: string;
	lat: number;
	lng: number;
	priority: number;
}

interface Route {
	id: string;
	name: string;
	type: 'PRIMARY' | 'WAITING_LOOP' | 'DECOY';
	geometry: {
		type: string;
		coordinates: [number, number][];
	};
	fromPoint?: MapPoint;
	toPoint?: MapPoint;
	avoidAreas?: AvoidArea[];
	mustGoPoints?: MustGoPoint[];
	createdAt?: string;
}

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

type TFunction = (key: string) => string;

export function printConvoy(convoy: ConvoyItinerary, t: TFunction): void {
	const printWindow = window.open('', '_blank', 'width=1200,height=800');
	if (!printWindow) return;

	// Calculate Swiss coordinates for PEN and PEC
	const penSwiss = wgs84ToSwiss(convoy.pen.lat, convoy.pen.lng);
	const pecSwiss = wgs84ToSwiss(convoy.pec.lat, convoy.pec.lng);

	// Get all path coordinates for map bounds
	const allCoords: [number, number][] = [];
	convoy.paths.forEach(path => {
		path.coordinates.forEach(c => allCoords.push([c[1], c[0]]));
	});
	allCoords.push([convoy.pen.lat, convoy.pen.lng]);
	allCoords.push([convoy.pec.lat, convoy.pec.lng]);

	// NATO symbol SVGs for print
	const penSvg =
		'<svg width="32" height="32" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text></svg>';
	const pecSvg =
		'<svg width="32" height="32" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text></svg>';
	const rlySvg =
		'<svg width="28" height="28" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">RLY</text></svg>';

	const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Convoy: ${convoy.name}</title>
        <meta charset="utf-8">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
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
            font-size: 9px;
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
            padding-bottom: 4px; 
            margin-bottom: 6px;
          }
          
          .header h1 { 
            margin: 0; 
            font-size: 16px;
            font-weight: bold;
          }
          
          .header .meta {
            text-align: right;
            font-size: 8px;
            color: #444;
          }
          
          .container {
            display: flex;
            gap: 8px;
            height: calc(100% - 35px);
          }
          
          .map-section {
            flex: 1.8;
            display: flex;
            flex-direction: column;
          }
          
          .info-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 6px;
          }
          
          #map {
            flex: 1;
            border: 1px solid #000;
            min-height: 120mm;
          }
          
          .info-box {
            border: 1px solid #333;
            padding: 6px;
            background: #f9fafb;
          }
          
          .info-box h3 {
            margin: 0 0 4px 0;
            font-size: 10px;
            border-bottom: 1px solid #333;
            padding-bottom: 2px;
          }
          
          .points-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
          }
          
          .point-box {
            padding: 4px;
            background: white;
            border: 1px solid #ccc;
          }
          
          .point-box.pen {
            border-left: 3px solid #22c55e;
          }
          
          .point-box.pec {
            border-left: 3px solid #ef4444;
          }
          
          .point-label {
            font-weight: bold;
            font-size: 10px;
            margin-bottom: 2px;
          }
          
          .coords {
            font-family: monospace;
            font-size: 8px;
            color: #333;
          }
          
          .rally-list {
            max-height: 45mm;
            overflow: hidden;
          }
          
          .rally-item {
            padding: 3px 0;
            border-bottom: 1px solid #eee;
            font-size: 8px;
          }
          
          .rally-item:last-child {
            border-bottom: none;
          }
          
          .rally-name {
            font-weight: bold;
            color: #0ea5e9;
          }
          
          .avoid-box {
            background: #fef2f2;
            border-color: #ef4444;
          }
          
          .avoid-item {
            padding: 2px 0;
            font-size: 8px;
          }
          
          .legend {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
            font-size: 7px;
            margin-top: 4px;
            padding: 4px;
            background: #f3f4f6;
            border: 1px solid #ccc;
          }
          
          .legend-item {
            display: flex;
            align-items: center;
            gap: 4px;
          }
          
          .legend-line {
            width: 16px;
            height: 3px;
          }
          
          @media print {
            body { 
              margin: 0; 
              padding: 0;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
            .page {
              page-break-after: avoid;
            }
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
              <div><strong>${t(
								'map.convoyViewer.totalDistance'
							)}:</strong> ${convoy.totalDistance.toFixed(1)} km</div>
            </div>
          </div>
          
          <div class="container">
            <div class="map-section">
              <div id="map"></div>
              <div class="legend">
                <div class="legend-item">
                  <div class="legend-line" style="background: #2563eb;"></div>
                  <span>ALPHA (${t('map.convoyViewer.primary')})</span>
                </div>
                <div class="legend-item">
                  <div class="legend-line" style="background: #ec4899;"></div>
                  <span>BRAVO (${t('map.convoyViewer.secondary')})</span>
                </div>
                <div class="legend-item">
                  <div class="legend-line" style="background: #8b5cf6; border-top: 2px dashed #8b5cf6; height: 0;"></div>
                  <span>CHARLIE (${t('map.convoyViewer.tertiary')})</span>
                </div>
                <div class="legend-item">
                  <div class="legend-line" style="background: #f59e0b;"></div>
                  <span>${t('map.convoyViewer.phaseLines')}</span>
                </div>
                <div class="legend-item">
                  <div style="width: 12px; height: 12px; background: #0ea5e9; border-radius: 2px;"></div>
                  <span>${t('map.convoyViewer.rallyPoints')}</span>
                </div>
                <div class="legend-item">
                  <div style="width: 12px; height: 12px; background: rgba(239,68,68,0.3); border: 1px solid #ef4444;"></div>
                  <span>${t('map.convoyViewer.avoidAreas')}</span>
                </div>
              </div>
            </div>
            
            <div class="info-section">
              <div class="info-box">
                <h3>${t('map.convoyViewer.startEndPoints')}</h3>
                <div class="points-grid">
                  <div class="point-box pen">
                    <div class="point-label">PEN (Start)</div>
                    <div class="coords">
                      Swiss: ${formatSwissCoordinates(
												penSwiss.east,
												penSwiss.north
											)}<br/>
                      WGS84: ${convoy.pen.lat.toFixed(5)}, ${convoy.pen.lng.toFixed(
		5
	)}
                    </div>
                  </div>
                  <div class="point-box pec">
                    <div class="point-label">PEC (End)</div>
                    <div class="coords">
                      Swiss: ${formatSwissCoordinates(
												pecSwiss.east,
												pecSwiss.north
											)}<br/>
                      WGS84: ${convoy.pec.lat.toFixed(5)}, ${convoy.pec.lng.toFixed(
		5
	)}
                    </div>
                  </div>
                </div>
              </div>
              
              <div class="info-box">
                <h3>${t('map.convoyViewer.rallyPoints')} (${
		convoy.rallyPoints.length
	})</h3>
                <div class="rally-list">
                  ${
										convoy.rallyPoints.length > 0
											? convoy.rallyPoints
													.map(rp => {
														const rpSwiss = wgs84ToSwiss(rp.lat, rp.lng);
														return `
                      <div class="rally-item">
                        <span class="rally-name">${
													rp.name
												}</span> - ${rp.distanceFromStart.toFixed(1)} km<br/>
                        <span class="coords">Swiss: ${formatSwissCoordinates(
													rpSwiss.east,
													rpSwiss.north
												)}</span><br/>
                        <span style="color: #666;">${rp.description}</span>
                      </div>
                    `;
													})
													.join('')
											: `<div style="color: #666; font-size: 8px;">${t(
													'map.convoyViewer.noRallyPointsDefined'
											  )}</div>`
									}
                </div>
              </div>
              
              ${
								convoy.avoidAreas.length > 0
									? `
              <div class="info-box avoid-box">
                <h3>${t('map.convoyViewer.avoidAreas')} (${
											convoy.avoidAreas.length
									  })</h3>
                ${convoy.avoidAreas
									.map(area => {
										const sw = wgs84ToSwiss(area.bounds[0][0], area.bounds[0][1]);
										const ne = wgs84ToSwiss(area.bounds[1][0], area.bounds[1][1]);
										return `
                    <div class="avoid-item">
                      <strong>${area.name}</strong>: ${area.reason}<br/>
                      <span class="coords">SW: ${formatSwissCoordinates(
												sw.east,
												sw.north
											)} | NE: ${formatSwissCoordinates(ne.east, ne.north)}</span>
                    </div>
                  `;
									})
									.join('')}
              </div>
              `
									: ''
							}
              
              <div class="info-box" style="flex: 1;">
                <h3>${t('map.convoyViewer.phaseLines')} (${
		convoy.phaseLines.length
	})</h3>
                <div style="font-size: 8px;">
                  ${convoy.phaseLines
										.map(
											pl => `
                    <div style="margin-bottom: 2px;">
                      <strong>PL ${
												pl.name
											}</strong> @ ${pl.distanceFromStart.toFixed(1)} km
                    </div>
                  `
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
            
            // Draw paths
            ${convoy.paths
							.map(
								path => `
              L.polyline(${JSON.stringify(
								path.coordinates.map(c => [c[1], c[0]])
							)}, {
                color: '${path.color}',
                weight: ${path.name === 'ALPHA' ? 4 : 3},
                opacity: 0.8,
                dashArray: ${path.name === 'CHARLIE' ? '"8, 8"' : 'null'}
              }).addTo(map);
            `
							)
							.join('\n')}
            
            // Draw phase lines
            ${convoy.phaseLines
							.map(pl => {
								if (pl.coordinates.length >= 2) {
									const start = pl.coordinates[0];
									const end = pl.coordinates[pl.coordinates.length - 1];
									return `
                  L.polyline([[${start.lat}, ${start.lng}], [${end.lat}, ${end.lng}]], {
                    color: '#f59e0b',
                    weight: 2,
                    opacity: 0.8
                  }).addTo(map);
                `;
								}
								return '';
							})
							.join('\n')}
            
            // Draw avoid areas
            ${convoy.avoidAreas
							.map(
								area => `
              L.rectangle(${JSON.stringify(area.bounds)}, {
                color: '#ef4444',
                fillColor: '#ef4444',
                fillOpacity: 0.2,
                weight: 2
              }).addTo(map);
            `
							)
							.join('\n')}
            
            // Add PEN marker
            L.marker([${convoy.pen.lat}, ${convoy.pen.lng}], {
              icon: L.divIcon({
                html: '${penSvg.replace(/'/g, "\\'")}',
                iconSize: [32, 32],
                iconAnchor: [16, 32],
                className: ''
              })
            }).addTo(map);
            
            // Add PEC marker
            L.marker([${convoy.pec.lat}, ${convoy.pec.lng}], {
              icon: L.divIcon({
                html: '${pecSvg.replace(/'/g, "\\'")}',
                iconSize: [32, 32],
                iconAnchor: [16, 32],
                className: ''
              })
            }).addTo(map);
            
            // Add rally points
            ${convoy.rallyPoints
							.map(
								rp => `
              L.marker([${rp.lat}, ${rp.lng}], {
                icon: L.divIcon({
                  html: '<div style="display: flex; flex-direction: column; align-items: center;">${rlySvg.replace(
										/'/g,
										"\\'"
									)}<div style="background: rgba(0,0,0,0.8); color: white; padding: 1px 4px; font-size: 9px; font-weight: bold; border-radius: 2px; margin-top: 1px;">${
									rp.name
								}</div></div>',
                  iconSize: [28, 40],
                  iconAnchor: [14, 28],
                  className: ''
                })
              }).addTo(map);
            `
							)
							.join('\n')}
            
            // Print after map loads
            setTimeout(function() {
              window.print();
            }, 2000);
          });
        <\/script>
      </body>
      </html>
    `;

	printWindow.document.write(printContent);
	printWindow.document.close();
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function printRoute(route: Route, t: TFunction): void {
	const printWindow = window.open('', '_blank', 'width=1200,height=800');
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
					return acc + Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111;
			  }, 0)
			: 0;

	// Select only key waypoints - start, end, and evenly spaced intermediate points
	const maxWaypoints = 15;
	const allWaypoints = coordinates.map((coord, index) => ({
		lat: coord[1],
		lng: coord[0],
		originalIndex: index,
		distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1)),
	}));

	let selectedWaypoints: typeof allWaypoints = [];
	if (allWaypoints.length <= maxWaypoints) {
		selectedWaypoints = allWaypoints;
	} else {
		selectedWaypoints = [allWaypoints[0]];
		const intermediateCount = maxWaypoints - 2;
		const step = Math.floor((allWaypoints.length - 2) / intermediateCount);
		for (let i = 1; i < intermediateCount + 1; i++) {
			const index = Math.min(i * step, allWaypoints.length - 2);
			if (index > 0 && index < allWaypoints.length - 1) {
				selectedWaypoints.push(allWaypoints[index]);
			}
		}
		selectedWaypoints.push(allWaypoints[allWaypoints.length - 1]);
	}

	const waypoints = selectedWaypoints.map((wp, index) => ({
		...wp,
		instruction:
			index === 0
				? t('map.routeViewer.start').toUpperCase()
				: index === selectedWaypoints.length - 1
				? t('map.routeViewer.end').toUpperCase()
				: `${t('map.checkpoint')} ${index}`,
	}));

	// Pre-translate all strings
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

	// Get route display name
	const getDisplayName = (routeName: string, routeType: string) => {
		if (routeType === 'WAITING_LOOP') {
			return 'WAITING LOOP';
		}
		if (route.fromPoint && route.toPoint) {
			return `${route.fromPoint.name} to ${route.toPoint.name}`;
		}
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
        <title>Route: ${getDisplayName(route.name, route.type)}</title>
        <meta charset="utf-8">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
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
              padding: 0;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
            .page {
              page-break-after: avoid;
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
              <div>${translations.militaryRouteDoc}</div>
              <div>${new Date().toLocaleDateString(
								getCurrentLocale()
							)} ${new Date().toLocaleTimeString(getCurrentLocale())}</div>
            </div>
          </div>
          
          <div class="container">
            <div class="map-section">
              <div class="route-info">
                <div><strong>${translations.from}</strong> ${
		route.fromPoint?.name || 'Unknown'
	}</div>
                <div><strong>${translations.to}</strong> ${
		route.toPoint?.name || 'Unknown'
	}</div>
                <div><strong>${translations.distance}</strong> ${distance.toFixed(
		1
	)} km</div>
                <div><strong>${translations.estTime}</strong> ${Math.round(
		distance * 1.5
	)} ${translations.min}</div>
                ${
									route.fromPoint
										? `<div class="coordinates full-width"><strong>${
												translations.startSwiss
										  }</strong> ${formatSwissCoordinates(
												wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).east,
												wgs84ToSwiss(route.fromPoint.lat, route.fromPoint.lng).north
										  )}</div>`
										: ''
								}
                ${(() => {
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
										return `<div class="coordinates full-width"><strong>${
											translations.endSwiss
										}</strong> ${formatSwissCoordinates(
											wgs84ToSwiss(endLat, endLng).east,
											wgs84ToSwiss(endLat, endLng).north
										)}</div>`;
									}
									if (route.toPoint) {
										return `<div class="coordinates full-width"><strong>${
											translations.endSwiss
										}</strong> ${formatSwissCoordinates(
											wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).east,
											wgs84ToSwiss(route.toPoint.lat, route.toPoint.lng).north
										)}</div>`;
									}
									return '';
								})()}
              </div>
              
              ${
								route.type !== 'DECOY' &&
								(route.avoidAreas?.length || route.mustGoPoints?.length)
									? `
				<div class="constraints-info" style="background: #fff3cd; border: 1px solid #fbbf24; padding: 6px; margin-bottom: 8px; font-size: 8px;">
					<div style="font-weight: bold; margin-bottom: 4px; font-size: 9px;">${
						translations.routeConstraints
					}</div>
					
					${
						route.avoidAreas && route.avoidAreas.length > 0
							? `
					<div style="margin-bottom: 4px;">
						<div style="font-weight: bold; color: #dc2626;">${translations.avoidAreas} (${
									route.avoidAreas.length
							  }):</div>
						${route.avoidAreas
							.map(
								(area, index) => `
							<div style="margin-left: 8px; margin-bottom: 1px; line-height: 1.2;">
								${index + 1}. <strong>${area.name}</strong> - ${area.reason}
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
						<div style="font-weight: bold; color: #d97706;">📍 ${translations.mustGoPoints} (${
									route.mustGoPoints.length
							  }):</div>
						${route.mustGoPoints
							.map((point, index) => {
								const swissCoords = wgs84ToSwiss(point.lat, point.lng);
								return `
								<div style="margin-left: 8px; margin-bottom: 1px; line-height: 1.2;">
									${index + 1}. <strong>${point.name}</strong> (${translations.priority}: ${
									point.priority
								})
									<br/><span style="margin-left: 12px; font-size: 7px; color: #666;">
										${translations.swissCoords}: ${formatSwissCoordinates(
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
							}              <div id="map"></div>
              <div class="map-caption">
                ${translations.routeVisualization}
              </div>
            </div>
            
            <div class="itinerary-section">
              <h3 class="waypoints-title">${translations.itinerary} (${
		waypoints.length
	} ${translations.points})</h3>
              
              ${waypoints
								.map((waypoint, index) => {
									const swissCoords = wgs84ToSwiss(waypoint.lat, waypoint.lng);
									return `
                  <div class="waypoint">
                    <div class="waypoint-header">
                      <span>${index + 1}. ${waypoint.instruction}</span>
                      <span>${waypoint.distance?.toFixed(1)} km</span>
                    </div>
                    <div class="waypoint-coords">
                      ${translations.swissCoords}: ${formatSwissCoordinates(
										swissCoords.east,
										swissCoords.north
									)}
                    </div>
                    <div class="waypoint-coords">
                      ${translations.wgs84}: ${waypoint.lat.toFixed(
										5
									)}, ${waypoint.lng.toFixed(5)}
                    </div>
                  </div>
                `;
								})
								.join('')}
              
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
            const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${
							coordinates.length > 0 ? coordinates[0][1] : 46.8
						}, ${coordinates.length > 0 ? coordinates[0][0] : 8.2}], 10);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
            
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
              
              setTimeout(function() {
                map.invalidateSize();
                map.fitBounds(routeLine.getBounds(), { padding: [20, 20] });
              }, 300);
            }
            
            const penSvg = '<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEN</text></svg>';
            const pecSvg = '<svg width="36" height="36" viewBox="1650 0 1550 2900" fill="none" xmlns="http://www.w3.org/2000/svg"><polygon points="1729,49 1729,1918 3128,1918 3128,49" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><polygon points="1729,1918 2428,2828 3128,1918" fill="rgb(128,224,255)" stroke="black" stroke-width="74"/><text x="2428" y="1200" text-anchor="middle" font-size="580" font-family="Arial" font-weight="bold" fill="black">PEC</text></svg>';
            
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
            
            ${pecMarkerHtml}
            
            ${
							route.type !== 'DECOY' &&
							route.avoidAreas &&
							route.avoidAreas.length > 0
								? `
            ${route.avoidAreas
							.map(area => {
								const [[swLat, swLng], [neLat, neLng]] = area.bounds;
								const areaCoords = [
									[swLat, swLng],
									[neLat, swLng],
									[neLat, neLng],
									[swLat, neLng],
									[swLat, swLng],
								];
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
            ${route.mustGoPoints
							.map(point => {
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
            
            setTimeout(function() {
              map.invalidateSize();
            }, 200);
            
            setTimeout(function() {
              map.invalidateSize();
            }, 1000);
            
            setTimeout(function() {
              map.invalidateSize();
              window.print();
            }, 2500);
          });
        <\/script>
      </body>
      </html>
    `;

	printWindow.document.write(printContent);
	printWindow.document.close();
}
