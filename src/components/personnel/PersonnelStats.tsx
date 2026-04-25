import { useTranslation } from 'react-i18next';
import type { Personnel } from '../../types/personnel';

interface PersonnelStatsProps {
	sortedPersonnel: Personnel[];
}

export default function PersonnelStats({ sortedPersonnel }: PersonnelStatsProps) {
	const { t } = useTranslation();

	return (
		<div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
			<div className="kpi is-ok">
				<div className="kpi-value">{sortedPersonnel.filter((p) => p.presence).length}</div>
				<div className="kpi-label">{t('personnel.presentLabel')}</div>
			</div>
			<div className="kpi is-warn">
				<div className="kpi-value">{sortedPersonnel.filter((p) => p.readiness === 'AVAILABLE').length}</div>
				<div className="kpi-label">{t('personnel.availableLabel')}</div>
			</div>
			<div className="kpi is-alert">
				<div className="kpi-value">{sortedPersonnel.filter((p) => !p.presence).length}</div>
				<div className="kpi-label">{t('personnel.absentLabel')}</div>
			</div>
		</div>
	);
}
