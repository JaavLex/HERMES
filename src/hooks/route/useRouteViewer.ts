import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Route } from '../../types/route';

export interface RouteWaypoint {
	lat: number;
	lng: number;
	instruction: string;
	distance: number;
}

export interface RouteViewerDerived {
	distance: number;
	estimatedMinutes: number;
	waypoints: RouteWaypoint[];
	displayName: string;
}

/** Computes route distance, estimated time, waypoints, and a clean display name. */
export function useRouteViewer(route: Route | null): RouteViewerDerived {
	const { t } = useTranslation();

	return useMemo((): RouteViewerDerived => {
		if (!route) {
			return { distance: 0, estimatedMinutes: 0, waypoints: [], displayName: '' };
		}

		const coordinates = route.geometry?.coordinates ?? [];

		const distance =
			coordinates.length > 1
				? coordinates.reduce((acc, coord, i) => {
						if (i === 0) return 0;
						const prev = coordinates[i - 1];
						const latDiff = coord[1] - prev[1];
						const lngDiff = coord[0] - prev[0];
						return acc + Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111;
				  }, 0)
				: 0;

		const estimatedMinutes = Math.round(distance * 1.5);

		const waypoints: RouteWaypoint[] = coordinates.map((coord, index) => ({
			lat: coord[1],
			lng: coord[0],
			instruction:
				index === 0
					? t('map.routeViewer.startPoint')
					: index === coordinates.length - 1
					? t('map.routeViewer.endPoint')
					: `${t('map.routeViewer.waypoint')} ${index}`,
			distance: index === 0 ? 0 : distance * (index / (coordinates.length - 1)),
		}));

		// Build a clean display name for print headers
		let displayName: string;
		if (route.type === 'WAITING_LOOP') {
			displayName = 'WAITING LOOP';
		} else if (route.fromPoint && route.toPoint) {
			displayName = `${route.fromPoint.name} to ${route.toPoint.name}`;
		} else {
			displayName = route.name
				.replace(/ - (Primary Route|Decoy Route|Waiting Loop).*$/i, '')
				.replace(/(Primary|Decoy|Waiting Loop) Route/i, 'Route')
				.replace(/^(Primary|Decoy|Waiting Loop)\s+/i, '')
				.trim();
		}

		return { distance, estimatedMinutes, waypoints, displayName };
	}, [route, t]);
}
