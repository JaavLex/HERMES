import { useEffect, useRef } from 'react';
import type { MapPoint } from '../../types/route';
import type { UseRoutePlannerReturn } from '../../hooks/route/useRoutePlanner';

interface Props {
	isOpen: boolean;
	points: MapPoint[];
	logPoint: MapPoint | undefined;
	iltPoint: MapPoint | undefined;
	planner: UseRoutePlannerReturn;
}

/** Custom CSS injected once for Leaflet preview / tooltip styles */
const PLANNER_STYLES = `
  .preview-tooltip {
    background: #1f2937 !important;
    border: none !important;
    border-radius: 4px !important;
    color: white !important;
    font-size: 14px !important;
    font-weight: bold !important;
    padding: 6px 10px !important;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5) !important;
    z-index: 2001 !important;
  }
  .preview-tooltip::before {
    border-top-color: #1f2937 !important;
  }
  .preview-marker {
    z-index: 2000 !important;
    pointer-events: none !important;
    user-select: none !important;
  }
  .preview-marker * {
    pointer-events: none !important;
    user-select: none !important;
  }
  .leaflet-container { outline: none !important; }
  .leaflet-container:focus { outline: none !important; }
`;

export default function RoutePlannerMap({ isOpen, points, logPoint, iltPoint, planner }: Props) {
	const mapRef = useRef<HTMLDivElement>(null);
	const { initMap, destroyMap, zoomIn, zoomOut } = planner;

	useEffect(() => {
		if (isOpen && mapRef.current) {
			initMap(mapRef.current, logPoint, iltPoint, points);
		}
		return () => {
			destroyMap();
		};
		// Re-initialise only when the modal opens; points/logPoint/iltPoint are stable per open
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen]);

	return (
		<>
			<style>{PLANNER_STYLES}</style>
			<div
				style={{
					flex: 2,
					padding: '20px',
					paddingRight: '10px',
					display: 'flex',
					flexDirection: 'column',
					gap: '10px',
				}}
			>
				<div
					style={{
						flex: 1,
						border: '2px solid #e5e7eb',
						borderRadius: '8px',
						overflow: 'hidden',
					}}
				>
					<div ref={mapRef} style={{ width: '100%', height: '100%' }} />
				</div>

				{/* Zoom Controls */}
				<div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
					<button
						className="btn btn-secondary"
						onClick={zoomIn}
						style={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							minWidth: '40px',
							height: '40px',
							fontSize: '16px',
							fontWeight: 'bold',
						}}
						title="Zoom In"
					>
						+
					</button>
					<button
						className="btn btn-secondary"
						onClick={zoomOut}
						style={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							minWidth: '40px',
							height: '40px',
							fontSize: '16px',
							fontWeight: 'bold',
						}}
						title="Zoom Out"
					>
						−
					</button>
				</div>
			</div>
		</>
	);
}
