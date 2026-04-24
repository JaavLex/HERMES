import { useTranslation } from 'react-i18next';
import { Route } from 'lucide-react';
import type { UseConvoyPlannerReturn } from '../../hooks/convoy/useConvoyPlanner';

interface Props {
	planner: UseConvoyPlannerReturn;
}

export default function ConvoyStepGenerate({ planner }: Props) {
	const { t } = useTranslation();
	const { generationLog, isGenerating } = planner;

	return (
		<div>
			<h3 style={{ margin: '0 0 16px 0', fontSize: '16px', display: 'flex', alignItems: 'center' }}>
				<Route size={18} style={{ marginRight: '8px' }} />
				{t('map.convoyPlanner.generatingItinerary')}
			</h3>

			<div
				style={{
					backgroundColor: '#1f2937',
					color: '#10b981',
					padding: '12px',
					borderRadius: '8px',
					fontFamily: 'monospace',
					fontSize: '11px',
					height: '300px',
					overflow: 'auto',
				}}
			>
				{generationLog.map((log, idx) => (
					<div key={idx}>{log}</div>
				))}
				{isGenerating && (
					<div style={{ opacity: 0.5 }}>{t('map.convoyPlanner.processing')}</div>
				)}
			</div>
		</div>
	);
}
