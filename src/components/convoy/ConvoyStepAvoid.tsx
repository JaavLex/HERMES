import { useTranslation } from 'react-i18next';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import type { UseConvoyPlannerReturn } from '../../hooks/convoy/useConvoyPlanner';

interface Props {
	planner: UseConvoyPlannerReturn;
}

export default function ConvoyStepAvoid({ planner }: Props) {
	const { t } = useTranslation();
	const {
		avoidAreas,
		isDrawingAvoidArea,
		newAvoidAreaName,
		newAvoidAreaReason,
		setNewAvoidAreaName,
		setNewAvoidAreaReason,
		removeAvoidArea,
		toggleDrawingAvoidArea,
		setPlanningStep,
		generateItinerary,
	} = planner;

	return (
		<div>
			<h3 style={{ margin: '0 0 16px 0', fontSize: '16px', display: 'flex', alignItems: 'center' }}>
				<AlertTriangle size={18} style={{ marginRight: '8px' }} />
				{t('map.convoyPlanner.defineAvoidAreas')}
			</h3>

			<div style={{ marginBottom: '16px' }}>
				<input
					type="text"
					value={newAvoidAreaName}
					onChange={e => setNewAvoidAreaName(e.target.value)}
					placeholder={t('map.convoyPlanner.areaNamePlaceholder')}
					className="form-input"
					style={{ width: '100%', marginBottom: '8px' }}
				/>
				<input
					type="text"
					value={newAvoidAreaReason}
					onChange={e => setNewAvoidAreaReason(e.target.value)}
					placeholder={t('map.convoyPlanner.reasonPlaceholder')}
					className="form-input"
					style={{ width: '100%', marginBottom: '8px' }}
				/>
				<button
					className={`btn ${isDrawingAvoidArea ? 'btn-warning' : 'btn-secondary'}`}
					onClick={toggleDrawingAvoidArea}
					style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
				>
					<Plus size={16} />
					{isDrawingAvoidArea
						? t('map.convoyPlanner.dragToDrawArea')
						: t('map.routePlanner.drawAvoidArea')}
				</button>
			</div>

			{avoidAreas.length > 0 && (
				<div style={{ marginBottom: '16px' }}>
					<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>
						{t('map.convoyPlanner.definedAreas')} ({avoidAreas.length})
					</h4>
					{avoidAreas.map(area => (
						<div
							key={area.id}
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'center',
								padding: '8px',
								backgroundColor: '#fef2f2',
								borderRadius: '4px',
								marginBottom: '4px',
								fontSize: '12px',
							}}
						>
							<div>
								<div style={{ fontWeight: 'bold' }}>{area.name}</div>
								<div style={{ color: '#666' }}>{area.reason}</div>
							</div>
							<button
								onClick={() => removeAvoidArea(area.id)}
								style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}
							>
								<Trash2 size={16} />
							</button>
						</div>
					))}
				</div>
			)}

			<div style={{ display: 'flex', gap: '8px' }}>
				<button
					className="btn btn-secondary"
					onClick={() => setPlanningStep('points')}
					style={{ flex: 1 }}
				>
					← {t('common.back')}
				</button>
				<button
					className="btn btn-success"
					onClick={generateItinerary}
					style={{ flex: 1 }}
				>
					{t('map.convoyPlanner.generateItinerary')} →
				</button>
			</div>
		</div>
	);
}
