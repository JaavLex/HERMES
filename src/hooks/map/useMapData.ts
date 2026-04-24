import { useState, useEffect, useCallback } from 'react';
import {
	listPoints,
	createPoint,
	deletePoint as apiDeletePoint,
} from '../../api/points';
import { listRoutes, deleteRoute as apiDeleteRoute } from '../../api/routes';
import {
	listConvoys,
	createConvoy,
	deleteConvoy as apiDeleteConvoy,
} from '../../api/convoys';
import type { MapPoint, Route } from '../../types/route';
import type { ConvoyItinerary } from '../../types/convoy';

export interface UseMapDataReturn {
	points: MapPoint[];
	routes: Route[];
	convoys: ConvoyItinerary[];
	setPoints: React.Dispatch<React.SetStateAction<MapPoint[]>>;
	setRoutes: React.Dispatch<React.SetStateAction<Route[]>>;
	setConvoys: React.Dispatch<React.SetStateAction<ConvoyItinerary[]>>;
	fetchPoints: () => Promise<void>;
	fetchRoutes: () => Promise<void>;
	fetchConvoys: () => Promise<void>;
	addPoint: (data: Partial<MapPoint>) => Promise<MapPoint>;
	removePoint: (id: string) => Promise<void>;
	removeRoute: (id: string) => Promise<void>;
	addConvoy: (data: Partial<ConvoyItinerary>) => Promise<ConvoyItinerary>;
	removeConvoy: (id: string) => Promise<void>;
}

const MOCK_POINTS: MapPoint[] = [
	{ id: '1', name: 'EARL Thun', type: 'EARL', lat: 46.7588, lng: 7.6278 },
	{ id: '2', name: 'LOG Point Alpha', type: 'LOG_POINT', lat: 46.9481, lng: 7.4474 },
	{ id: '3', name: 'ILT Bravo', type: 'ILT', lat: 46.8182, lng: 8.2275 },
];

export function useMapData(): UseMapDataReturn {
	const [points, setPoints] = useState<MapPoint[]>([]);
	const [routes, setRoutes] = useState<Route[]>([]);
	const [convoys, setConvoys] = useState<ConvoyItinerary[]>([]);

	const fetchPoints = useCallback(async () => {
		try {
			const data = await listPoints();
			setPoints(data);
		} catch {
			// Fall back to mock data in dev/offline scenarios
			setPoints(MOCK_POINTS);
		}
	}, []);

	const fetchRoutes = useCallback(async () => {
		try {
			const data = await listRoutes();
			setRoutes(data);
		} catch (error) {
			console.error('Error fetching routes:', error);
		}
	}, []);

	const fetchConvoys = useCallback(async () => {
		try {
			const data = await listConvoys();
			setConvoys(data);
		} catch (error) {
			console.error('Error fetching convoys:', error);
			setConvoys([]);
		}
	}, []);

	useEffect(() => {
		fetchPoints();
		fetchRoutes();
		fetchConvoys();
	}, [fetchPoints, fetchRoutes, fetchConvoys]);

	const addPoint = useCallback(async (data: Partial<MapPoint>): Promise<MapPoint> => {
		try {
			const saved = await createPoint(data);
			setPoints(prev => [...prev, saved]);
			return saved;
		} catch {
			// Mock add for development
			const mock: MapPoint = {
				id: Date.now().toString(),
				name: data.name ?? '',
				type: data.type ?? 'LOG_POINT',
				lat: data.lat ?? 0,
				lng: data.lng ?? 0,
				metadata: data.metadata,
			};
			setPoints(prev => [...prev, mock]);
			return mock;
		}
	}, []);

	const removePoint = useCallback(async (id: string): Promise<void> => {
		try {
			await apiDeletePoint(id);
		} catch (error) {
			console.error('Error deleting point:', error);
		} finally {
			// Always update local state
			setPoints(prev => prev.filter(p => p.id !== id));
		}
	}, []);

	const removeRoute = useCallback(async (id: string): Promise<void> => {
		try {
			await apiDeleteRoute(id);
			setRoutes(prev => prev.filter(r => r.id !== id));
		} catch (error) {
			console.error('Error deleting route:', error);
		}
	}, []);

	const addConvoy = useCallback(
		async (data: Partial<ConvoyItinerary>): Promise<ConvoyItinerary> => {
			const saved = await createConvoy(data);
			setConvoys(prev => [...prev, saved]);
			return saved;
		},
		[]
	);

	const removeConvoy = useCallback(async (id: string): Promise<void> => {
		try {
			await apiDeleteConvoy(id);
			setConvoys(prev => prev.filter(c => c.id !== id));
		} catch (error) {
			console.error('Error deleting convoy:', error);
		}
	}, []);

	return {
		points,
		routes,
		convoys,
		setPoints,
		setRoutes,
		setConvoys,
		fetchPoints,
		fetchRoutes,
		fetchConvoys,
		addPoint,
		removePoint,
		removeRoute,
		addConvoy,
		removeConvoy,
	};
}
