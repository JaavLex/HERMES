import { useTranslation } from 'react-i18next';
import { CheckCircle, Droplets, Edit2, Search, Trash2, Wrench } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Trailer } from '../../types/transport';

interface TrailerTableProps {
	trailers: Trailer[];
	onEdit: (trailer: Trailer) => void;
	onDelete: (id: string) => void;
	onToggleFunctional: (id: string, isFunctional: boolean) => void;
	onUpdateFuel: (id: string, currentFuel: number) => void;
	onCheckAvailability: (trailer: Trailer) => void;
}

function getTankerFuelPercentage(trailer: Trailer): number {
	if (!trailer.fuelCapacity || trailer.fuelCapacity === 0) return 0;
	return Math.round(((trailer.currentFuel || 0) / trailer.fuelCapacity) * 100);
}

function getTrailerTypeDisplay(trailer: Trailer, t: (key: string) => string): string {
	if (trailer.trailerType === 'OTHER' && trailer.customTrailerType) {
		return trailer.customTrailerType;
	}
	return t(`transport.trailerTypes.${trailer.trailerType}`) || trailer.trailerType;
}

export default function TrailerTable({
	trailers,
	onEdit,
	onDelete,
	onToggleFunctional,
	onUpdateFuel,
	onCheckAvailability,
}: TrailerTableProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	if (isMobile) {
		return (
			<div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px' }}>
				{trailers.map(trailer => (
					<div
						key={trailer.id}
						style={{
							background: 'var(--cream)',
							border: '1px solid var(--drab-light)',
							borderRadius: '8px',
							padding: '12px',
							opacity: trailer.isFunctional ? 1 : 0.7,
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
							<div>
								<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
									{trailer.trailerType === 'FUEL_TANKER' && (
										<Droplets size={14} color="var(--success)" />
									)}
									<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
										{trailer.licensePlate}
									</strong>
								</div>
								<div style={{ fontSize: '13px', color: 'var(--drab-medium)' }}>
									{trailer.name} • {getTrailerTypeDisplay(trailer, t)}
								</div>
							</div>
							<div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => onCheckAvailability(trailer)}
									title={t('transport.checkAvailability')}
									style={{ padding: '6px 8px' }}
								>
									<Search size={14} />
								</button>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => onEdit(trailer)}
									style={{ padding: '6px 8px' }}
								>
									<Edit2 size={14} />
								</button>
								<button
									className="btn btn-small btn-danger"
									onClick={() => onDelete(trailer.id)}
									style={{ padding: '6px 8px' }}
								>
									<Trash2 size={14} />
								</button>
							</div>
						</div>

						<div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
							<button
								className={`status ${trailer.isFunctional ? 'status-operational' : 'status-repair'}`}
								onClick={() => onToggleFunctional(trailer.id, !trailer.isFunctional)}
								style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
							>
								{trailer.isFunctional ? <CheckCircle size={12} /> : <Wrench size={12} />}
								{trailer.isFunctional ? t('transport.operational') : t('transport.inRepair')}
							</button>
							{trailer.isLogisticPlatoon && (
								<span
									style={{
										fontSize: '11px',
										padding: '3px 8px',
										background: 'var(--olive-dark)',
										color: 'white',
										borderRadius: '4px',
										fontWeight: 'bold',
									}}
								>
									LOG PLT
								</span>
							)}
						</div>

						{trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity && (
							<div style={{ marginBottom: '8px' }}>
								<div
									style={{
										fontSize: '12px',
										marginBottom: '4px',
										display: 'flex',
										justifyContent: 'space-between',
										alignItems: 'center',
									}}
								>
									<span>
										<Droplets size={12} style={{ marginRight: '4px' }} />
										{t('transport.fuelLevel')}
									</span>
									<span>
										{trailer.currentFuel || 0}L / {trailer.fuelCapacity}L (
										{getTankerFuelPercentage(trailer)}%)
									</span>
								</div>
								<div
									style={{
										width: '100%',
										height: '8px',
										background: 'var(--border-color)',
										borderRadius: '4px',
										overflow: 'hidden',
									}}
								>
									<div
										style={{
											width: `${getTankerFuelPercentage(trailer)}%`,
											height: '100%',
											background:
												getTankerFuelPercentage(trailer) > 75
													? 'var(--success)'
													: getTankerFuelPercentage(trailer) > 25
													? 'var(--warning)'
													: 'var(--error)',
											transition: 'width 0.3s ease',
										}}
									/>
								</div>
								<div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
									<span style={{ fontSize: '12px' }}>{t('transport.quickUpdate')}:</span>
									<input
										type="number"
										style={{ width: '80px', padding: '4px 8px', fontSize: '12px', border: '1px solid var(--border-color)', borderRadius: '4px' }}
										placeholder="L"
										max={trailer.fuelCapacity}
										onBlur={e => {
											const value = parseFloat(e.target.value);
											if (!isNaN(value) && value >= 0 && value <= trailer.fuelCapacity!) {
												onUpdateFuel(trailer.id, value);
												e.target.value = '';
											}
										}}
										onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
									/>
								</div>
							</div>
						)}

						{trailer.notes && (
							<div style={{ fontSize: '12px', color: 'var(--drab-medium)', marginTop: '8px', fontStyle: 'italic' }}>
								{trailer.notes}
							</div>
						)}
					</div>
				))}
				{trailers.length === 0 && (
					<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
						{t('transport.noTrailersRegistered')}
					</div>
				)}
			</div>
		);
	}

	return (
		<table className="table">
			<thead>
				<tr>
					<th>{t('transport.licensePlate')}</th>
					<th>{t('common.name')}</th>
					<th>{t('transport.type')}</th>
					<th>{t('transport.maxPalettes')}</th>
					<th>{t('transport.maxJerrycans')}</th>
					<th>{t('common.status')}</th>
					<th>{t('transport.fuelLevel')}</th>
					<th>{t('transport.quickUpdate')}</th>
					<th>{t('common.notes')}</th>
					<th>{t('common.actions')}</th>
				</tr>
			</thead>
			<tbody>
				{trailers.map(trailer => (
					<tr key={trailer.id} style={{ opacity: trailer.isFunctional ? 1 : 0.7 }}>
						<td>
							<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
								{trailer.licensePlate}
							</strong>
						</td>
						<td>
							<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
								{trailer.trailerType === 'FUEL_TANKER' && (
									<Droplets size={14} color="var(--success)" />
								)}
								{trailer.name}
							</div>
						</td>
						<td>{getTrailerTypeDisplay(trailer, t)}</td>
						<td style={{ fontSize: '12px' }}>{trailer.maxPalettes || '-'}</td>
						<td style={{ fontSize: '12px' }}>{trailer.maxJerrycans || '-'}</td>
						<td>
							<button
								className={`status ${trailer.isFunctional ? 'status-operational' : 'status-repair'}`}
								onClick={() => onToggleFunctional(trailer.id, !trailer.isFunctional)}
								style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
							>
								{trailer.isFunctional ? <CheckCircle size={12} /> : <Wrench size={12} />}
								{trailer.isFunctional ? t('transport.operational') : t('transport.inRepair')}
							</button>
						</td>
						<td>
							{trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity ? (
								<div>
									<div style={{ fontSize: '12px', marginBottom: '4px' }}>
										{trailer.currentFuel || 0}L / {trailer.fuelCapacity}L ({getTankerFuelPercentage(trailer)}%)
									</div>
									<div style={{ width: '100px', height: '8px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
										<div
											style={{
												width: `${getTankerFuelPercentage(trailer)}%`,
												height: '100%',
												background:
													getTankerFuelPercentage(trailer) > 75
														? 'var(--success)'
														: getTankerFuelPercentage(trailer) > 25
														? 'var(--warning)'
														: 'var(--error)',
												transition: 'width 0.3s ease',
											}}
										/>
									</div>
								</div>
							) : (
								<span style={{ opacity: 0.5 }}>N/A</span>
							)}
						</td>
						<td>
							{trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity && (
								<div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
									<Droplets size={12} color="var(--success)" />
									<input
										type="number"
										style={{ width: '70px', padding: '2px 4px', fontSize: '12px', border: '1px solid var(--border-color)', borderRadius: '4px' }}
										placeholder={t('common.liters')}
										max={trailer.fuelCapacity}
										onBlur={e => {
											const value = parseFloat(e.target.value);
											if (!isNaN(value) && value >= 0 && value <= trailer.fuelCapacity!) {
												onUpdateFuel(trailer.id, value);
												e.target.value = '';
											}
										}}
										onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
									/>
								</div>
							)}
						</td>
						<td>
							{trailer.notes ? (
								<div style={{ fontSize: '12px', maxWidth: '200px' }}>{trailer.notes}</div>
							) : (
								<span style={{ opacity: 0.5 }}>-</span>
							)}
						</td>
						<td>
							<div style={{ display: 'flex', gap: '8px' }}>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => onCheckAvailability(trailer)}
									title={t('transport.checkAvailability')}
								>
									<Search size={12} />
								</button>
								<button className="btn btn-small btn-secondary" onClick={() => onEdit(trailer)}>
									<Edit2 size={12} />
								</button>
								<button className="btn btn-small btn-danger" onClick={() => onDelete(trailer.id)}>
									<Trash2 size={12} />
								</button>
							</div>
						</td>
					</tr>
				))}
				{trailers.length === 0 && (
					<tr>
						<td colSpan={10} style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
							{t('transport.noTrailersRegistered')}
						</td>
					</tr>
				)}
			</tbody>
		</table>
	);
}
