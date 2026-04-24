import { useState, useEffect } from 'react';
import { listPersonnel } from '../../api/personnel';
import { listOrders } from '../../api/orders';
import { listRoutes } from '../../api/routes';
import { listConvoys } from '../../api/convoys';
import { listVehicles } from '../../api/vehicles';
import { listTrailers } from '../../api/trailers';
import { getOrganigram } from '../../api/squads';
import type { Personnel } from '../../types/personnel';
import type { LogisticalOrder } from '../../types/logistics';
import type { Route } from '../../types/route';
import type { ConvoyItinerary } from '../../types/convoy';
import type { Vehicle, Trailer } from '../../types/transport';
import type { CommandSquad, Squad } from '../../types/org';

export interface LinkedResources {
	personnel: Personnel[];
	orders: LogisticalOrder[];
	routes: Route[];
	convoys: ConvoyItinerary[];
	vehicles: Vehicle[];
	trailers: Trailer[];
	squads: Squad[];
	commandSquad: CommandSquad | null;
}

export function useLinkedResources() {
	const [resources, setResources] = useState<LinkedResources>({
		personnel: [],
		orders: [],
		routes: [],
		convoys: [],
		vehicles: [],
		trailers: [],
		squads: [],
		commandSquad: null,
	});

	useEffect(() => {
		const load = async () => {
			try {
				const [personnel, orders, rawRoutes, convoys, vehicles, trailers, organigram] =
					await Promise.all([
						listPersonnel(),
						listOrders(),
						listRoutes(),
						listConvoys(),
						listVehicles(),
						listTrailers(),
						getOrganigram(),
					]);

				// Routes from API already have geometry parsed; keep as-is
				const routes = rawRoutes.map(r => ({
					...r,
					geometry:
						typeof (r as unknown as { geometry: unknown }).geometry === 'string'
							? JSON.parse((r as unknown as { geometry: string }).geometry)
							: r.geometry,
					avoidAreas: r.avoidAreas
						? typeof r.avoidAreas === 'string'
							? JSON.parse(r.avoidAreas as unknown as string)
							: r.avoidAreas
						: [],
					mustGoPoints: r.mustGoPoints
						? typeof r.mustGoPoints === 'string'
							? JSON.parse(r.mustGoPoints as unknown as string)
							: r.mustGoPoints
						: [],
				}));

				setResources({
					personnel,
					orders,
					routes,
					convoys,
					vehicles,
					trailers,
					squads: organigram.squads ?? [],
					commandSquad: organigram.id ? organigram : null,
				});
			} catch (err) {
				console.error('Error loading linked resources:', err);
			}
		};
		load();
	}, []);

	return resources;
}
