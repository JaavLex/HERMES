import { useTranslation } from 'react-i18next';
import { Trash2 } from 'lucide-react';
import { NATOSymbol } from '../NATOSymbols';
import { wgs84ToSwiss, formatSwissCoordinates } from '../../utils/swissCoordinates';
import type { MapPoint } from '../../types/route';

interface PointsPanelProps {
	points: MapPoint[];
	isMobile?: boolean;
	onDeletePoint: (id: string) => void;
}

export default function PointsPanel({ points, isMobile = false, onDeletePoint }: PointsPanelProps) {
	const { t } = useTranslation();

	if (isMobile) {
		return (
			<div className="panel" style={{ marginBottom: '16px' }}>
				<div className="panel-head">
					<h3>{t('map.operationalPointsList')}</h3>
					<span className="cell-muted">{points.length} {t('map.points')}</span>
				</div>
				<div className="panel-body">
					{points.length === 0 ? (
						<div className="cell-muted" style={{ textAlign: 'center' }}>
							{t('map.noPointsLoaded')}
						</div>
					) : (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
							{points.map(point => {
								const swissCoords = wgs84ToSwiss(point.lat, point.lng);
								return (
									<div key={point.id} className="panel" style={{ padding: '12px' }}>
										<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
											<div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
												<NATOSymbol type={point.type} size={28} />
												<div>
													<strong>{point.name}</strong>
													<div>
														<span
															className={`status-badge ${
																point.type === 'EARL' ? 'is-ok'
																: point.type === 'LOG_POINT' ? 'is-info'
																: point.type === 'ILT' ? 'is-warn'
																: ''
															}`}
														>
															{point.type}
														</span>
													</div>
												</div>
											</div>
											<button
												className="btn btn-danger btn-icon btn-sm"
												onClick={() => onDeletePoint(point.id)}
												title={t('map.deletePoint')}
											>
												<Trash2 size={14} />
											</button>
										</div>
										<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
											<div className="mono" style={{ fontSize: '11px' }}>
												<div className="cell-muted" style={{ fontSize: '10px' }}>WGS84</div>
												<div>{point.lat.toFixed(5)}</div>
												<div>{point.lng.toFixed(5)}</div>
											</div>
											<div className="mono" style={{ fontSize: '11px' }}>
												<div className="cell-muted" style={{ fontSize: '10px' }}>Swiss LV95</div>
												<div>E: {Math.round(swissCoords.east)}</div>
												<div>N: {Math.round(swissCoords.north)}</div>
											</div>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</div>
			</div>
		);
	}

	// Desktop table layout
	return (
		<div className="panel" style={{ marginBottom: '16px' }}>
			<div className="panel-head">
				<h3>{t('map.operationalPointsList')}</h3>
				<span className="cell-muted">{t('map.allPointsDescription')}</span>
			</div>
			<table className="data-table">
				<thead>
					<tr>
						<th>{t('map.symbol')}</th>
						<th>{t('map.name')}</th>
						<th>{t('map.type')}</th>
						<th>{t('map.wgs84Coordinates')}</th>
						<th>{t('map.swissLV95Coordinates')}</th>
						<th>{t('map.actions')}</th>
					</tr>
				</thead>
				<tbody>
					{points.map(point => {
						const swissCoords = wgs84ToSwiss(point.lat, point.lng);
						return (
							<tr key={point.id}>
								<td style={{ textAlign: 'center' }}>
									<NATOSymbol type={point.type} size={32} />
								</td>
								<td>
									<strong>{point.name}</strong>
								</td>
								<td>
									<span
										className={`status-badge ${
											point.type === 'EARL' ? 'is-ok'
											: point.type === 'LOG_POINT' ? 'is-info'
											: point.type === 'ILT' ? 'is-warn'
											: ''
										}`}
									>
										{point.type}
									</span>
								</td>
								<td>
									<div className="mono" style={{ fontSize: '12px' }}>
										<div>{t('map.lat')}: {point.lat.toFixed(6)}°</div>
										<div>{t('map.lng')}: {point.lng.toFixed(6)}°</div>
									</div>
								</td>
								<td>
									<div className="mono" style={{ fontSize: '12px' }}>
										<div>
											{t('map.east')}:{' '}
											{formatSwissCoordinates(swissCoords.east, 0).split(' / ')[0]}
										</div>
										<div>
											{t('map.north')}:{' '}
											{formatSwissCoordinates(0, swissCoords.north).split(' / ')[1]}
										</div>
									</div>
								</td>
								<td>
									<button
										className="btn btn-danger btn-icon btn-sm"
										onClick={() => onDeletePoint(point.id)}
										title={t('map.deletePoint')}
									>
										<Trash2 size={12} />
									</button>
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
			{points.length === 0 && (
				<div className="panel-body cell-muted" style={{ textAlign: 'center' }}>
					{t('map.noPointsLoaded')}
				</div>
			)}
		</div>
	);
}
