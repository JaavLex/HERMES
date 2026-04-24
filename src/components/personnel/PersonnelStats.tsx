import { useTranslation } from 'react-i18next';
import type { Personnel } from '../../types/personnel';

interface PersonnelStatsProps {
	sortedPersonnel: Personnel[];
}

export default function PersonnelStats({ sortedPersonnel }: PersonnelStatsProps) {
	const { t } = useTranslation();

	return (
		<div
			style={{
				display: 'grid',
				gridTemplateColumns: 'repeat(3, 1fr)',
				gap: '4px',
				fontSize: '11px',
				textAlign: 'center',
			}}
		>
			<div style={{ padding: '6px', backgroundColor: '#dcfce7', borderRadius: '4px' }}>
				<strong>{sortedPersonnel.filter((p) => p.presence).length}</strong>{' '}
				{t('personnel.presentLabel')}
			</div>
			<div style={{ padding: '6px', backgroundColor: '#fef3c7', borderRadius: '4px' }}>
				<strong>{sortedPersonnel.filter((p) => p.readiness === 'AVAILABLE').length}</strong>{' '}
				{t('personnel.availableLabel')}
			</div>
			<div style={{ padding: '6px', backgroundColor: '#fee2e2', borderRadius: '4px' }}>
				<strong>{sortedPersonnel.filter((p) => !p.presence).length}</strong>{' '}
				{t('personnel.absentLabel')}
			</div>
		</div>
	);
}
