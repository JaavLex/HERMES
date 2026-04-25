/**
 * Handles Leaflet map lifecycle + event wiring for the route planner.
 * Exposes initMap / destroyMap / zoomIn / zoomOut and a shared mapInstance ref.
 */
import { useCallback, useRef } from 'react';
import L from 'leaflet';
import type { MapPoint } from '../../types/route';

export type DrawingModeRef = React.MutableRefObject<'none' | 'avoid-area' | 'must-go-point'>;

// Fix Leaflet default icon paths (idempotent)
L.Icon.Default.mergeOptions({
	iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
	iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
	shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface MapCallbacks {
	drawingModeRef: DrawingModeRef;
	onPreviewMarkerChange: (marker: L.Marker | null) => void;
	onCurrentAreaBoundsChange: (b: [[number, number], [number, number]] | null) => void;
	onIsDrawingAreaChange: (v: boolean) => void;
	onCurrentDrawingRectChange: (r: L.Rectangle | null) => void;
}

export interface UseRoutePlannerMapReturn {
	mapInstance: React.MutableRefObject<L.Map | null>;
	initMap: (container: HTMLDivElement, logPoint: MapPoint | undefined, iltPoint: MapPoint | undefined, points: MapPoint[]) => void;
	destroyMap: () => void;
	lockMap: () => void;
	unlockMap: () => void;
	zoomIn: () => void;
	zoomOut: () => void;
	/** Remove all layers matching a given customType */
	removeLayersByType: (type: string) => void;
	/** Add a permanent avoid-area rectangle to the map */
	addAvoidAreaLayer: (area: { bounds: [[number, number], [number, number]]; name: string; reason: string }) => void;
	/** Add a permanent must-go-point marker to the map */
	addMustGoPointLayer: (point: { lat: number; lng: number; name: string; priority: number }) => void;
}

export function useRoutePlannerMap(callbacks: MapCallbacks): UseRoutePlannerMapReturn {
	const mapInstance = useRef<L.Map | null>(null);
	const isMapLockedRef = useRef(false);

	const lockMap = useCallback(() => {
		if (!mapInstance.current || isMapLockedRef.current) return;
		mapInstance.current.dragging.disable();
		mapInstance.current.scrollWheelZoom.disable();
		mapInstance.current.doubleClickZoom.disable();
		mapInstance.current.touchZoom.disable();
		mapInstance.current.boxZoom.disable();
		isMapLockedRef.current = true;
	}, []);

	const unlockMap = useCallback(() => {
		if (!mapInstance.current || !isMapLockedRef.current) return;
		mapInstance.current.dragging.enable();
		mapInstance.current.scrollWheelZoom.enable();
		mapInstance.current.doubleClickZoom.enable();
		mapInstance.current.touchZoom.enable();
		mapInstance.current.boxZoom.enable();
		mapInstance.current.options.minZoom = 1;
		mapInstance.current.options.maxZoom = 18;
		isMapLockedRef.current = false;
	}, []);

	const zoomIn = useCallback(() => {
		if (!mapInstance.current) return;
		const z = Math.min(mapInstance.current.getZoom() + 1, 18);
		const c = mapInstance.current.getCenter();
		mapInstance.current.setView([c.lat, c.lng], z, { animate: true });
	}, []);

	const zoomOut = useCallback(() => {
		if (!mapInstance.current) return;
		const z = Math.max(mapInstance.current.getZoom() - 1, 1);
		const c = mapInstance.current.getCenter();
		mapInstance.current.setView([c.lat, c.lng], z, { animate: true });
	}, []);

	const initMap = useCallback(
		(
			container: HTMLDivElement,
			logPoint: MapPoint | undefined,
			iltPoint: MapPoint | undefined,
			points: MapPoint[],
		) => {
			if (mapInstance.current) return;

			// Compute initial view
			let initialZoom = 8;
			let initialCenter: [number, number] = [46.8182, 8.2275];

			if (logPoint && iltPoint) {
				const bounds = L.latLngBounds(
					[logPoint.lat, logPoint.lng],
					[iltPoint.lat, iltPoint.lng],
				);
				const padding = 0.2;
				const latDiff = Math.abs(bounds.getNorth() - bounds.getSouth());
				const lngDiff = Math.abs(bounds.getEast() - bounds.getWest());
				bounds
					.extend([bounds.getSouth() - latDiff * padding, bounds.getWest() - lngDiff * padding])
					.extend([bounds.getNorth() + latDiff * padding, bounds.getEast() + lngDiff * padding]);
				const center = bounds.getCenter();
				initialCenter = [center.lat, center.lng];
				const distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
				if (distance > 2) initialZoom = 8;
				else if (distance > 1) initialZoom = 9;
				else if (distance > 0.5) initialZoom = 10;
				else if (distance > 0.2) initialZoom = 11;
				else initialZoom = 12;
			}

			const map = L.map(container, {
				zoomControl: false,
				doubleClickZoom: true,
				boxZoom: true,
				touchZoom: true,
				scrollWheelZoom: true,
				dragging: true,
				keyboard: false,
				attributionControl: true,
				zoomAnimation: true,
				fadeAnimation: true,
				markerZoomAnimation: true,
				closePopupOnClick: false,
				trackResize: true,
				worldCopyJump: false,
				maxBoundsViscosity: 1.0,
				tapTolerance: 15,
			}).setView(initialCenter, initialZoom);

			map.options.zoomSnap = 1;
			map.options.zoomDelta = 1;
			map.options.minZoom = 1;
			map.options.maxZoom = 18;

			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution: '© OpenStreetMap contributors',
			}).addTo(map);

			// Existing map points
			points.forEach(point => {
				const color =
					point.type === 'LOG_POINT' ? '#22c55e'
					: point.type === 'ILT' ? '#ef4444'
					: point.type === 'EARL' ? '#3b82f6'
					: '#f59e0b';
				const label =
					point.type === 'LOG_POINT' ? 'L' : point.type === 'ILT' ? 'I' : point.type === 'EARL' ? 'E' : 'F';

				const marker = L.marker([point.lat, point.lng], {
					icon: L.divIcon({
						html: `<div style="background:${color};color:white;border-radius:50%;width:16px;height:16px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:10px;border:2px solid white;">${label}</div>`,
						iconSize: [16, 16],
						iconAnchor: [8, 8],
						className: 'existing-point',
					}),
				});
				(marker as L.Layer & { customType?: string }).customType = 'existing-point';
				marker.addTo(map).bindTooltip(point.name);
			});

			// Click → place must-go preview
			map.on('click', (e: L.LeafletMouseEvent) => {
				const mode = callbacks.drawingModeRef.current;
				if (mode !== 'none') {
					e.originalEvent.stopImmediatePropagation();
					e.originalEvent.stopPropagation();
					e.originalEvent.preventDefault();
					L.DomEvent.stopPropagation(e);
					L.DomEvent.stop(e);
				}

				if (mode === 'must-go-point') {
					map.eachLayer((layer: L.Layer) => {
						if ((layer as L.Layer & { customType?: string }).customType === 'preview-marker') {
							map.removeLayer(layer);
						}
					});
					callbacks.onPreviewMarkerChange(null);

					setTimeout(() => {
						const marker = L.marker([e.latlng.lat, e.latlng.lng], {
							icon: L.divIcon({
								html: '<div style="background:#3b82f6;color:white;border-radius:50%;width:40px;height:40px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:20px;border:5px solid white;box-shadow:0 6px 16px rgba(0,0,0,0.8);z-index:2000;">?</div>',
								iconSize: [40, 40],
								iconAnchor: [20, 20],
								className: 'preview-marker',
							}),
							zIndexOffset: 2000,
							interactive: false,
							riseOnHover: false,
						});
						(marker as L.Layer & { customType?: string }).customType = 'preview-marker';
						marker.addTo(map);
						marker.bindTooltip('PREVIEW - Enter name below and confirm', {
							permanent: true,
							direction: 'top',
							offset: [0, -35],
							className: 'preview-tooltip',
						});
						callbacks.onPreviewMarkerChange(marker);
					}, 100);

					callbacks.onCurrentAreaBoundsChange([[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]]);
				}
			});

			// Mousedown → start drawing avoid-area rect
			map.on('mousedown', (e: L.LeafletMouseEvent) => {
				if (callbacks.drawingModeRef.current !== 'avoid-area') return;
				e.originalEvent.stopPropagation();
				e.originalEvent.preventDefault();
				L.DomEvent.stop(e);

				callbacks.onIsDrawingAreaChange(true);
				callbacks.onCurrentAreaBoundsChange([[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]]);

				map.eachLayer((layer: L.Layer) => {
					if ((layer as L.Layer & { customType?: string }).customType === 'drawing-rect') {
						map.removeLayer(layer);
					}
				});

				const rect = L.rectangle(
					[[e.latlng.lat, e.latlng.lng], [e.latlng.lat, e.latlng.lng]],
					{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 2, dashArray: '5, 5', className: 'drawing-rect' },
				);
				(rect as L.Layer & { customType?: string }).customType = 'drawing-rect';
				(rect as L.Rectangle & { _startPoint?: [number, number] })._startPoint = [e.latlng.lat, e.latlng.lng];
				rect.addTo(map);
				callbacks.onCurrentDrawingRectChange(rect);
			});

			// Mousemove → resize drawing rect
			map.on('mousemove', (e: L.LeafletMouseEvent) => {
				if (callbacks.drawingModeRef.current !== 'avoid-area') return;

				let activeRect: L.Rectangle | null = null;
				let startPoint: [number, number] | null = null;

				map.eachLayer((layer: L.Layer) => {
					if ((layer as L.Layer & { customType?: string }).customType === 'drawing-rect') {
						activeRect = layer as L.Rectangle;
						startPoint = (layer as L.Rectangle & { _startPoint?: [number, number] })._startPoint ?? null;
					}
				});

				if (activeRect && startPoint) {
					const newBounds: [[number, number], [number, number]] = [startPoint, [e.latlng.lat, e.latlng.lng]];
					callbacks.onCurrentAreaBoundsChange(newBounds);
					(activeRect as L.Rectangle).setBounds(newBounds);
				}
			});

			// Mouseup → finalise drawing rect
			map.on('mouseup', () => {
				if (callbacks.drawingModeRef.current !== 'avoid-area') return;

				let drawingRect: L.Rectangle | null = null;
				map.eachLayer((layer: L.Layer) => {
					if ((layer as L.Layer & { customType?: string }).customType === 'drawing-rect') {
						drawingRect = layer as L.Rectangle;
					}
				});

				if (drawingRect) {
					callbacks.onIsDrawingAreaChange(false);
					const bounds = (drawingRect as L.Rectangle).getBounds();
					const finalBounds: [[number, number], [number, number]] = [
						[bounds.getSouth(), bounds.getWest()],
						[bounds.getNorth(), bounds.getEast()],
					];
					map.removeLayer(drawingRect);

					const confirmRect = L.rectangle(finalBounds, {
						color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 3, className: 'drawing-rect',
					});
					(confirmRect as L.Layer & { customType?: string }).customType = 'drawing-rect';
					confirmRect.addTo(map);
					callbacks.onCurrentDrawingRectChange(confirmRect);
				}
			});

			map.on('contextmenu', (e: L.LeafletMouseEvent) => { L.DomEvent.stop(e); });

			mapInstance.current = map;
		},
		// callbacks object is stable (created once in useRoutePlanner)
		[], // eslint-disable-line react-hooks/exhaustive-deps
	);

	const destroyMap = useCallback(() => {
		if (mapInstance.current) {
			mapInstance.current.remove();
			mapInstance.current = null;
		}
	}, []);

	const removeLayersByType = useCallback((type: string) => {
		if (!mapInstance.current) return;
		mapInstance.current.eachLayer((layer: L.Layer) => {
			const ct = (layer as L.Layer & { customType?: string }).customType;
			const cls = (layer as L.Layer & { options?: { className?: string } }).options?.className;
			if (ct === type || cls === type) mapInstance.current?.removeLayer(layer);
		});
	}, []);

	const addAvoidAreaLayer = useCallback(
		(area: { bounds: [[number, number], [number, number]]; name: string; reason: string }) => {
			if (!mapInstance.current) return;
			const rect = L.rectangle(area.bounds, {
				color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.3, weight: 2, className: 'avoid-area',
			});
			(rect as L.Layer & { customType?: string }).customType = 'avoid-area';
			rect.addTo(mapInstance.current).bindTooltip(`${area.name}: ${area.reason}`);
		},
		[],
	);

	const addMustGoPointLayer = useCallback(
		(point: { lat: number; lng: number; name: string; priority: number }) => {
			if (!mapInstance.current) return;
			const marker = L.marker([point.lat, point.lng], {
				icon: L.divIcon({
					html: `<div style="background:#3b82f6;color:white;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:12px;border:3px solid white;">✓</div>`,
					iconSize: [20, 20],
					iconAnchor: [10, 10],
					className: 'must-go-point',
				}),
				interactive: true,
			});
			(marker as L.Layer & { customType?: string }).customType = 'must-go-point';
			marker.addTo(mapInstance.current).bindTooltip(`${point.name} (Priority: ${point.priority})`);
		},
		[],
	);

	return {
		mapInstance,
		initMap,
		destroyMap,
		lockMap,
		unlockMap,
		zoomIn,
		zoomOut,
		removeLayersByType,
		addAvoidAreaLayer,
		addMustGoPointLayer,
	};
}
