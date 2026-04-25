import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { MapPoint } from '../../types/route';

interface Props {
	logPoint: MapPoint | undefined;
	iltPoint: MapPoint | undefined;
	onClose: () => void;
}

export default function RoutePlannerHeader({ logPoint, iltPoint, onClose }: Props) {
	const { t } = useTranslation();

	return (
		<div
			className="modal-header"
			style={{
				padding: '20px',
				borderBottom: '1px solid #e5e7eb',
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
			}}
		>
			<div>
				<h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
					{t('map.routePlanner.title')}
				</h2>
				<p style={{ margin: '4px 0 0 0', color: '#6b7280' }}>
					{t('map.routePlanner.from')} {logPoint?.name}{' '}
					{t('map.routePlanner.to')} {iltPoint?.name}
				</p>
			</div>
			<button
				onClick={onClose}
				style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: '#6b7280' }}
			>
				<X size={24} />
			</button>
		</div>
	);
}
