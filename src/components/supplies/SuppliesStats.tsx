import { useTranslation } from 'react-i18next';
import { Package, AlertTriangle, BarChart3, Target } from 'lucide-react';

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
	isMobile,
}: Props) {
	const { t } = useTranslation();

	const pct =
		totalItems > 0
			? Math.round(((totalItems - lowStockItems) / totalItems) * 100)
			: 100;

	return (
		<div
			className="dashboard-grid"
			style={{
				marginBottom: '24px',
				...(isMobile && {
					gridTemplateColumns: '1fr 1fr',
					gap: '12px',
					padding: '0 16px',
				}),
			}}
		>
			<div className="stat-card">
				<Package
					size={isMobile ? 24 : 32}
					color="var(--olive-dark)"
					style={{ marginBottom: isMobile ? '8px' : '16px' }}
				/>
				<div className="stat-value" style={isMobile ? { fontSize: '1.5rem' } : {}}>
					{totalItems}
				</div>
				<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
					{t('supplies.totalItems')}
				</div>
			</div>
			<div className="stat-card">
				<BarChart3
					size={isMobile ? 24 : 32}
					color="var(--olive-dark)"
					style={{ marginBottom: isMobile ? '8px' : '16px' }}
				/>
				<div className="stat-value" style={isMobile ? { fontSize: '1.5rem' } : {}}>
					{classesWithItems}/10
				</div>
				<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
					{t('supplies.activeClasses')}
				</div>
			</div>
			<div
				className="stat-card"
				style={{ borderColor: lowStockItems > 0 ? 'var(--warning)' : undefined }}
			>
				<AlertTriangle
					size={isMobile ? 24 : 32}
					color={lowStockItems > 0 ? 'var(--warning)' : 'var(--olive-dark)'}
					style={{ marginBottom: isMobile ? '8px' : '16px' }}
				/>
				<div
					className="stat-value"
					style={{
						color: lowStockItems > 0 ? 'var(--warning)' : undefined,
						...(isMobile && { fontSize: '1.5rem' }),
					}}
				>
					{lowStockItems}
				</div>
				<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
					{t('supplies.lowStockAlerts')}
				</div>
			</div>
			<div className="stat-card">
				<Target
					size={isMobile ? 24 : 32}
					color="var(--olive-dark)"
					style={{ marginBottom: isMobile ? '8px' : '16px' }}
				/>
				<div className="stat-value" style={isMobile ? { fontSize: '1.5rem' } : {}}>
					{pct}%
				</div>
				<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
					{t('supplies.stockLevelOK')}
				</div>
			</div>
		</div>
	);
}
