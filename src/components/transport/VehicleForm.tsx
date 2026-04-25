import { useTranslation } from 'react-i18next';
import { Building2, Fuel, Shield } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Vehicle } from '../../types/transport';

interface VehicleFormProps {
	editingItem: Vehicle | null;
	vehicleForm: Partial<Vehicle>;
	setVehicleForm: React.Dispatch<React.SetStateAction<Partial<Vehicle>>>;
	onSubmit: (e: React.FormEvent) => void;
	onCancel: () => void;
}

export default function VehicleForm({
	editingItem,
	vehicleForm,
	setVehicleForm,
	onSubmit,
	onCancel,
}: VehicleFormProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	return (
		<div className="card" style={{ marginBottom: '20px' }}>
			<div className="card-header">
				<h2 className="card-title">
					{editingItem ? t('transport.editVehicle') : t('transport.addNewVehicle')}
				</h2>
			</div>
			<form onSubmit={onSubmit}>
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
						gap: '16px',
					}}
				>
					<div className="form-group">
						<label className="form-label">{t('transport.licensePlate')} *</label>
						<input
							type="text"
							className="form-input"
							value={vehicleForm.licensePlate || ''}
							onChange={e =>
								setVehicleForm(prev => ({ ...prev, licensePlate: e.target.value }))
							}
							placeholder="M 123 456"
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('transport.vehicleName')} *</label>
						<input
							type="text"
							className="form-input"
							value={vehicleForm.name || ''}
							onChange={e =>
								setVehicleForm(prev => ({ ...prev, name: e.target.value }))
							}
							placeholder="Duro-01"
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('transport.vehicleType')} *</label>
						<input
							type="text"
							className="form-input"
							value={vehicleForm.vehicleType || ''}
							onChange={e =>
								setVehicleForm(prev => ({ ...prev, vehicleType: e.target.value }))
							}
							placeholder={t('transport.vehicleTypePlaceholder')}
							required
						/>
					</div>
				</div>

				<div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
					<div className="form-group">
						<label className="form-label">{t('common.status')}</label>
						<select
							className="form-select"
							value={vehicleForm.isFunctional ? 'true' : 'false'}
							onChange={e =>
								setVehicleForm(prev => ({
									...prev,
									isFunctional: e.target.value === 'true',
								}))
							}
						>
							<option value="true">{t('transport.operational')}</option>
							<option value="false">{t('transport.inRepair')}</option>
						</select>
					</div>
				</div>

				{/* Capacity Section */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
						gap: '16px',
						marginTop: '16px',
						padding: '16px',
						background: 'rgba(100, 149, 237, 0.1)',
						borderRadius: '8px',
						border: '1px solid var(--border-color)',
					}}
				>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">{t('transport.weightCapacity')}</label>
						<input
							type="number"
							className="form-input"
							value={vehicleForm.weightCapacity || ''}
							onChange={e =>
								setVehicleForm(prev => ({
									...prev,
									weightCapacity: e.target.value ? parseFloat(e.target.value) : undefined,
								}))
							}
							placeholder="e.g., 2000"
							step="1"
						/>
						<small style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
							{t('transport.weightCapacityUnit')}
						</small>
					</div>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">{t('transport.maxPalettes')}</label>
						<input
							type="number"
							className="form-input"
							value={vehicleForm.maxPalettes || ''}
							onChange={e =>
								setVehicleForm(prev => ({
									...prev,
									maxPalettes: e.target.value ? parseInt(e.target.value) : undefined,
								}))
							}
							placeholder="e.g., 4"
							min="0"
						/>
					</div>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">{t('transport.passengerCapacity')}</label>
						<input
							type="number"
							className="form-input"
							value={vehicleForm.passengerCapacity || ''}
							onChange={e =>
								setVehicleForm(prev => ({
									...prev,
									passengerCapacity: e.target.value ? parseInt(e.target.value) : undefined,
								}))
							}
							placeholder="e.g., 9"
							min="1"
						/>
						<small style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
							{t('transport.passengerCapacityHint')}
						</small>
					</div>
				</div>

				{/* Owner and Log Platoon fields */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
						gap: '16px',
						marginTop: '16px',
						padding: '16px',
						background: 'rgba(139, 69, 19, 0.1)',
						borderRadius: '8px',
						border: '1px solid var(--olive-light)',
					}}
				>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">
							<Building2 size={14} style={{ marginRight: '6px' }} />
							{t('transport.ownerUnit')}
						</label>
						<input
							type="text"
							className="form-input"
							value={vehicleForm.ownerUnit || ''}
							onChange={e =>
								setVehicleForm(prev => ({ ...prev, ownerUnit: e.target.value }))
							}
							placeholder={t('transport.ownerUnitPlaceholder')}
						/>
					</div>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">
							<Shield size={14} style={{ marginRight: '6px' }} />
							{t('transport.logPlatoonVehicle')}
						</label>
						<div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
							<label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
								<input
									type="checkbox"
									checked={vehicleForm.isLogisticPlatoon || false}
									onChange={e =>
										setVehicleForm(prev => ({ ...prev, isLogisticPlatoon: e.target.checked }))
									}
									style={{ width: '18px', height: '18px' }}
								/>
								<span>{t('transport.markAsLogPlatoon')}</span>
							</label>
						</div>
					</div>
				</div>

				{/* Fuel Tanker Section */}
				<div
					style={{
						marginTop: '16px',
						padding: '16px',
						background: 'rgba(220, 180, 50, 0.1)',
						borderRadius: '8px',
						border: '1px solid var(--olive-light)',
					}}
				>
					<div className="form-group" style={{ marginBottom: '12px' }}>
						<label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
							<input
								type="checkbox"
								checked={vehicleForm.isFuelTanker || false}
								onChange={e =>
									setVehicleForm(prev => ({ ...prev, isFuelTanker: e.target.checked }))
								}
								style={{ width: '18px', height: '18px' }}
							/>
							<Fuel size={14} style={{ marginRight: '6px' }} />
							<span>{t('transport.isFuelTanker')}</span>
						</label>
					</div>

					{vehicleForm.isFuelTanker && (
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group" style={{ marginBottom: 0 }}>
								<label className="form-label">{t('transport.fuelSupplyCapacity')}</label>
								<input
									type="number"
									className="form-input"
									value={vehicleForm.fuelSupplyCapacity || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											fuelSupplyCapacity: parseFloat(e.target.value),
										}))
									}
									placeholder="e.g., 5000"
									step="0.1"
								/>
							</div>
							<div className="form-group" style={{ marginBottom: 0 }}>
								<label className="form-label">{t('transport.currentFuelSupply')}</label>
								<input
									type="number"
									className="form-input"
									value={vehicleForm.currentFuelSupply || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											currentFuelSupply: parseFloat(e.target.value),
										}))
									}
									placeholder="e.g., 3000"
									step="0.1"
								/>
							</div>
							<div className="form-group" style={{ marginBottom: 0 }}>
								<label className="form-label">{t('transport.litersPerMinute')}</label>
								<input
									type="number"
									className="form-input"
									value={vehicleForm.litersPerMinute || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											litersPerMinute: e.target.value ? parseFloat(e.target.value) : undefined,
										}))
									}
									placeholder="e.g., 120"
									step="0.1"
								/>
								<small style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
									{t('transport.litersPerMinuteHint')}
								</small>
							</div>
						</div>
					)}
				</div>

				<div className="form-group" style={{ marginTop: '16px' }}>
					<label className="form-label">{t('common.notes')}</label>
					<textarea
						className="form-textarea"
						value={vehicleForm.notes || ''}
						onChange={e =>
							setVehicleForm(prev => ({ ...prev, notes: e.target.value }))
						}
						placeholder={t('transport.notesPlaceholder')}
					/>
				</div>

				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
					<button type="button" className="btn btn-secondary" onClick={onCancel}>
						{t('common.cancel')}
					</button>
					<button type="submit" className="btn btn-primary">
						{editingItem ? t('transport.updateVehicle') : t('transport.addVehicle')}
					</button>
				</div>
			</form>
		</div>
	);
}
