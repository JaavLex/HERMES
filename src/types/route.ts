import type { AvoidArea, MustGoPoint } from './domain';

export type MapPointType = 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';

export type RouteType = 'PRIMARY' | 'WAITING_LOOP' | 'DECOY';

export type RouteExportFormat = 'geojson' | 'gpx';

export interface MapPoint {
	id: string;
	name: string;
	type: MapPointType;
	lat: number;
	lng: number;
	metadata?: string;
}

export interface Route {
	id: string;
	name: string;
	type: RouteType;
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
