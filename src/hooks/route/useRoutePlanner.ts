/**
 * Orchestrates route-planner state: drawing mode, avoid areas, must-go points.
 * Map lifecycle + event wiring is delegated to useRoutePlannerMap.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import type { AvoidArea, MustGoPoint } from '../../types/domain';
import { useRoutePlannerMap, type UseRoutePlannerMapReturn } from './useRoutePlannerMap';

export type DrawingMode = 'none' | 'avoid-area' | 'must-go-point';

export interface UseRoutePlannerReturn extends UseRoutePlannerMapReturn {
	drawingMode: DrawingMode;
	avoidAreas: AvoidArea[];
	mustGoPoints: MustGoPoint[];
	isDrawingArea: boolean;
	currentAreaBounds: [[number, number], [number, number]] | null;
	previewMarker: L.Marker | null;
	currentDrawingRect: L.Rectangle | null;
	newAreaName: string;
	newAreaReason: string;
	newPointName: string;
	isMapLocked: boolean;
	setNewAreaName: (v: string) => void;
	setNewAreaReason: (v: string) => void;
	setNewPointName: (v: string) => void;
	enterAvoidAreaMode: () => void;
	enterMustGoPointMode: () => void;
	cancelDrawing: () => void;
	addAvoidArea: () => void;
	addMustGoPoint: () => void;
	removeAvoidArea: (id: string) => void;
	removeMustGoPoint: (id: string) => void;
	handleGenerateRoutes: (
		onGenerateRoutes: (areas: AvoidArea[], pts: MustGoPoint[]) => void,
		onClose: () => void,
	) => void;
}

export function useRoutePlanner(isOpen: boolean): UseRoutePlannerReturn {
	const drawingModeRef = useRef<DrawingMode>('none');

	const [drawingMode, setDrawingMode] = useState<DrawingMode>('none');
	const [avoidAreas, setAvoidAreas] = useState<AvoidArea[]>([]);
	const [mustGoPoints, setMustGoPoints] = useState<MustGoPoint[]>([]);
	const [isDrawingArea, setIsDrawingArea] = useState(false);
	const [currentAreaBounds, setCurrentAreaBounds] = useState<[[number, number], [number, number]] | null>(null);
	const [previewMarker, setPreviewMarker] = useState<L.Marker | null>(null);
	const [currentDrawingRect, setCurrentDrawingRect] = useState<L.Rectangle | null>(null);
	const [newAreaName, setNewAreaName] = useState('');
	const [newAreaReason, setNewAreaReason] = useState('');
	const [newPointName, setNewPointName] = useState('');
	const [isMapLocked, setIsMapLocked] = useState(false);

	drawingModeRef.current = drawingMode;

	const mapCallbacks = useMemo(
		() => ({
			drawingModeRef,
			onPreviewMarkerChange: setPreviewMarker,
			onCurrentAreaBoundsChange: setCurrentAreaBounds,
			onIsDrawingAreaChange: setIsDrawingArea,
			onCurrentDrawingRectChange: setCurrentDrawingRect,
		}),
		[], // eslint-disable-line react-hooks/exhaustive-deps
	);

	const mapHook = useRoutePlannerMap(mapCallbacks);
	const {
		lockMap: lockMapBase,
		unlockMap: unlockMapBase,
		removeLayersByType,
		addAvoidAreaLayer,
		addMustGoPointLayer,
	} = mapHook;

	const lockMap = useCallback(() => { lockMapBase(); setIsMapLocked(true); }, [lockMapBase]);
	const unlockMap = useCallback(() => { unlockMapBase(); setIsMapLocked(false); }, [unlockMapBase]);

	// Reset when modal opens
	useEffect(() => {
		if (isOpen) {
			setAvoidAreas([]);
			setMustGoPoints([]);
			setDrawingMode('none');
			setCurrentDrawingRect(null);
			setPreviewMarker(null);
		}
	}, [isOpen]);

	const resetFormState = useCallback(() => {
		setCurrentDrawingRect(null);
		setPreviewMarker(null);
		setCurrentAreaBounds(null);
		setIsDrawingArea(false);
		setNewAreaName('');
		setNewAreaReason('');
		setNewPointName('');
	}, []);

	const cancelDrawing = useCallback(() => {
		removeLayersByType('drawing-rect');
		removeLayersByType('preview-marker');
		resetFormState();
		setDrawingMode('none');
		unlockMap();
	}, [removeLayersByType, resetFormState, unlockMap]);

	const enterAvoidAreaMode = useCallback(() => {
		if (drawingModeRef.current === 'avoid-area') { cancelDrawing(); return; }
		lockMap();
		removeLayersByType('drawing-rect');
		removeLayersByType('preview-marker');
		resetFormState();
		setDrawingMode('avoid-area');
	}, [lockMap, removeLayersByType, resetFormState, cancelDrawing]);

	const enterMustGoPointMode = useCallback(() => {
		if (drawingModeRef.current === 'must-go-point') { cancelDrawing(); return; }
		lockMap();
		removeLayersByType('drawing-rect');
		removeLayersByType('preview-marker');
		resetFormState();
		setTimeout(() => { setDrawingMode('must-go-point'); }, 50);
	}, [lockMap, removeLayersByType, resetFormState, cancelDrawing]);

	const addAvoidArea = useCallback(() => {
		if (!currentAreaBounds || !newAreaName.trim() || !newAreaReason.trim()) {
			alert('Please draw an area and enter both name and reason.');
			return;
		}
		const newArea: AvoidArea = {
			id: Date.now().toString(),
			name: newAreaName,
			bounds: currentAreaBounds,
			reason: newAreaReason,
		};
		removeLayersByType('drawing-rect');
		addAvoidAreaLayer(newArea);
		setCurrentDrawingRect(null);
		setAvoidAreas(prev => [...prev, newArea]);
		setCurrentAreaBounds(null);
		setNewAreaName('');
		setNewAreaReason('');
		setIsDrawingArea(false);
	}, [currentAreaBounds, newAreaName, newAreaReason, removeLayersByType, addAvoidAreaLayer]);

	const addMustGoPoint = useCallback(() => {
		if (!currentAreaBounds || !newPointName.trim()) {
			alert('Please click on the map and enter a point name.');
			return;
		}
		const newPoint: MustGoPoint = {
			id: Date.now().toString(),
			name: newPointName,
			lat: currentAreaBounds[0][0],
			lng: currentAreaBounds[0][1],
			priority: mustGoPoints.length + 1,
		};
		removeLayersByType('preview-marker');
		setPreviewMarker(null);
		setTimeout(() => { addMustGoPointLayer(newPoint); }, 150);
		setMustGoPoints(prev => [...prev, newPoint]);
		setCurrentAreaBounds(null);
		setNewPointName('');
	}, [currentAreaBounds, newPointName, mustGoPoints.length, removeLayersByType, addMustGoPointLayer]);

	const removeAvoidArea = useCallback((id: string) => {
		setAvoidAreas(prev => {
			const remaining = prev.filter(a => a.id !== id);
			removeLayersByType('avoid-area');
			remaining.forEach(area => addAvoidAreaLayer(area));
			return remaining;
		});
	}, [removeLayersByType, addAvoidAreaLayer]);

	const removeMustGoPoint = useCallback((id: string) => {
		setMustGoPoints(prev => {
			const remaining = prev.filter(p => p.id !== id);
			removeLayersByType('must-go-point');
			remaining.forEach((point, index) =>
				addMustGoPointLayer({ ...point, priority: index + 1 }),
			);
			return remaining;
		});
	}, [removeLayersByType, addMustGoPointLayer]);

	const handleGenerateRoutes = useCallback(
		(onGenerateRoutes: (areas: AvoidArea[], pts: MustGoPoint[]) => void, onClose: () => void) => {
			onGenerateRoutes(avoidAreas, mustGoPoints);
			onClose();
		},
		[avoidAreas, mustGoPoints],
	);

	return {
		...mapHook,
		lockMap,
		unlockMap,
		drawingMode,
		avoidAreas,
		mustGoPoints,
		isDrawingArea,
		currentAreaBounds,
		previewMarker,
		currentDrawingRect,
		newAreaName,
		newAreaReason,
		newPointName,
		isMapLocked,
		setNewAreaName,
		setNewAreaReason,
		setNewPointName,
		enterAvoidAreaMode,
		enterMustGoPointMode,
		cancelDrawing,
		addAvoidArea,
		addMustGoPoint,
		removeAvoidArea,
		removeMustGoPoint,
		handleGenerateRoutes,
	};
}
