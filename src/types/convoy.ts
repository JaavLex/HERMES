import type { Vehicle, Trailer } from './transport';
import type { Route } from './route';
import type {
	ConvoyItinerary,
	ConvoyPath,
	PhaseLine,
	RallyPoint,
	AvoidArea,
} from './domain';

// Re-export the existing ConvoyItinerary from domain for consumers that
// need a single import point.
export type { ConvoyItinerary, ConvoyPath, PhaseLine, RallyPoint, AvoidArea };

export interface ConvoyRoute {
	id: string;
	convoyId: string;
	routeId: string;
	order: number;
	vehicleIds: string[];
	trailerIds: string[];
	notes?: string | null;
	route?: Route;
	vehicles?: Vehicle[];
	trailers?: Trailer[];
}

export interface Convoy {
	id: string;
	name: string;
	description?: string | null;
	scheduledAt?: string | null;
	platoonId?: string | null;
	routes: ConvoyRoute[];
	createdAt: string;
	updatedAt: string;
}
