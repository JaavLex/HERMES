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
		<div className="card">
			<div className="card-header">
				<h2 className="card-title">
					<Truck size={20} style={{ marginRight: '8px' }} />
					{t('map.savedConvoyItineraries')}
				</h2>
				<p style={{ fontSize: '12px', color: '#666' }}>
					{convoys.length} {t('map.convoyItinerariesCount')}
				</p>
			</div>

			<div style={{ padding: '16px' }}>
				{convoys.map(convoy => (
					<div
						key={convoy.id}
						style={{
							backgroundColor: '#f8fafc',
							border: '1px solid #e2e8f0',
							borderRadius: '8px',
							padding: isMobile ? '12px' : '16px',
							marginBottom: '12px',
						}}
					>
						<div
							style={{
								display: 'flex',
								flexDirection: isMobile ? 'column' : 'row',
								justifyContent: 'space-between',
								alignItems: 'flex-start',
								gap: isMobile ? '12px' : '0',
								marginBottom: '12px',
							}}
						>
							<div style={{ flex: 1, minWidth: 0 }}>
								<h3
									style={{
										margin: 0,
										fontSize: '16px',
										fontWeight: 'bold',
										wordBreak: 'break-word',
									}}
								>
									{convoy.name || t('map.unnamedConvoy')}
								</h3>
								<p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
									{t('map.createdDate')}:{' '}
									{typeof convoy.createdAt === 'string'
										? format(new Date(convoy.createdAt), 'dd MMM yyyy HH:mm')
										: format(convoy.createdAt as Date, 'dd MMM yyyy HH:mm')}
								</p>
							</div>
							<div
								style={{
									display: 'flex',
									gap: '8px',
									flexWrap: 'wrap',
									flexShrink: 0,
								}}
							>
								<button
									className="btn btn-small btn-primary"
									onClick={() => printConvoyUtil(convoy, t)}
								>
									<Printer size={12} /> {t('common.print')}
								</button>
								{!isMobile && (
									<button
										className="btn btn-small btn-primary"
										onClick={() => onViewConvoy(convoy)}
									>
										<Eye size={12} /> {t('map.view')}
									</button>
								)}
								{!isMobile && (
									<button
										className="btn btn-small btn-danger"
										onClick={() => onDeleteConvoy(convoy.id)}
									>
										<Trash2 size={12} />
									</button>
								)}
							</div>
						</div>

						<div
							style={{
								display: 'flex',
								flexDirection: isMobile ? 'column' : 'row',
								gap: isMobile ? '8px' : '24px',
								fontSize: '13px',
							}}
						>
							<div>
								<span style={{ color: '#16a34a', fontWeight: 'bold' }}>
									{t('map.pen')}:
								</span>{' '}
								{convoy.pen.lat.toFixed(4)}, {convoy.pen.lng.toFixed(4)}
							</div>
							<div>
								<span style={{ color: '#dc2626', fontWeight: 'bold' }}>
									{t('map.pec')}:
								</span>{' '}
								{convoy.pec.lat.toFixed(4)}, {convoy.pec.lng.toFixed(4)}
							</div>
							<div>
								<span style={{ fontWeight: 'bold' }}>{t('map.distance')}:</span>{' '}
								{convoy.totalDistance.toFixed(1)} km
							</div>
						</div>

						<div
							style={{
								display: 'flex',
								flexDirection: isMobile ? 'column' : 'row',
								gap: isMobile ? '8px' : '16px',
								marginTop: '8px',
								fontSize: '12px',
								color: '#666',
							}}
						>
							<span style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
								<span
									style={{
										backgroundColor: '#2563eb',
										color: 'white',
										padding: '2px 6px',
										borderRadius: '3px',
									}}
								>
									ALPHA
								</span>
								<span
									style={{
										backgroundColor: '#ec4899',
										color: 'white',
										padding: '2px 6px',
										borderRadius: '3px',
									}}
								>
									BRAVO
								</span>
								<span
									style={{
										backgroundColor: '#8b5cf6',
										color: 'white',
										padding: '2px 6px',
										borderRadius: '3px',
									}}
								>
									CHARLIE
								</span>
							</span>
							<span>
								• {convoy.phaseLines.length} {t('map.phaseLines')}
							</span>
							<span>
								• {convoy.rallyPoints.length} {t('map.rallyPoints')}
							</span>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}
