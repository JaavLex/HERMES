import { useTranslation } from 'react-i18next';
import { Droplets, Shield } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Trailer, TrailerType } from '../../types/transport';

interface TrailerFormProps {
	editingItem: Trailer | null;
	trailerForm: Partial<Trailer>;
	setTrailerForm: React.Dispatch<React.SetStateAction<Partial<Trailer>>>;
	onSubmit: (e: React.FormEvent) => void;
	onCancel: () => void;
}

export default function TrailerForm({
	editingItem,
	trailerForm,
	setTrailerForm,
	onSubmit,
	onCancel,
}: TrailerFormProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	return (
		<div className="card" style={{ marginBottom: '20px' }}>
			<div className="card-header">
				<h2 className="card-title">
					{editingItem ? t('transport.editTrailer') : t('transport.addTrailer')}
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
							value={trailerForm.licensePlate || ''}
							onChange={e =>
								setTrailerForm(prev => ({ ...prev, licensePlate: e.target.value }))
							}
							placeholder="M 111 000"
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('transport.trailerName')} *</label>
						<input
							type="text"
							className="form-input"
							value={trailerForm.name || ''}
							onChange={e =>
								setTrailerForm(prev => ({ ...prev, name: e.target.value }))
							}
							placeholder={t('transport.trailerNamePlaceholder')}
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('transport.trailerType')} *</label>
						<select
							className="form-select"
							value={trailerForm.trailerType || 'CARGO'}
							onChange={e => {
								const newType = e.target.value as TrailerType;
								setTrailerForm(prev => ({
									...prev,
									trailerType: newType,
									fuelCapacity: newType === 'FUEL_TANKER' ? prev.fuelCapacity || 5000 : undefined,
									currentFuel: newType === 'FUEL_TANKER' ? prev.currentFuel || 0 : undefined,
								}));
							}}
							required
						>
							{(['FUEL_TANKER', 'CARGO', 'KITCHEN', 'GENERATOR', 'OTHER'] as const).map(key => (
								<option key={key} value={key}>
									{t(`transport.trailerTypes.${key}`)}
								</option>
							))}
						</select>
					</div>
					{trailerForm.trailerType === 'OTHER' && (
						<div className="form-group">
							<label className="form-label">{t('transport.customType')} *</label>
							<input
								type="text"
								className="form-input"
								value={trailerForm.customTrailerType || ''}
								onChange={e =>
									setTrailerForm(prev => ({ ...prev, customTrailerType: e.target.value }))
								}
								placeholder={t('transport.customTypePlaceholder')}
								required
							/>
						</div>
					)}
				</div>

				{/* Fuel Tanker specific fields */}
				{trailerForm.trailerType === 'FUEL_TANKER' && (
					<div
						style={{
							display: 'grid',
							gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
							gap: '16px',
							marginTop: '16px',
							padding: '16px',
							background: 'rgba(76, 175, 80, 0.1)',
							borderRadius: '8px',
							border: '1px solid var(--success)',
						}}
					>
						<div
							style={{
								gridColumn: '1 / -1',
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								marginBottom: '8px',
							}}
						>
							<Droplets size={20} color="var(--success)" />
							<strong style={{ color: 'var(--success)' }}>
								{t('transport.fuelTankerConfiguration')}
							</strong>
							<span style={{ fontSize: '12px', opacity: 0.7 }}>
								({t('transport.createsLinkedSupplyItem')})
							</span>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.fuelCapacityLabel')} *</label>
							<input
								type="number"
								className="form-input"
								value={trailerForm.fuelCapacity || ''}
								onChange={e =>
									setTrailerForm(prev => ({
										...prev,
										fuelCapacity: parseFloat(e.target.value) || 0,
									}))
								}
								placeholder="5000"
								required
							/>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.currentFuelLabel')}</label>
							<input
								type="number"
								className="form-input"
								value={trailerForm.currentFuel || ''}
								onChange={e =>
									setTrailerForm(prev => ({
										...prev,
										currentFuel: parseFloat(e.target.value) || 0,
									}))
								}
								placeholder="0"
								max={trailerForm.fuelCapacity}
							/>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.fillPercentage')}</label>
							<div
								style={{
									padding: '10px',
									background: 'var(--bg-primary)',
									borderRadius: '4px',
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<div
									style={{
										flex: 1,
										height: '8px',
										background: 'var(--border-color)',
										borderRadius: '4px',
										overflow: 'hidden',
									}}
								>
									<div
										style={{
											width: `${
												trailerForm.fuelCapacity
													? Math.round(
															((trailerForm.currentFuel || 0) / trailerForm.fuelCapacity) * 100
													  )
													: 0
											}%`,
											height: '100%',
											background: 'var(--success)',
											transition: 'width 0.3s ease',
										}}
									/>
								</div>
								<span style={{ fontWeight: 'bold', minWidth: '40px' }}>
									{trailerForm.fuelCapacity
										? Math.round(
												((trailerForm.currentFuel || 0) / trailerForm.fuelCapacity) * 100
										  )
										: 0}
									%
								</span>
							</div>
						</div>
					</div>
				)}

				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
						gap: '16px',
						marginTop: '16px',
					}}
				>
					<div className="form-group">
						<label className="form-label">{t('common.status')}</label>
						<select
							className="form-select"
							value={trailerForm.isFunctional ? 'true' : 'false'}
							onChange={e =>
								setTrailerForm(prev => ({
									...prev,
									isFunctional: e.target.value === 'true',
								}))
							}
						>
							<option value="true">{t('transport.operational')}</option>
							<option value="false">{t('transport.inRepair')}</option>
						</select>
					</div>
					<div className="form-group">
						<label className="form-label">
							<Shield size={14} style={{ marginRight: '6px' }} />
							{t('transport.logPlatoonTrailer')}
						</label>
						<div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
							<label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
								<input
									type="checkbox"
									checked={trailerForm.isLogisticPlatoon || false}
									onChange={e =>
										setTrailerForm(prev => ({ ...prev, isLogisticPlatoon: e.target.checked }))
									}
									style={{ width: '18px', height: '18px' }}
								/>
								<span>{t('transport.markAsLogPlatoonTrailer')}</span>
							</label>
						</div>
					</div>
				</div>

				{/* Trailer Capacity Section */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
						gap: '16px',
						marginTop: '16px',
						padding: '16px',
						background: 'rgba(100, 149, 237, 0.1)',
						borderRadius: '8px',
						border: '1px solid var(--border-color)',
					}}
				>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">{t('transport.maxPalettes')}</label>
						<input
							type="number"
							className="form-input"
							value={trailerForm.maxPalettes || ''}
							onChange={e =>
								setTrailerForm(prev => ({
									...prev,
									maxPalettes: e.target.value ? parseInt(e.target.value) : undefined,
								}))
							}
							placeholder="e.g., 2"
							min="0"
						/>
					</div>
					<div className="form-group" style={{ marginBottom: 0 }}>
						<label className="form-label">{t('transport.maxJerrycans')}</label>
						<input
							type="number"
							className="form-input"
							value={trailerForm.maxJerrycans || ''}
							onChange={e =>
								setTrailerForm(prev => ({
									...prev,
									maxJerrycans: e.target.value ? parseInt(e.target.value) : undefined,
								}))
							}
							placeholder="e.g., 20"
							min="0"
						/>
						<small style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
							{t('transport.maxJerrycansHint')}
						</small>
					</div>
				</div>

				<div className="form-group" style={{ marginTop: '16px' }}>
					<label className="form-label">{t('common.notes')}</label>
					<input
						type="text"
						className="form-input"
						value={trailerForm.notes || ''}
						onChange={e =>
							setTrailerForm(prev => ({ ...prev, notes: e.target.value }))
						}
						placeholder={t('transport.trailerNotesPlaceholder')}
					/>
				</div>

				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
					<button type="button" className="btn btn-secondary" onClick={onCancel}>
						{t('common.cancel')}
					</button>
					<button type="submit" className="btn btn-primary">
						{editingItem ? t('transport.updateTrailer') : t('transport.addTrailer')}
					</button>
				</div>
			</form>
		</div>
	);
}
