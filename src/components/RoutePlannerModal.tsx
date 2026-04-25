import type { AvoidArea, MustGoPoint } from '../types/domain';
import type { MapPoint } from '../types/route';
import { useRoutePlanner } from '../hooks/route/useRoutePlanner';
import RoutePlannerHeader from './route/RoutePlannerHeader';
import RoutePlannerMap from './route/RoutePlannerMap';
import RoutePlannerSidebar from './route/RoutePlannerSidebar';
import RoutePlannerControls from './route/RoutePlannerControls';

interface RoutePlannerModalProps {
	isOpen: boolean;
	onClose: () => void;
	points: MapPoint[];
	logPointId: string;
	iltId: string;
	onGenerateRoutes: (avoidAreas: AvoidArea[], mustGoPoints: MustGoPoint[]) => void;
}

export default function RoutePlannerModal({
	isOpen,
	onClose,
	points,
	logPointId,
	iltId,
	onGenerateRoutes,
}: RoutePlannerModalProps) {
	const planner = useRoutePlanner(isOpen);

	const logPoint = points.find(p => p.id === logPointId);
	const iltPoint = points.find(p => p.id === iltId);

	if (!isOpen) return null;

	return (
		<div
			className="modal-overlay"
			style={{
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				bottom: 0,
				backgroundColor: 'rgba(0, 0, 0, 0.7)',
				zIndex: 1000,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				padding: '20px',
			}}
		>
			<div
				className="modal-content"
				style={{
					backgroundColor: 'white',
					borderRadius: '8px',
					width: '95%',
					maxWidth: '1400px',
					height: '90%',
					maxHeight: '900px',
					display: 'flex',
					flexDirection: 'column',
					boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
				}}
			>
				<RoutePlannerHeader logPoint={logPoint} iltPoint={iltPoint} onClose={onClose} />

				<div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
					<RoutePlannerMap
						isOpen={isOpen}
						points={points}
						logPoint={logPoint}
						iltPoint={iltPoint}
						planner={planner}
					/>

					<div
						style={{
							flex: 1,
							padding: '20px',
							paddingLeft: '10px',
							borderLeft: '1px solid #e5e7eb',
							display: 'flex',
							flexDirection: 'column',
							minHeight: 0,
							overflow: 'hidden',
						}}
					>
						<RoutePlannerSidebar planner={planner} />
						<RoutePlannerControls
							planner={planner}
							onGenerateRoutes={onGenerateRoutes}
							onClose={onClose}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
