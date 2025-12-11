/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../i18n';
import {
	X,
	Route,
	MapPin,
	Radio,
	Users,
	AlertTriangle,
	Plus,
	Trash2,
	Navigation,
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { renderToString } from 'react-dom/server';
import { NATOSymbol } from './NATOSymbols';
import { API_ENDPOINTS } from '../config/api';

// Add pulse animation styles
const pulseStyle = document.createElement('style');
pulseStyle.textContent = `
  @keyframes convoy-pulse {
    0%, 100% { opacity: 1; transform: translateX(-50%) scale(1); }
    50% { opacity: 0.8; transform: translateX(-50%) scale(1.02); }
  }
  .convoy-pulse {
    animation: convoy-pulse 1.5s ease-in-out infinite;
  }
`;
if (!document.querySelector('style[data-convoy-planner]')) {
	pulseStyle.setAttribute('data-convoy-planner', 'true');
	document.head.appendChild(pulseStyle);
}

// Phase line names (Italian numbers for military tradition)
const PHASE_LINE_NAMES = [
	'UNO',
	'DUE',
	'TRE',
	'QUATTRO',
	'CINQUE',
	'SETTE',
	'OTTO',
	'NOVE',
	'DIECI',
	'UNDICI',
	'DODICI',
	'TREDICI',
	'QUATTORDICI',
	'QUINDICI',
	'SEDICI',
	'DICIASSETTE',
	'DICIOTTO',
	'DICIANNOVE',
	'VENTI',
];

// Rally point names (NATO phonetic-inspired)
const RALLY_POINT_NAMES = [
	'AMBOS',
	'BIVIO',
	'CANALE',
	'DIMITRI',
	'ESTEBAN',
	'FRANCO',
	'GIULIO',
	'HUGO',
	'IVAN',
	'JORGE',
	'KARLO',
	'LORENZO',
	'MARCO',
	'NINO',
	'OSCAR',
	'PABLO',
	'QUINTO',
	'RICO',
	'SERGIO',
	'TOMAS',
];

interface AvoidArea {
	id: string;
	name: string;
	bounds: [[number, number], [number, number]];
	reason: string;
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
	pen: { lat: number; lng: number; name: string }; // Point d'Encolonnement
	pec: { lat: number; lng: number; name: string }; // Point d'Éclatement
	paths: ConvoyPath[];
	phaseLines: PhaseLine[];
	rallyPoints: RallyPoint[];
	avoidAreas: AvoidArea[];
	totalDistance: number;
	createdAt: Date;
}

interface Props {
	isOpen: boolean;
	onClose: () => void;
	existingPoints?: Array<{
		id: string;
		name: string;
		lat: number;
		lng: number;
		type: string;
	}>;
	onItineraryCreated?: (itinerary: ConvoyItinerary) => void;
}

export default function ConvoyPlannerModal({
	isOpen,
	onClose,
	existingPoints = [],
	onItineraryCreated,
}: Props) {
	const { t } = useTranslation();
	const mapRef = useRef<HTMLDivElement>(null);
	const mapInstance = useRef<L.Map | null>(null);

	// Planning state
	const [planningStep, setPlanningStep] = useState<
		'points' | 'avoid' | 'generate' | 'review'
	>('points');
	const [itineraryName, setItineraryName] = useState('');

	// PEN and PEC points
	const [penPoint, setPenPoint] = useState<{
		lat: number;
		lng: number;
		name: string;
	} | null>(null);
	const [pecPoint, setPecPoint] = useState<{
		lat: number;
		lng: number;
		name: string;
	} | null>(null);
	const [selectingPoint, setSelectingPoint] = useState<'pen' | 'pec' | null>(null);

	// Refs to track current state for click handlers (avoids stale closures)
	const selectingPointRef = useRef<'pen' | 'pec' | null>(null);
	const isDrawingAvoidAreaRef = useRef<boolean>(false);
	const drawingStartRef = useRef<{ lat: number; lng: number } | null>(null);
	const avoidAreasRef = useRef<AvoidArea[]>([]);
	const newAvoidAreaNameRef = useRef<string>('');
	const newAvoidAreaReasonRef = useRef<string>('');

	// Avoid areas
	const [avoidAreas, setAvoidAreas] = useState<AvoidArea[]>([]);
	const [isDrawingAvoidArea, setIsDrawingAvoidArea] = useState(false);
	const [newAvoidAreaName, setNewAvoidAreaName] = useState('');
	const [newAvoidAreaReason, setNewAvoidAreaReason] = useState('');
	const [drawingStart, setDrawingStart] = useState<{
		lat: number;
		lng: number;
	} | null>(null);
	const [currentDrawingRect, setCurrentDrawingRect] = useState<L.Rectangle | null>(
		null
	);

	// Keep refs in sync with state
	selectingPointRef.current = selectingPoint;
	isDrawingAvoidAreaRef.current = isDrawingAvoidArea;
	drawingStartRef.current = drawingStart;
	avoidAreasRef.current = avoidAreas;
	newAvoidAreaNameRef.current = newAvoidAreaName;
	newAvoidAreaReasonRef.current = newAvoidAreaReason;

	// Generated itinerary
	const [generatedItinerary, setGeneratedItinerary] =
		useState<ConvoyItinerary | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);
	const [generationLog, setGenerationLog] = useState<string[]>([]);

	// Initialize map
	useEffect(() => {
		if (!isOpen || !mapRef.current) return;

		// Clean up existing map
		if (mapInstance.current) {
			mapInstance.current.remove();
			mapInstance.current = null;
		}

		// Create map centered on Switzerland
		const map = L.map(mapRef.current, {
			zoomControl: true,
			attributionControl: false,
		}).setView([46.8, 8.2], 8);

		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '© OpenStreetMap',
		}).addTo(map);

		mapInstance.current = map;

		// Add existing points as markers with NATO symbols
		existingPoints.forEach(point => {
			const pointType = point.type as 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';
			const natoSvg = renderToString(<NATOSymbol type={pointType} size={32} />);

			L.marker([point.lat, point.lng], {
				icon: L.divIcon({
					html: `<div style="display: flex; flex-direction: column; align-items: center;">
            ${natoSvg}
            <div style="background: rgba(0,0,0,0.7); color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-top: 2px; white-space: nowrap;">${point.name}</div>
          </div>`,
					iconSize: [0, 0],
					iconAnchor: [16, 20],
					className: '', // Remove default leaflet-div-icon white background
				}),
			}).addTo(map);
		});

		// Handle map clicks for point selection (PEN/PEC only)
		map.on('click', (e: L.LeafletMouseEvent) => {
			const currentSelectingPoint = selectingPointRef.current;

			console.log('Map clicked:', e.latlng.lat, e.latlng.lng);
			console.log('Current selecting point:', currentSelectingPoint);

			if (currentSelectingPoint === 'pen') {
				console.log('Setting PEN point');
				setPenPoint({ lat: e.latlng.lat, lng: e.latlng.lng, name: 'PEN' });
				setSelectingPoint(null);
			} else if (currentSelectingPoint === 'pec') {
				console.log('Setting PEC point');
				setPecPoint({ lat: e.latlng.lat, lng: e.latlng.lng, name: 'PEC' });
				setSelectingPoint(null);
			}
		});

		// Handle avoid area drawing with drag-and-release
		map.on('mousedown', (e: L.LeafletMouseEvent) => {
			const currentIsDrawingAvoidArea = isDrawingAvoidAreaRef.current;

			if (currentIsDrawingAvoidArea) {
				console.log('Starting avoid area drawing at:', e.latlng.lat, e.latlng.lng);

				// Disable map dragging during drawing
				map.dragging.disable();

				setDrawingStart({ lat: e.latlng.lat, lng: e.latlng.lng });

				// Clear any existing drawing rectangle
				map.eachLayer(layer => {
					const customType = (layer as L.Layer & { customType?: string }).customType;
					if (customType === 'drawing-rect') {
						map.removeLayer(layer);
					}
				});

				// Create initial rectangle
				const rect = L.rectangle(
					[
						[e.latlng.lat, e.latlng.lng],
						[e.latlng.lat, e.latlng.lng],
					],
					{
						color: '#ef4444',
						fillColor: '#ef4444',
						fillOpacity: 0.3,
						weight: 2,
						dashArray: '5, 5',
					}
				);

				(rect as L.Layer & { customType?: string }).customType = 'drawing-rect';
				(rect as L.Rectangle & { _startPoint?: [number, number] })._startPoint = [
					e.latlng.lat,
					e.latlng.lng,
				];

				rect.addTo(map);
				setCurrentDrawingRect(rect);
			}
		});

		map.on('mousemove', (e: L.LeafletMouseEvent) => {
			const currentIsDrawingAvoidArea = isDrawingAvoidAreaRef.current;
			const currentDrawingStart = drawingStartRef.current;

			if (currentIsDrawingAvoidArea && currentDrawingStart) {
				// Find and update the drawing rectangle
				map.eachLayer(layer => {
					const customType = (layer as L.Layer & { customType?: string }).customType;
					if (customType === 'drawing-rect') {
						const startPoint = (
							layer as L.Rectangle & { _startPoint?: [number, number] }
						)._startPoint;
						if (startPoint) {
							(layer as L.Rectangle).setBounds([
								startPoint,
								[e.latlng.lat, e.latlng.lng],
							]);
						}
					}
				});
			}
		});

		map.on('mouseup', (e: L.LeafletMouseEvent) => {
			const currentIsDrawingAvoidArea = isDrawingAvoidAreaRef.current;
			const currentDrawingStart = drawingStartRef.current;

			if (currentIsDrawingAvoidArea && currentDrawingStart) {
				console.log('Completing avoid area at:', e.latlng.lat, e.latlng.lng);

				// Re-enable map dragging
				map.dragging.enable();

				// Check if the area is large enough (not just a click)
				const latDiff = Math.abs(e.latlng.lat - currentDrawingStart.lat);
				const lngDiff = Math.abs(e.latlng.lng - currentDrawingStart.lng);

				if (latDiff > 0.001 || lngDiff > 0.001) {
					// Minimum size threshold
					// Create the avoid area
					const newArea: AvoidArea = {
						id: `avoid_${Date.now()}`,
						name:
							newAvoidAreaNameRef.current ||
							`Avoid Area ${avoidAreasRef.current.length + 1}`,
						bounds: [
							[
								Math.min(currentDrawingStart.lat, e.latlng.lat),
								Math.min(currentDrawingStart.lng, e.latlng.lng),
							],
							[
								Math.max(currentDrawingStart.lat, e.latlng.lat),
								Math.max(currentDrawingStart.lng, e.latlng.lng),
							],
						],
						reason: newAvoidAreaReasonRef.current || 'Restricted zone',
					};
					setAvoidAreas(prev => [...prev, newArea]);
					console.log('Avoid area created:', newArea.name);
				} else {
					console.log('Area too small, discarding');
				}

				// Clean up drawing state
				map.eachLayer(layer => {
					const customType = (layer as L.Layer & { customType?: string }).customType;
					if (customType === 'drawing-rect') {
						map.removeLayer(layer);
					}
				});

				setDrawingStart(null);
				setCurrentDrawingRect(null);
				setIsDrawingAvoidArea(false);
				setNewAvoidAreaName('');
				setNewAvoidAreaReason('');
			}
		});

		return () => {
			if (mapInstance.current) {
				mapInstance.current.remove();
				mapInstance.current = null;
			}
		};
	}, [isOpen]);

	// Update map markers when points change
	useEffect(() => {
		if (!mapInstance.current) return;

		const map = mapInstance.current;

		// Clear existing PEN/PEC markers (we'll re-add them)
		map.eachLayer(layer => {
			if (layer instanceof L.Marker && (layer.options as any).isPenPec) {
				map.removeLayer(layer);
			}
		});

		// Add PEN marker with NATO symbol - point at coordinate
		if (penPoint) {
			const penSvg = renderToString(<NATOSymbol type="PEN" size={44} />);
			L.marker([penPoint.lat, penPoint.lng], {
				icon: L.divIcon({
					html: penSvg,
					iconSize: [44, 44],
					iconAnchor: [22, 44], // Bottom center (pentagon point)
					className: '', // Remove default leaflet-div-icon white background
				}),
				isPenPec: true,
			} as any).addTo(map);
		}

		// Add PEC marker with NATO symbol - point at coordinate
		if (pecPoint) {
			const pecSvg = renderToString(<NATOSymbol type="PEC" size={44} />);
			L.marker([pecPoint.lat, pecPoint.lng], {
				icon: L.divIcon({
					html: pecSvg,
					iconSize: [44, 44],
					iconAnchor: [22, 44], // Bottom center (pentagon point)
					className: '', // Remove default leaflet-div-icon white background
				}),
				isPenPec: true,
			} as any).addTo(map);
		}

		// Fit bounds if both points exist
		if (penPoint && pecPoint) {
			map.fitBounds(
				[
					[penPoint.lat, penPoint.lng],
					[pecPoint.lat, pecPoint.lng],
				],
				{ padding: [50, 50] }
			);
		}
	}, [penPoint, pecPoint]);

	// Update avoid areas on map
	useEffect(() => {
		if (!mapInstance.current) return;

		const map = mapInstance.current;

		// Clear existing avoid area rectangles
		map.eachLayer(layer => {
			if (layer instanceof L.Rectangle && (layer.options as any).isAvoidArea) {
				map.removeLayer(layer);
			}
		});

		// Add avoid areas
		avoidAreas.forEach(area => {
			L.rectangle(area.bounds, {
				color: '#ef4444',
				fillColor: '#ef4444',
				fillOpacity: 0.3,
				weight: 2,
				isAvoidArea: true,
			} as any)
				.addTo(map)
				.bindPopup(`${area.name}<br/>${area.reason}`);
		});

		// Show drawing preview
		if (drawingStart && isDrawingAvoidArea) {
			// We'd need mouse move event for live preview, simplified here
		}
	}, [avoidAreas, drawingStart, isDrawingAvoidArea]);

	// Display generated itinerary on map
	useEffect(() => {
		if (!mapInstance.current || !generatedItinerary) return;

		const map = mapInstance.current;

		// Clear previous itinerary layers
		map.eachLayer(layer => {
			if ((layer.options as any)?.isItinerary) {
				map.removeLayer(layer);
			}
		});

		// Draw paths
		generatedItinerary.paths.forEach(path => {
			if (path.coordinates.length > 0) {
				const polyline = L.polyline(
					path.coordinates.map(c => [c[1], c[0]]),
					{
						color: path.color,
						weight: path.name === 'ALPHA' ? 5 : 4,
						opacity: 0.8,
						dashArray: path.name === 'CHARLIE' ? '10, 10' : undefined,
						isItinerary: true,
					} as any
				).addTo(map);
				polyline.bindPopup(
					`<strong>Path ${path.name}</strong><br/>${path.description}`
				);
			}
		});

		// Draw phase lines - single straight line cutting across all paths
		generatedItinerary.phaseLines.forEach(phaseLine => {
			if (phaseLine.coordinates.length >= 2) {
				// Draw a single straight line from first to last coordinate
				const startCoord = phaseLine.coordinates[0];
				const endCoord = phaseLine.coordinates[phaseLine.coordinates.length - 1];

				L.polyline(
					[
						[startCoord.lat, startCoord.lng],
						[endCoord.lat, endCoord.lng],
					],
					{ color: '#f59e0b', weight: 3, opacity: 0.85, isItinerary: true } as any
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
					isItinerary: true,
				} as any).addTo(map);
			}
		});

		// Draw rally points with NATO RLY symbol - point at coordinate, name below
		generatedItinerary.rallyPoints.forEach(rp => {
			const rlySvg = renderToString(<NATOSymbol type="RALLY_POINT" size={40} />);
			L.marker([rp.lat, rp.lng], {
				icon: L.divIcon({
					html: `<div style="display: flex; flex-direction: column; align-items: center; transform: translateY(-100%);">
            ${rlySvg}
            <div style="background: rgba(0,0,0,0.85); color: white; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: bold; margin-top: 2px; white-space: nowrap;">${rp.name}</div>
          </div>`,
					iconSize: [0, 0],
					iconAnchor: [0, 0],
					className: '', // Remove default leaflet-div-icon white background
				}),
				isItinerary: true,
			} as any)
				.addTo(map)
				.bindPopup(
					`<strong>Rally Point ${rp.name}</strong><br/>${
						rp.description
					}<br/>Distance: ${rp.distanceFromStart.toFixed(1)} km`
				);
		});
	}, [generatedItinerary]);

	const addLog = (message: string) => {
		setGenerationLog(prev => [
			...prev,
			`[${new Date().toLocaleTimeString(getCurrentLocale())}] ${message}`,
		]);
	};

	const generateItinerary = async () => {
		if (!penPoint || !pecPoint) {
			alert('Please set both PEN (start) and PEC (end) points');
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

			// Generate three separate paths that avoid each other
			const paths = await generateConvoyPaths(
				penPoint,
				pecPoint,
				avoidAreas,
				addLog
			);

			addLog('Calculating phase lines...');
			const phaseLines = calculatePhaseLines(paths);

			addLog('Finding rally points near all paths...');
			const rallyPoints = await findRallyPoints(paths, addLog);

			const totalDistance = calculateRouteDistance(paths[0].coordinates);

			const itinerary: ConvoyItinerary = {
				id: `convoy_${Date.now()}`,
				name:
					itineraryName ||
					`Convoy ${new Date().toLocaleDateString(getCurrentLocale())}`,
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
			addLog(`Itinerary generated successfully!`);
			addLog(`Total distance: ${totalDistance.toFixed(1)} km`);
			addLog(`Phase lines: ${phaseLines.length}`);
			addLog(`Rally points: ${rallyPoints.length}`);

			setPlanningStep('review');
		} catch (error) {
			addLog(`Error: ${(error as Error).message}`);
		} finally {
			setIsGenerating(false);
		}
	};

	const saveItinerary = async () => {
		if (!generatedItinerary) return;

		try {
			const response = await fetch('/api/convoys', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(generatedItinerary),
			});

			if (response.ok) {
				onItineraryCreated?.(generatedItinerary);
				onClose();
			} else {
				// Still call onItineraryCreated for local state even if API fails
				onItineraryCreated?.(generatedItinerary);
				onClose();
			}
		} catch (error) {
			console.error('Error saving itinerary:', error);
			// Still proceed with local state
			onItineraryCreated?.(generatedItinerary);
			onClose();
		}
	};

	const removeAvoidArea = (id: string) => {
		setAvoidAreas(prev => prev.filter(a => a.id !== id));
	};

	if (!isOpen) return null;

	return (
		<div
			className="convoy-modal-overlay"
			style={{
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				bottom: 0,
				backgroundColor: 'rgba(0,0,0,0.7)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				zIndex: 10000,
			}}
		>
			<div
				className="convoy-modal-content"
				style={{
					backgroundColor: 'white',
					borderRadius: '12px',
					width: '95vw',
					maxWidth: '1400px',
					height: '90vh',
					maxHeight: '900px',
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
					position: 'relative',
				}}
			>
				{/* Header */}
				<div
					style={{
						padding: '16px 20px',
						borderBottom: '2px solid #4b5320',
						backgroundColor: '#4b5320',
						color: 'white',
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
					}}
				>
					<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
						<Navigation size={24} />
						<div>
							<h2 style={{ margin: 0, fontSize: '20px' }}>
								{t('map.convoyPlanner.title')}
							</h2>
							<p style={{ margin: 0, fontSize: '12px', opacity: 0.8 }}>
								{t('map.convoyPlanner.subtitle')}
							</p>
						</div>
					</div>
					<button
						onClick={onClose}
						style={{
							background: 'none',
							border: 'none',
							color: 'white',
							cursor: 'pointer',
							padding: '8px',
						}}
					>
						<X size={24} />
					</button>
				</div>

				{/* Main content */}
				<div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
					{/* Left panel - Controls */}
					<div
						style={{
							width: '350px',
							borderRight: '1px solid #e5e7eb',
							display: 'flex',
							flexDirection: 'column',
							backgroundColor: '#f9fafb',
						}}
					>
						{/* Step indicator */}
						<div
							style={{
								padding: '16px 20px',
								borderBottom: '1px solid #e5e7eb',
								backgroundColor: 'white',
							}}
						>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									position: 'relative',
								}}
							>
								{/* Progress line background */}
								<div
									style={{
										position: 'absolute',
										top: '50%',
										left: '10%',
										right: '10%',
										height: '3px',
										backgroundColor: '#e5e7eb',
										transform: 'translateY(-50%)',
										zIndex: 0,
									}}
								/>
								{/* Progress line filled */}
								<div
									style={{
										position: 'absolute',
										top: '50%',
										left: '10%',
										width: `${
											(['points', 'avoid', 'generate', 'review'].indexOf(
												planningStep
											) /
												3) *
											80
										}%`,
										height: '3px',
										backgroundColor: '#4b5320',
										transform: 'translateY(-50%)',
										zIndex: 1,
										transition: 'width 0.3s ease',
									}}
								/>

								{['points', 'avoid', 'generate', 'review'].map((step, idx) => {
									const stepIndex = [
										'points',
										'avoid',
										'generate',
										'review',
									].indexOf(planningStep);
									const isCompleted = idx < stepIndex;
									const isCurrent = step === planningStep;
									const stepLabels = [
										t('map.convoyPlanner.step1'),
										t('map.convoyPlanner.step2'),
										t('map.convoyPlanner.step3'),
										t('map.convoyPlanner.step4'),
									];

									return (
										<div
											key={step}
											style={{
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
												zIndex: 2,
												flex: 1,
											}}
										>
											<div
												style={{
													width: '32px',
													height: '32px',
													borderRadius: '50%',
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
													fontSize: '14px',
													fontWeight: 'bold',
													backgroundColor: isCurrent
														? '#4b5320'
														: isCompleted
														? '#4b5320'
														: 'white',
													color: isCurrent || isCompleted ? 'white' : '#9ca3af',
													border: isCurrent
														? '3px solid #4b5320'
														: isCompleted
														? '3px solid #4b5320'
														: '3px solid #d1d5db',
													boxShadow: isCurrent
														? '0 0 0 4px rgba(75, 83, 32, 0.2)'
														: 'none',
													transition: 'all 0.3s ease',
												}}
											>
												{isCompleted ? '✓' : idx + 1}
											</div>
											<span
												style={{
													marginTop: '6px',
													fontSize: '11px',
													fontWeight: isCurrent ? '600' : '400',
													color: isCurrent
														? '#4b5320'
														: isCompleted
														? '#4b5320'
														: '#9ca3af',
													transition: 'all 0.3s ease',
												}}
											>
												{stepLabels[idx]}
											</span>
										</div>
									);
								})}
							</div>
						</div>

						{/* Step content */}
						<div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
							{planningStep === 'points' && (
								<div>
									<h3 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>
										<MapPin size={18} style={{ marginRight: '8px' }} />
										{t('map.convoyPlanner.setStartEndPoints')}
									</h3>

									<div style={{ marginBottom: '16px' }}>
										<label
											style={{
												display: 'block',
												marginBottom: '8px',
												fontWeight: 'bold',
											}}
										>
											{t('map.convoyPlanner.itineraryName')}
										</label>
										<input
											type="text"
											value={itineraryName}
											onChange={e => setItineraryName(e.target.value)}
											placeholder={t('map.convoyPlanner.itineraryNamePlaceholder')}
											className="form-input"
											style={{ width: '100%' }}
										/>
									</div>

									<div style={{ marginBottom: '16px' }}>
										<label
											style={{
												display: 'block',
												marginBottom: '8px',
												fontWeight: 'bold',
											}}
										>
											{t('map.convoyPlanner.penLabel')}
										</label>
										<button
											className={`btn ${
												selectingPoint === 'pen' ? 'btn-warning' : 'btn-primary'
											}`}
											onClick={() =>
												setSelectingPoint(selectingPoint === 'pen' ? null : 'pen')
											}
											style={{ width: '100%', marginBottom: '8px' }}
										>
											{selectingPoint === 'pen'
												? t('map.convoyPlanner.clickOnMap')
												: penPoint
												? t('map.convoyPlanner.changePEN')
												: t('map.convoyPlanner.setPENOnMap')}
										</button>
										{penPoint && (
											<div
												style={{
													fontSize: '12px',
													color: '#666',
													padding: '8px',
													backgroundColor: '#d1fae5',
													borderRadius: '4px',
												}}
											>
												✓ {penPoint.lat.toFixed(5)}, {penPoint.lng.toFixed(5)}
											</div>
										)}
									</div>

									<div style={{ marginBottom: '16px' }}>
										<label
											style={{
												display: 'block',
												marginBottom: '8px',
												fontWeight: 'bold',
											}}
										>
											{t('map.convoyPlanner.pecLabel')}
										</label>
										<button
											className={`btn ${
												selectingPoint === 'pec' ? 'btn-warning' : 'btn-primary'
											}`}
											onClick={() =>
												setSelectingPoint(selectingPoint === 'pec' ? null : 'pec')
											}
											style={{ width: '100%', marginBottom: '8px' }}
										>
											{selectingPoint === 'pec'
												? t('map.convoyPlanner.clickOnMap')
												: pecPoint
												? t('map.convoyPlanner.changePEC')
												: t('map.convoyPlanner.setPECOnMap')}
										</button>
										{pecPoint && (
											<div
												style={{
													fontSize: '12px',
													color: '#666',
													padding: '8px',
													backgroundColor: '#d1fae5',
													borderRadius: '4px',
												}}
											>
												✓ {pecPoint.lat.toFixed(5)}, {pecPoint.lng.toFixed(5)}
											</div>
										)}
									</div>

									<button
										className="btn btn-success"
										onClick={() => setPlanningStep('avoid')}
										disabled={!penPoint || !pecPoint}
										style={{ width: '100%' }}
									>
										{t('map.convoyPlanner.nextDefineAvoidAreas')} →
									</button>
								</div>
							)}

							{planningStep === 'avoid' && (
								<div>
									<h3 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>
										<AlertTriangle size={18} style={{ marginRight: '8px' }} />
										{t('map.convoyPlanner.defineAvoidAreas')}
									</h3>

									<div style={{ marginBottom: '16px' }}>
										<input
											type="text"
											value={newAvoidAreaName}
											onChange={e => setNewAvoidAreaName(e.target.value)}
											placeholder={t('map.convoyPlanner.areaNamePlaceholder')}
											className="form-input"
											style={{ width: '100%', marginBottom: '8px' }}
										/>
										<input
											type="text"
											value={newAvoidAreaReason}
											onChange={e => setNewAvoidAreaReason(e.target.value)}
											placeholder={t('map.convoyPlanner.reasonPlaceholder')}
											className="form-input"
											style={{ width: '100%', marginBottom: '8px' }}
										/>
										<button
											className={`btn ${
												isDrawingAvoidArea ? 'btn-warning' : 'btn-secondary'
											}`}
											onClick={() => {
												setIsDrawingAvoidArea(!isDrawingAvoidArea);
												setDrawingStart(null);
												// Clear any existing drawing rectangle when toggling
												if (mapInstance.current) {
													mapInstance.current.eachLayer(layer => {
														const customType = (
															layer as L.Layer & { customType?: string }
														).customType;
														if (customType === 'drawing-rect') {
															mapInstance.current?.removeLayer(layer);
														}
													});
												}
											}}
											style={{ width: '100%' }}
										>
											<Plus size={16} />
											{isDrawingAvoidArea
												? t('map.convoyPlanner.dragToDrawArea')
												: t('map.routePlanner.drawAvoidArea')}
										</button>
									</div>

									{avoidAreas.length > 0 && (
										<div style={{ marginBottom: '16px' }}>
											<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>
												{t('map.convoyPlanner.definedAreas')} ({avoidAreas.length})
											</h4>
											{avoidAreas.map(area => (
												<div
													key={area.id}
													style={{
														display: 'flex',
														justifyContent: 'space-between',
														alignItems: 'center',
														padding: '8px',
														backgroundColor: '#fef2f2',
														borderRadius: '4px',
														marginBottom: '4px',
														fontSize: '12px',
													}}
												>
													<div>
														<div style={{ fontWeight: 'bold' }}>{area.name}</div>
														<div style={{ color: '#666' }}>{area.reason}</div>
													</div>
													<button
														onClick={() => removeAvoidArea(area.id)}
														style={{
															background: 'none',
															border: 'none',
															cursor: 'pointer',
															color: '#ef4444',
														}}
													>
														<Trash2 size={16} />
													</button>
												</div>
											))}
										</div>
									)}

									<div style={{ display: 'flex', gap: '8px' }}>
										<button
											className="btn btn-secondary"
											onClick={() => setPlanningStep('points')}
											style={{ flex: 1 }}
										>
											← {t('common.back')}
										</button>
										<button
											className="btn btn-success"
											onClick={generateItinerary}
											style={{ flex: 1 }}
										>
											{t('map.convoyPlanner.generateItinerary')} →
										</button>
									</div>
								</div>
							)}

							{planningStep === 'generate' && (
								<div>
									<h3 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>
										<Route size={18} style={{ marginRight: '8px' }} />
										{t('map.convoyPlanner.generatingItinerary')}
									</h3>

									<div
										style={{
											backgroundColor: '#1f2937',
											color: '#10b981',
											padding: '12px',
											borderRadius: '8px',
											fontFamily: 'monospace',
											fontSize: '11px',
											height: '300px',
											overflow: 'auto',
										}}
									>
										{generationLog.map((log, idx) => (
											<div key={idx}>{log}</div>
										))}
										{isGenerating && (
											<div style={{ opacity: 0.5 }}>
												{t('map.convoyPlanner.processing')}
											</div>
										)}
									</div>
								</div>
							)}

							{planningStep === 'review' && generatedItinerary && (
								<div>
									<h3 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>
										<Users size={18} style={{ marginRight: '8px' }} />
										{t('map.convoyPlanner.reviewItinerary')}
									</h3>

									<div
										style={{
											backgroundColor: '#f0fdf4',
											padding: '12px',
											borderRadius: '8px',
											marginBottom: '16px',
										}}
									>
										<div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
											{generatedItinerary.name}
										</div>
										<div style={{ fontSize: '12px', color: '#666' }}>
											<div>
												{t('map.distance')}:{' '}
												{generatedItinerary.totalDistance.toFixed(1)} km
											</div>
											<div>
												{t('map.convoyPlanner.pathsCount')}: 3 (ALPHA, BRAVO,
												CHARLIE)
											</div>
											<div>
												{t('map.phaseLines')}: {generatedItinerary.phaseLines.length}
											</div>
											<div>
												{t('map.rallyPoints')}:{' '}
												{generatedItinerary.rallyPoints.length}
											</div>
										</div>
									</div>

									{/* Paths legend */}
									<div style={{ marginBottom: '16px' }}>
										<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>
											{t('map.convoyPlanner.convoyPaths')}
										</h4>
										{generatedItinerary.paths.map(path => (
											<div
												key={path.name}
												style={{
													display: 'flex',
													alignItems: 'center',
													gap: '8px',
													padding: '8px',
													backgroundColor: '#f9fafb',
													borderRadius: '4px',
													marginBottom: '4px',
													borderLeft: `4px solid ${path.color}`,
												}}
											>
												<div style={{ fontWeight: 'bold' }}>
													{t('map.convoyPlanner.path')} {path.name}
												</div>
												<div style={{ fontSize: '11px', color: '#666' }}>
													{path.description}
												</div>
											</div>
										))}
									</div>

									{/* Phase lines */}
									<div style={{ marginBottom: '16px' }}>
										<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>
											<Radio size={14} style={{ marginRight: '4px' }} />
											{t('map.convoyPlanner.phaseLinesRadio')}
										</h4>
										<div style={{ maxHeight: '120px', overflow: 'auto' }}>
											{generatedItinerary.phaseLines.map(pl => (
												<div
													key={pl.name}
													style={{
														fontSize: '11px',
														padding: '4px 8px',
														backgroundColor: '#fef3c7',
														borderRadius: '4px',
														marginBottom: '2px',
													}}
												>
													PL {pl.name} - {pl.distanceFromStart.toFixed(1)} km from
													PEN
												</div>
											))}
										</div>
									</div>

									{/* Rally points */}
									<div style={{ marginBottom: '16px' }}>
										<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>
											{t('map.rallyPoints')}
										</h4>
										<div style={{ maxHeight: '120px', overflow: 'auto' }}>
											{generatedItinerary.rallyPoints.map(rp => (
												<div
													key={rp.name}
													style={{
														fontSize: '11px',
														padding: '4px 8px',
														backgroundColor: '#e0f2fe',
														borderRadius: '4px',
														marginBottom: '2px',
													}}
												>
													{rp.name} - {rp.distanceFromStart.toFixed(1)} km -{' '}
													{rp.description}
												</div>
											))}
										</div>
									</div>

									<div style={{ display: 'flex', gap: '8px' }}>
										<button
											className="btn btn-secondary"
											onClick={() => setPlanningStep('avoid')}
											style={{ flex: 1 }}
										>
											← {t('map.convoyPlanner.modify')}
										</button>
										<button
											className="btn btn-success"
											onClick={saveItinerary}
											style={{ flex: 1 }}
										>
											{t('map.convoyPlanner.saveItinerary')} ✓
										</button>
									</div>
								</div>
							)}
						</div>
					</div>

					{/* Right panel - Map */}
					<div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
						<div
							ref={mapRef}
							style={{
								width: '100%',
								height: '100%',
								cursor: selectingPoint
									? 'crosshair'
									: isDrawingAvoidArea
									? 'crosshair'
									: 'grab',
							}}
						/>

						{/* Selection mode indicator */}
						{(selectingPoint || isDrawingAvoidArea) && (
							<div
								className="convoy-pulse"
								style={{
									position: 'absolute',
									top: '20px',
									left: '50%',
									transform: 'translateX(-50%)',
									backgroundColor:
										selectingPoint === 'pen'
											? '#16a34a'
											: selectingPoint === 'pec'
											? '#dc2626'
											: '#f59e0b',
									color: 'white',
									padding: '12px 24px',
									borderRadius: '8px',
									boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
									fontSize: '14px',
									fontWeight: 'bold',
									zIndex: 1000,
								}}
							>
								{selectingPoint === 'pen' && 'Click on map to set PEN (Start Point)'}
								{selectingPoint === 'pec' && 'Click on map to set PEC (End Point)'}
								{isDrawingAvoidArea && 'Drag on map to draw avoid area'}
							</div>
						)}

						{/* Map legend */}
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
							<div style={{ fontWeight: 'bold', marginBottom: '8px' }}>Legend</div>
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
										height: '3px',
										backgroundColor: '#2563eb',
									}}
								></div>
								Path ALPHA (Primary)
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
										height: '3px',
										backgroundColor: '#ec4899',
									}}
								></div>
								Path BRAVO (Secondary)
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
										height: '3px',
										backgroundColor: '#8b5cf6',
										borderStyle: 'dashed',
									}}
								></div>
								Path CHARLIE (Tertiary)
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
										height: '3px',
										backgroundColor: '#f59e0b',
									}}
								></div>
								Phase Lines
							</div>
							<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
								<div
									style={{
										width: '12px',
										height: '12px',
										backgroundColor: '#0ea5e9',
										borderRadius: '2px',
									}}
								></div>
								Rally Points
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

// Helper functions for route generation

async function generateConvoyPaths(
	pen: { lat: number; lng: number },
	pec: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void
): Promise<ConvoyPath[]> {
	const paths: ConvoyPath[] = [];

	// Calculate bearing from PEN to PEC
	const bearing = Math.atan2(pec.lng - pen.lng, pec.lat - pen.lat);
	const perpendicular = bearing + Math.PI / 2;

	// Calculate distance between PEN and PEC
	const totalDist = haversineDistance(pen.lat, pen.lng, pec.lat, pec.lng);

	// Large offset for waypoints to force different roads (~5-15 km depending on distance)
	const waypointOffset = Math.max(0.05, Math.min(0.15, totalDist / 100)); // Adaptive offset

	log(
		`Total distance: ${totalDist.toFixed(1)} km, using offset: ${(
			waypointOffset * 111
		).toFixed(1)} km`
	);

	// Generate ALPHA - direct main route (no offset)
	log(`Generating Path ALPHA (Primary - Direct Route)...`);
	try {
		const alphaCoords = await fetchRouteWithAvoidance(pen, pec, avoidAreas, log);
		paths.push({
			name: 'ALPHA',
			color: '#2563eb',
			coordinates: alphaCoords,
			description: 'Primary route - Main convoy path',
		});
		log(`Path ALPHA generated: ${alphaCoords.length} points`);
	} catch {
		log(`Path ALPHA fallback to direct route`);
		paths.push({
			name: 'ALPHA',
			color: '#2563eb',
			coordinates: [
				[pen.lng, pen.lat],
				[pec.lng, pec.lat],
			],
			description: 'Primary route - Main convoy path',
		});
	}

	// Generate BRAVO - route through waypoint to the LEFT (positive perpendicular offset)
	log(`Generating Path BRAVO (Secondary - Left Detour)...`);
	try {
		// Create waypoint at 1/3 and 2/3 of the route, offset to the left
		const midLat1 = pen.lat + (pec.lat - pen.lat) * 0.33;
		const midLng1 = pen.lng + (pec.lng - pen.lng) * 0.33;
		const midLat2 = pen.lat + (pec.lat - pen.lat) * 0.66;
		const midLng2 = pen.lng + (pec.lng - pen.lng) * 0.66;

		const waypoint1 = {
			lat: midLat1 + Math.sin(perpendicular) * waypointOffset,
			lng: midLng1 + Math.cos(perpendicular) * waypointOffset,
		};
		const waypoint2 = {
			lat: midLat2 + Math.sin(perpendicular) * waypointOffset * 0.8,
			lng: midLng2 + Math.cos(perpendicular) * waypointOffset * 0.8,
		};

		const bravoCoords = await fetchRouteViaWaypoints(
			pen,
			[waypoint1, waypoint2],
			pec,
			avoidAreas,
			log
		);
		paths.push({
			name: 'BRAVO',
			color: '#ec4899',
			coordinates: bravoCoords,
			description: 'Secondary route - Left flank alternate',
		});
		log(`Path BRAVO generated: ${bravoCoords.length} points`);
	} catch {
		log(`Path BRAVO fallback`);
		const fallbackWp = {
			lat: (pen.lat + pec.lat) / 2 + Math.sin(perpendicular) * waypointOffset,
			lng: (pen.lng + pec.lng) / 2 + Math.cos(perpendicular) * waypointOffset,
		};
		paths.push({
			name: 'BRAVO',
			color: '#ec4899',
			coordinates: [
				[pen.lng, pen.lat],
				[fallbackWp.lng, fallbackWp.lat],
				[pec.lng, pec.lat],
			],
			description: 'Secondary route - Left flank alternate',
		});
	}

	// Generate CHARLIE - route through waypoint to the RIGHT (negative perpendicular offset)
	log(`Generating Path CHARLIE (Tertiary - Right Detour)...`);
	try {
		// Create waypoint at 1/3 and 2/3 of the route, offset to the right
		const midLat1 = pen.lat + (pec.lat - pen.lat) * 0.33;
		const midLng1 = pen.lng + (pec.lng - pen.lng) * 0.33;
		const midLat2 = pen.lat + (pec.lat - pen.lat) * 0.66;
		const midLng2 = pen.lng + (pec.lng - pen.lng) * 0.66;

		const waypoint1 = {
			lat: midLat1 - Math.sin(perpendicular) * waypointOffset,
			lng: midLng1 - Math.cos(perpendicular) * waypointOffset,
		};
		const waypoint2 = {
			lat: midLat2 - Math.sin(perpendicular) * waypointOffset * 0.8,
			lng: midLng2 - Math.cos(perpendicular) * waypointOffset * 0.8,
		};

		const charlieCoords = await fetchRouteViaWaypoints(
			pen,
			[waypoint1, waypoint2],
			pec,
			avoidAreas,
			log
		);
		paths.push({
			name: 'CHARLIE',
			color: '#8b5cf6',
			coordinates: charlieCoords,
			description: 'Tertiary route - Right flank fallback',
		});
		log(`Path CHARLIE generated: ${charlieCoords.length} points`);
	} catch {
		log(`Path CHARLIE fallback`);
		const fallbackWp = {
			lat: (pen.lat + pec.lat) / 2 - Math.sin(perpendicular) * waypointOffset,
			lng: (pen.lng + pec.lng) / 2 - Math.cos(perpendicular) * waypointOffset,
		};
		paths.push({
			name: 'CHARLIE',
			color: '#8b5cf6',
			coordinates: [
				[pen.lng, pen.lat],
				[fallbackWp.lng, fallbackWp.lat],
				[pec.lng, pec.lat],
			],
			description: 'Tertiary route - Right flank fallback',
		});
	}

	// Verify paths don't overlap too much
	log(`Verifying path separation...`);
	const alphaPath = paths.find(p => p.name === 'ALPHA');
	const bravoPath = paths.find(p => p.name === 'BRAVO');
	const charliePath = paths.find(p => p.name === 'CHARLIE');

	if (alphaPath && bravoPath && charliePath) {
		const abOverlap = calculatePathOverlap(
			alphaPath.coordinates,
			bravoPath.coordinates
		);
		const acOverlap = calculatePathOverlap(
			alphaPath.coordinates,
			charliePath.coordinates
		);
		const bcOverlap = calculatePathOverlap(
			bravoPath.coordinates,
			charliePath.coordinates
		);

		log(
			`Path overlap: ALPHA-BRAVO: ${(abOverlap * 100).toFixed(
				0
			)}%, ALPHA-CHARLIE: ${(acOverlap * 100).toFixed(0)}%, BRAVO-CHARLIE: ${(
				bcOverlap * 100
			).toFixed(0)}%`
		);

		if (abOverlap > 0.5 || acOverlap > 0.5 || bcOverlap > 0.5) {
			log(`Warning: High overlap detected! Paths may share roads.`);
		} else {
			log(`Paths are well separated.`);
		}
	}

	return paths;
}

// New function to route through specific waypoints
async function fetchRouteViaWaypoints(
	from: { lat: number; lng: number },
	waypoints: { lat: number; lng: number }[],
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void
): Promise<[number, number][]> {
	// Build coordinate string for OSRM
	const coordStr = [
		`${from.lng},${from.lat}`,
		...waypoints.map(wp => `${wp.lng},${wp.lat}`),
		`${to.lng},${to.lat}`,
	].join(';');

	const url = `${API_ENDPOINTS.proxy.osrm}/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error('OSRM failed');

		const data = await response.json();

		if (data.routes && data.routes[0]) {
			const coords = data.routes[0].geometry.coordinates as [number, number][];

			// Check for conflicts with avoid areas
			const hasConflict = coords.some(([lng, lat]) =>
				avoidAreas.some(area => pointInBounds(lat, lng, area.bounds))
			);

			if (hasConflict) {
				log(`   Route passes through avoid area, adjusting...`);
				// Add buffer waypoints around avoid areas
				return await fetchRouteAroundAvoidAreas(
					from,
					waypoints,
					to,
					avoidAreas,
					log
				);
			}

			return coords;
		}
	} catch (error) {
		log(`   OSRM error: ${error}`);
	}

	throw new Error('Failed to generate route');
}

async function fetchRouteAroundAvoidAreas(
	from: { lat: number; lng: number },
	originalWaypoints: { lat: number; lng: number }[],
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void
): Promise<[number, number][]> {
	// Add extra waypoints to go around avoid areas
	const newWaypoints = [...originalWaypoints];

	for (const area of avoidAreas) {
		const [[swLat, swLng], [neLat, neLng]] = area.bounds;
		const centerLat = (swLat + neLat) / 2;
		const lngSpan = Math.abs(neLng - swLng);

		// Add waypoints around the avoid area
		const buffer = 0.02; // ~2km buffer
		newWaypoints.push(
			{ lat: centerLat, lng: Math.min(swLng, neLng) - lngSpan / 2 - buffer },
			{ lat: centerLat, lng: Math.max(swLng, neLng) + lngSpan / 2 + buffer }
		);
	}

	// Sort waypoints by distance from start
	newWaypoints.sort((a, b) => {
		const distA = Math.sqrt(
			Math.pow(a.lat - from.lat, 2) + Math.pow(a.lng - from.lng, 2)
		);
		const distB = Math.sqrt(
			Math.pow(b.lat - from.lat, 2) + Math.pow(b.lng - from.lng, 2)
		);
		return distA - distB;
	});

	return fetchRouteViaWaypoints(from, newWaypoints, to, [], log);
}

// Calculate how much two paths overlap
function calculatePathOverlap(
	path1: [number, number][],
	path2: [number, number][]
): number {
	if (path1.length === 0 || path2.length === 0) return 0;

	const threshold = 0.001; // ~100m threshold for "same road"
	let overlappingPoints = 0;

	for (const [lng1, lat1] of path1) {
		for (const [lng2, lat2] of path2) {
			const dist = Math.sqrt(Math.pow(lat1 - lat2, 2) + Math.pow(lng1 - lng2, 2));
			if (dist < threshold) {
				overlappingPoints++;
				break;
			}
		}
	}

	return overlappingPoints / path1.length;
}

async function fetchRouteWithAvoidance(
	from: { lat: number; lng: number },
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[],
	log: (msg: string) => void
): Promise<[number, number][]> {
	try {
		const url = `${API_ENDPOINTS.proxy.osrm}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
		const response = await fetch(url);

		if (!response.ok) throw new Error('OSRM failed');

		const data = await response.json();

		if (data.routes && data.routes[0]) {
			const coords = data.routes[0].geometry.coordinates;

			// Check for conflicts with avoid areas
			let hasConflict = false;
			for (const area of avoidAreas) {
				for (const coord of coords) {
					if (pointInBounds(coord[1], coord[0], area.bounds)) {
						hasConflict = true;
						break;
					}
				}
				if (hasConflict) break;
			}

			if (hasConflict && avoidAreas.length > 0) {
				log(`Route conflicts with avoid area, trying detour...`);
				// Try to route around by adding waypoints
				return await fetchRouteWithWaypoints(from, to, avoidAreas);
			}

			return coords;
		}

		throw new Error('No route found');
	} catch {
		// Fallback to straight line
		return [
			[from.lng, from.lat],
			[to.lng, to.lat],
		];
	}
}

async function fetchRouteWithWaypoints(
	from: { lat: number; lng: number },
	to: { lat: number; lng: number },
	avoidAreas: AvoidArea[]
): Promise<[number, number][]> {
	// Generate waypoints around avoid areas
	const waypoints: { lat: number; lng: number }[] = [];

	for (const area of avoidAreas) {
		const [[swLat, swLng], [neLat, neLng]] = area.bounds;
		const centerLat = (swLat + neLat) / 2;
		const centerLng = (swLng + neLng) / 2;
		const buffer = 0.05; // ~5km buffer

		// Add waypoint to the side that's closer to the route direction
		const routeMidLat = (from.lat + to.lat) / 2;

		if (routeMidLat > centerLat) {
			waypoints.push({ lat: neLat + buffer, lng: centerLng });
		} else {
			waypoints.push({ lat: swLat - buffer, lng: centerLng });
		}
	}

	// Build route through waypoints
	if (waypoints.length === 0) {
		return [
			[from.lng, from.lat],
			[to.lng, to.lat],
		];
	}

	const allPoints = [from, ...waypoints, to];
	const allCoords: [number, number][] = [];

	for (let i = 0; i < allPoints.length - 1; i++) {
		const segFrom = allPoints[i];
		const segTo = allPoints[i + 1];

		try {
			const url = `${API_ENDPOINTS.proxy.osrm}/route/v1/driving/${segFrom.lng},${segFrom.lat};${segTo.lng},${segTo.lat}?overview=full&geometries=geojson`;
			const response = await fetch(url);
			const data = await response.json();

			if (data.routes && data.routes[0]) {
				const coords = data.routes[0].geometry.coordinates;
				if (i === 0) {
					allCoords.push(...coords);
				} else {
					allCoords.push(...coords.slice(1));
				}
			}
		} catch {
			allCoords.push([segFrom.lng, segFrom.lat]);
		}
	}

	if (allCoords.length === 0) {
		return [
			[from.lng, from.lat],
			[to.lng, to.lat],
		];
	}

	return allCoords;
}

function pointInBounds(
	lat: number,
	lng: number,
	bounds: [[number, number], [number, number]]
): boolean {
	const [[swLat, swLng], [neLat, neLng]] = bounds;
	const minLat = Math.min(swLat, neLat);
	const maxLat = Math.max(swLat, neLat);
	const minLng = Math.min(swLng, neLng);
	const maxLng = Math.max(swLng, neLng);

	return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}

function calculatePhaseLines(paths: ConvoyPath[]): PhaseLine[] {
	const phaseLines: PhaseLine[] = [];
	const primaryPath = paths.find(p => p.name === 'ALPHA');
	const bravoPath = paths.find(p => p.name === 'BRAVO');
	const charliePath = paths.find(p => p.name === 'CHARLIE');

	if (!primaryPath || primaryPath.coordinates.length < 2) return phaseLines;

	const totalDistance = calculateRouteDistance(primaryPath.coordinates);
	const phaseLineInterval = Math.max(8, Math.min(15, totalDistance / 8)); // 8-15 km intervals, fewer lines

	// Calculate overall route direction (start to end) for consistent perpendicular
	const startCoord = primaryPath.coordinates[0];
	const endCoord = primaryPath.coordinates[primaryPath.coordinates.length - 1];
	const overallBearing = Math.atan2(
		endCoord[0] - startCoord[0],
		endCoord[1] - startCoord[1]
	);
	const perpBearing = overallBearing + Math.PI / 2; // Consistent perpendicular for all phase lines

	let accumulatedDistance = 0;
	let phaseLineIndex = 0;

	for (
		let i = 1;
		i < primaryPath.coordinates.length && phaseLineIndex < PHASE_LINE_NAMES.length;
		i++
	) {
		const [prevLng, prevLat] = primaryPath.coordinates[i - 1];
		const [currLng, currLat] = primaryPath.coordinates[i];

		const segmentDistance = haversineDistance(prevLat, prevLng, currLat, currLng);
		accumulatedDistance += segmentDistance;

		if (accumulatedDistance >= (phaseLineIndex + 1) * phaseLineInterval) {
			const checkpoints: { path: string; lat: number; lng: number }[] = [];

			// Collect intersection points from all paths
			checkpoints.push({ path: 'ALPHA', lat: currLat, lng: currLng });

			if (bravoPath && bravoPath.coordinates.length > 0) {
				const bravoPoint = findPointAtDistance(
					bravoPath.coordinates,
					accumulatedDistance
				);
				if (bravoPoint) {
					checkpoints.push({
						path: 'BRAVO',
						lat: bravoPoint.lat,
						lng: bravoPoint.lng,
					});
				}
			}

			if (charliePath && charliePath.coordinates.length > 0) {
				const charliePoint = findPointAtDistance(
					charliePath.coordinates,
					accumulatedDistance
				);
				if (charliePoint) {
					checkpoints.push({
						path: 'CHARLIE',
						lat: charliePoint.lat,
						lng: charliePoint.lng,
					});
				}
			}

			if (checkpoints.length >= 1) {
				// Find the center of all checkpoints
				const centerLat =
					checkpoints.reduce((sum, c) => sum + c.lat, 0) / checkpoints.length;
				const centerLng =
					checkpoints.reduce((sum, c) => sum + c.lng, 0) / checkpoints.length;

				// Calculate spread needed to cover all paths
				const lats = checkpoints.map(c => c.lat);
				const lngs = checkpoints.map(c => c.lng);
				const spread = Math.max(
					haversineDistance(
						Math.min(...lats),
						Math.min(...lngs),
						Math.max(...lats),
						Math.max(...lngs)
					),
					8 // Minimum 8km
				);
				const halfLength = (spread / 2 + 5) / 111; // Convert km to degrees, add 5km extension each side

				// Create two endpoints using the CONSISTENT perpendicular bearing
				const endPoint1 = {
					lat: centerLat + Math.cos(perpBearing) * halfLength,
					lng:
						centerLng +
						(Math.sin(perpBearing) * halfLength) /
							Math.cos((centerLat * Math.PI) / 180),
				};
				const endPoint2 = {
					lat: centerLat - Math.cos(perpBearing) * halfLength,
					lng:
						centerLng -
						(Math.sin(perpBearing) * halfLength) /
							Math.cos((centerLat * Math.PI) / 180),
				};

				phaseLines.push({
					name: PHASE_LINE_NAMES[phaseLineIndex],
					coordinates: [endPoint1, endPoint2],
					distanceFromStart: accumulatedDistance,
					checkpoints,
				});
			}

			phaseLineIndex++;
		}
	}

	return phaseLines;
}

// Find a point on a path at approximately a given distance from start
function findPointAtDistance(
	coordinates: [number, number][],
	targetDistance: number
): { lat: number; lng: number } | null {
	if (coordinates.length < 2) return null;

	let accDist = 0;

	for (let i = 1; i < coordinates.length; i++) {
		const [prevLng, prevLat] = coordinates[i - 1];
		const [currLng, currLat] = coordinates[i];

		const segDist = haversineDistance(prevLat, prevLng, currLat, currLng);

		if (accDist + segDist >= targetDistance) {
			// Interpolate within this segment
			const remaining = targetDistance - accDist;
			const ratio = remaining / segDist;
			return {
				lat: prevLat + (currLat - prevLat) * ratio,
				lng: prevLng + (currLng - prevLng) * ratio,
			};
		}

		accDist += segDist;
	}

	// If target distance exceeds path, return last point
	const lastCoord = coordinates[coordinates.length - 1];
	return { lat: lastCoord[1], lng: lastCoord[0] };
}

async function findRallyPoints(
	paths: ConvoyPath[],
	log: (msg: string) => void
): Promise<RallyPoint[]> {
	const rallyPoints: RallyPoint[] = [];

	const primaryPath = paths.find(p => p.name === 'ALPHA') || paths[0];
	if (!primaryPath || primaryPath.coordinates.length < 2) return rallyPoints;

	const totalDistance = calculateRouteDistance(primaryPath.coordinates);
	const rallyInterval = Math.max(8, Math.min(15, totalDistance / 6)); // 8-15 km intervals

	let accumulatedDistance = 0;
	let rallyIndex = 0;
	let nextRallyDistance = rallyInterval;

	log(
		`📏 Route distance: ${totalDistance.toFixed(
			1
		)} km, rally interval: ${rallyInterval.toFixed(1)} km`
	);

	for (
		let i = 1;
		i < primaryPath.coordinates.length && rallyIndex < RALLY_POINT_NAMES.length;
		i++
	) {
		const [prevLng, prevLat] = primaryPath.coordinates[i - 1];
		const [currLng, currLat] = primaryPath.coordinates[i];

		const segmentDistance = haversineDistance(prevLat, prevLng, currLat, currLng);
		accumulatedDistance += segmentDistance;

		if (accumulatedDistance >= nextRallyDistance) {
			// Collect points from ALL paths at this distance to find CENTER POINT
			const pathPoints: { lat: number; lng: number }[] = [];
			pathPoints.push({ lat: currLat, lng: currLng }); // ALPHA

			// Get corresponding points on other paths
			for (const path of paths) {
				if (path.name === 'ALPHA') continue;
				const point = findPointAtDistance(path.coordinates, accumulatedDistance);
				if (point) pathPoints.push(point);
			}

			// Calculate the CENTER point between all paths - this is where rally point should be
			const centerLat =
				pathPoints.reduce((sum, p) => sum + p.lat, 0) / pathPoints.length;
			const centerLng =
				pathPoints.reduce((sum, p) => sum + p.lng, 0) / pathPoints.length;

			log(
				`🔍 Searching for large parking in center area (${centerLat.toFixed(
					4
				)}, ${centerLng.toFixed(4)})...`
			);

			// Search for parking near the CENTER between paths
			const nearbyParking = await findLargeParkingBetweenPaths(
				centerLat,
				centerLng,
				pathPoints,
				log
			);

			if (nearbyParking) {
				rallyPoints.push({
					name: RALLY_POINT_NAMES[rallyIndex],
					lat: nearbyParking.lat,
					lng: nearbyParking.lng,
					description: nearbyParking.description,
					distanceFromStart: accumulatedDistance,
				});

				log(
					`Rally point ${RALLY_POINT_NAMES[rallyIndex]} found: ${
						nearbyParking.description
					} at ${accumulatedDistance.toFixed(1)} km`
				);
				rallyIndex++;
				nextRallyDistance = accumulatedDistance + rallyInterval;
			} else {
				// No large parking found, skip to next interval
				log(`No large parking found between paths, skipping to next interval...`);
				nextRallyDistance = accumulatedDistance + rallyInterval / 2; // Try again in half interval
			}
		}
	}

	if (rallyPoints.length === 0) {
		log(`No suitable large parkings found between routes`);
	}

	return rallyPoints;
}

// Find a large parking that is accessible from all paths (between them)
async function findLargeParkingBetweenPaths(
	centerLat: number,
	centerLng: number,
	pathPoints: { lat: number; lng: number }[],
	log: (msg: string) => void
): Promise<{ lat: number; lng: number; description: string } | null> {
	try {
		// Calculate the spread between paths to determine search radius
		const lats = pathPoints.map(p => p.lat);
		const lngs = pathPoints.map(p => p.lng);
		const spread = haversineDistance(
			Math.min(...lats),
			Math.min(...lngs),
			Math.max(...lats),
			Math.max(...lngs)
		);

		// Search in an area that covers the space between paths
		const searchRadius = Math.max(3000, Math.min(8000, spread * 500)); // 3-8km based on path spread

		const overpassQuery = `
      [out:json][timeout:10];
      (
        // Large parkings with capacity
        way["amenity"="parking"]["capacity"~"^[3-9][0-9]|^[1-9][0-9]{2,}"](around:${searchRadius},${centerLat},${centerLng});
        // Park and ride
        way["amenity"="parking"]["park_ride"](around:${searchRadius},${centerLat},${centerLng});
        // Surface parkings (usually larger)
        way["amenity"="parking"]["parking"="surface"](around:${searchRadius},${centerLat},${centerLng});
        // Any parking with name (usually larger/official)
        way["amenity"="parking"]["name"](around:${searchRadius},${centerLat},${centerLng});
        // Rest areas
        node["highway"="rest_area"](around:${searchRadius},${centerLat},${centerLng});
        way["highway"="rest_area"](around:${searchRadius},${centerLat},${centerLng});
        // Service areas
        node["highway"="services"](around:${searchRadius},${centerLat},${centerLng});
        way["highway"="services"](around:${searchRadius},${centerLat},${centerLng});
      );
		out center body;
	`;

	const response = await fetch(API_ENDPOINTS.proxy.overpass, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ query: `data=${encodeURIComponent(overpassQuery)}` }),
	});		if (!response.ok) {
			log(`Overpass API error: ${response.status}`);
			return null;
		}

		const data = await response.json();

		if (!data.elements || data.elements.length === 0) {
			return null;
		}

		// Score parkings - prefer those that are:
		// 1. Close to the center between paths
		// 2. Large capacity
		// 3. Accessible from multiple paths
		const candidates: {
			lat: number;
			lng: number;
			description: string;
			score: number;
		}[] = [];

		for (const element of data.elements) {
			let lat: number, lng: number;

			if (element.type === 'way' && element.center) {
				lat = element.center.lat;
				lng = element.center.lon;
			} else if (element.type === 'node') {
				lat = element.lat;
				lng = element.lon;
			} else {
				continue;
			}

			// Calculate distance to center between paths
			const distFromCenter =
				haversineDistance(centerLat, centerLng, lat, lng) * 1000;

			// Calculate distance variance to all paths (should be roughly equal for good accessibility)
			const distancesToPaths = pathPoints.map(p =>
				haversineDistance(p.lat, p.lng, lat, lng)
			);
			const maxDistToPath = Math.max(...distancesToPaths);
			const minDistToPath = Math.min(...distancesToPaths);
			const distanceVariance = maxDistToPath - minDistToPath; // Lower is better (equal access from all paths)

			let score = 100;
			const tags = element.tags || {};

			// Capacity scoring
			if (tags.capacity) {
				const capacity = parseInt(tags.capacity);
				if (capacity >= 100) score += 40;
				else if (capacity >= 50) score += 25;
				else if (capacity >= 30) score += 15;
			}

			// Type scoring
			if (tags.park_ride) score += 35;
			if (tags.highway === 'rest_area' || tags.highway === 'services') score += 30;
			if (tags.parking === 'surface') score += 15;
			if (tags.name) score += 10;
			if (tags.fee === 'no') score += 5;

			// Location scoring - prefer central position
			if (distFromCenter < 1000) score += 30; // Very close to center
			else if (distFromCenter < 2000) score += 20;
			else if (distFromCenter < 3000) score += 10;

			// Accessibility scoring - prefer equal distance from all paths
			if (distanceVariance < 2) score += 25; // Within 2km variance - excellent
			else if (distanceVariance < 4) score += 15;
			else if (distanceVariance < 6) score += 5;

			// Penalize if too close to one path (not between them)
			if (minDistToPath < 0.3) score -= 20; // Too close to one path

			// Build description
			let description = tags.name || 'Large parking area';
			if (tags.capacity) description += ` (${tags.capacity} spaces)`;
			if (tags.park_ride) description = 'Park & Ride: ' + description;
			if (tags.highway === 'rest_area') description = 'Rest Area: ' + description;
			if (tags.highway === 'services') description = 'Service Area: ' + description;

			candidates.push({ lat, lng, description, score });
		}

		// Sort by score (highest first)
		candidates.sort((a, b) => b.score - a.score);

		if (candidates.length > 0) {
			const best = candidates[0];
			log(
				`   Found ${candidates.length} parking(s), best: ${best.description} (score: ${best.score})`
			);
			return { lat: best.lat, lng: best.lng, description: best.description };
		}

		return null;
	} catch (error) {
		log(`Error searching for parking: ${error}`);
		return null;
	}
}

function calculateRouteDistance(coordinates: [number, number][]): number {
	let total = 0;
	for (let i = 1; i < coordinates.length; i++) {
		const [prevLng, prevLat] = coordinates[i - 1];
		const [currLng, currLat] = coordinates[i];
		total += haversineDistance(prevLat, prevLng, currLat, currLng);
	}
	return total;
}

function haversineDistance(
	lat1: number,
	lng1: number,
	lat2: number,
	lng2: number
): number {
	const R = 6371; // Earth's radius in km
	const dLat = ((lat2 - lat1) * Math.PI) / 180;
	const dLng = ((lng2 - lng1) * Math.PI) / 180;
	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos((lat1 * Math.PI) / 180) *
			Math.cos((lat2 * Math.PI) / 180) *
			Math.sin(dLng / 2) *
			Math.sin(dLng / 2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	return R * c;
}
