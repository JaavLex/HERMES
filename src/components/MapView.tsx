import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
	Plus,
	Route,
	Download,
	Trash2,
	List,
	MapPin,
	Eye,
	ChevronDown,
	ChevronRight,
	Truck,
	Map,
	AlertTriangle,
	Printer,
} from 'lucide-react';
import LeafletMap from './LeafletMap';
import RouteViewerModal from './RouteViewerModal';
import RoutePlannerModal from './RoutePlannerModal';
import ConvoyPlannerModal from './ConvoyPlannerModal';
import ConvoyViewerModal from './ConvoyViewerModal';
import RouteGenerationModal from './RouteGenerationModal';
import { NATOSymbol } from './NATOSymbols';
import {
	wgs84ToSwiss,
	swissToWgs84,
	formatSwissCoordinates,
} from '../utils/swissCoordinates';
import {
	printConvoy as printConvoyUtil,
	printRoute as printRouteUtil,
} from '../utils/printUtils';
import { format } from 'date-fns';
interface MapPoint {
	id: string;
	name: string;
	type: 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';
	lat: number;
	lng: number;
	metadata?: string;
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

export default function MapView() {
	const { t } = useTranslation();
	const [points, setPoints] = useState<MapPoint[]>([]);
	const [routes, setRoutes] = useState<Route[]>([]);
	const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
	const [selectedLogPoint, setSelectedLogPoint] = useState<string>('');
	const [selectedILT, setSelectedILT] = useState<string>('');
	const [isAddingPoint, setIsAddingPoint] = useState(false);
	const [newPointType, setNewPointType] = useState<MapPoint['type']>('LOG_POINT');
	const [newPointName, setNewPointName] = useState('');
	const [showPointsList, setShowPointsList] = useState(false);
	const [useSwissCoords, setUseSwissCoords] = useState(false);
	const [swissEast, setSwissEast] = useState('');
	const [swissNorth, setSwissNorth] = useState('');
	const [isGeneratingRoutes, setIsGeneratingRoutes] = useState(false);
	const [isRouteGenModalOpen, setIsRouteGenModalOpen] = useState(false);
	const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
	const [isRouteModalOpen, setIsRouteModalOpen] = useState(false);
	const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState(false);
	const [isConvoyPlannerOpen, setIsConvoyPlannerOpen] = useState(false);
	const [convoys, setConvoys] = useState<ConvoyItinerary[]>([]);
	const [selectedConvoy, setSelectedConvoy] = useState<ConvoyItinerary | null>(null);
	const [isConvoyViewerOpen, setIsConvoyViewerOpen] = useState(false);

	// Mobile detection
	const [isMobile, setIsMobile] = useState(false);
	const [showMap, setShowMap] = useState(false);

	useEffect(() => {
		const checkMobile = () => {
			setIsMobile(window.innerWidth <= 768);
		};
		checkMobile();
		window.addEventListener('resize', checkMobile);
		return () => window.removeEventListener('resize', checkMobile);
	}, []);

	const fetchPoints = async () => {
		console.log('Fetching points...');
		try {
			const response = await fetch('/api/points');
			console.log('Response status:', response.status);
			if (response.ok) {
				const data = await response.json();
				console.log('Fetched points:', data);
				setPoints(data);
			} else {
				console.log('API failed, using mock data');
				// Mock data for development
				setPoints([
					{ id: '1', name: 'EARL Thun', type: 'EARL', lat: 46.7588, lng: 7.6278 },
					{
						id: '2',
						name: 'LOG Point Alpha',
						type: 'LOG_POINT',
						lat: 46.9481,
						lng: 7.4474,
					},
					{ id: '3', name: 'ILT Bravo', type: 'ILT', lat: 46.8182, lng: 8.2275 },
				]);
			}
		} catch (error) {
			console.error('Error fetching points:', error);
			// Mock data
			console.log('Using fallback mock data');
			setPoints([
				{ id: '1', name: 'EARL Thun', type: 'EARL', lat: 46.7588, lng: 7.6278 },
				{
					id: '2',
					name: 'LOG Point Alpha',
					type: 'LOG_POINT',
					lat: 46.9481,
					lng: 7.4474,
				},
				{ id: '3', name: 'ILT Bravo', type: 'ILT', lat: 46.8182, lng: 8.2275 },
			]);
		}
	};

	const fetchRoutes = async () => {
		try {
			const response = await fetch('/api/routes');
			if (response.ok) {
				const data = await response.json();
				setRoutes(data);
			}
		} catch (error) {
			console.error('Error fetching routes:', error);
		}
	};

	const fetchConvoys = async () => {
		console.log('Fetching convoys...');
		try {
			const response = await fetch('/api/convoys');
			if (response.ok) {
				const data = await response.json();
				console.log('Loaded convoys from API:', data.length);
				setConvoys(data);
			} else {
				console.error('Failed to fetch convoys from API');
				setConvoys([]);
			}
		} catch (error) {
			console.error('Error fetching convoys:', error);
			setConvoys([]);
		}
	};

	const handleConvoyCreated = async (convoy: ConvoyItinerary) => {
		try {
			const response = await fetch('/api/convoys', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(convoy),
			});
			if (response.ok) {
				const savedConvoy = await response.json();
				setConvoys(prev => [...prev, savedConvoy]);
				console.log('Convoy saved successfully');
			} else {
				console.error('Failed to save convoy to API');
			}
		} catch (error) {
			console.error('Error saving convoy:', error);
		}
	};

	const deleteConvoy = async (id: string) => {
		if (!confirm(t('map.confirmDeleteConvoy'))) return;
		try {
			const response = await fetch(`/api/convoys/${id}`, {
				method: 'DELETE',
			});
			if (response.ok) {
				setConvoys(prev => prev.filter(c => c.id !== id));
				console.log('Convoy deleted successfully');
			} else {
				console.error('Failed to delete convoy from API');
			}
		} catch (error) {
			console.error('Error deleting convoy:', error);
		}
	};

	// Use the utility function for print with embedded maps
	const printConvoy = (convoy: ConvoyItinerary) => {
		printConvoyUtil(convoy, t);
	};

	const printRoute = (route: Route) => {
		printRouteUtil(route, t);
	};

	useEffect(() => {
		console.log('MapView component mounted');
		fetchPoints();
		fetchRoutes();
		fetchConvoys();
	}, []);

	useEffect(() => {
		console.log('Points updated:', points.length, points);
	}, [points]);

	const handleAddPoint = async (lat: number, lng: number) => {
		if (!newPointName.trim()) {
			alert(t('map.enterPointName'));
			return;
		}

		// EARL restriction: only one EARL can exist
		if (newPointType === 'EARL') {
			const existingEARL = points.find(p => p.type === 'EARL');
			if (existingEARL) {
				const replace = confirm(
					`${t('map.earlExists')} (${existingEARL.name}).\n\n${t('map.replaceEarl')}`
				);
				if (!replace) return;

				// Delete the existing EARL
				try {
					await fetch(`/api/points/${existingEARL.id}`, { method: 'DELETE' });
					setPoints(prev => prev.filter(p => p.id !== existingEARL.id));
				} catch (error) {
					console.error('Error deleting existing EARL:', error);
				}
			}
		}

		try {
			const response = await fetch('/api/points', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: newPointName,
					type: newPointType,
					lat,
					lng,
				}),
			});

			if (response.ok) {
				const newPoint = await response.json();
				setPoints(prev => [...prev, newPoint]);
			} else {
				// Mock add for development
				const newPoint = {
					id: Date.now().toString(),
					name: newPointName,
					type: newPointType,
					lat,
					lng,
				};
				setPoints(prev => [...prev, newPoint]);
			}

			setNewPointName('');
			setIsAddingPoint(false);
		} catch (error) {
			console.error('Error adding point:', error);
		}
	};

	const handleAddSwissPoint = async () => {
		if (!newPointName.trim() || !swissEast.trim() || !swissNorth.trim()) {
			alert(t('map.enterPointAndCoords'));
			return;
		}

		// Parse Swiss coordinates - support formats like "2'571'390.44" or "2571390.44"
		const parseSwissCoord = (str: string): number => {
			// Remove all apostrophes/quotes and whitespace, keep numbers and decimal points
			const cleaned = str.replace(/['\s]/g, '');
			return parseFloat(cleaned);
		};

		const east = parseSwissCoord(swissEast);
		const north = parseSwissCoord(swissNorth);

		if (isNaN(east) || isNaN(north)) {
			alert(t('map.enterValidCoords'));
			return;
		}

		// Convert Swiss coordinates to WGS84
		const { lat, lng } = swissToWgs84(east, north);

		// Use the existing handleAddPoint function with converted coordinates
		await handleAddPoint(lat, lng);

		// Clear Swiss coordinate inputs
		setSwissEast('');
		setSwissNorth('');
	};

	// Handle paste of Swiss coordinates in format "2'571'390.44, 1'142'595.76"
	const handleSwissCoordPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
		const pastedText = e.clipboardData.getData('text').trim();

		// Check if it looks like a pair of coordinates (contains a comma or semicolon separator)
		if (pastedText.includes(',') || pastedText.includes(';')) {
			e.preventDefault();

			// Split by comma or semicolon
			const parts = pastedText.split(/[,;]/).map(s => s.trim());

			if (parts.length >= 2) {
				// Parse and set both coordinates
				const cleanCoord = (str: string) => str.replace(/['\s]/g, '');
				setSwissEast(cleanCoord(parts[0]));
				setSwissNorth(cleanCoord(parts[1]));
			}
		}
	};

	const deletePoint = async (pointId: string) => {
		if (!confirm(t('map.confirmDeletePoint'))) return;

		try {
			const response = await fetch(`/api/points/${pointId}`, {
				method: 'DELETE',
			});

			if (response.ok) {
				setPoints(prev => prev.filter(p => p.id !== pointId));
			} else {
				// Mock delete for development
				setPoints(prev => prev.filter(p => p.id !== pointId));
			}
		} catch (error) {
			console.error('Error deleting point:', error);
			// Fallback to local delete
			setPoints(prev => prev.filter(p => p.id !== pointId));
		}
	};

	const generateRoutes = async () => {
		if (!selectedLogPoint || !selectedILT) {
			alert(t('map.selectBothPoints'));
			return;
		}

		// Open the route planner modal
		setIsRoutePlannerOpen(true);
	};

	const handleGenerateRoutesWithConstraints = async (
		avoidAreas: AvoidArea[],
		mustGoPoints: MustGoPoint[]
	) => {
		setIsGeneratingRoutes(true);
		setIsRouteGenModalOpen(true); // Open the log modal

		try {
			console.log('Generating realistic road-based routes with constraints...');
			console.log('Avoid areas:', avoidAreas);
			console.log('Must-go points:', mustGoPoints);

			const response = await fetch('/api/routes/generate', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					logPointId: selectedLogPoint,
					iltId: selectedILT,
					routeTypes: ['PRIMARY', 'WAITING_LOOP', 'DECOY'],
					avoidAreas: avoidAreas,
					mustGoPoints: mustGoPoints,
				}),
			});

			if (response.ok) {
				const newRoutes = await response.json();
				setRoutes(prev => [...prev, ...newRoutes]);
				// Modal will show completion via SSE logs
			} else {
				const errorData = await response
					.json()
					.catch(() => ({ error: t('map.unknownError') }));
				console.error('Error generating routes:', errorData.error);
				// Modal will show error via SSE logs
			}
		} catch (error) {
			console.error('Error generating routes:', error);
			// Modal will show error via SSE logs
		} finally {
			setIsGeneratingRoutes(false);
		}
	};

	const handleRouteGenModalClose = () => {
		setIsRouteGenModalOpen(false);
	};

	const handleRouteGenModalConfirm = () => {
		setIsRouteGenModalOpen(false);
		fetchRoutes();
	};

	const exportRoute = async (routeId: string, format: string = 'geojson') => {
		try {
			console.log(`Attempting to export route ${routeId} as ${format}`);
			const response = await fetch(`/api/routes/${routeId}/export?format=${format}`);
			console.log('Export response status:', response.status);
			console.log('Export response headers:', response.headers);

			if (response.ok) {
				const blob = await response.blob();
				console.log('Blob size:', blob.size, 'bytes');

				if (blob.size === 0) {
					alert(t('map.exportEmptyFile'));
					return;
				}

				const url = window.URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				a.download = `route.${format}`;
				a.click();
				window.URL.revokeObjectURL(url);

				// Show success message
				alert(t('map.exportSuccessMessage', { format: format.toUpperCase() }));
			} else {
				let errorMessage = t('map.unknownServerError');
				try {
					const errorText = await response.text();
					console.log('Error response body:', errorText);

					// Try to parse as JSON first
					try {
						const errorData = JSON.parse(errorText);
						errorMessage =
							errorData.error || errorData.message || t('map.serverReturnedError');
					} catch {
						// If not JSON, use the raw text
						errorMessage =
							errorText || `HTTP ${response.status}: ${response.statusText}`;
					}
				} catch {
					errorMessage = `HTTP ${response.status}: ${response.statusText}`;
				}
				console.error('Export failed:', response.status, errorMessage);
				alert(
					`${t('map.exportFailedMessage', { error: errorMessage })}\n\n${t(
						'map.exportTips'
					)}`
				);
			}
		} catch (error) {
			console.error('Network error exporting route:', error);
			const errorMessage =
				error instanceof Error ? error.message : t('map.networkError');
			alert(
				`${t('map.exportFailedMessage', { error: errorMessage })}\n\n${t(
					'map.networkErrorTips'
				)}`
			);
		}
	};

	const deleteRoute = async (routeId: string) => {
		if (!confirm(t('map.confirmDeleteRoute'))) return;

		try {
			const response = await fetch(`/api/routes/${routeId}`, {
				method: 'DELETE',
			});

			if (response.ok) {
				setRoutes(prev => prev.filter(r => r.id !== routeId));
			}
		} catch (error) {
			console.error('Error deleting route:', error);
		}
	};

	const viewRoute = (route: Route) => {
		setSelectedRoute(route);
		setIsRouteModalOpen(true);
	};

	// Group routes by from/to point pairs AND route type (PRIMARY vs DECOY vs WAITING_LOOP)
	const groupedRoutes = routes.reduce((acc, route) => {
		const fromName = route.fromPoint?.name || t('map.unknown');
		const toName = route.toPoint?.name || t('map.unknown');
		const routeType = route.type;
		const key = `${fromName}→${toName}|${routeType}`;

		if (!acc[key]) {
			acc[key] = {
				fromPoint: fromName,
				toPoint: toName,
				routeType: routeType,
				routes: [],
			};
		}
		acc[key].routes.push(route);
		return acc;
	}, {} as Record<string, { fromPoint: string; toPoint: string; routeType: string; routes: Route[] }>);

	// Count duplicates for numbering (same from→to AND same type)
	const pairTypeCounts: Record<string, number> = {};
	Object.entries(groupedRoutes).forEach(([key]) => {
		pairTypeCounts[key] = (pairTypeCounts[key] || 0) + 1;
	});

	const toggleGroup = (key: string) => {
		setExpandedGroups(prev => {
			const newSet = new Set(prev);
			if (newSet.has(key)) {
				newSet.delete(key);
			} else {
				newSet.add(key);
			}
			return newSet;
		});
	};

	const formatRouteDate = (dateStr?: string) => {
		if (!dateStr) return '';
		try {
			return format(new Date(dateStr), 'dd.MM.yyyy HH:mm');
		} catch {
			return '';
		}
	};

	const logPoints = points.filter(p => p.type === 'LOG_POINT');
	const ilts = points.filter(p => p.type === 'ILT');

	return (
		<div>
			<div className="page-header">
				<h1>{t('map.title')}</h1>
				<p>{t('map.subtitle')}</p>
				{!isMobile && (
					<>
						<p style={{ color: 'blue', fontSize: '12px' }}>
							Debug: {t('map.debugPointsLoaded')}: {points.length},{' '}
							{t('map.debugRoutesLoaded')}: {routes.length}
						</p>
						<p style={{ color: 'green', fontSize: '12px', fontStyle: 'italic' }}>
							{t('map.routesUseRealRoadData')}
						</p>
					</>
				)}
			</div>

			{/* Mobile Disclaimer */}
			{isMobile && (
				<div
					className="card"
					style={{
						backgroundColor: '#fef3c7',
						borderColor: '#f59e0b',
						marginBottom: '16px',
					}}
				>
					<div
						style={{
							display: 'flex',
							gap: '12px',
							alignItems: 'flex-start',
							padding: '12px 16px',
						}}
					>
						<AlertTriangle size={24} style={{ color: '#d97706', flexShrink: 0 }} />
						<div>
							<strong style={{ color: '#92400e' }}>
								{t('map.mobileDisclaimer.title')}
							</strong>
							<p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#78350f' }}>
								{t('map.mobileDisclaimer.message')}
							</p>
						</div>
					</div>
				</div>
			)}

			{/* Mobile Map Toggle */}
			{isMobile && (
				<div style={{ marginBottom: '16px' }}>
					<button
						className={`btn ${showMap ? 'btn-warning' : 'btn-primary'}`}
						onClick={() => setShowMap(!showMap)}
						style={{ width: '100%', justifyContent: 'center' }}
					>
						<Map size={16} />
						{showMap ? t('map.hideMap') : t('map.showMap')}
					</button>
				</div>
			)}

			{/* Mobile Points List Toggle */}
			{isMobile && (
				<div style={{ marginBottom: '16px' }}>
					<button
						className={`btn ${showPointsList ? 'btn-warning' : 'btn-secondary'}`}
						onClick={() => setShowPointsList(!showPointsList)}
						style={{ width: '100%', justifyContent: 'center' }}
					>
						<List size={16} />
						{showPointsList ? t('map.hidePointsList') : t('map.showPointsList')}
					</button>
				</div>
			)}

			{/* Mobile Points List - Card-based layout */}
			{isMobile && showPointsList && (
				<div className="card" style={{ marginBottom: '16px' }}>
					<div className="card-header">
						<h2 className="card-title" style={{ fontSize: '16px' }}>
							{t('map.operationalPointsList')}
						</h2>
						<p style={{ fontSize: '12px', margin: 0 }}>
							{points.length} {t('map.points')}
						</p>
					</div>
					<div style={{ padding: '8px' }}>
						{points.length === 0 ? (
							<div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
								{t('map.noPointsLoaded')}
							</div>
						) : (
							<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
								{points.map(point => {
									const swissCoords = wgs84ToSwiss(point.lat, point.lng);
									return (
										<div
											key={point.id}
											style={{
												border: '1px solid #e5e7eb',
												borderRadius: '8px',
												padding: '12px',
												backgroundColor: '#f9fafb',
											}}
										>
											<div
												style={{
													display: 'flex',
													justifyContent: 'space-between',
													alignItems: 'flex-start',
													marginBottom: '8px',
												}}
											>
												<div
													style={{
														display: 'flex',
														alignItems: 'center',
														gap: '8px',
														flex: 1,
													}}
												>
													<NATOSymbol type={point.type} size={28} />
													<div>
														<strong style={{ fontSize: '14px' }}>
															{point.name}
														</strong>
														<div>
															<span
																className={`status ${
																	point.type === 'EARL'
																		? 'status-operational'
																		: point.type === 'LOG_POINT'
																		? 'status-present'
																		: point.type === 'ILT'
																		? 'status-absent'
																		: 'status-repair'
																}`}
																style={{ fontSize: '10px', padding: '2px 6px' }}
															>
																{point.type}
															</span>
														</div>
													</div>
												</div>
												<button
													className="btn btn-small btn-danger"
													onClick={() => deletePoint(point.id)}
													title={t('map.deletePoint')}
													style={{
														padding: '4px 8px',
														minWidth: 'unset',
														width: 'auto',
														flexShrink: 0,
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
													}}
												>
													<Trash2 size={14} />
												</button>
											</div>
											<div
												style={{
													display: 'grid',
													gridTemplateColumns: '1fr 1fr',
													gap: '8px',
													fontSize: '11px',
													fontFamily: 'monospace',
													backgroundColor: '#fff',
													padding: '8px',
													borderRadius: '4px',
													border: '1px solid #e5e7eb',
												}}
											>
												<div>
													<div
														style={{
															color: '#6b7280',
															fontSize: '10px',
															marginBottom: '2px',
														}}
													>
														WGS84
													</div>
													<div>{point.lat.toFixed(5)}</div>
													<div>{point.lng.toFixed(5)}</div>
												</div>
												<div>
													<div
														style={{
															color: '#6b7280',
															fontSize: '10px',
															marginBottom: '2px',
														}}
													>
														Swiss LV95
													</div>
													<div>E: {Math.round(swissCoords.east)}</div>
													<div>N: {Math.round(swissCoords.north)}</div>
												</div>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</div>
				</div>
			)}

			{/* Map - always show on desktop, toggle on mobile */}
			{(!isMobile || showMap) && (
				<div
					className="map-container"
					style={{
						height: isMobile ? '50vh' : 'clamp(300px, 50vh, 600px)',
						marginBottom: '20px',
						borderRadius: '8px',
						overflow: 'hidden',
						border: '2px solid #4b5320',
					}}
				>
					<LeafletMap
						points={points}
						isAddingPoint={isAddingPoint && !useSwissCoords}
						onMapClick={(lat, lng) => {
							if (isAddingPoint && newPointName.trim()) {
								handleAddPoint(lat, lng);
							} else if (isAddingPoint && !newPointName.trim()) {
								alert(t('map.enterPointNameFirst'));
							}
						}}
					/>
				</div>
			)}

			{/* Desktop-only controls */}
			{!isMobile && (
				<div className="map-controls">
					<div
						style={{
							display: 'flex',
							gap: '12px',
							alignItems: 'center',
							flexWrap: 'wrap',
						}}
					>
						<button
							className="btn btn-secondary"
							onClick={() => setShowPointsList(!showPointsList)}
						>
							<List size={16} />
							{showPointsList ? t('map.hidePointsList') : t('map.showPointsList')}
						</button>

						<div
							className="add-point-mode-selector"
							style={{
								display: 'flex',
								gap: '12px',
								alignItems: 'center',
								border: '1px solid #d1d5db',
								padding: '8px 12px',
								borderRadius: '6px',
								backgroundColor: '#f9fafb',
							}}
						>
							<span
								style={{ fontSize: '13px', fontWeight: '600', color: '#374151' }}
							>
								{t('map.addPointMode')}:
							</span>
							<label
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									fontSize: '13px',
									cursor: 'pointer',
								}}
							>
								<input
									type="radio"
									checked={!useSwissCoords}
									onChange={() => setUseSwissCoords(false)}
								/>
								{t('map.mapClick')}
							</label>
							<label
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									fontSize: '13px',
									cursor: 'pointer',
								}}
							>
								<input
									type="radio"
									checked={useSwissCoords}
									onChange={() => setUseSwissCoords(true)}
								/>
								{t('map.swissCoordinates')}
							</label>
						</div>
					</div>

					{!useSwissCoords ? (
						// Original map-click mode
						<div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
							<input
								type="text"
								placeholder={t('map.pointName')}
								value={newPointName}
								onChange={e => setNewPointName(e.target.value)}
								className="form-input"
								style={{ width: '150px' }}
							/>
							<select
								value={newPointType}
								onChange={e => setNewPointType(e.target.value as MapPoint['type'])}
								className="form-select"
								style={{ width: '120px' }}
							>
								<option value="EARL">{t('map.pointTypes.EARL')}</option>
								<option value="LOG_POINT">{t('map.pointTypes.LOG_POINT')}</option>
								<option value="ILT">{t('map.pointTypes.ILT')}</option>
								<option value="FAKE_ILT">{t('map.pointTypes.FAKE_ILT')}</option>
							</select>
							<button
								className={`btn ${isAddingPoint ? 'btn-warning' : 'btn-primary'}`}
								onClick={() => setIsAddingPoint(!isAddingPoint)}
							>
								<Plus size={16} />
								{isAddingPoint ? t('map.cancelAdd') : t('map.addPoint')}
							</button>
						</div>
					) : (
						// Swiss coordinates mode
						<div
							style={{
								display: 'flex',
								gap: '12px',
								alignItems: 'center',
								flexWrap: 'wrap',
							}}
						>
							<input
								type="text"
								placeholder={t('map.pointName')}
								value={newPointName}
								onChange={e => setNewPointName(e.target.value)}
								className="form-input"
								style={{ width: '150px' }}
							/>
							<select
								value={newPointType}
								onChange={e => setNewPointType(e.target.value as MapPoint['type'])}
								className="form-select"
								style={{ width: '120px' }}
							>
								<option value="EARL">{t('map.pointTypes.EARL')}</option>
								<option value="LOG_POINT">{t('map.pointTypes.LOG_POINT')}</option>
								<option value="ILT">{t('map.pointTypes.ILT')}</option>
								<option value="FAKE_ILT">{t('map.pointTypes.FAKE_ILT')}</option>
							</select>
							<input
								type="text"
								placeholder={t('map.swissEastPlaceholder')}
								value={swissEast}
								onChange={e => setSwissEast(e.target.value)}
								onPaste={handleSwissCoordPaste}
								className="form-input"
								style={{ width: '180px' }}
							/>
							<input
								type="text"
								placeholder={t('map.swissNorthPlaceholder')}
								value={swissNorth}
								onChange={e => setSwissNorth(e.target.value)}
								onPaste={handleSwissCoordPaste}
								className="form-input"
								style={{ width: '180px' }}
							/>
							<button className="btn btn-success" onClick={handleAddSwissPoint}>
								<MapPin size={16} />
								{t('map.addSwissPoint')}
							</button>
						</div>
					)}
				</div>
			)}

			{/* Points List - Desktop only */}
			{!isMobile && showPointsList && (
				<div className="card" style={{ marginBottom: '16px' }}>
					<div className="card-header">
						<h2 className="card-title">{t('map.operationalPointsList')}</h2>
						<p>{t('map.allPointsDescription')}</p>
					</div>
					<table className="table">
						<thead>
							<tr>
								<th>{t('map.symbol')}</th>
								<th>{t('map.name')}</th>
								<th>{t('map.type')}</th>
								<th>{t('map.wgs84Coordinates')}</th>
								<th>{t('map.swissLV95Coordinates')}</th>
								<th>{t('map.actions')}</th>
							</tr>
						</thead>
						<tbody>
							{points.map(point => {
								const swissCoords = wgs84ToSwiss(point.lat, point.lng);
								return (
									<tr key={point.id}>
										<td style={{ textAlign: 'center', padding: '8px' }}>
											<NATOSymbol type={point.type} size={32} />
										</td>
										<td>
											<strong>{point.name}</strong>
										</td>
										<td>
											<span
												className={`status ${
													point.type === 'EARL'
														? 'status-operational'
														: point.type === 'LOG_POINT'
														? 'status-present'
														: point.type === 'ILT'
														? 'status-absent'
														: 'status-repair'
												}`}
											>
												{point.type}
											</span>
										</td>
										<td>
											<div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
												<div>
													{t('map.lat')}: {point.lat.toFixed(6)}°
												</div>
												<div>
													{t('map.lng')}: {point.lng.toFixed(6)}°
												</div>
											</div>
										</td>
										<td>
											<div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
												<div>
													{t('map.east')}:{' '}
													{
														formatSwissCoordinates(swissCoords.east, 0).split(
															' / '
														)[0]
													}
												</div>
												<div>
													{t('map.north')}:{' '}
													{
														formatSwissCoordinates(0, swissCoords.north).split(
															' / '
														)[1]
													}
												</div>
											</div>
										</td>
										<td>
											<button
												className="btn btn-small btn-danger"
												onClick={() => deletePoint(point.id)}
												title={t('map.deletePoint')}
											>
												<Trash2 size={12} />
											</button>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
					{points.length === 0 && (
						<div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
							{t('map.noPointsLoaded')}
						</div>
					)}
				</div>
			)}

			{/* Route Generation Controls - Desktop only */}
			{!isMobile && (
				<div className="card" style={{ marginTop: '16px', padding: '16px' }}>
					<div
						style={{
							display: 'flex',
							gap: '12px',
							alignItems: 'center',
							flexWrap: 'wrap',
						}}
					>
						<strong style={{ marginRight: '8px' }}>
							{t('map.generateRoutes')}:
						</strong>
						<select
							value={selectedLogPoint}
							onChange={e => setSelectedLogPoint(e.target.value)}
							className="form-select"
							style={{ width: '180px' }}
						>
							<option value="">{t('map.selectLogPoint')}</option>
							{logPoints.map(point => (
								<option key={point.id} value={point.id}>
									{point.name}
								</option>
							))}
						</select>
						<span style={{ fontWeight: 'bold' }}>→</span>
						<select
							value={selectedILT}
							onChange={e => setSelectedILT(e.target.value)}
							className="form-select"
							style={{ width: '180px' }}
						>
							<option value="">{t('map.selectILT')}</option>
							{ilts.map(point => (
								<option key={point.id} value={point.id}>
									{point.name}
								</option>
							))}
						</select>
						<button
							className="btn btn-success"
							onClick={generateRoutes}
							disabled={!selectedLogPoint || !selectedILT || isGeneratingRoutes}
							style={{ marginLeft: '8px' }}
						>
							<Route size={16} />
							{isGeneratingRoutes
								? t('map.generatingRoutes')
								: t('map.planSmartRoutes')}
						</button>

						<div
							style={{
								borderLeft: '2px solid #4a5d23',
								height: '30px',
								margin: '0 16px',
							}}
						/>

						<button
							className="btn btn-primary"
							onClick={() => setIsConvoyPlannerOpen(true)}
							style={{ backgroundColor: '#1e3a5f', borderColor: '#1e3a5f' }}
						>
							<Truck size={16} />
							{t('map.convoyItineraryPlanner')}
						</button>
					</div>
				</div>
			)}

			{routes.length > 0 && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">{t('map.generatedRoutes')}</h2>
						<p style={{ fontSize: '12px', color: '#666' }}>
							{routes.length} {t('map.routesCount')} in{' '}
							{Object.keys(groupedRoutes).length} {t('map.groupsCount')}
						</p>
					</div>

					<div style={{ padding: '16px' }}>
						{(() => {
							// Count how many groups have the same from→to pair AND type for numbering
							const pairTypeKey = (
								fromPoint: string,
								toPoint: string,
								routeType: string
							) => `${fromPoint}→${toPoint}|${routeType}`;

							const pairTypeCounts: Record<string, number> = {};
							const pairTypeIndexes: Record<string, number> = {};

							// First pass: count duplicates
							Object.values(groupedRoutes).forEach(group => {
								const ptKey = pairTypeKey(
									group.fromPoint,
									group.toPoint,
									group.routeType
								);
								pairTypeCounts[ptKey] = (pairTypeCounts[ptKey] || 0) + 1;
							});

							// Sort groups: PRIMARY first, then DECOY, then WAITING_LOOP
							const sortedGroups = Object.entries(groupedRoutes).sort(
								([, a], [, b]) => {
									const typeOrder = { PRIMARY: 0, DECOY: 1, WAITING_LOOP: 2 };
									const orderA =
										typeOrder[a.routeType as keyof typeof typeOrder] ?? 3;
									const orderB =
										typeOrder[b.routeType as keyof typeof typeOrder] ?? 3;
									if (orderA !== orderB) return orderA - orderB;
									// Then by from→to name
									return `${a.fromPoint}→${a.toPoint}`.localeCompare(
										`${b.fromPoint}→${b.toPoint}`
									);
								}
							);

							return sortedGroups.map(([key, group]) => {
								const ptKey = pairTypeKey(
									group.fromPoint,
									group.toPoint,
									group.routeType
								);

								// Track index for duplicate pairs
								if (!pairTypeIndexes[ptKey]) {
									pairTypeIndexes[ptKey] = 1;
								}
								const currentIndex = pairTypeIndexes[ptKey];
								pairTypeIndexes[ptKey]++;

								const isExpanded = expandedGroups.has(key);
								const hasDuplicates = group.routes.length > 1;

								// Get type styling
								const typeColors: Record<
									string,
									{ bg: string; text: string; label: string }
								> = {
									PRIMARY: {
										bg: '#22c55e',
										text: 'white',
										label: t('map.routeTypes.PRIMARY'),
									},
									DECOY: {
										bg: '#ef4444',
										text: 'white',
										label: t('map.routeTypes.DECOY'),
									},
									WAITING_LOOP: {
										bg: '#3b82f6',
										text: 'white',
										label: t('map.routeTypes.WAITING_LOOP'),
									},
								};
								const typeStyle = typeColors[group.routeType] || {
									bg: '#6b7280',
									text: 'white',
									label: group.routeType,
								};

								// Display name with type and numbering if there are multiple groups with same endpoints+type
								const displayName = `${group.fromPoint} → ${group.toPoint}${
									pairTypeCounts[ptKey] > 1 ? ` #${currentIndex}` : ''
								}`;

								return (
									<div
										key={key}
										style={{
											marginBottom: '12px',
											border: '1px solid #d1d5db',
											borderRadius: '8px',
											overflow: 'hidden',
										}}
									>
										{/* Group Header */}
										<div
											onClick={() => toggleGroup(key)}
											style={{
												display: 'flex',
												alignItems: 'center',
												gap: '8px',
												padding: isMobile ? '10px 12px' : '12px 16px',
												backgroundColor: '#f9fafb',
												cursor: 'pointer',
												userSelect: 'none',
												borderBottom: isExpanded ? '1px solid #d1d5db' : 'none',
												flexWrap: 'wrap',
											}}
										>
											{isExpanded ? (
												<ChevronDown size={18} />
											) : (
												<ChevronRight size={18} />
											)}
											<span
												style={{
													backgroundColor: typeStyle.bg,
													color: typeStyle.text,
													padding: '2px 8px',
													borderRadius: '4px',
													fontSize: '11px',
													fontWeight: 'bold',
													flexShrink: 0,
												}}
											>
												{typeStyle.label}
											</span>
											<strong
												style={{
													flex: 1,
													minWidth: isMobile ? '100px' : 'auto',
													wordBreak: 'break-word',
													fontSize: isMobile ? '14px' : 'inherit',
												}}
											>
												{displayName}
											</strong>
											<span
												style={{
													backgroundColor: '#4b5320',
													color: 'white',
													padding: '2px 8px',
													borderRadius: '12px',
													fontSize: '12px',
													flexShrink: 0,
												}}
											>
												{group.routes.length}{' '}
												{group.routes.length === 1
													? t('map.routeSingular')
													: t('map.routePlural')}
											</span>
										</div>

										{/* Routes List (when expanded) */}
										{isExpanded && (
											<div style={{ padding: '8px', overflowX: 'auto' }}>
												{isMobile ? (
													// Mobile: Card-based layout
													<div
														style={{
															display: 'flex',
															flexDirection: 'column',
															gap: '8px',
														}}
													>
														{group.routes.map((route, idx) => (
															<div
																key={route.id}
																style={{
																	padding: '12px',
																	backgroundColor: 'white',
																	borderRadius: '6px',
																	border: '1px solid #e5e7eb',
																}}
															>
																<div
																	style={{ fontWeight: 'bold', marginBottom: '4px' }}
																>
																	{route.name}
																	{hasDuplicates && (
																		<span
																			style={{ color: '#666', marginLeft: '4px' }}
																		>
																			#{idx + 1}
																		</span>
																	)}
																</div>
																<div
																	style={{
																		fontSize: '12px',
																		color: '#666',
																		marginBottom: '8px',
																	}}
																>
																	{formatRouteDate(route.createdAt)}
																</div>
																<div
																	style={{
																		display: 'flex',
																		gap: '8px',
																		flexWrap: 'wrap',
																	}}
																>
																	<button
																		className="btn btn-small btn-primary"
																		onClick={() => printRoute(route)}
																	>
																		<Printer size={12} /> {t('common.print')}
																	</button>
																	<button
																		className="btn btn-small btn-secondary"
																		onClick={() => exportRoute(route.id, 'geojson')}
																	>
																		<Download size={12} /> GeoJSON
																	</button>
																	<button
																		className="btn btn-small btn-secondary"
																		onClick={() => exportRoute(route.id, 'gpx')}
																	>
																		<Download size={12} /> GPX
																	</button>
																</div>
															</div>
														))}
													</div>
												) : (
													// Desktop: Table layout
													<table className="table" style={{ marginBottom: 0 }}>
														<thead>
															<tr>
																<th>{t('map.routeName')}</th>
																<th>{t('map.type')}</th>
																<th>{t('map.created')}</th>
																<th>{t('map.actions')}</th>
															</tr>
														</thead>
														<tbody>
															{group.routes.map((route, idx) => (
																<tr key={route.id}>
																	<td>
																		{route.name}
																		{hasDuplicates && (
																			<span
																				style={{ color: '#666', marginLeft: '4px' }}
																			>
																				#{idx + 1}
																			</span>
																		)}
																	</td>
																	<td>
																		<span
																			className={`status ${
																				route.type === 'PRIMARY'
																					? 'status-operational'
																					: route.type === 'DECOY'
																					? 'status-repair'
																					: 'status-present'
																			}`}
																		>
																			{route.type}
																		</span>
																	</td>
																	<td style={{ fontSize: '12px', color: '#666' }}>
																		{formatRouteDate(route.createdAt)}
																	</td>
																	<td>
																		<div
																			style={{
																				display: 'flex',
																				gap: '8px',
																				flexWrap: 'wrap',
																			}}
																		>
																			{!isMobile && (
																				<button
																					className="btn btn-small btn-primary"
																					onClick={() => viewRoute(route)}
																					title={t('map.view')}
																				>
																					<Eye size={12} /> {t('map.view')}
																				</button>
																			)}
																			<button
																				className="btn btn-small btn-secondary"
																				onClick={() => {
																					console.log(
																						'Exporting route:',
																						route.id,
																						route.name
																					);
																					exportRoute(route.id, 'geojson');
																				}}
																			>
																				<Download size={12} /> GeoJSON
																			</button>
																			<button
																				className="btn btn-small btn-secondary"
																				onClick={() => {
																					console.log(
																						'Exporting route:',
																						route.id,
																						route.name
																					);
																					exportRoute(route.id, 'gpx');
																				}}
																			>
																				<Download size={12} /> GPX
																			</button>
																			{!isMobile && (
																				<button
																					className="btn btn-small btn-danger"
																					onClick={() => deleteRoute(route.id)}
																				>
																					<Trash2 size={12} />
																				</button>
																			)}
																		</div>
																	</td>
																</tr>
															))}
														</tbody>
													</table>
												)}
											</div>
										)}
									</div>
								);
							});
						})()}
					</div>
				</div>
			)}

			{/* Saved Convoy Itineraries */}
			{convoys.length > 0 && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">
							<Truck size={20} style={{ marginRight: '8px' }} />
							{t('map.savedConvoyItineraries')}
						</h2>
						<p style={{ fontSize: '12px', color: '#666' }}>
							{convoys.length} {t('map.convoyItinerariesCount')}
						</p>
					</div>

					<div style={{ padding: '16px' }}>
						{convoys.map(convoy => (
							<div
								key={convoy.id}
								style={{
									backgroundColor: '#f8fafc',
									border: '1px solid #e2e8f0',
									borderRadius: '8px',
									padding: isMobile ? '12px' : '16px',
									marginBottom: '12px',
								}}
							>
								<div
									style={{
										display: 'flex',
										flexDirection: isMobile ? 'column' : 'row',
										justifyContent: 'space-between',
										alignItems: isMobile ? 'flex-start' : 'flex-start',
										gap: isMobile ? '12px' : '0',
										marginBottom: '12px',
									}}
								>
									<div style={{ flex: 1, minWidth: 0 }}>
										<h3
											style={{
												margin: 0,
												fontSize: '16px',
												fontWeight: 'bold',
												wordBreak: 'break-word',
											}}
										>
											{convoy.name || t('map.unnamedConvoy')}
										</h3>
										<p
											style={{
												margin: '4px 0 0 0',
												fontSize: '12px',
												color: '#666',
											}}
										>
											{t('map.createdDate')}:{' '}
											{typeof convoy.createdAt === 'string'
												? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
												: format(convoy.createdAt, 'dd MMM yyyy HH:mm')}
										</p>
									</div>
									<div
										style={{
											display: 'flex',
											gap: '8px',
											flexWrap: 'wrap',
											flexShrink: 0,
										}}
									>
										<button
											className="btn btn-small btn-primary"
											onClick={() => printConvoy(convoy)}
										>
											<Printer size={12} /> {t('common.print')}
										</button>
										{!isMobile && (
											<button
												className="btn btn-small btn-primary"
												onClick={() => {
													setSelectedConvoy(convoy);
													setIsConvoyViewerOpen(true);
												}}
											>
												<Eye size={12} /> {t('map.view')}
											</button>
										)}
										{!isMobile && (
											<button
												className="btn btn-small btn-danger"
												onClick={() => deleteConvoy(convoy.id)}
											>
												<Trash2 size={12} />
											</button>
										)}
									</div>
								</div>

								<div
									style={{
										display: 'flex',
										flexDirection: isMobile ? 'column' : 'row',
										gap: isMobile ? '8px' : '24px',
										fontSize: '13px',
									}}
								>
									<div>
										<span style={{ color: '#16a34a', fontWeight: 'bold' }}>
											{t('map.pen')}:
										</span>{' '}
										{convoy.pen.lat.toFixed(4)}, {convoy.pen.lng.toFixed(4)}
									</div>
									<div>
										<span style={{ color: '#dc2626', fontWeight: 'bold' }}>
											{t('map.pec')}:
										</span>{' '}
										{convoy.pec.lat.toFixed(4)}, {convoy.pec.lng.toFixed(4)}
									</div>
									<div>
										<span style={{ fontWeight: 'bold' }}>{t('map.distance')}:</span>{' '}
										{convoy.totalDistance.toFixed(1)} km
									</div>
								</div>

								<div
									style={{
										display: 'flex',
										flexDirection: isMobile ? 'column' : 'row',
										gap: isMobile ? '8px' : '16px',
										marginTop: '8px',
										fontSize: '12px',
										color: '#666',
									}}
								>
									<span style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
										<span
											style={{
												backgroundColor: '#2563eb',
												color: 'white',
												padding: '2px 6px',
												borderRadius: '3px',
											}}
										>
											ALPHA
										</span>
										<span
											style={{
												backgroundColor: '#ec4899',
												color: 'white',
												padding: '2px 6px',
												borderRadius: '3px',
											}}
										>
											BRAVO
										</span>
										<span
											style={{
												backgroundColor: '#8b5cf6',
												color: 'white',
												padding: '2px 6px',
												borderRadius: '3px',
											}}
										>
											CHARLIE
										</span>
									</span>
									<span>
										• {convoy.phaseLines.length} {t('map.phaseLines')}
									</span>
									<span>
										• {convoy.rallyPoints.length} {t('map.rallyPoints')}
									</span>
								</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Adding Point notification - Desktop only */}
			{!isMobile && isAddingPoint && !useSwissCoords && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">{t('map.addNewPoint')}</h2>
					</div>
					<p>
						{t('map.clickMapToPlace')} {t(`map.pointTypes.${newPointType}`)}{' '}
						{t('map.pointNamed')} "{newPointName}"
					</p>
				</div>
			)}

			{/* Modals - Desktop only */}
			{!isMobile && (
				<>
					{/* Route Viewer Modal */}
					<RouteViewerModal
						isOpen={isRouteModalOpen}
						onClose={() => setIsRouteModalOpen(false)}
						route={selectedRoute}
					/>

					{/* Route Planner Modal */}
					<RoutePlannerModal
						isOpen={isRoutePlannerOpen}
						onClose={() => setIsRoutePlannerOpen(false)}
						points={points}
						logPointId={selectedLogPoint}
						iltId={selectedILT}
						onGenerateRoutes={handleGenerateRoutesWithConstraints}
					/>

					{/* Convoy Itinerary Planner Modal */}
					<ConvoyPlannerModal
						isOpen={isConvoyPlannerOpen}
						onClose={() => setIsConvoyPlannerOpen(false)}
						existingPoints={points}
						onItineraryCreated={handleConvoyCreated}
					/>

					{/* Convoy Viewer Modal */}
					<ConvoyViewerModal
						isOpen={isConvoyViewerOpen}
						onClose={() => setIsConvoyViewerOpen(false)}
						convoy={selectedConvoy}
					/>

					{/* Route Generation Log Modal */}
					<RouteGenerationModal
						isOpen={isRouteGenModalOpen}
						onClose={handleRouteGenModalClose}
						onConfirm={handleRouteGenModalConfirm}
					/>
				</>
			)}
		</div>
	);
}
