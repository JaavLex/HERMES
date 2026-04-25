import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';

interface Props {
	totalItems: number;
	classesWithItems: number;
	lowStockItems: number;
	isMobile: boolean;
}

export default function SuppliesStats({
	totalItems,
	classesWithItems,
	lowStockItems,
}: Props) {
	const { t } = useTranslation();

	const pct =
		totalItems > 0
			? Math.round(((totalItems - lowStockItems) / totalItems) * 100)
			: 100;

	return (
		<div className="kpi-grid" style={{ marginBottom: '24px' }}>
			<div className="kpi">
				<div className="kpi-label">{t('supplies.totalItems')}</div>
				<div className="kpi-value">{totalItems}</div>
			</div>
			<div className="kpi">
				<div className="kpi-label">{t('supplies.activeClasses')}</div>
				<div className="kpi-value">{classesWithItems}<small>/10</small></div>
			</div>
			<div className={`kpi ${lowStockItems > 0 ? 'is-alert' : 'is-ok'}`}>
				<div className="kpi-label">
					<AlertTriangle size={12} /> {t('supplies.lowStockAlerts')}
				</div>
				<div className="kpi-value">{lowStockItems}</div>
			</div>
			<div className={`kpi ${pct >= 80 ? 'is-ok' : pct >= 50 ? 'is-warn' : 'is-alert'}`}>
				<div className="kpi-label">{t('supplies.stockLevelOK')}</div>
				<div className="kpi-value">{pct}%</div>
			</div>
		</div>
	);
}
