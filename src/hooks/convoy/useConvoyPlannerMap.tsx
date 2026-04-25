/**
 * Manages the Leaflet map lifecycle for ConvoyPlannerModal:
 * - initialises / destroys the map
 * - syncs PEN / PEC markers on state change
 * - syncs avoid-area rectangles on state change
 * - renders the generated itinerary on state change
 * - exposes the map ref for the outer hook / components
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { renderToString } from 'react-dom/server';
import { NATOSymbol } from '../../components/NATOSymbols';
import type { AvoidArea, ConvoyItinerary } from '../../types/convoy';

export interface ExistingPoint {
	id: string;
	name: string;
	lat: number;
	lng: number;
	type: string;
}

export interface UseConvoyPlannerMapParams {
	isOpen: boolean;
	existingPoints: ExistingPoint[];
	penPoint: { lat: number; lng: number; name: string } | null;
	pecPoint: { lat: number; lng: number; name: string } | null;
	avoidAreas: AvoidArea[];
	drawingStart: { lat: number; lng: number } | null;
	isDrawingAvoidArea: boolean;
	generatedItinerary: ConvoyItinerary | null;
	selectingPointRef: React.MutableRefObject<'pen' | 'pec' | null>;
	isDrawingAvoidAreaRef: React.MutableRefObject<boolean>;
	drawingStartRef: React.MutableRefObject<{ lat: number; lng: number } | null>;
	avoidAreasRef: React.MutableRefObject<AvoidArea[]>;
	newAvoidAreaNameRef: React.MutableRefObject<string>;
	newAvoidAreaReasonRef: React.MutableRefObject<string>;
	onPenSet: (pt: { lat: number; lng: number; name: string }) => void;
	onPecSet: (pt: { lat: number; lng: number; name: string }) => void;
	onSelectingPointClear: () => void;
	onAvoidAreaCreate: (area: AvoidArea) => void;
	onDrawingStartSet: (pt: { lat: number; lng: number } | null) => void;
	onIsDrawingAvoidAreaSet: (v: boolean) => void;
	onNewAvoidAreaNameClear: () => void;
	onNewAvoidAreaReasonClear: () => void;
}

export function useConvoyPlannerMap({
	isOpen,
	existingPoints,
	penPoint,
	pecPoint,
	avoidAreas,
	drawingStart,
	isDrawingAvoidArea,
	generatedItinerary,
	selectingPointRef,
	isDrawingAvoidAreaRef,
	drawingStartRef,
	avoidAreasRef,
	newAvoidAreaNameRef,
	newAvoidAreaReasonRef,
	onPenSet,
	onPecSet,
	onSelectingPointClear,
	onAvoidAreaCreate,
	onDrawingStartSet,
	onIsDrawingAvoidAreaSet,
	onNewAvoidAreaNameClear,
	onNewAvoidAreaReasonClear,
}: UseConvoyPlannerMapParams) {
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);

	// ── Map initialisation ──────────────────────────────────────────────────
	useEffect(() => {
		if (!isOpen || !mapRef.current) return;

		if (mapInstance.current) {
			mapInstance.current.remove();
			mapInstance.current = null;
		}

		const map = L.map(mapRef.current, { zoomControl: true, attributionControl: false }).setView([46.8, 8.2], 8);
		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
		mapInstance.current = map;

		// Existing points
		existingPoints.forEach(point => {
			const pointType = point.type as 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';
			const natoSvg = renderToString(<NATOSymbol type={pointType} size={32} />);
			L.marker([point.lat, point.lng], {
				icon: L.divIcon({
					html: `<div style="display:flex;flex-direction:column;align-items:center;">${natoSvg}<div style="background:rgba(0,0,0,0.7);color:white;padding:2px 6px;border-radius:3px;font-size:10px;margin-top:2px;white-space:nowrap;">${point.name}</div></div>`,
					iconSize: [0, 0],
					iconAnchor: [16, 20],
					className: '',
				}),
			}).addTo(map);
		});

		// Click: PEN / PEC selection
		map.on('click', (e: L.LeafletMouseEvent) => {
			const sel = selectingPointRef.current;
			if (sel === 'pen') {
				onPenSet({ lat: e.latlng.lat, lng: e.latlng.lng, name: 'PEN' });
				onSelectingPointClear();
			} else if (sel === 'pec') {
				onPecSet({ lat: e.latlng.lat, lng: e.latlng.lng, name: 'PEC' });
				onSelectingPointClear();
			}
		});

		// Avoid area drawing
		map.on('mousedown', (e: L.LeafletMouseEvent) => {
			if (!isDrawingAvoidAreaRef.current) return;
			map.dragging.disable();
			onDrawingStartSet({ lat: e.latlng.lat, lng: e.latlng.lng });
			map.eachLayer(layer => {
				if ((layer as any).customType === 'drawing-rect') map.removeLayer(layer);
			});
			const rect = L.rectangle([[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]], {
				color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 2, dashArray: '5, 5',
			}) as L.Rectangle & { customType?: string; _startPoint?: [number, number] };
			rect.customType = 'drawing-rect';
			rect._startPoint = [e.latlng.lat, e.latlng.lng];
			rect.addTo(map);
		});

		map.on('mousemove', (e: L.LeafletMouseEvent) => {
			if (!isDrawingAvoidAreaRef.current || !drawingStartRef.current) return;
			map.eachLayer(layer => {
				const l = layer as L.Rectangle & { customType?: string; _startPoint?: [number, number] };
				if (l.customType === 'drawing-rect' && l._startPoint) {
					l.setBounds([l._startPoint, [e.latlng.lat, e.latlng.lng]]);
				}
			});
		});

		map.on('mouseup', (e: L.LeafletMouseEvent) => {
			if (!isDrawingAvoidAreaRef.current || !drawingStartRef.current) return;
			map.dragging.enable();

			const start = drawingStartRef.current;
			if (Math.abs(e.latlng.lat - start.lat) > 0.001 || Math.abs(e.latlng.lng - start.lng) > 0.001) {
				const newArea: AvoidArea = {
					id: `avoid_${Date.now()}`,
					name: newAvoidAreaNameRef.current || `Avoid Area ${avoidAreasRef.current.length + 1}`,
					bounds: [
						[Math.min(start.lat, e.latlng.lat), Math.min(start.lng, e.latlng.lng)],
						[Math.max(start.lat, e.latlng.lat), Math.max(start.lng, e.latlng.lng)],
					],
					reason: newAvoidAreaReasonRef.current || 'Restricted zone',
				};
				onAvoidAreaCreate(newArea);
			}

			map.eachLayer(layer => {
				if ((layer as any).customType === 'drawing-rect') map.removeLayer(layer);
			});
			onDrawingStartSet(null);
			onIsDrawingAvoidAreaSet(false);
			onNewAvoidAreaNameClear();
			onNewAvoidAreaReasonClear();
		});

		return () => {
			if (mapInstance.current) {
				mapInstance.current.remove();
				mapInstance.current = null;
			}
		};
	}, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

	// ── Sync PEN / PEC markers ──────────────────────────────────────────────
	useEffect(() => {
		const map = mapInstance.current;
		if (!map) return;

		map.eachLayer(layer => {
			if (layer instanceof L.Marker && (layer.options as any).isPenPec) map.removeLayer(layer);
		});

		if (penPoint) {
			const svg = renderToString(<NATOSymbol type="PEN" size={44} />);
			L.marker([penPoint.lat, penPoint.lng], {
				icon: L.divIcon({ html: svg, iconSize: [44, 44], iconAnchor: [22, 44], className: '' }),
				isPenPec: true,
			} as any).addTo(map);
		}
		if (pecPoint) {
			const svg = renderToString(<NATOSymbol type="PEC" size={44} />);
			L.marker([pecPoint.lat, pecPoint.lng], {
				icon: L.divIcon({ html: svg, iconSize: [44, 44], iconAnchor: [22, 44], className: '' }),
				isPenPec: true,
			} as any).addTo(map);
		}
		if (penPoint && pecPoint) {
			map.fitBounds([[penPoint.lat, penPoint.lng], [pecPoint.lat, pecPoint.lng]], { padding: [50, 50] });
		}
	}, [penPoint, pecPoint]);

	// ── Sync avoid-area rectangles ──────────────────────────────────────────
	useEffect(() => {
		const map = mapInstance.current;
		if (!map) return;

		map.eachLayer(layer => {
			if (layer instanceof L.Rectangle && (layer.options as any).isAvoidArea) map.removeLayer(layer);
		});
		avoidAreas.forEach(area => {
			L.rectangle(area.bounds, { color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 2, isAvoidArea: true } as any)
				.addTo(map)
				.bindPopup(`${area.name}<br/>${area.reason}`);
		});
	}, [avoidAreas, drawingStart, isDrawingAvoidArea]);

	// ── Render generated itinerary ──────────────────────────────────────────
	useEffect(() => {
		const map = mapInstance.current;
		if (!map || !generatedItinerary) return;

		map.eachLayer(layer => {
			if ((layer.options as any)?.isItinerary) map.removeLayer(layer);
		});

		generatedItinerary.paths.forEach(path => {
			if (path.coordinates.length > 0) {
				const polyline = L.polyline(
					path.coordinates.map(c => [c[1], c[0]]),
					{ color: path.color, weight: path.name === 'ALPHA' ? 5 : 4, opacity: 0.8, dashArray: path.name === 'CHARLIE' ? '10, 10' : undefined, isItinerary: true } as any,
				).addTo(map);
				polyline.bindPopup(`<strong>Path ${path.name}</strong><br/>${path.description}`);
			}
		});

		generatedItinerary.phaseLines.forEach(phaseLine => {
			if (phaseLine.coordinates.length >= 2) {
				const start = phaseLine.coordinates[0];
				const end = phaseLine.coordinates[phaseLine.coordinates.length - 1];
				L.polyline([[start.lat, start.lng], [end.lat, end.lng]], { color: '#f59e0b', weight: 3, opacity: 0.85, isItinerary: true } as any).addTo(map);
				const midLat = (start.lat + end.lat) / 2;
				const midLng = (start.lng + end.lng) / 2;
				L.marker([midLat, midLng], {
					icon: L.divIcon({
						html: `<div style="color:#b45309;font-size:12px;font-weight:bold;text-shadow:1px 1px 2px white,-1px -1px 2px white,1px -1px 2px white,-1px 1px 2px white;white-space:nowrap;">PL ${phaseLine.name}</div>`,
						iconSize: [0, 0],
						iconAnchor: [20, 8],
					}),
					isItinerary: true,
				} as any).addTo(map);
			}
		});

		generatedItinerary.rallyPoints.forEach(rp => {
			const rlySvg = renderToString(<NATOSymbol type="RALLY_POINT" size={40} />);
			L.marker([rp.lat, rp.lng], {
				icon: L.divIcon({
					html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-100%);">${rlySvg}<div style="background:rgba(0,0,0,0.85);color:white;padding:2px 6px;border-radius:3px;font-size:11px;font-weight:bold;margin-top:2px;white-space:nowrap;">${rp.name}</div></div>`,
					iconSize: [0, 0],
					iconAnchor: [0, 0],
					className: '',
				}),
				isItinerary: true,
			} as any)
				.addTo(map)
				.bindPopup(`<strong>Rally Point ${rp.name}</strong><br/>${rp.description}<br/>Distance: ${rp.distanceFromStart.toFixed(1)} km`);
		});
	}, [generatedItinerary]);

	return { mapRef, mapInstance };
}
