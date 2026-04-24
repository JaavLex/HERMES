import { useTranslation } from 'react-i18next';
import { X, Navigation } from 'lucide-react';

interface Props {
	onClose: () => void;
}

export default function ConvoyPlannerHeader({ onClose }: Props) {
	const { t } = useTranslation();

	return (
		<div
			style={{
				padding: '16px 20px',
				borderBottom: '2px solid #4b5320',
				backgroundColor: '#4b5320',
				color: 'white',
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
			}}
		>
			<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
				<Navigation size={24} />
				<div>
					<h2 style={{ margin: 0, fontSize: '20px' }}>{t('map.convoyPlanner.title')}</h2>
					<p style={{ margin: 0, fontSize: '12px', opacity: 0.8 }}>{t('map.convoyPlanner.subtitle')}</p>
				</div>
			</div>
			<button
				onClick={onClose}
				style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px' }}
			>
				<X size={24} />
			</button>
		</div>
	);
}
