import type { UseConvoyPlannerReturn } from '../../hooks/convoy/useConvoyPlanner';

interface Props {
	planner: UseConvoyPlannerReturn;
}

export default function ConvoyPlannerMap({ planner }: Props) {
	const { mapRef, selectingPoint, isDrawingAvoidArea, selectingPoint_cursor } = planner;

	return (
		<div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
			<div
				ref={mapRef}
				style={{
					width: '100%',
					height: '100%',
					cursor: selectingPoint_cursor ? 'crosshair' : 'grab',
				}}
			/>

			{/* Selection mode indicator */}
			{(selectingPoint || isDrawingAvoidArea) && (
				<div
					className="convoy-pulse"
					style={{
						position: 'absolute',
						top: '20px',
						left: '50%',
						transform: 'translateX(-50%)',
						backgroundColor:
							selectingPoint === 'pen' ? '#16a34a' : selectingPoint === 'pec' ? '#dc2626' : '#f59e0b',
						color: 'white',
						padding: '12px 24px',
						borderRadius: '8px',
						boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
						fontSize: '14px',
						fontWeight: 'bold',
						zIndex: 1000,
					}}
				>
					{selectingPoint === 'pen' && 'Click on map to set PEN (Start Point)'}
					{selectingPoint === 'pec' && 'Click on map to set PEC (End Point)'}
					{isDrawingAvoidArea && 'Drag on map to draw avoid area'}
				</div>
			)}

			{/* Map legend */}
			<div
				style={{
					position: 'absolute',
					bottom: '20px',
					right: '20px',
					backgroundColor: 'white',
					padding: '12px',
					borderRadius: '8px',
					boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
					fontSize: '11px',
					zIndex: 1000,
				}}
			>
				<div style={{ fontWeight: 'bold', marginBottom: '8px' }}>Legend</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div style={{ width: '20px', height: '3px', backgroundColor: '#2563eb' }} />
					Path ALPHA (Primary)
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div style={{ width: '20px', height: '3px', backgroundColor: '#ec4899' }} />
					Path BRAVO (Secondary)
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div style={{ width: '20px', height: '3px', backgroundColor: '#8b5cf6', borderStyle: 'dashed' }} />
					Path CHARLIE (Tertiary)
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
					<div style={{ width: '20px', height: '3px', backgroundColor: '#f59e0b' }} />
					Phase Lines
				</div>
				<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
					<div style={{ width: '12px', height: '12px', backgroundColor: '#0ea5e9', borderRadius: '2px' }} />
					Rally Points
				</div>
			</div>
		</div>
	);
}
