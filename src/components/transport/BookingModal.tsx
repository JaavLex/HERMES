import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../../i18n';
import { AlertTriangle, CalendarCheck, X } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../../types/transport';
import type { BookingFormData } from '../../hooks/transport/useVehicleBookings';

interface BookingModalProps {
	editingBooking: VehicleBooking | null;
	bookingForm: BookingFormData;
	setBookingForm: React.Dispatch<React.SetStateAction<BookingFormData>>;
	bookingConflicts: VehicleBooking[];
	vehicles: Vehicle[];
	trailers: Trailer[];
	getAvailableVehicles: (startDate: string, endDate: string, startTime: string, endTime: string, excludeId?: string) => Vehicle[];
	getAvailableTrailers: (trailers: Trailer[], allTrailerBookings: TrailerBooking[], startDate: string, endDate: string, startTime: string, endTime: string, excludeId?: string) => Trailer[];
	allTrailerBookings: TrailerBooking[];
	onSubmit: (e: React.FormEvent) => void;
	onClose: () => void;
	onDelete: (id: string) => void;
}

export default function BookingModal({
	editingBooking,
	bookingForm,
	setBookingForm,
	bookingConflicts,
	trailers,
	getAvailableVehicles,
	getAvailableTrailers,
	allTrailerBookings,
	onSubmit,
	onClose,
	onDelete,
}: BookingModalProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const locale = getCurrentLocale();

	const availVehicles = getAvailableVehicles(
		bookingForm.startDate,
		bookingForm.endDate,
		bookingForm.startTime,
		bookingForm.endTime,
		editingBooking?.id
	);

	const availTrailers = getAvailableTrailers(
		trailers,
		allTrailerBookings as TrailerBooking[],
		bookingForm.startDate,
		bookingForm.endDate,
		bookingForm.startTime,
		bookingForm.endTime
	);

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
				<div className="modal-header">
					<h2>
						<CalendarCheck size={20} style={{ marginRight: '8px' }} />
						{editingBooking
							? t('transport.editBooking')
							: bookingForm.bookingType === 'trailer'
							? t('transport.newTrailerBooking')
							: t('transport.newVehicleBooking')}
					</h2>
					<button className="btn btn-icon" onClick={onClose}>
						<X size={20} />
					</button>
				</div>

				<form onSubmit={onSubmit}>
					{/* Booking Type Toggle */}
					{!editingBooking && (
						<div className="form-group">
							<label className="form-label">{t('transport.bookingType')} *</label>
							<div style={{ display: 'flex', gap: '12px' }}>
								<button
									type="button"
									className={`btn ${bookingForm.bookingType === 'vehicle' ? 'btn-primary' : 'btn-secondary'}`}
									onClick={() => setBookingForm(prev => ({ ...prev, bookingType: 'vehicle', vehicleId: '', trailerId: '' }))}
									style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
								>
									{t('transport.vehicle')}
								</button>
								<button
									type="button"
									className={`btn ${bookingForm.bookingType === 'trailer' ? 'btn-primary' : 'btn-secondary'}`}
									onClick={() => setBookingForm(prev => ({ ...prev, bookingType: 'trailer', vehicleId: '', trailerId: '' }))}
									style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
								>
									{t('transport.trailer')}
								</button>
							</div>
						</div>
					)}

					{/* Vehicle Selection */}
					{bookingForm.bookingType === 'vehicle' && (
						<div className="form-group">
							<label className="form-label">{t('transport.vehicle')} *</label>
							<select
								className="form-select"
								value={bookingForm.vehicleId}
								onChange={e => setBookingForm(prev => ({ ...prev, vehicleId: e.target.value }))}
								required
								disabled={!!editingBooking}
							>
								<option value="">{t('transport.selectAVehicle')}</option>
								{availVehicles.map(v => (
									<option key={v.id} value={v.id}>
										{v.licensePlate} - {v.name} ({v.vehicleType}){v.isLogisticPlatoon ? ' [Log Plt]' : ''}
									</option>
								))}
							</select>
						</div>
					)}

					{/* Trailer Selection */}
					{bookingForm.bookingType === 'trailer' && (
						<div className="form-group">
							<label className="form-label">{t('transport.trailer')} *</label>
							<select
								className="form-select"
								value={bookingForm.trailerId}
								onChange={e => setBookingForm(prev => ({ ...prev, trailerId: e.target.value }))}
								required
							>
								<option value="">{t('transport.selectATrailer')}</option>
								{availTrailers.map(tr => (
									<option key={tr.id} value={tr.id}>
										{tr.licensePlate} - {tr.name} ({tr.trailerType})
									</option>
								))}
							</select>
						</div>
					)}

					{/* Date Range */}
					<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
						<div className="form-group">
							<label className="form-label">{t('transport.startDate')} *</label>
							<input
								type="date"
								className="form-input"
								value={bookingForm.startDate}
								onChange={e => {
									const newStartDate = e.target.value;
									setBookingForm(prev => ({
										...prev,
										startDate: newStartDate,
										endDate: newStartDate > prev.endDate ? newStartDate : prev.endDate,
									}));
								}}
								required
							/>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.endDate')} *</label>
							<input
								type="date"
								className="form-input"
								value={bookingForm.endDate}
								onChange={e => setBookingForm(prev => ({ ...prev, endDate: e.target.value }))}
								min={bookingForm.startDate}
								required
							/>
						</div>
					</div>

					{/* Time Range */}
					<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px' }}>
						<div className="form-group">
							<label className="form-label">{t('transport.startTime')} *</label>
							<input
								type="time"
								step="60"
								className="form-input"
								value={bookingForm.startTime}
								onChange={e => {
									const newStartTime = e.target.value;
									setBookingForm(prev => {
										let endTime = prev.endTime;
										if (endTime && newStartTime && prev.startDate === prev.endDate) {
											const sm = parseInt(newStartTime.split(':')[0]) * 60 + parseInt(newStartTime.split(':')[1]);
											const em = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
											if (em <= sm) endTime = '';
										}
										return { ...prev, startTime: newStartTime, endTime };
									});
								}}
								required
							/>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.endTime')} *</label>
							<input
								type="time"
								step="60"
								className="form-input"
								value={bookingForm.endTime}
								onChange={e => {
									const newEndTime = e.target.value;
									if (newEndTime && bookingForm.startTime && bookingForm.startDate === bookingForm.endDate) {
										const sm = parseInt(bookingForm.startTime.split(':')[0]) * 60 + parseInt(bookingForm.startTime.split(':')[1]);
										const em = parseInt(newEndTime.split(':')[0]) * 60 + parseInt(newEndTime.split(':')[1]);
										if (em <= sm) {
											alert('End time must be after start time when booking is on the same day.');
											e.target.value = bookingForm.endTime;
											return;
										}
									}
									setBookingForm(prev => ({ ...prev, endTime: newEndTime }));
								}}
								required
							/>
						</div>
					</div>

					{/* External Booker Info */}
					<div className="form-group">
						<label className="form-label">{t('transport.externalUnitPerson')} *</label>
						<div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
							{t('transport.externalBookingsNote')}
						</div>
						<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
							<input
								type="text"
								className="form-input"
								placeholder={t('transport.nameUnitPlaceholder')}
								value={bookingForm.customName}
								onChange={e => setBookingForm(prev => ({ ...prev, customName: e.target.value }))}
								required
							/>
							<input
								type="text"
								className="form-input"
								placeholder={t('transport.companyUnitPlaceholder')}
								value={bookingForm.customUnit}
								onChange={e => setBookingForm(prev => ({ ...prev, customUnit: e.target.value }))}
							/>
						</div>
					</div>

					{/* Purpose */}
					<div className="form-group">
						<label className="form-label">{t('transport.purpose')}</label>
						<input
							type="text"
							className="form-input"
							value={bookingForm.purpose}
							onChange={e => setBookingForm(prev => ({ ...prev, purpose: e.target.value }))}
							placeholder={t('transport.purposePlaceholder')}
						/>
					</div>

					{/* Notes */}
					<div className="form-group">
						<label className="form-label">{t('common.notes')}</label>
						<textarea
							className="form-textarea"
							value={bookingForm.notes}
							onChange={e => setBookingForm(prev => ({ ...prev, notes: e.target.value }))}
							placeholder={t('transport.additionalNotesPlaceholder')}
						/>
					</div>

					{/* Conflict Warning */}
					{bookingConflicts.length > 0 && (
						<div style={{ padding: '12px', background: 'rgba(220, 53, 69, 0.1)', borderRadius: '8px', border: '1px solid var(--danger)', marginBottom: '16px' }}>
							<div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--danger)', fontWeight: 'bold' }}>
								<AlertTriangle size={16} />
								{t('transport.bookingConflict')}
							</div>
							<p style={{ marginTop: '8px', fontSize: '14px' }}>{t('transport.vehicleAlreadyBooked')}</p>
							<ul style={{ marginTop: '8px', paddingLeft: '20px', fontSize: '13px' }}>
								{bookingConflicts.map(c => (
									<li key={c.id}>
										{new Date(c.startDate).toLocaleDateString(locale)} - {new Date(c.endDate).toLocaleDateString(locale)},
										{c.startTime} - {c.endTime}
									</li>
								))}
							</ul>
						</div>
					)}

					{/* Actions */}
					<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
						<button type="button" className="btn btn-secondary" onClick={onClose}>
							{t('common.cancel')}
						</button>
						{editingBooking && (
							<button
								type="button"
								className="btn btn-danger"
								onClick={() => { onDelete(editingBooking.id); onClose(); }}
							>
								{t('common.delete')}
							</button>
						)}
						<button type="submit" className="btn btn-primary">
							{editingBooking ? t('transport.updateBooking') : t('transport.createBooking')}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
