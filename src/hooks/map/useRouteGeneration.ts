import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { generateRoutes } from '../../api/routes';
import type { Route } from '../../types/route';
import type { AvoidArea, MustGoPoint } from '../../types/domain';

export interface UseRouteGenerationProps {
	selectedLogPoint: string;
	selectedILT: string;
	onRoutesAdded: (routes: Route[]) => void;
	fetchRoutes: () => Promise<void>;
}

export interface UseRouteGenerationReturn {
	isGeneratingRoutes: boolean;
	isRouteGenModalOpen: boolean;
	isRoutePlannerOpen: boolean;
	setIsRoutePlannerOpen: (v: boolean) => void;
	openRoutePlanner: () => void;
	handleGenerateRoutesWithConstraints: (
		avoidAreas: AvoidArea[],
		mustGoPoints: MustGoPoint[]
	) => Promise<void>;
	handleRouteGenModalClose: () => void;
	handleRouteGenModalConfirm: () => void;
}

export function useRouteGeneration({
	selectedLogPoint,
	selectedILT,
	onRoutesAdded,
	fetchRoutes,
}: UseRouteGenerationProps): UseRouteGenerationReturn {
	const { t } = useTranslation();

	const [isGeneratingRoutes, setIsGeneratingRoutes] = useState(false);
	const [isRouteGenModalOpen, setIsRouteGenModalOpen] = useState(false);
	const [isRoutePlannerOpen, setIsRoutePlannerOpen] = useState(false);

	const openRoutePlanner = useCallback(() => {
		if (!selectedLogPoint || !selectedILT) {
			alert(t('map.selectBothPoints'));
			return;
		}
		setIsRoutePlannerOpen(true);
	}, [selectedLogPoint, selectedILT, t]);

	const handleGenerateRoutesWithConstraints = useCallback(
		async (avoidAreas: AvoidArea[], mustGoPoints: MustGoPoint[]) => {
			setIsGeneratingRoutes(true);
			setIsRouteGenModalOpen(true);

			try {
				const newRoutes = await generateRoutes({
					logPointId: selectedLogPoint,
					iltId: selectedILT,
					routeTypes: ['PRIMARY', 'WAITING_LOOP', 'DECOY'],
					avoidAreas,
					mustGoPoints,
				});
				onRoutesAdded(newRoutes);
			} catch (error) {
				console.error('Error generating routes:', error);
				// The RouteGenerationModal shows SSE log progress/errors independently
			} finally {
				setIsGeneratingRoutes(false);
			}
		},
		[selectedLogPoint, selectedILT, onRoutesAdded]
	);

	const handleRouteGenModalClose = useCallback(() => {
		setIsRouteGenModalOpen(false);
	}, []);

	const handleRouteGenModalConfirm = useCallback(() => {
		setIsRouteGenModalOpen(false);
		fetchRoutes();
	}, [fetchRoutes]);

	return {
		isGeneratingRoutes,
		isRouteGenModalOpen,
		isRoutePlannerOpen,
		setIsRoutePlannerOpen,
		openRoutePlanner,
		handleGenerateRoutesWithConstraints,
		handleRouteGenModalClose,
		handleRouteGenModalConfirm,
	};
}
