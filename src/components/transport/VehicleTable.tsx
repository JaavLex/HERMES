import { useTranslation } from 'react-i18next';
import { CheckCircle, Droplets, Edit2, Fuel, Trash2, Wrench } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Vehicle } from '../../types/transport';

interface VehicleTableProps {
	vehicles: Vehicle[];
	onEdit: (vehicle: Vehicle) => void;
	onDelete: (id: string) => void;
	onToggleFunctional: (id: string, isFunctional: boolean) => void;
	onUpdateFuel: (id: string, currentFuel: number) => void;
}

function getFuelPercentage(vehicle: Vehicle): number {
	if (!vehicle.fuelCapacity || vehicle.fuelCapacity === 0) return 0;
	return Math.round((vehicle.currentFuel / vehicle.fuelCapacity) * 100);
}

export default function VehicleTable({
	vehicles,
	onEdit,
	onDelete,
	onToggleFunctional,
	onUpdateFuel,
}: VehicleTableProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	if (isMobile) {
		return (
			<div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px' }}>
				{vehicles.map(vehicle => (
					<div
						key={vehicle.id}
						style={{
							background: 'var(--cream)',
							border: '1px solid var(--drab-light)',
							borderRadius: '8px',
							padding: '12px',
							opacity: vehicle.isFunctional ? 1 : 0.7,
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
								<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
									{vehicle.licensePlate}
								</strong>
								<div style={{ fontSize: '13px', color: 'var(--drab-medium)' }}>
									{vehicle.name} • {vehicle.vehicleType}
								</div>
							</div>
							<div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => onEdit(vehicle)}
									style={{ padding: '6px 8px' }}
								>
									<Edit2 size={14} />
								</button>
								<button
									className="btn btn-small btn-danger"
									onClick={() => onDelete(vehicle.id)}
									style={{ padding: '6px 8px' }}
								>
									<Trash2 size={14} />
								</button>
							</div>
						</div>

						<div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
							<button
								className={`status ${vehicle.isFunctional ? 'status-operational' : 'status-repair'}`}
								onClick={() => onToggleFunctional(vehicle.id, !vehicle.isFunctional)}
								style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
							>
								{vehicle.isFunctional ? <CheckCircle size={12} /> : <Wrench size={12} />}
								{vehicle.isFunctional ? t('transport.operational') : t('transport.inRepair')}
							</button>
							{vehicle.isLogisticPlatoon && (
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

						{vehicle.isFuelTanker && vehicle.fuelSupplyCapacity && (
							<div style={{ marginBottom: '8px', fontSize: '12px' }}>
								<Fuel size={12} style={{ marginRight: '4px' }} />
								Supply: {vehicle.currentFuelSupply || 0}L / {vehicle.fuelSupplyCapacity}L ({Math.round(((vehicle.currentFuelSupply || 0) / vehicle.fuelSupplyCapacity) * 100)}%)
							</div>
						)}

						<div style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
							<Droplets size={12} />
							Fuel: {getFuelPercentage(vehicle)}% ({vehicle.currentFuel}L / {vehicle.fuelCapacity}L)
						</div>

						<div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
							<span style={{ fontSize: '12px' }}>{t('transport.quickUpdate')}:</span>
							<input
								type="number"
								style={{ width: '80px', padding: '4px 8px', fontSize: '12px', border: '1px solid var(--border-color)', borderRadius: '4px' }}
								placeholder="L"
								max={vehicle.fuelCapacity}
								onBlur={e => {
									const value = parseFloat(e.target.value);
									if (!isNaN(value) && value >= 0 && value <= vehicle.fuelCapacity) {
										onUpdateFuel(vehicle.id, value);
										e.target.value = '';
									}
								}}
								onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
							/>
						</div>

						{vehicle.notes && (
							<div style={{ fontSize: '12px', color: 'var(--drab-medium)', marginTop: '8px', fontStyle: 'italic' }}>
								{vehicle.notes}
							</div>
						)}
					</div>
				))}
				{vehicles.length === 0 && (
					<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
						{t('transport.noVehiclesRegistered')}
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
					<th>{t('transport.weightCapacity')}</th>
					<th>{t('transport.maxPalettes')}</th>
					<th>{t('transport.passengerCapacity')}</th>
					<th>{t('transport.litersPerMinute')}</th>
					<th>{t('common.status')}</th>
					<th>{t('transport.fuelLevel')}</th>
					<th>{t('transport.quickUpdate')}</th>
					<th>{t('common.notes')}</th>
					<th>{t('common.actions')}</th>
				</tr>
			</thead>
			<tbody>
				{vehicles.map(vehicle => (
					<tr key={vehicle.id} style={{ opacity: vehicle.isFunctional ? 1 : 0.7 }}>
						<td>
							<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
								{vehicle.licensePlate}
							</strong>
						</td>
						<td>{vehicle.name}</td>
						<td>{vehicle.vehicleType}</td>
						<td style={{ textAlign: 'center' }}>
							{vehicle.weightCapacity ? `${vehicle.weightCapacity} kg` : '-'}
						</td>
						<td style={{ textAlign: 'center' }}>{vehicle.maxPalettes || '-'}</td>
						<td style={{ textAlign: 'center' }}>{vehicle.passengerCapacity || '-'}</td>
						<td style={{ textAlign: 'center' }}>
							{vehicle.isFuelTanker && vehicle.litersPerMinute ? `${vehicle.litersPerMinute}` : '-'}
						</td>
						<td>
							<button
								className={`status ${vehicle.isFunctional ? 'status-operational' : 'status-repair'}`}
								onClick={() => onToggleFunctional(vehicle.id, !vehicle.isFunctional)}
								style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
							>
								{vehicle.isFunctional ? <CheckCircle size={12} /> : <Wrench size={12} />}
								{vehicle.isFunctional ? t('transport.operational') : t('transport.inRepair')}
							</button>
						</td>
						<td>
							<div style={{ fontSize: '12px' }}>
								{getFuelPercentage(vehicle)}% ({vehicle.currentFuel}L / {vehicle.fuelCapacity}L)
							</div>
						</td>
						<td>
							<input
								type="number"
								style={{ width: '70px', padding: '2px 4px', fontSize: '12px', border: '1px solid var(--border-color)', borderRadius: '4px' }}
								placeholder="L"
								max={vehicle.fuelCapacity}
								onBlur={e => {
									const value = parseFloat(e.target.value);
									if (!isNaN(value) && value >= 0 && value <= vehicle.fuelCapacity) {
										onUpdateFuel(vehicle.id, value);
										e.target.value = '';
									}
								}}
								onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
							/>
						</td>
						<td>
							{vehicle.notes ? (
								<div style={{ fontSize: '12px', maxWidth: '150px' }}>{vehicle.notes}</div>
							) : (
								<span style={{ opacity: 0.5 }}>-</span>
							)}
						</td>
						<td>
							<div style={{ display: 'flex', gap: '8px' }}>
								<button className="btn btn-small btn-secondary" onClick={() => onEdit(vehicle)}>
									<Edit2 size={12} />
								</button>
								<button className="btn btn-small btn-danger" onClick={() => onDelete(vehicle.id)}>
									<Trash2 size={12} />
								</button>
							</div>
						</td>
					</tr>
				))}
				{vehicles.length === 0 && (
					<tr>
						<td colSpan={12} style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
							{t('transport.noVehiclesRegistered')}
						</td>
					</tr>
				)}
			</tbody>
		</table>
	);
}
