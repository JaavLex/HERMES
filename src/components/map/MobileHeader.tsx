import { useTranslation } from 'react-i18next';
import { AlertTriangle, Map, List } from 'lucide-react';

interface MobileHeaderProps {
	showMap: boolean;
	setShowMap: (v: boolean) => void;
	showPointsList: boolean;
	setShowPointsList: (v: boolean) => void;
}

export default function MobileHeader({
	showMap,
	setShowMap,
	showPointsList,
	setShowPointsList,
}: MobileHeaderProps) {
	const { t } = useTranslation();

	return (
		<>
			{/* Mobile Disclaimer */}
			<div
				className="card"
				style={{
					backgroundColor: '#fef3c7',
					borderColor: '#f59e0b',
					marginBottom: '16px',
				}}
			>
				<div
					style={{
						display: 'flex',
						gap: '12px',
						alignItems: 'flex-start',
						padding: '12px 16px',
					}}
				>
					<AlertTriangle size={24} style={{ color: '#d97706', flexShrink: 0 }} />
					<div>
						<strong style={{ color: '#92400e' }}>
							{t('map.mobileDisclaimer.title')}
						</strong>
						<p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#78350f' }}>
							{t('map.mobileDisclaimer.message')}
						</p>
					</div>
				</div>
			</div>

			{/* Map toggle */}
			<div style={{ marginBottom: '16px' }}>
				<button
					className={`btn ${showMap ? 'btn-warning' : 'btn-primary'}`}
					onClick={() => setShowMap(!showMap)}
					style={{ width: '100%', justifyContent: 'center' }}
				>
					<Map size={16} />
					{showMap ? t('map.hideMap') : t('map.showMap')}
				</button>
			</div>

			{/* Points list toggle */}
			<div style={{ marginBottom: '16px' }}>
				<button
					className={`btn ${showPointsList ? 'btn-warning' : 'btn-secondary'}`}
					onClick={() => setShowPointsList(!showPointsList)}
					style={{ width: '100%', justifyContent: 'center' }}
				>
					<List size={16} />
					{showPointsList ? t('map.hidePointsList') : t('map.showPointsList')}
				</button>
			</div>
		</>
	);
}
