import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import type { Route } from '../../types/route';

export interface RouteGroup {
	fromPoint: string;
	toPoint: string;
	routeType: string;
	routes: Route[];
}

export interface UseRouteLayersReturn {
	groupedRoutes: Record<string, RouteGroup>;
	sortedGroupEntries: [string, RouteGroup][];
	pairTypeCounts: Record<string, number>;
	formatRouteDate: (dateStr?: string) => string;
}

export function useRouteLayers(routes: Route[]): UseRouteLayersReturn {
	const { t } = useTranslation();

	const groupedRoutes = useMemo(() => {
		return routes.reduce(
			(acc, route) => {
				const fromName = route.fromPoint?.name ?? t('map.unknown');
				const toName = route.toPoint?.name ?? t('map.unknown');
				const key = `${fromName}→${toName}|${route.type}`;

				if (!acc[key]) {
					acc[key] = {
						fromPoint: fromName,
						toPoint: toName,
						routeType: route.type,
						routes: [],
					};
				}
				acc[key].routes.push(route);
				return acc;
			},
			{} as Record<string, RouteGroup>
		);
	}, [routes, t]);

	const pairTypeCounts = useMemo(() => {
		const counts: Record<string, number> = {};
		Object.values(groupedRoutes).forEach(group => {
			const ptKey = `${group.fromPoint}→${group.toPoint}|${group.routeType}`;
			counts[ptKey] = (counts[ptKey] || 0) + 1;
		});
		return counts;
	}, [groupedRoutes]);

	const sortedGroupEntries = useMemo((): [string, RouteGroup][] => {
		const typeOrder: Record<string, number> = { PRIMARY: 0, DECOY: 1, WAITING_LOOP: 2 };
		return Object.entries(groupedRoutes).sort(([, a], [, b]) => {
			const orderA = typeOrder[a.routeType] ?? 3;
			const orderB = typeOrder[b.routeType] ?? 3;
			if (orderA !== orderB) return orderA - orderB;
			return `${a.fromPoint}→${a.toPoint}`.localeCompare(`${b.fromPoint}→${b.toPoint}`);
		});
	}, [groupedRoutes]);

	const formatRouteDate = (dateStr?: string): string => {
		if (!dateStr) return '';
		try {
			return format(new Date(dateStr), 'dd.MM.yyyy HH:mm');
		} catch {
			return '';
		}
	};

	return { groupedRoutes, sortedGroupEntries, pairTypeCounts, formatRouteDate };
}
