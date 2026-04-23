export interface AvoidArea {
	id: string;
	name: string;
	bounds: [[number, number], [number, number]];
	reason: string;
}

export interface MustGoPoint {
	id: string;
	name: string;
	lat: number;
	lng: number;
	priority: number;
}

export interface ConvoyPath {
	name: 'ALPHA' | 'BRAVO' | 'CHARLIE';
	color: string;
	coordinates: [number, number][];
	description: string;
}

export interface PhaseLine {
	name: string;
	coordinates: { lat: number; lng: number }[];
	distanceFromStart: number;
	checkpoints: { path: string; lat: number; lng: number }[];
}

export interface RallyPoint {
	name: string;
	lat: number;
	lng: number;
	description: string;
	distanceFromStart: number;
}

export interface ConvoyItinerary {
	id: string;
	name: string;
	pen: { lat: number; lng: number; name: string };
	pec: { lat: number; lng: number; name: string };
	paths: ConvoyPath[];
	phaseLines: PhaseLine[];
	rallyPoints: RallyPoint[];
	avoidAreas: AvoidArea[];
	totalDistance: number;
	createdAt?: Date | string;
}
