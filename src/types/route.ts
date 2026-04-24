export type MapPointType = 'EARL' | 'LOG_POINT' | 'ILT' | 'FAKE_ILT';

export type RouteType = 'PRIMARY' | 'WAITING_LOOP' | 'DECOY';

export type RouteExportFormat = 'kml' | 'gpx' | 'json';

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
	avoidAreas?: import('./domain').AvoidArea[];
	mustGoPoints?: import('./domain').MustGoPoint[];
	createdAt?: string;
}
