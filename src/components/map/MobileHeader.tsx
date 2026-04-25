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
			<div className="alert-strip is-warn" style={{ marginBottom: '16px' }}>
				<AlertTriangle size={16} style={{ flexShrink: 0 }} />
				<div>
					<strong>{t('map.mobileDisclaimer.title')}</strong>
					<p style={{ margin: '4px 0 0 0', fontSize: '13px' }}>
						{t('map.mobileDisclaimer.message')}
					</p>
				</div>
			</div>

			{/* Map + Points toggles */}
			<div className="filter-row" style={{ marginBottom: '16px' }}>
				<button
					className={`btn ${showMap ? 'btn-ghost' : 'btn-primary'} btn-sm`}
					onClick={() => setShowMap(!showMap)}
					style={{ flex: 1, justifyContent: 'center' }}
				>
					<Map size={16} />
					{showMap ? t('map.hideMap') : t('map.showMap')}
				</button>
				<button
					className={`btn ${showPointsList ? 'btn-ghost' : 'btn-ghost'} btn-sm`}
					onClick={() => setShowPointsList(!showPointsList)}
					style={{ flex: 1, justifyContent: 'center' }}
				>
					<List size={16} />
					{showPointsList ? t('map.hidePointsList') : t('map.showPointsList')}
				</button>
			</div>
		</>
	);
}
