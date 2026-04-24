import { useTranslation } from 'react-i18next';
import { Caravan, Edit2, Printer, Shield, Trash2, Truck } from 'lucide-react';
import { getCurrentLocale } from '../../i18n';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../../types/transport';

type DayBookingEntry =
	| (VehicleBooking & { vehicle?: Vehicle; type: 'vehicle' })
	| (TrailerBooking & { trailer?: Trailer; type: 'trailer' });

interface DayBookingsModalProps {
	selectedDay: string;
	selectedDayBookings: DayBookingEntry[];
	onClose: () => void;
	onEditVehicleBooking: (booking: VehicleBooking) => void;
	onEditTrailerBooking: (booking: TrailerBooking) => void;
	onDeleteVehicleBooking: (id: string) => void;
	onDeleteTrailerBooking: (id: string) => void;
	onUpdateDayBookings: (bookings: DayBookingEntry[]) => void;
}

export default function DayBookingsModal({
	selectedDay,
	selectedDayBookings,
	onClose,
	onEditVehicleBooking,
	onEditTrailerBooking,
	onDeleteVehicleBooking,
	onDeleteTrailerBooking,
	onUpdateDayBookings,
}: DayBookingsModalProps) {
	const { t } = useTranslation();

	const printDayBookings = () => {
		const locale = getCurrentLocale();
		const bookingsHTML = selectedDayBookings
			.map(booking => {
				const isVehicle = booking.type === 'vehicle';
				const itemName = isVehicle
					? (booking as VehicleBooking & { vehicle?: Vehicle }).vehicle?.name || 'Unknown Vehicle'
					: (booking as TrailerBooking & { trailer?: Trailer }).trailer?.name || 'Unknown Trailer';
				const licensePlate = isVehicle
					? (booking as VehicleBooking & { vehicle?: Vehicle }).vehicle?.licensePlate || '-'
					: (booking as TrailerBooking & { trailer?: Trailer }).trailer?.licensePlate || '-';
				const bookerName = `${booking.customName}${booking.customUnit ? ` (${booking.customUnit})` : ''}`;
				const typeLabel = isVehicle ? 'Vehicle' : 'Trailer';
				return `
				<tr>
					<td>${typeLabel}</td>
					<td><strong>${itemName}</strong></td>
					<td>${licensePlate}</td>
					<td>${bookerName}</td>
					<td>${booking.startTime} - ${booking.endTime}</td>
					<td>${booking.purpose || '-'}</td>
				</tr>`;
			})
			.join('');

		const html = `<!DOCTYPE html><html><head>
			<title>${t('transport.bookings')} - ${selectedDay}</title>
			<style>
				body { font-family: Arial, sans-serif; padding: 20px; }
				h1 { color: #556b2f; border-bottom: 2px solid #556b2f; padding-bottom: 10px; }
				table { width: 100%; border-collapse: collapse; margin-top: 20px; }
				th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
				th { background-color: #556b2f; color: white; }
				tr:nth-child(even) { background-color: #f9f9f9; }
				@media print { button { display: none; } }
			</style>
		</head><body>
			<h1>${t('transport.bookings')} - ${selectedDay}</h1>
			<p><strong>${t('transport.totalBookings')}:</strong> ${selectedDayBookings.length}</p>
			<table>
				<thead><tr>
					<th>${t('common.type')}</th>
					<th>${t('common.name')}</th>
					<th>${t('transport.licensePlate')}</th>
					<th>${t('transport.bookedBy')}</th>
					<th>${t('common.time')}</th>
					<th>${t('transport.purpose')}</th>
				</tr></thead>
				<tbody>${bookingsHTML}</tbody>
			</table>
			<p style="margin-top: 30px; font-size: 12px; color: #666;">${t('common.printed')}: ${new Date().toLocaleString(locale)}</p>
		</body></html>`;

		const blob = new Blob([html], { type: 'text/html' });
		const url = URL.createObjectURL(blob);
		const win = window.open(url, '_blank', 'width=1000,height=800');
		if (win) {
			win.addEventListener('load', () => {
				win.print();
				URL.revokeObjectURL(url);
			});
		} else {
			URL.revokeObjectURL(url);
		}
	};

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px' }}>
				<div className="modal-header">
					<div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
						<h2 style={{ margin: 0 }}>
							{t('transport.bookingsForDate', { date: selectedDay })}
						</h2>
						<button
							className="btn btn-small btn-secondary"
							onClick={printDayBookings}
							title={t('transport.printBookingsForDay')}
						>
							<Printer size={16} style={{ marginRight: '6px' }} />
							{t('transport.printBookings')}
						</button>
					</div>
					<button className="modal-close" onClick={onClose} aria-label={t('common.close')}>
						×
					</button>
				</div>
				<div className="modal-body">
					{selectedDayBookings.length === 0 ? (
						<p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>
							No bookings for this day
						</p>
					) : (
						<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
							{selectedDayBookings.map(booking => {
								const isVehicleBooking = booking.type === 'vehicle';
								const vehicleBooking = isVehicleBooking
									? (booking as VehicleBooking & { vehicle?: Vehicle; type: 'vehicle' })
									: null;
								const trailerBooking = !isVehicleBooking
									? (booking as TrailerBooking & { trailer?: Trailer; type: 'trailer' })
									: null;
								const bookerName = `${booking.customName}${booking.customUnit ? ` (${booking.customUnit})` : ''}`;

								return (
									<div
										key={`${booking.type}-${booking.id}`}
										style={{
											padding: '16px',
											background: 'white',
											border: '1px solid var(--border-color)',
											borderLeft: `4px solid ${isVehicleBooking ? (vehicleBooking?.vehicle?.isLogisticPlatoon ? 'var(--olive-dark)' : '#4d81b4') : '#8b5a2b'}`,
											borderRadius: '8px',
											display: 'grid',
											gridTemplateColumns: '200px 1fr 140px auto',
											gap: '16px',
											alignItems: 'center',
										}}
									>
										{/* Vehicle/Trailer Info */}
										<div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
											<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
												{isVehicleBooking ? (
													<>
														{vehicleBooking?.vehicle?.isLogisticPlatoon && <Shield size={16} color="var(--olive-dark)" />}
														<Truck size={16} />
														<strong style={{ fontSize: '15px' }}>{vehicleBooking?.vehicle?.name || 'Unknown'}</strong>
													</>
												) : (
													<>
														<Caravan size={16} />
														<strong style={{ fontSize: '15px' }}>{trailerBooking?.trailer?.name || 'Unknown'}</strong>
													</>
												)}
											</div>
											<span style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '13px' }}>
												{isVehicleBooking ? vehicleBooking?.vehicle?.licensePlate : trailerBooking?.trailer?.licensePlate}
											</span>
											<span style={{ fontSize: '11px', padding: '2px 6px', background: isVehicleBooking ? '#4d81b4' : '#8b5a2b', color: 'white', borderRadius: '4px', width: 'fit-content' }}>
												{isVehicleBooking ? t('transport.vehicle') : t('transport.trailer')}
											</span>
										</div>

										{/* Booking Info */}
										<div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
											<div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
												<strong>{t('transport.bookedBy')}:</strong> {bookerName}
											</div>
											{booking.purpose && (
												<div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
													{booking.purpose}
												</div>
											)}
										</div>

										{/* Time */}
										<div style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: '500', color: 'var(--olive-dark)' }}>
											{booking.startTime} - {booking.endTime}
										</div>

										{/* Actions */}
										<div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
											<button
												className="btn btn-small btn-secondary"
												onClick={() => {
													onClose();
													if (isVehicleBooking && vehicleBooking) {
														onEditVehicleBooking(vehicleBooking);
													} else if (trailerBooking) {
														onEditTrailerBooking(trailerBooking);
													}
												}}
												style={{ padding: '8px 12px' }}
												title={t('transport.editBooking')}
											>
												<Edit2 size={16} />
											</button>
											<button
												className="btn btn-small btn-danger"
												onClick={async () => {
													if (confirm(t('transport.deleteBookingConfirm'))) {
														if (isVehicleBooking) {
															await onDeleteVehicleBooking(booking.id);
														} else {
															await onDeleteTrailerBooking(booking.id);
														}
														const remaining = selectedDayBookings.filter(
															b => !(b.id === booking.id && b.type === booking.type)
														);
														onUpdateDayBookings(remaining);
														if (remaining.length === 0) onClose();
													}
												}}
												style={{ padding: '8px 12px' }}
												title={t('transport.deleteBooking')}
											>
												<Trash2 size={16} />
											</button>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
