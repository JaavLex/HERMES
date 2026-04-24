import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import type { UseConvoyPlannerReturn } from '../../hooks/convoy/useConvoyPlanner';

interface Props {
	planner: UseConvoyPlannerReturn;
}

export default function ConvoyStepPoints({ planner }: Props) {
	const { t } = useTranslation();
	const {
		penPoint,
		pecPoint,
		selectingPoint,
		setSelectingPoint,
		itineraryName,
		setItineraryName,
		setPlanningStep,
	} = planner;

	return (
		<div>
			<h3 style={{ margin: '0 0 16px 0', fontSize: '16px', display: 'flex', alignItems: 'center' }}>
				<MapPin size={18} style={{ marginRight: '8px' }} />
				{t('map.convoyPlanner.setStartEndPoints')}
			</h3>

			<div style={{ marginBottom: '16px' }}>
				<label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
					{t('map.convoyPlanner.itineraryName')}
				</label>
				<input
					type="text"
					value={itineraryName}
					onChange={e => setItineraryName(e.target.value)}
					placeholder={t('map.convoyPlanner.itineraryNamePlaceholder')}
					className="form-input"
					style={{ width: '100%' }}
				/>
			</div>

			<div style={{ marginBottom: '16px' }}>
				<label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
					{t('map.convoyPlanner.penLabel')}
				</label>
				<button
					className={`btn ${selectingPoint === 'pen' ? 'btn-warning' : 'btn-primary'}`}
					onClick={() => setSelectingPoint(selectingPoint === 'pen' ? null : 'pen')}
					style={{ width: '100%', marginBottom: '8px' }}
				>
					{selectingPoint === 'pen'
						? t('map.convoyPlanner.clickOnMap')
						: penPoint
						? t('map.convoyPlanner.changePEN')
						: t('map.convoyPlanner.setPENOnMap')}
				</button>
				{penPoint && (
					<div style={{ fontSize: '12px', color: '#666', padding: '8px', backgroundColor: '#d1fae5', borderRadius: '4px' }}>
						✓ {penPoint.lat.toFixed(5)}, {penPoint.lng.toFixed(5)}
					</div>
				)}
			</div>

			<div style={{ marginBottom: '16px' }}>
				<label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
					{t('map.convoyPlanner.pecLabel')}
				</label>
				<button
					className={`btn ${selectingPoint === 'pec' ? 'btn-warning' : 'btn-primary'}`}
					onClick={() => setSelectingPoint(selectingPoint === 'pec' ? null : 'pec')}
					style={{ width: '100%', marginBottom: '8px' }}
				>
					{selectingPoint === 'pec'
						? t('map.convoyPlanner.clickOnMap')
						: pecPoint
						? t('map.convoyPlanner.changePEC')
						: t('map.convoyPlanner.setPECOnMap')}
				</button>
				{pecPoint && (
					<div style={{ fontSize: '12px', color: '#666', padding: '8px', backgroundColor: '#d1fae5', borderRadius: '4px' }}>
						✓ {pecPoint.lat.toFixed(5)}, {pecPoint.lng.toFixed(5)}
					</div>
				)}
			</div>

			<button
				className="btn btn-success"
				onClick={() => setPlanningStep('avoid')}
				disabled={!penPoint || !pecPoint}
				style={{ width: '100%' }}
			>
				{t('map.convoyPlanner.nextDefineAvoidAreas')} →
			</button>
		</div>
	);
}
