/**
 * Orchestrates all ConvoyPlannerModal state:
 * - stepper (points → avoid → generate → review)
 * - PEN / PEC selection
 * - avoid-area drawing
 * - itinerary generation (via convoyHelpers)
 * - save via src/api/convoys
 */
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../../i18n';
import { createConvoy } from '../../api/convoys';
import {
	generateConvoyPaths,
	calculatePhaseLines,
	findRallyPoints,
	calculateRouteDistance,
} from '../../components/convoy/convoyHelpers';
import type { AvoidArea, ConvoyItinerary } from '../../types/convoy';
import { useConvoyPlannerMap } from './useConvoyPlannerMap.tsx';
import type { ExistingPoint } from './useConvoyPlannerMap.tsx';

export type PlanningStep = 'points' | 'avoid' | 'generate' | 'review';

export interface UseConvoyPlannerReturn {
	// stepper
	planningStep: PlanningStep;
	setPlanningStep: (s: PlanningStep) => void;

	// PEN / PEC
	penPoint: { lat: number; lng: number; name: string } | null;
	pecPoint: { lat: number; lng: number; name: string } | null;
	selectingPoint: 'pen' | 'pec' | null;
	setSelectingPoint: (v: 'pen' | 'pec' | null) => void;

	// avoid areas
	avoidAreas: AvoidArea[];
	isDrawingAvoidArea: boolean;
	newAvoidAreaName: string;
	newAvoidAreaReason: string;
	setIsDrawingAvoidArea: (v: boolean) => void;
	setNewAvoidAreaName: (v: string) => void;
	setNewAvoidAreaReason: (v: string) => void;
	removeAvoidArea: (id: string) => void;
	toggleDrawingAvoidArea: () => void;

	// itinerary name
	itineraryName: string;
	setItineraryName: (v: string) => void;

	// generation
	generatedItinerary: ConvoyItinerary | null;
	isGenerating: boolean;
	generationLog: string[];
	generateItinerary: () => Promise<void>;

	// save
	saveItinerary: (onItineraryCreated?: (it: ConvoyItinerary) => void, onClose?: () => void) => Promise<void>;

	// map
	mapRef: React.RefObject<HTMLDivElement | null>;
	selectingPoint_cursor: boolean;
}

export function useConvoyPlanner(
	isOpen: boolean,
	existingPoints: ExistingPoint[],
): UseConvoyPlannerReturn {
	const { t } = useTranslation();

	// ── Step ────────────────────────────────────────────────────────────────
	const [planningStep, setPlanningStep] = useState<PlanningStep>('points');

	// ── PEN / PEC ───────────────────────────────────────────────────────────
	const [penPoint, setPenPoint] = useState<{ lat: number; lng: number; name: string } | null>(null);
	const [pecPoint, setPecPoint] = useState<{ lat: number; lng: number; name: string } | null>(null);
	const [selectingPoint, setSelectingPoint] = useState<'pen' | 'pec' | null>(null);
	const selectingPointRef = useRef<'pen' | 'pec' | null>(null);
	selectingPointRef.current = selectingPoint;

	// ── Avoid areas ─────────────────────────────────────────────────────────
	const [avoidAreas, setAvoidAreas] = useState<AvoidArea[]>([]);
	const [isDrawingAvoidArea, setIsDrawingAvoidArea] = useState(false);
	const [newAvoidAreaName, setNewAvoidAreaName] = useState('');
	const [newAvoidAreaReason, setNewAvoidAreaReason] = useState('');
	const [drawingStart, setDrawingStart] = useState<{ lat: number; lng: number } | null>(null);

	const isDrawingAvoidAreaRef = useRef(false);
	const drawingStartRef = useRef<{ lat: number; lng: number } | null>(null);
	const avoidAreasRef = useRef<AvoidArea[]>([]);
	const newAvoidAreaNameRef = useRef('');
	const newAvoidAreaReasonRef = useRef('');

	isDrawingAvoidAreaRef.current = isDrawingAvoidArea;
	drawingStartRef.current = drawingStart;
	avoidAreasRef.current = avoidAreas;
	newAvoidAreaNameRef.current = newAvoidAreaName;
	newAvoidAreaReasonRef.current = newAvoidAreaReason;

	// ── Itinerary ────────────────────────────────────────────────────────────
	const [itineraryName, setItineraryName] = useState('');
	const [generatedItinerary, setGeneratedItinerary] = useState<ConvoyItinerary | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);
	const [generationLog, setGenerationLog] = useState<string[]>([]);

	const addLog = useCallback((message: string) => {
		setGenerationLog(prev => [...prev, `[${new Date().toLocaleTimeString(getCurrentLocale())}] ${message}`]);
	}, []);

	// ── Map hook ─────────────────────────────────────────────────────────────
	const { mapRef } = useConvoyPlannerMap({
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
		onPenSet: setPenPoint,
		onPecSet: setPecPoint,
		onSelectingPointClear: () => setSelectingPoint(null),
		onAvoidAreaCreate: (area) => setAvoidAreas(prev => [...prev, area]),
		onDrawingStartSet: setDrawingStart,
		onIsDrawingAvoidAreaSet: setIsDrawingAvoidArea,
		onNewAvoidAreaNameClear: () => setNewAvoidAreaName(''),
		onNewAvoidAreaReasonClear: () => setNewAvoidAreaReason(''),
	});

	// ── Avoid area actions ───────────────────────────────────────────────────
	const removeAvoidArea = useCallback((id: string) => {
		setAvoidAreas(prev => prev.filter(a => a.id !== id));
	}, []);

	const toggleDrawingAvoidArea = useCallback(() => {
		setIsDrawingAvoidArea(prev => !prev);
		setDrawingStart(null);
	}, []);

	// ── Generate ─────────────────────────────────────────────────────────────
	const generateItinerary = useCallback(async () => {
		if (!penPoint || !pecPoint) {
			alert(t('map.convoyPlanner.setPenPecAlert') || 'Please set both PEN (start) and PEC (end) points');
			return;
		}

		setIsGenerating(true);
		setGenerationLog([]);
		setPlanningStep('generate');

		try {
			addLog('Starting convoy itinerary generation...');
			addLog(`PEN: ${penPoint.lat.toFixed(4)}, ${penPoint.lng.toFixed(4)}`);
			addLog(`PEC: ${pecPoint.lat.toFixed(4)}, ${pecPoint.lng.toFixed(4)}`);
			addLog(`Avoid areas: ${avoidAreas.length}`);

			const paths = await generateConvoyPaths(penPoint, pecPoint, avoidAreas, addLog);

			addLog('Calculating phase lines...');
			const phaseLines = calculatePhaseLines(paths);

			addLog('Finding rally points near all paths...');
			const rallyPoints = await findRallyPoints(paths, addLog);

			const totalDistance = calculateRouteDistance(paths[0].coordinates);

			const itinerary: ConvoyItinerary = {
				id: `convoy_${Date.now()}`,
				name: itineraryName || `Convoy ${new Date().toLocaleDateString(getCurrentLocale())}`,
				pen: penPoint,
				pec: pecPoint,
				paths,
				phaseLines,
				rallyPoints,
				avoidAreas,
				totalDistance,
				createdAt: new Date(),
			};

			setGeneratedItinerary(itinerary);
			addLog('Itinerary generated successfully!');
			addLog(`Total distance: ${totalDistance.toFixed(1)} km`);
			addLog(`Phase lines: ${phaseLines.length}`);
			addLog(`Rally points: ${rallyPoints.length}`);

			setPlanningStep('review');
		} catch (error) {
			addLog(`Error: ${(error as Error).message}`);
		} finally {
			setIsGenerating(false);
		}
	}, [penPoint, pecPoint, avoidAreas, itineraryName, addLog, t]);

	// ── Save ─────────────────────────────────────────────────────────────────
	const saveItinerary = useCallback(
		async (
			onItineraryCreated?: (it: ConvoyItinerary) => void,
			onClose?: () => void,
		) => {
			if (!generatedItinerary) return;
			try {
				await createConvoy(generatedItinerary);
			} catch (error) {
				console.error('Error saving itinerary:', error);
			} finally {
				// Always call onItineraryCreated for local state
				onItineraryCreated?.(generatedItinerary);
				onClose?.();
			}
		},
		[generatedItinerary],
	);

	return {
		planningStep,
		setPlanningStep,
		penPoint,
		pecPoint,
		selectingPoint,
		setSelectingPoint,
		avoidAreas,
		isDrawingAvoidArea,
		newAvoidAreaName,
		newAvoidAreaReason,
		setIsDrawingAvoidArea,
		setNewAvoidAreaName,
		setNewAvoidAreaReason,
		removeAvoidArea,
		toggleDrawingAvoidArea,
		itineraryName,
		setItineraryName,
		generatedItinerary,
		isGenerating,
		generationLog,
		generateItinerary,
		saveItinerary,
		mapRef,
		selectingPoint_cursor: !!(selectingPoint || isDrawingAvoidArea),
	};
}
