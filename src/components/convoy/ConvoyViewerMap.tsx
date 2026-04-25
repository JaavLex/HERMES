import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { renderToString } from 'react-dom/server';
import { NATOSymbol } from '../NATOSymbols';
import type { ConvoyItinerary } from '../../types/convoy';

interface Props {
	convoy: ConvoyItinerary;
	isOpen: boolean;
}

export default function ConvoyViewerMap({ convoy, isOpen }: Props) {
	const { t } = useTranslation();
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);

	useEffect(() => {
		if (!isOpen || !mapRef.current) return;

		if (mapInstance.current) {
			mapInstance.current.remove();
			mapInstance.current = null;
		}

		const map = L.map(mapRef.current, {
			zoomControl: true,
			attributionControl: false,
		}).setView([convoy.pen.lat, convoy.pen.lng], 10);

		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '© OpenStreetMap',
		}).addTo(map);

		mapInstance.current = map;

		// PEN marker
		const penSvg = renderToString(<NATOSymbol type="PEN" size={44} />);
		L.marker([convoy.pen.lat, convoy.pen.lng], {
			icon: L.divIcon({ html: penSvg, iconSize: [44, 44], iconAnchor: [22, 44] }),
		}).addTo(map);

		// PEC marker
		const pecSvg = renderToString(<NATOSymbol type="PEC" size={44} />);
		L.marker([convoy.pec.lat, convoy.pec.lng], {
			icon: L.divIcon({ html: pecSvg, iconSize: [44, 44], iconAnchor: [22, 44] }),
		}).addTo(map);

		// Paths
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
				polyline.bindPopup(`<strong>Path ${path.name}</strong><br/>${path.description}`);
			}
		});

		// Phase lines
		(convoy.phaseLines || []).forEach(phaseLine => {
			if (phaseLine.coordinates.length >= 2) {
				const startCoord = phaseLine.coordinates[0];
				const endCoord = phaseLine.coordinates[phaseLine.coordinates.length - 1];
				L.polyline(
					[
						[startCoord.lat, startCoord.lng],
						[endCoord.lat, endCoord.lng],
					],
					{ color: '#f59e0b', weight: 3, opacity: 0.85 }
				).addTo(map);
				const midLat = (startCoord.lat + endCoord.lat) / 2;
				const midLng = (startCoord.lng + endCoord.lng) / 2;
				L.marker([midLat, midLng], {
					icon: L.divIcon({
						html: `<div style="color:#b45309;font-size:12px;font-weight:bold;text-shadow:1px 1px 2px white,-1px -1px 2px white,1px -1px 2px white,-1px 1px 2px white;white-space:nowrap;">PL ${phaseLine.name}</div>`,
						iconSize: [0, 0],
						iconAnchor: [20, 8],
					}),
				}).addTo(map);
			}
		});

		// Rally points
		convoy.rallyPoints.forEach(rp => {
			const rlySvg = renderToString(<NATOSymbol type="RALLY_POINT" size={40} />);
			L.marker([rp.lat, rp.lng], {
				icon: L.divIcon({
					html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-100%);">${rlySvg}<div style="background:rgba(0,0,0,0.85);color:white;padding:2px 6px;border-radius:3px;font-size:11px;font-weight:bold;margin-top:2px;white-space:nowrap;">${rp.name}</div></div>`,
					iconSize: [0, 0],
					iconAnchor: [0, 0],
				}),
			})
				.addTo(map)
				.bindPopup(
					`<strong>Rally Point ${rp.name}</strong><br/>${rp.description}<br/>Distance: ${rp.distanceFromStart.toFixed(1)} km`
				);
		});

		// Avoid areas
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

	return (
		<div style={{ flex: 1, position: 'relative' }}>
			<div ref={mapRef} style={{ width: '100%', height: '100%' }} />

			{/* Legend */}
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
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div style={{ width: '20px', height: '4px', backgroundColor: '#2563eb' }} />
					<span>{t('map.convoyViewer.pathAlphaPrimary')}</span>
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div style={{ width: '20px', height: '4px', backgroundColor: '#ec4899' }} />
					<span>{t('map.convoyViewer.pathBravoSecondary')}</span>
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div
						style={{
							width: '20px',
							height: '4px',
							backgroundColor: '#8b5cf6',
							borderTop: '2px dashed #8b5cf6',
						}}
					/>
					<span>{t('map.convoyViewer.pathCharlieTertiary')}</span>
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div
						style={{
							width: '20px',
							height: '2px',
							backgroundColor: '#f59e0b',
							borderTop: '2px dashed #f59e0b',
						}}
					/>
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
	);
}
