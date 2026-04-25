import { useTranslation } from 'react-i18next';
import { AlertTriangle, CalendarCheck, CheckCircle, Search, X } from 'lucide-react';
import { getCurrentLocale } from '../../i18n';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Vehicle, Trailer, VehicleBooking } from '../../types/transport';
import type { AvailabilityFormData, AvailabilityResult } from '../../hooks/transport/useAvailabilityCheck';

interface AvailabilityCheckModalProps {
	availabilityCheckVehicle: Vehicle | Trailer | null;
	availabilityForm: AvailabilityFormData;
	setAvailabilityForm: React.Dispatch<React.SetStateAction<AvailabilityFormData>>;
	availabilityResult: AvailabilityResult | null;
	onCheck: () => void;
	onClose: () => void;
	onBookVehicle?: (vehicle: Vehicle, form: AvailabilityFormData) => void;
}

export default function AvailabilityCheckModal({
	availabilityCheckVehicle,
	availabilityForm,
	setAvailabilityForm,
	availabilityResult,
	onCheck,
	onClose,
	onBookVehicle,
}: AvailabilityCheckModalProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	if (!availabilityCheckVehicle) return null;

	const isVehicle = 'vehicleType' in availabilityCheckVehicle;

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
				<div className="modal-header">
					<h2>
						<Search size={20} style={{ marginRight: '8px' }} />
						{t('transport.checkAvailability')}
					</h2>
					<button className="btn btn-icon" onClick={onClose}>
						<X size={20} />
					</button>
				</div>

				<div style={{ marginBottom: '16px' }}>
					<strong>{isVehicle ? t('transport.vehicle') : t('transport.trailer')}:</strong>{' '}
					{availabilityCheckVehicle.name} ({availabilityCheckVehicle.licensePlate})
				</div>

				{/* Date Range */}
				<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px' }}>
					<div className="form-group">
						<label className="form-label">{t('transport.startDate')}</label>
						<input
							type="date"
							className="form-input"
							value={availabilityForm.startDate}
							onChange={e => setAvailabilityForm(prev => ({ ...prev, startDate: e.target.value }))}
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('transport.endDate')}</label>
						<input
							type="date"
							className="form-input"
							value={availabilityForm.endDate}
							onChange={e => setAvailabilityForm(prev => ({ ...prev, endDate: e.target.value }))}
							min={availabilityForm.startDate}
						/>
					</div>
				</div>

				{/* Time Range */}
				<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px' }}>
					<div className="form-group">
						<label className="form-label">{t('transport.startTime')}</label>
						<input
							type="time"
							step="60"
							className="form-input"
							value={availabilityForm.startTime}
							onChange={e => {
								const newStartTime = e.target.value;
								if (
									availabilityForm.endTime &&
									newStartTime &&
									availabilityForm.startDate === availabilityForm.endDate
								) {
									const startM = parseInt(newStartTime.split(':')[0]) * 60 + parseInt(newStartTime.split(':')[1]);
									const endM = parseInt(availabilityForm.endTime.split(':')[0]) * 60 + parseInt(availabilityForm.endTime.split(':')[1]);
									if (endM <= startM) {
										setAvailabilityForm(prev => ({ ...prev, startTime: newStartTime, endTime: '' }));
										return;
									}
								}
								setAvailabilityForm(prev => ({ ...prev, startTime: newStartTime }));
							}}
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('transport.endTime')}</label>
						<input
							type="time"
							step="60"
							className="form-input"
							value={availabilityForm.endTime}
							onChange={e => {
								const newEndTime = e.target.value;
								if (
									newEndTime &&
									availabilityForm.startTime &&
									availabilityForm.startDate === availabilityForm.endDate
								) {
									const startM = parseInt(availabilityForm.startTime.split(':')[0]) * 60 + parseInt(availabilityForm.startTime.split(':')[1]);
									const endM = parseInt(newEndTime.split(':')[0]) * 60 + parseInt(newEndTime.split(':')[1]);
									if (endM <= startM) {
										alert(t('transport.endTimeAfterStartTime'));
										e.target.value = availabilityForm.endTime;
										return;
									}
								}
								setAvailabilityForm(prev => ({ ...prev, endTime: newEndTime }));
							}}
						/>
					</div>
				</div>

				<button className="btn btn-primary" onClick={onCheck} style={{ width: '100%', marginBottom: '16px' }}>
					<Search size={16} style={{ marginRight: '8px' }} />
					{t('transport.checkAvailability')}
				</button>

				{/* Result */}
				{availabilityResult && (
					<div
						style={{
							padding: '16px',
							background: availabilityResult.available ? 'rgba(40, 167, 69, 0.1)' : 'rgba(220, 53, 69, 0.1)',
							borderRadius: '8px',
							border: `1px solid ${availabilityResult.available ? 'var(--success)' : 'var(--danger)'}`,
						}}
					>
						{availabilityResult.available ? (
							<div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)' }}>
								<CheckCircle size={20} />
								<strong>{t('transport.vehicleAvailable')}</strong>
							</div>
						) : (
							<div>
								<div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)' }}>
									<AlertTriangle size={20} />
									<strong>{t('transport.vehicleHasConflicts')}</strong>
								</div>
								<ul style={{ marginTop: '12px', paddingLeft: '20px', fontSize: '14px' }}>
									{availabilityResult.conflicts.map((c: VehicleBooking) => {
										const bookerName = `${c.customName}${c.customUnit ? ` (${c.customUnit})` : ''}`;
										const locale = getCurrentLocale();
										return (
											<li key={c.id} style={{ marginBottom: '8px' }}>
												<strong>{new Date(c.startDate).toLocaleDateString(locale)}</strong>
												{c.startDate !== c.endDate && ` - ${new Date(c.endDate).toLocaleDateString(locale)}`}
												<br />
												{c.startTime} - {c.endTime} {t('common.by')} {bookerName}
												{c.purpose && (<><br /><em>{t('transport.purpose')}: {c.purpose}</em></>)}
											</li>
										);
									})}
								</ul>
							</div>
						)}
					</div>
				)}

				{/* Actions */}
				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
					<button className="btn btn-secondary" onClick={onClose}>
						{t('common.close')}
					</button>
					{availabilityResult?.available && isVehicle && onBookVehicle && (
						<button
							className="btn btn-primary"
							onClick={() => {
								onClose();
								onBookVehicle(availabilityCheckVehicle as Vehicle, availabilityForm);
							}}
						>
							<CalendarCheck size={16} style={{ marginRight: '8px' }} />
							{t('transport.bookThisTime')}
						</button>
					)}
				</div>
			</div>
		</div>
	);
}
