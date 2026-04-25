import { useTranslation } from 'react-i18next';
import { CalendarCheck, X } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Trailer, TrailerBooking } from '../../types/transport';
import type { TrailerBookingFormData } from '../../hooks/transport/useTrailerBookings';

interface TrailerBookingModalProps {
	editingTrailerBooking: TrailerBooking | null;
	trailerBookingForm: TrailerBookingFormData;
	setTrailerBookingForm: React.Dispatch<React.SetStateAction<TrailerBookingFormData>>;
	trailers: Trailer[];
	allTrailerBookings: TrailerBooking[];
	getAvailableTrailers: (trailers: Trailer[], allTrailerBookings: TrailerBooking[], startDate: string, endDate: string, startTime: string, endTime: string, excludeId?: string) => Trailer[];
	onSubmit: (e: React.FormEvent) => void;
	onClose: () => void;
	onDelete: (id: string) => void;
}

export default function TrailerBookingModal({
	editingTrailerBooking,
	trailerBookingForm,
	setTrailerBookingForm,
	trailers,
	allTrailerBookings,
	getAvailableTrailers,
	onSubmit,
	onClose,
	onDelete,
}: TrailerBookingModalProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const availTrailers = getAvailableTrailers(
		trailers,
		allTrailerBookings,
		trailerBookingForm.startDate,
		trailerBookingForm.endDate,
		trailerBookingForm.startTime,
		trailerBookingForm.endTime,
		editingTrailerBooking?.id
	);

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
				<div className="modal-header">
					<h2>
						<CalendarCheck size={20} style={{ marginRight: '8px' }} />
						{editingTrailerBooking ? t('transport.editTrailerBooking') : t('transport.newTrailerBooking')}
					</h2>
					<button className="btn btn-icon" onClick={onClose}>
						<X size={20} />
					</button>
				</div>

				<form onSubmit={onSubmit}>
					{/* Trailer Selection */}
					<div className="form-group">
						<label className="form-label">{t('transport.trailer')} *</label>
						<select
							className="form-select"
							value={trailerBookingForm.trailerId}
							onChange={e => setTrailerBookingForm(prev => ({ ...prev, trailerId: e.target.value }))}
							required
							disabled={!!editingTrailerBooking}
						>
							<option value="">{t('transport.selectATrailer')}</option>
							{availTrailers.map(tr => (
								<option key={tr.id} value={tr.id}>
									{tr.licensePlate} - {tr.name} ({tr.trailerType})
								</option>
							))}
						</select>
					</div>

					{/* Date Range */}
					<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px' }}>
						<div className="form-group">
							<label className="form-label">{t('transport.startDate')} *</label>
							<input
								type="date"
								className="form-input"
								value={trailerBookingForm.startDate}
								onChange={e => {
									const newStartDate = e.target.value;
									setTrailerBookingForm(prev => ({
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
								value={trailerBookingForm.endDate}
								onChange={e => setTrailerBookingForm(prev => ({ ...prev, endDate: e.target.value }))}
								min={trailerBookingForm.startDate}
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
								value={trailerBookingForm.startTime}
								onChange={e => setTrailerBookingForm(prev => ({ ...prev, startTime: e.target.value }))}
								required
							/>
						</div>
						<div className="form-group">
							<label className="form-label">{t('transport.endTime')} *</label>
							<input
								type="time"
								step="60"
								className="form-input"
								value={trailerBookingForm.endTime}
								onChange={e => setTrailerBookingForm(prev => ({ ...prev, endTime: e.target.value }))}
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
								value={trailerBookingForm.customName}
								onChange={e => setTrailerBookingForm(prev => ({ ...prev, customName: e.target.value }))}
								placeholder={t('transport.nameUnitPlaceholder')}
								required
							/>
							<input
								type="text"
								className="form-input"
								value={trailerBookingForm.customUnit}
								onChange={e => setTrailerBookingForm(prev => ({ ...prev, customUnit: e.target.value }))}
								placeholder={t('transport.companyUnitPlaceholder')}
							/>
						</div>
					</div>

					{/* Purpose */}
					<div className="form-group">
						<label className="form-label">{t('transport.purpose')}</label>
						<input
							type="text"
							className="form-input"
							value={trailerBookingForm.purpose}
							onChange={e => setTrailerBookingForm(prev => ({ ...prev, purpose: e.target.value }))}
							placeholder={t('transport.purposePlaceholder')}
						/>
					</div>

					{/* Notes */}
					<div className="form-group">
						<label className="form-label">{t('common.notes')}</label>
						<textarea
							className="form-input"
							value={trailerBookingForm.notes}
							onChange={e => setTrailerBookingForm(prev => ({ ...prev, notes: e.target.value }))}
							placeholder={t('transport.additionalNotesPlaceholder')}
						/>
					</div>

					{/* Actions */}
					<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
						<button type="button" className="btn btn-secondary" onClick={onClose}>
							{t('common.cancel')}
						</button>
						{editingTrailerBooking && (
							<button
								type="button"
								className="btn btn-danger"
								onClick={() => { onDelete(editingTrailerBooking.id); onClose(); }}
							>
								{t('common.delete')}
							</button>
						)}
						<button type="submit" className="btn btn-primary">
							{editingTrailerBooking ? t('transport.updateBooking') : t('transport.createBooking')}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
