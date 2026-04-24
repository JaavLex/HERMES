import { useTranslation } from 'react-i18next';
import { X, Printer, Download, Navigation } from 'lucide-react';
import type { ConvoyItinerary } from '../../types/convoy';

interface Props {
	convoy: ConvoyItinerary;
	createdDate: string;
	onClose: () => void;
	onPrint: () => void;
	onExport: () => void;
}

export default function ConvoyViewerHeader({
	convoy,
	createdDate,
	onClose,
	onPrint,
	onExport,
}: Props) {
	const { t } = useTranslation();

	return (
		<div
			style={{
				padding: '16px 24px',
				borderBottom: '1px solid #e5e7eb',
				display: 'flex',
				justifyContent: 'space-between',
				alignItems: 'center',
				backgroundColor: '#1e3a5f',
			}}
		>
			<div>
				<h2
					style={{
						margin: 0,
						color: 'white',
						display: 'flex',
						alignItems: 'center',
						gap: '12px',
					}}
				>
					<Navigation size={24} />
					{convoy.name || t('map.convoyViewer.convoyItinerary')}
				</h2>
				<p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '13px' }}>
					{t('map.convoyViewer.created')}: {createdDate} •{' '}
					{t('map.convoyViewer.totalDistance')}: {convoy.totalDistance.toFixed(1)} km
				</p>
			</div>
			<div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
				<button
					className="btn btn-secondary"
					onClick={onExport}
					style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
				>
					<Download size={16} /> {t('map.convoyViewer.exportGeoJSON')}
				</button>
				<button
					className="btn btn-secondary"
					onClick={onPrint}
					style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
				>
					<Printer size={16} /> {t('map.convoyViewer.print')}
				</button>
				<button
					onClick={onClose}
					style={{
						background: 'none',
						border: 'none',
						cursor: 'pointer',
						padding: '8px',
						color: 'white',
					}}
				>
					<X size={24} />
				</button>
			</div>
		</div>
	);
}
