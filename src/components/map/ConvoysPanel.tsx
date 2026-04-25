import { useTranslation } from 'react-i18next';
import { Truck, Printer, Eye, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { printConvoy as printConvoyUtil } from '../../utils/print/convoyPrint';
import type { ConvoyItinerary } from '../../types/convoy';

interface ConvoysPanelProps {
	convoys: ConvoyItinerary[];
	isMobile?: boolean;
	onViewConvoy: (convoy: ConvoyItinerary) => void;
	onDeleteConvoy: (id: string) => void;
}

export default function ConvoysPanel({
	convoys,
	isMobile = false,
	onViewConvoy,
	onDeleteConvoy,
}: ConvoysPanelProps) {
	const { t } = useTranslation();

	if (convoys.length === 0) return null;

	return (
		<div className="panel">
			<div className="panel-head">
				<h3><Truck size={16} style={{ marginRight: '6px' }} />{t('map.savedConvoyItineraries')}</h3>
				<span className="cell-muted">{convoys.length} {t('map.convoyItinerariesCount')}</span>
			</div>

			<div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
				{convoys.map(convoy => (
					<div key={convoy.id} className="panel">
						<div className="panel-head" style={{ flexWrap: isMobile ? 'wrap' : 'nowrap', gap: isMobile ? '12px' : undefined }}>
							<div style={{ flex: 1, minWidth: 0 }}>
								<strong style={{ wordBreak: 'break-word' }}>
									{convoy.name || t('map.unnamedConvoy')}
								</strong>
								<div className="cell-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
									{t('map.createdDate')}:{' '}
									{typeof convoy.createdAt === 'string'
										? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
										: format(convoy.createdAt as Date, 'dd MMM yyyy HH:mm')}
								</div>
							</div>
							<div className="filter-row" style={{ flexShrink: 0 }}>
								<button
									className="btn btn-primary btn-sm"
									onClick={() => printConvoyUtil(convoy, t)}
								>
									<Printer size={12} /> {t('common.print')}
								</button>
								{!isMobile && (
									<button
										className="btn btn-ghost btn-sm"
										onClick={() => onViewConvoy(convoy)}
									>
										<Eye size={12} /> {t('map.view')}
									</button>
								)}
								{!isMobile && (
									<button
										className="btn btn-danger btn-icon btn-sm"
										onClick={() => onDeleteConvoy(convoy.id)}
									>
										<Trash2 size={12} />
									</button>
								)}
							</div>
						</div>

						<div className="panel-body" style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? '8px' : '24px', fontSize: '13px' }}>
							<div>
								<span className="status-badge is-ok">{t('map.pen')}</span>{' '}
								<span className="mono">{convoy.pen.lat.toFixed(4)}, {convoy.pen.lng.toFixed(4)}</span>
							</div>
							<div>
								<span className="status-badge is-danger">{t('map.pec')}</span>{' '}
								<span className="mono">{convoy.pec.lat.toFixed(4)}, {convoy.pec.lng.toFixed(4)}</span>
							</div>
							<div>
								<strong>{t('map.distance')}:</strong>{' '}
								{convoy.totalDistance.toFixed(1)} km
							</div>
							<div className="filter-row cell-muted" style={{ fontSize: '12px', flexWrap: 'wrap' }}>
								<span className="status-badge is-info">ALPHA</span>
								<span className="status-badge is-info">BRAVO</span>
								<span className="status-badge is-info">CHARLIE</span>
								<span>&middot; {convoy.phaseLines.length} {t('map.phaseLines')}</span>
								<span>&middot; {convoy.rallyPoints.length} {t('map.rallyPoints')}</span>
							</div>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
