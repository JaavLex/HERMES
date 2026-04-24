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
		<div
			className="card"
			style={{ marginTop: '20px', borderLeft: '4px solid var(--warning)' }}
		>
			<div className="card-header">
				<h2
					className="card-title"
					style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
				>
					<AlertTriangle color="var(--warning)" size={20} />
					{t('supplies.lowStockAlerts')} ({lowStockSupplies.length})
				</h2>
			</div>
			<div
				style={{
					display: 'grid',
					gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
					gap: '16px',
				}}
			>
				{lowStockSupplies.map(supply => (
					<div
						key={supply.id}
						style={{
							padding: '12px',
							background: 'rgba(255, 152, 0, 0.1)',
							borderRadius: '8px',
							border: '1px solid var(--warning)',
						}}
					>
						<div
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								marginBottom: '4px',
							}}
						>
							<span>{NATO_CLASS_ICONS[supply.natoClass]}</span>
							<strong>{supply.name}</strong>
						</div>
						<div style={{ fontSize: '12px', color: 'var(--warning)' }}>
							Current: {supply.quantity} {supply.unit} / Min: {supply.minLevel}{' '}
							{supply.unit}
						</div>
						<div
							style={{
								marginTop: '8px',
								height: '4px',
								background: 'var(--border-color)',
								borderRadius: '2px',
								overflow: 'hidden',
							}}
						>
							<div
								style={{
									width: `${Math.min(
										(supply.quantity / (supply.minLevel || 1)) * 100,
										100
									)}%`,
									height: '100%',
									background: 'var(--warning)',
								}}
							/>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
