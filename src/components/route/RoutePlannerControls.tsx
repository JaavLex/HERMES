import { useTranslation } from 'react-i18next';
import { Route as RouteIcon } from 'lucide-react';
import type { AvoidArea, MustGoPoint } from '../../types/domain';
import type { UseRoutePlannerReturn } from '../../hooks/route/useRoutePlanner';

interface Props {
	planner: UseRoutePlannerReturn;
	onGenerateRoutes: (areas: AvoidArea[], points: MustGoPoint[]) => void;
	onClose: () => void;
}

export default function RoutePlannerControls({ planner, onGenerateRoutes, onClose }: Props) {
	const { t } = useTranslation();

	return (
		<div
			style={{
				flexShrink: 0,
				paddingTop: '16px',
				borderTop: '1px solid #e5e7eb',
			}}
		>
			<button
				onClick={() => planner.handleGenerateRoutes(onGenerateRoutes, onClose)}
				className="btn btn-success"
				style={{
					width: '100%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					gap: '8px',
					fontSize: '14px',
					fontWeight: 'bold',
				}}
			>
				<RouteIcon size={16} />
				{t('map.routePlanner.generateSmartRoutes')}
			</button>
			<p
				style={{
					margin: '8px 0 0 0',
					fontSize: '11px',
					color: '#6b7280',
					textAlign: 'center',
				}}
			>
				{t('map.routePlanner.routesExplanation')}
			</p>
		</div>
	);
}
