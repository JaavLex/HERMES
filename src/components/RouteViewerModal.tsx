import { useRouteViewer } from '../hooks/route/useRouteViewer';
import RouteViewerHeader from './route/RouteViewerHeader';
import RouteViewerMap from './route/RouteViewerMap';
import RouteViewerDetails from './route/RouteViewerDetails';
import { printRouteViewer } from '../utils/print/routeViewerPrint';
import type { Route } from '../types/route';

interface Props {
	isOpen: boolean;
	onClose: () => void;
	route: Route | null;
}

export default function RouteViewerModal({ isOpen, onClose, route }: Props) {
	const { distance, estimatedMinutes, waypoints } = useRouteViewer(route);

	if (!isOpen || !route) return null;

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
					width: '90%',
					maxWidth: '1200px',
					height: '90%',
					maxHeight: '800px',
					display: 'flex',
					flexDirection: 'column',
					boxShadow:
						'0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
				}}
			>
				<RouteViewerHeader
					route={route}
					distance={distance}
					estimatedMinutes={estimatedMinutes}
					onClose={onClose}
				/>

				<div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
					<RouteViewerMap route={route} isOpen={isOpen} />
					<RouteViewerDetails
						route={route}
						distance={distance}
						estimatedMinutes={estimatedMinutes}
						waypoints={waypoints}
						onPrint={() => printRouteViewer(route, distance)}
					/>
				</div>
			</div>

			{/* Print styles for modal-level CSS classes */}
			<style>{`
				@media print {
					.close-button,
					.print-button-container { display: none !important; }
					.print-only { display: block !important; }
					.constraints-print { display: block !important; }
					.waypoint-list.print-only { display: flex !important; flex-direction: column !important; }
					.screen-only { display: none !important; }
				}
			`}</style>
		</div>
	);
}
