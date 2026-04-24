import { useTranslation } from 'react-i18next';
import { AlertTriangle, Navigation, Trash2 } from 'lucide-react';
import type { UseRoutePlannerReturn } from '../../hooks/route/useRoutePlanner';

interface Props {
	planner: UseRoutePlannerReturn;
}

export default function RoutePlannerSidebar({ planner }: Props) {
	const { t } = useTranslation();

	const {
		drawingMode,
		avoidAreas,
		mustGoPoints,
		isDrawingArea,
		currentAreaBounds,
		currentDrawingRect,
		previewMarker,
		newAreaName,
		newAreaReason,
		newPointName,
		setNewAreaName,
		setNewAreaReason,
		setNewPointName,
		enterAvoidAreaMode,
		enterMustGoPointMode,
		addAvoidArea,
		addMustGoPoint,
		removeAvoidArea,
		removeMustGoPoint,
	} = planner;

	return (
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
			{/* Scrollable content */}
			<div
				style={{
					flex: 1,
					overflowY: 'auto',
					display: 'flex',
					flexDirection: 'column',
					gap: '20px',
					paddingRight: '8px',
				}}
			>
				{/* Drawing Controls */}
				<div>
					<h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
						{t('map.routePlanner.drawingTools')}
					</h3>

					<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
						<button
							className={`btn ${drawingMode === 'avoid-area' ? 'btn-danger' : 'btn-secondary'}`}
							onClick={enterAvoidAreaMode}
							style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
						>
							<AlertTriangle size={16} />
							{drawingMode === 'avoid-area'
								? t('map.routePlanner.cancelDrawing')
								: t('map.routePlanner.drawAvoidArea')}
						</button>

						<button
							className={`btn ${drawingMode === 'must-go-point' ? 'btn-primary' : 'btn-secondary'}`}
							onClick={enterMustGoPointMode}
							style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
						>
							<Navigation size={16} />
							{drawingMode === 'must-go-point'
								? t('map.routePlanner.cancelPlacing')
								: t('map.routePlanner.addMustGoPoint')}
						</button>
					</div>

					{/* Avoid area form */}
					{drawingMode === 'avoid-area' && (
						<div
							style={{
								marginTop: '12px',
								padding: '12px',
								border: '1px solid #fca5a5',
								borderRadius: '6px',
								backgroundColor: '#fef2f2',
							}}
						>
							<p style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 'bold' }}>
								{t('map.routePlanner.drawAvoidArea')}
							</p>
							<p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#6b7280' }}>
								{t('map.routePlanner.clickAndDragToDraw')}{' '}
								{isDrawingArea
									? t('map.routePlanner.drawingInProgress')
									: currentDrawingRect
									? t('map.routePlanner.areaDrawnEnterDetails')
									: t('map.routePlanner.clickAndDragToStart')}
							</p>
							<input
								type="text"
								placeholder={t('map.routePlanner.areaNamePlaceholder')}
								value={newAreaName}
								onChange={e => setNewAreaName(e.target.value)}
								className="form-input"
								style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
							/>
							<input
								type="text"
								placeholder={t('map.routePlanner.reasonPlaceholder')}
								value={newAreaReason}
								onChange={e => setNewAreaReason(e.target.value)}
								className="form-input"
								style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
							/>
							{currentAreaBounds && !isDrawingArea && currentDrawingRect && (
								<button
									onClick={addAvoidArea}
									className="btn btn-danger"
									style={{ width: '100%', fontSize: '12px' }}
								>
									{t('map.routePlanner.addAvoidArea')}
								</button>
							)}
						</div>
					)}

					{/* Must-go point form */}
					{drawingMode === 'must-go-point' && (
						<div
							style={{
								marginTop: '12px',
								padding: '12px',
								border: '1px solid #93c5fd',
								borderRadius: '6px',
								backgroundColor: '#eff6ff',
							}}
						>
							<p style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 'bold' }}>
								{t('map.routePlanner.addMustGoPoint')}
							</p>
							<p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#6b7280' }}>
								{t('map.routePlanner.clickToPlaceCheckpoint')}{' '}
								{previewMarker ? t('map.routePlanner.pointPreviewPlaced') : ''}
							</p>
							<input
								type="text"
								placeholder={t('map.routePlanner.pointNamePlaceholder')}
								value={newPointName}
								onChange={e => setNewPointName(e.target.value)}
								className="form-input"
								style={{ width: '100%', marginBottom: '8px', fontSize: '12px' }}
							/>
							{currentAreaBounds && (
								<button
									onClick={addMustGoPoint}
									className="btn btn-primary"
									style={{ width: '100%', fontSize: '12px' }}
								>
									{t('map.routePlanner.addMustGoPoint')}
								</button>
							)}
						</div>
					)}
				</div>

				{/* Avoid Areas List */}
				<div>
					<h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
						{t('map.avoidAreas')} ({avoidAreas.length})
					</h3>
					<div style={{ maxHeight: '150px', overflowY: 'auto' }}>
						{avoidAreas.map(area => (
							<div
								key={area.id}
								style={{
									padding: '8px',
									border: '1px solid #fca5a5',
									borderRadius: '4px',
									marginBottom: '6px',
									backgroundColor: '#fef2f2',
									fontSize: '12px',
								}}
							>
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
									<strong>{area.name}</strong>
									<button
										onClick={() => removeAvoidArea(area.id)}
										style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}
									>
										<Trash2 size={12} />
									</button>
								</div>
								<div style={{ color: '#6b7280', marginTop: '2px' }}>{area.reason}</div>
							</div>
						))}
						{avoidAreas.length === 0 && (
							<p style={{ color: '#6b7280', fontSize: '12px', fontStyle: 'italic' }}>
								{t('map.routePlanner.noAvoidAreasSet')}
							</p>
						)}
					</div>
				</div>

				{/* Must-Go Points List */}
				<div>
					<h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
						{t('map.routePlanner.mustGoPointsTitle')} ({mustGoPoints.length})
					</h3>
					<div style={{ maxHeight: '150px', overflowY: 'auto' }}>
						{mustGoPoints.map((point, index) => (
							<div
								key={point.id}
								style={{
									padding: '8px',
									border: '1px solid #93c5fd',
									borderRadius: '4px',
									marginBottom: '6px',
									backgroundColor: '#eff6ff',
									fontSize: '12px',
								}}
							>
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
									<strong>{point.name}</strong>
									<button
										onClick={() => removeMustGoPoint(point.id)}
										style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3b82f6' }}
									>
										<Trash2 size={12} />
									</button>
								</div>
								<div style={{ color: '#6b7280', marginTop: '2px' }}>
									{t('map.routeViewer.priority')}: {index + 1}
								</div>
							</div>
						))}
						{mustGoPoints.length === 0 && (
							<p style={{ color: '#6b7280', fontSize: '12px', fontStyle: 'italic' }}>
								{t('map.routePlanner.noMustGoPointsSet')}
							</p>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
