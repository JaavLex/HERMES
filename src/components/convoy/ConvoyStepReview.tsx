import { useTranslation } from 'react-i18next';
import { Users, Radio } from 'lucide-react';
import type { UseConvoyPlannerReturn } from '../../hooks/convoy/useConvoyPlanner';

interface Props {
	planner: UseConvoyPlannerReturn;
	onItineraryCreated?: (it: import('../../types/convoy').ConvoyItinerary) => void;
	onClose: () => void;
}

export default function ConvoyStepReview({ planner, onItineraryCreated, onClose }: Props) {
	const { t } = useTranslation();
	const { generatedItinerary, setPlanningStep, saveItinerary } = planner;

	if (!generatedItinerary) return null;

	return (
		<div>
			<h3 style={{ margin: '0 0 16px 0', fontSize: '16px', display: 'flex', alignItems: 'center' }}>
				<Users size={18} style={{ marginRight: '8px' }} />
				{t('map.convoyPlanner.reviewItinerary')}
			</h3>

			{/* Summary */}
			<div style={{ backgroundColor: '#f0fdf4', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
				<div style={{ fontWeight: 'bold', marginBottom: '8px' }}>{generatedItinerary.name}</div>
				<div style={{ fontSize: '12px', color: '#666' }}>
					<div>{t('map.distance')}: {generatedItinerary.totalDistance.toFixed(1)} km</div>
					<div>{t('map.convoyPlanner.pathsCount')}: 3 (ALPHA, BRAVO, CHARLIE)</div>
					<div>{t('map.phaseLines')}: {generatedItinerary.phaseLines.length}</div>
					<div>{t('map.rallyPoints')}: {generatedItinerary.rallyPoints.length}</div>
				</div>
			</div>

			{/* Paths */}
			<div style={{ marginBottom: '16px' }}>
				<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>{t('map.convoyPlanner.convoyPaths')}</h4>
				{generatedItinerary.paths.map(path => (
					<div
						key={path.name}
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							padding: '8px',
							backgroundColor: '#f9fafb',
							borderRadius: '4px',
							marginBottom: '4px',
							borderLeft: `4px solid ${path.color}`,
						}}
					>
						<div style={{ fontWeight: 'bold' }}>{t('map.convoyPlanner.path')} {path.name}</div>
						<div style={{ fontSize: '11px', color: '#666' }}>{path.description}</div>
					</div>
				))}
			</div>

			{/* Phase lines */}
			<div style={{ marginBottom: '16px' }}>
				<h4 style={{ fontSize: '14px', marginBottom: '8px', display: 'flex', alignItems: 'center' }}>
					<Radio size={14} style={{ marginRight: '4px' }} />
					{t('map.convoyPlanner.phaseLinesRadio')}
				</h4>
				<div style={{ maxHeight: '120px', overflow: 'auto' }}>
					{generatedItinerary.phaseLines.map(pl => (
						<div
							key={pl.name}
							style={{ fontSize: '11px', padding: '4px 8px', backgroundColor: '#fef3c7', borderRadius: '4px', marginBottom: '2px' }}
						>
							PL {pl.name} - {pl.distanceFromStart.toFixed(1)} km from PEN
						</div>
					))}
				</div>
			</div>

			{/* Rally points */}
			<div style={{ marginBottom: '16px' }}>
				<h4 style={{ fontSize: '14px', marginBottom: '8px' }}>{t('map.rallyPoints')}</h4>
				<div style={{ maxHeight: '120px', overflow: 'auto' }}>
					{generatedItinerary.rallyPoints.map(rp => (
						<div
							key={rp.name}
							style={{ fontSize: '11px', padding: '4px 8px', backgroundColor: '#e0f2fe', borderRadius: '4px', marginBottom: '2px' }}
						>
							{rp.name} - {rp.distanceFromStart.toFixed(1)} km - {rp.description}
						</div>
					))}
				</div>
			</div>

			<div style={{ display: 'flex', gap: '8px' }}>
				<button
					className="btn btn-secondary"
					onClick={() => setPlanningStep('avoid')}
					style={{ flex: 1 }}
				>
					← {t('map.convoyPlanner.modify')}
				</button>
				<button
					className="btn btn-success"
					onClick={() => saveItinerary(onItineraryCreated, onClose)}
					style={{ flex: 1 }}
				>
					{t('map.convoyPlanner.saveItinerary')} ✓
				</button>
			</div>
		</div>
	);
}
