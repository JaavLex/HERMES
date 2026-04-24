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
			<div className="card" style={{ marginBottom: '16px' }}>
				<div className="card-header">
					<h2 className="card-title" style={{ fontSize: '16px' }}>
						{t('map.operationalPointsList')}
					</h2>
					<p style={{ fontSize: '12px', margin: 0 }}>
						{points.length} {t('map.points')}
					</p>
				</div>
				<div style={{ padding: '8px' }}>
					{points.length === 0 ? (
						<div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
							{t('map.noPointsLoaded')}
						</div>
					) : (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
							{points.map(point => {
								const swissCoords = wgs84ToSwiss(point.lat, point.lng);
								return (
									<div
										key={point.id}
										style={{
											border: '1px solid #e5e7eb',
											borderRadius: '8px',
											padding: '12px',
											backgroundColor: '#f9fafb',
										}}
									>
										<div
											style={{
												display: 'flex',
												justifyContent: 'space-between',
												alignItems: 'flex-start',
												marginBottom: '8px',
											}}
										>
											<div
												style={{
													display: 'flex',
													alignItems: 'center',
													gap: '8px',
													flex: 1,
												}}
											>
												<NATOSymbol type={point.type} size={28} />
												<div>
													<strong style={{ fontSize: '14px' }}>{point.name}</strong>
													<div>
														<span
															className={`status ${
																point.type === 'EARL'
																	? 'status-operational'
																	: point.type === 'LOG_POINT'
																	? 'status-present'
																	: point.type === 'ILT'
																	? 'status-absent'
																	: 'status-repair'
															}`}
															style={{ fontSize: '10px', padding: '2px 6px' }}
														>
															{point.type}
														</span>
													</div>
												</div>
											</div>
											<button
												className="btn btn-small btn-danger"
												onClick={() => onDeletePoint(point.id)}
												title={t('map.deletePoint')}
												style={{
													padding: '4px 8px',
													minWidth: 'unset',
													width: 'auto',
													flexShrink: 0,
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
												}}
											>
												<Trash2 size={14} />
											</button>
										</div>
										<div
											style={{
												display: 'grid',
												gridTemplateColumns: '1fr 1fr',
												gap: '8px',
												fontSize: '11px',
												fontFamily: 'monospace',
												backgroundColor: '#fff',
												padding: '8px',
												borderRadius: '4px',
												border: '1px solid #e5e7eb',
											}}
										>
											<div>
												<div
													style={{
														color: '#6b7280',
														fontSize: '10px',
														marginBottom: '2px',
													}}
												>
													WGS84
												</div>
												<div>{point.lat.toFixed(5)}</div>
												<div>{point.lng.toFixed(5)}</div>
											</div>
											<div>
												<div
													style={{
														color: '#6b7280',
														fontSize: '10px',
														marginBottom: '2px',
													}}
												>
													Swiss LV95
												</div>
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
		<div className="card" style={{ marginBottom: '16px' }}>
			<div className="card-header">
				<h2 className="card-title">{t('map.operationalPointsList')}</h2>
				<p>{t('map.allPointsDescription')}</p>
			</div>
			<table className="table">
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
								<td style={{ textAlign: 'center', padding: '8px' }}>
									<NATOSymbol type={point.type} size={32} />
								</td>
								<td>
									<strong>{point.name}</strong>
								</td>
								<td>
									<span
										className={`status ${
											point.type === 'EARL'
												? 'status-operational'
												: point.type === 'LOG_POINT'
												? 'status-present'
												: point.type === 'ILT'
												? 'status-absent'
												: 'status-repair'
										}`}
									>
										{point.type}
									</span>
								</td>
								<td>
									<div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
										<div>
											{t('map.lat')}: {point.lat.toFixed(6)}°
										</div>
										<div>
											{t('map.lng')}: {point.lng.toFixed(6)}°
										</div>
									</div>
								</td>
								<td>
									<div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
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
										className="btn btn-small btn-danger"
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
				<div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
					{t('map.noPointsLoaded')}
				</div>
			)}
		</div>
	);
}
