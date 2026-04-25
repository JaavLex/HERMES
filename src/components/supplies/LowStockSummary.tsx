import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import type { Supply } from '../../types/supplies';
import { NATO_CLASS_ICONS } from '../../constants/supplies';

interface Props {
	lowStockSupplies: Supply[];
}

export default function LowStockSummary({ lowStockSupplies }: Props) {
	const { t } = useTranslation();

	if (lowStockSupplies.length === 0) return null;

	return (
		<div className="section" style={{ marginTop: '20px' }}>
			<div className="section-head">
				<h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
					<AlertTriangle color="var(--warning)" size={20} />
					{t('supplies.lowStockAlerts')} ({lowStockSupplies.length})
				</h2>
			</div>
			<div className="panel">
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px', padding: '16px' }}>
					{lowStockSupplies.map(supply => (
						<div key={supply.id} className="panel" style={{ padding: '12px', borderLeft: '3px solid var(--warning)' }}>
							<div className="filter-row" style={{ marginBottom: '4px' }}>
								<span>{NATO_CLASS_ICONS[supply.natoClass]}</span>
								<strong>{supply.name}</strong>
							</div>
							<div className="cell-muted" style={{ fontSize: '12px', color: 'var(--warning)' }}>
								Current: {supply.quantity} {supply.unit} / Min: {supply.minLevel} {supply.unit}
							</div>
							<div className="fuel-bar is-low" style={{ marginTop: '8px' }}>
								<div
									className="fill"
									style={{ width: `${Math.min((supply.quantity / (supply.minLevel || 1)) * 100, 100)}%` }}
								/>
								<span className="pct">
									{Math.round((supply.quantity / (supply.minLevel || 1)) * 100)}%
								</span>
							</div>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
