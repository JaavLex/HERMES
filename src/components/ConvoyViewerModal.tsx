/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
	X,
	Printer,
	Download,
	MapPin,
	Radio,
	Users,
	Navigation,
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { format } from 'date-fns';
import { renderToString } from 'react-dom/server';
import { NATOSymbol } from './NATOSymbols';
import { wgs84ToSwiss, formatSwissCoordinates } from '../utils/swissCoordinates';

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

interface AvoidArea {
	id: string;
	name: string;
	bounds: [[number, number], [number, number]];
	reason: string;
}

interface ConvoyItinerary {
	id: string;
	name: string;
	pen: { lat: number; lng: number; name: string };
	pec: { lat: number; lng: number; name: string };
	paths: ConvoyPath[];
	phaseLines?: PhaseLine[];
	rallyPoints?: RallyPoint[];
	avoidAreas?: AvoidArea[];
	totalDistance: number;
	createdAt?: Date | string;
}

interface Props {
	isOpen: boolean;
	onClose: () => void;
	convoy: ConvoyItinerary | null;
}

export default function ConvoyViewerModal({ isOpen, onClose, convoy }: Props) {
	const { t } = useTranslation();
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);

	useEffect(() => {
		if (!isOpen || !mapRef.current || !convoy) return;

		// Clean up existing map
		if (mapInstance.current) {
			mapInstance.current.remove();
			mapInstance.current = null;
		}

		// Create map
		const map = L.map(mapRef.current, {
			zoomControl: true,
			attributionControl: false,
		}).setView([convoy.pen.lat, convoy.pen.lng], 10);

		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '© OpenStreetMap',
		}).addTo(map);

		mapInstance.current = map;

		// Add PEN marker with NATO symbol - point at coordinate
		const penSvg = renderToString(<NATOSymbol type="PEN" size={44} />);
		L.marker([convoy.pen.lat, convoy.pen.lng], {
			icon: L.divIcon({
				html: penSvg,
				iconSize: [44, 44],
				iconAnchor: [22, 44], // Bottom center (pentagon point)
			}),
		}).addTo(map);

		// Add PEC marker with NATO symbol - point at coordinate
		const pecSvg = renderToString(<NATOSymbol type="PEC" size={44} />);
		L.marker([convoy.pec.lat, convoy.pec.lng], {
			icon: L.divIcon({
				html: pecSvg,
				iconSize: [44, 44],
				iconAnchor: [22, 44], // Bottom center (pentagon point)
			}),
		}).addTo(map);

		// Draw paths
		convoy.paths.forEach(path => {
			if (path.coordinates.length > 0) {
				const polyline = L.polyline(
					path.coordinates.map(c => [c[1], c[0]]),
					{
						color: path.color,
						weight: path.name === 'ALPHA' ? 5 : 4,
						opacity: 0.8,
						dashArray: path.name === 'CHARLIE' ? '10, 10' : undefined,
					}
				).addTo(map);
				polyline.bindPopup(
					`<strong>Path ${path.name}</strong><br/>${path.description}`
				);
			}
		});

		// Draw phase lines - single straight line cutting across all paths
		(convoy.phaseLines || []).forEach(phaseLine => {
			if (phaseLine.coordinates.length >= 2) {
				// Draw a single straight line from first to last coordinate
				const startCoord = phaseLine.coordinates[0];
				const endCoord = phaseLine.coordinates[phaseLine.coordinates.length - 1];

				L.polyline(
					[
						[startCoord.lat, startCoord.lng],
						[endCoord.lat, endCoord.lng],
					],
					{ color: '#f59e0b', weight: 3, opacity: 0.85 }
				).addTo(map);

				// Add phase line label - clean military style
				const midLat = (startCoord.lat + endCoord.lat) / 2;
				const midLng = (startCoord.lng + endCoord.lng) / 2;
				L.marker([midLat, midLng], {
					icon: L.divIcon({
						html: `<div style="color: #b45309; font-size: 12px; font-weight: bold; text-shadow: 1px 1px 2px white, -1px -1px 2px white, 1px -1px 2px white, -1px 1px 2px white; white-space: nowrap;">PL ${phaseLine.name}</div>`,
						iconSize: [0, 0],
						iconAnchor: [20, 8],
					}),
				}).addTo(map);
			}
		});

		// Draw rally points with NATO RLY symbol - point at coordinate, name below
		convoy.rallyPoints.forEach(rp => {
			const rlySvg = renderToString(<NATOSymbol type="RALLY_POINT" size={40} />);
			L.marker([rp.lat, rp.lng], {
				icon: L.divIcon({
					html: `<div style="display: flex; flex-direction: column; align-items: center; transform: translateY(-100%);">
            ${rlySvg}
            <div style="background: rgba(0,0,0,0.85); color: white; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: bold; margin-top: 2px; white-space: nowrap;">${rp.name}</div>
          </div>`,
					iconSize: [0, 0],
					iconAnchor: [0, 0],
				}),
			})
				.addTo(map)
				.bindPopup(
					`<strong>Rally Point ${rp.name}</strong><br/>${
						rp.description
					}<br/>Distance: ${rp.distanceFromStart.toFixed(1)} km`
				);
		});

		// Draw avoid areas
		convoy.avoidAreas.forEach(area => {
			L.rectangle(area.bounds, {
				color: '#ef4444',
				fillColor: '#ef4444',
				fillOpacity: 0.2,
				weight: 2,
			})
				.addTo(map)
				.bindPopup(`${area.name}<br/>${area.reason}`);
		});

		// Fit bounds
		const bounds = L.latLngBounds(
			[convoy.pen.lat, convoy.pen.lng],
			[convoy.pec.lat, convoy.pec.lng]
		);
		map.fitBounds(bounds, { padding: [50, 50] });

		return () => {
			if (mapInstance.current) {
				mapInstance.current.remove();
				mapInstance.current = null;
			}
		};
	}, [isOpen, convoy]);

	const handlePrint = () => {
		if (!convoy) return;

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
			(convoy.phaseLines || []).length
		})</h3>
                <div style="font-size: 8px;">
                  ${(convoy.phaseLines || [])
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
            }, 1500);
          });
          
          // Close window after printing
          window.addEventListener('afterprint', function() {
            window.close();
          });
        <\/script>
      </body>
      </html>
    `;

		printWindow.document.write(printContent);
		printWindow.document.close();
	};

	const exportToGeoJSON = () => {
		if (!convoy) return;

		const features: any[] = [];

		// Add paths as LineStrings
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
					geometry: {
						type: 'LineString',
						coordinates: path.coordinates,
					},
				});
			}
		});

		// Add PEN
		features.push({
			type: 'Feature',
			properties: { name: 'PEN (Start)', type: 'pen' },
			geometry: { type: 'Point', coordinates: [convoy.pen.lng, convoy.pen.lat] },
		});

		// Add PEC
		features.push({
			type: 'Feature',
			properties: { name: 'PEC (End)', type: 'pec' },
			geometry: { type: 'Point', coordinates: [convoy.pec.lng, convoy.pec.lat] },
		});

		// Add rally points
		convoy.rallyPoints.forEach(rp => {
			features.push({
				type: 'Feature',
				properties: {
					name: `Rally Point ${rp.name}`,
					description: rp.description,
					type: 'rallyPoint',
				},
				geometry: { type: 'Point', coordinates: [rp.lng, rp.lat] },
			});
		});

		const geojson = {
			type: 'FeatureCollection',
			properties: {
				name: convoy.name,
				totalDistance: convoy.totalDistance,
				createdAt: convoy.createdAt,
			},
			features,
		};

		const blob = new Blob([JSON.stringify(geojson, null, 2)], {
			type: 'application/json',
		});
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `convoy-${convoy.name.replace(/\s+/g, '-').toLowerCase()}.geojson`;
		a.click();
		URL.revokeObjectURL(url);
	};

	if (!isOpen || !convoy) return null;

	const createdDate =
		typeof convoy.createdAt === 'string'
			? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
			: format(convoy.createdAt, 'dd MMM yyyy HH:mm');

	return (
		<div
			style={{
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				bottom: 0,
				backgroundColor: 'rgba(0, 0, 0, 0.5)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				zIndex: 1000,
			}}
		>
			<div
				style={{
					backgroundColor: 'white',
					borderRadius: '12px',
					width: '95vw',
					height: '90vh',
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
				}}
			>
				{/* Header */}
				<div
					style={{
						padding: '16px 24px',
						borderBottom: '1px solid #e5e7eb',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						backgroundColor: '#1e3a5f',
					}}
				>
					<div>
						<h2
							style={{
								margin: 0,
								color: 'white',
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
							}}
						>
							<Navigation size={24} />
							{convoy.name || t('map.convoyViewer.convoyItinerary')}
						</h2>
						<p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '13px' }}>
							{t('map.convoyViewer.created')}: {createdDate} •{' '}
							{t('map.convoyViewer.totalDistance')}:{' '}
							{convoy.totalDistance.toFixed(1)} km
						</p>
					</div>
					<div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
						<button
							className="btn btn-secondary"
							onClick={exportToGeoJSON}
							style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
						>
							<Download size={16} /> {t('map.convoyViewer.exportGeoJSON')}
						</button>
						<button
							className="btn btn-secondary"
							onClick={handlePrint}
							style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
						>
							<Printer size={16} /> {t('map.convoyViewer.print')}
						</button>
						<button
							onClick={onClose}
							style={{
								background: 'none',
								border: 'none',
								cursor: 'pointer',
								padding: '8px',
								color: 'white',
							}}
						>
							<X size={24} />
						</button>
					</div>
				</div>

				{/* Content */}
				<div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
					{/* Left panel - Info */}
					<div
						style={{
							width: '320px',
							borderRight: '1px solid #e5e7eb',
							overflow: 'auto',
							padding: '16px',
							backgroundColor: '#f9fafb',
						}}
					>
						{/* Points */}
						<div style={{ marginBottom: '20px' }}>
							<h3
								style={{
									margin: '0 0 12px 0',
									fontSize: '14px',
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<MapPin size={16} /> {t('map.convoyViewer.startEndPoints')}
							</h3>
							<div
								style={{
									backgroundColor: 'white',
									borderRadius: '8px',
									padding: '12px',
									border: '1px solid #e5e7eb',
								}}
							>
								<div style={{ marginBottom: '8px' }}>
									<span style={{ color: '#16a34a', fontWeight: 'bold' }}>PEN:</span>
									<br />
									<span style={{ fontSize: '12px', color: '#666' }}>
										{convoy.pen.lat.toFixed(5)}, {convoy.pen.lng.toFixed(5)}
									</span>
								</div>
								<div>
									<span style={{ color: '#dc2626', fontWeight: 'bold' }}>PEC:</span>
									<br />
									<span style={{ fontSize: '12px', color: '#666' }}>
										{convoy.pec.lat.toFixed(5)}, {convoy.pec.lng.toFixed(5)}
									</span>
								</div>
							</div>
						</div>

						{/* Paths */}
						<div style={{ marginBottom: '20px' }}>
							<h3
								style={{
									margin: '0 0 12px 0',
									fontSize: '14px',
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<Navigation size={16} /> {t('map.convoyViewer.convoyPaths')}
							</h3>
							<div
								style={{
									backgroundColor: 'white',
									borderRadius: '8px',
									padding: '12px',
									border: '1px solid #e5e7eb',
								}}
							>
								{convoy.paths.map(path => (
									<div
										key={path.name}
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											marginBottom: '8px',
											padding: '6px',
											borderRadius: '4px',
											backgroundColor: '#f8fafc',
										}}
									>
										<div
											style={{
												width: '24px',
												height: '4px',
												backgroundColor: path.color,
												borderRadius: '2px',
											}}
										/>
										<span style={{ fontWeight: 'bold', fontSize: '13px' }}>
											{path.name}
										</span>
										<span style={{ fontSize: '11px', color: '#666' }}>
											{path.description}
										</span>
									</div>
								))}
							</div>
						</div>

						{/* Phase Lines */}
						<div style={{ marginBottom: '20px' }}>
							<h3
								style={{
									margin: '0 0 12px 0',
									fontSize: '14px',
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<Radio size={16} /> {t('map.convoyViewer.phaseLines')} (
								{(convoy.phaseLines || []).length})
							</h3>
							<div
								style={{
									backgroundColor: 'white',
									borderRadius: '8px',
									padding: '12px',
									border: '1px solid #e5e7eb',
									maxHeight: '150px',
									overflow: 'auto',
								}}
							>
								{(convoy.phaseLines || []).map((pl, idx) => (
									<div
										key={idx}
										style={{
											fontSize: '12px',
											padding: '4px 0',
											borderBottom:
												idx < (convoy.phaseLines || []).length - 1
													? '1px solid #f1f5f9'
													: 'none',
										}}
									>
										<span
											style={{
												backgroundColor: '#f59e0b',
												color: 'white',
												padding: '2px 6px',
												borderRadius: '3px',
												marginRight: '8px',
												fontSize: '10px',
												fontWeight: 'bold',
											}}
										>
											PL {pl.name}
										</span>
										<span style={{ color: '#666' }}>
											{pl.distanceFromStart.toFixed(1)} km
										</span>
										<span style={{ color: '#8b5cf6', marginLeft: '8px' }}>
											{pl.checkpoints.length} {t('map.convoyViewer.checkpoints')}
										</span>
									</div>
								))}
							</div>
						</div>

						{/* Rally Points */}
						<div style={{ marginBottom: '20px' }}>
							<h3
								style={{
									margin: '0 0 12px 0',
									fontSize: '14px',
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<Users size={16} /> {t('map.convoyViewer.rallyPoints')} (
								{convoy.rallyPoints.length})
							</h3>
							<div
								style={{
									backgroundColor: 'white',
									borderRadius: '8px',
									padding: '12px',
									border: '1px solid #e5e7eb',
									maxHeight: '150px',
									overflow: 'auto',
								}}
							>
								{convoy.rallyPoints.map((rp, idx) => (
									<div
										key={idx}
										style={{
											fontSize: '12px',
											padding: '4px 0',
											borderBottom:
												idx < convoy.rallyPoints.length - 1
													? '1px solid #f1f5f9'
													: 'none',
										}}
									>
										<span
											style={{
												backgroundColor: '#0ea5e9',
												color: 'white',
												padding: '2px 6px',
												borderRadius: '3px',
												marginRight: '8px',
												fontSize: '10px',
												fontWeight: 'bold',
											}}
										>
											{rp.name}
										</span>
										<span style={{ color: '#666' }}>
											{rp.distanceFromStart.toFixed(1)} km
										</span>
										<br />
										<span
											style={{ color: '#888', fontSize: '11px', marginLeft: '4px' }}
										>
											{rp.description}
										</span>
									</div>
								))}
							</div>
						</div>

						{/* Avoid Areas */}
						{convoy.avoidAreas.length > 0 && (
							<div>
								<h3
									style={{
										margin: '0 0 12px 0',
										fontSize: '14px',
										color: '#dc2626',
									}}
								>
									{t('map.convoyViewer.avoidAreas')} ({convoy.avoidAreas.length})
								</h3>
								<div
									style={{
										backgroundColor: '#fef2f2',
										borderRadius: '8px',
										padding: '12px',
										border: '1px solid #fecaca',
									}}
								>
									{convoy.avoidAreas.map((area, idx) => (
										<div key={idx} style={{ fontSize: '12px', marginBottom: '4px' }}>
											<strong>{area.name}</strong>: {area.reason}
										</div>
									))}
								</div>
							</div>
						)}
					</div>

					{/* Right panel - Map */}
					<div style={{ flex: 1, position: 'relative' }}>
						<div ref={mapRef} style={{ width: '100%', height: '100%' }} />

						{/* Map Legend */}
						<div
							style={{
								position: 'absolute',
								bottom: '20px',
								right: '20px',
								backgroundColor: 'white',
								padding: '12px',
								borderRadius: '8px',
								boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
								fontSize: '11px',
								zIndex: 1000,
							}}
						>
							<div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
								{t('map.convoyViewer.legend')}
							</div>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									marginBottom: '4px',
								}}
							>
								<div
									style={{
										width: '20px',
										height: '4px',
										backgroundColor: '#2563eb',
									}}
								></div>
								<span>{t('map.convoyViewer.pathAlphaPrimary')}</span>
							</div>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									marginBottom: '4px',
								}}
							>
								<div
									style={{
										width: '20px',
										height: '4px',
										backgroundColor: '#ec4899',
									}}
								></div>
								<span>{t('map.convoyViewer.pathBravoSecondary')}</span>
							</div>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									marginBottom: '4px',
								}}
							>
								<div
									style={{
										width: '20px',
										height: '4px',
										backgroundColor: '#8b5cf6',
										borderTop: '2px dashed #8b5cf6',
									}}
								></div>
								<span>{t('map.convoyViewer.pathCharlieTertiary')}</span>
							</div>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									marginBottom: '4px',
								}}
							>
								<div
									style={{
										width: '20px',
										height: '2px',
										backgroundColor: '#f59e0b',
										borderTop: '2px dashed #f59e0b',
									}}
								></div>
								<span>{t('map.convoyViewer.phaseLines')}</span>
							</div>
							<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
								<div
									style={{
										width: '14px',
										height: '14px',
										backgroundColor: '#0ea5e9',
										borderRadius: '3px',
										fontSize: '8px',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										color: 'white',
									}}
								>
									P
								</div>
								<span>{t('map.convoyViewer.rallyPoints')}</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
