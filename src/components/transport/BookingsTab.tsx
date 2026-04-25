import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../../i18n';
import { CalendarCheck, Edit2, Plus, Search, Shield, Caravan, Truck, Trash2 } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import BookingCalendar from './BookingCalendar';
import type { CombinedBooking } from './BookingCalendar';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../../types/transport';

interface BookingsTabProps {
	vehicles: Vehicle[];
	trailers: Trailer[];
	allBookings: (VehicleBooking & { vehicle?: Vehicle })[];
	allTrailerBookings: (TrailerBooking & { trailer?: Trailer })[];
	selectedBookingMonth: string;
	setSelectedBookingMonth: (m: string) => void;
	availabilityForm: { startDate: string; endDate: string; startTime: string; endTime: string; showAll: string; timestamp: number };
	setAvailabilityForm: (f: { startDate: string; endDate: string; startTime: string; endTime: string; showAll: string; timestamp: number }) => void;
	getAvailableVehicles: (vehicles: Vehicle[], startDate: string, endDate: string, startTime: string, endTime: string) => Vehicle[];
	getAvailableTrailers: (trailers: Trailer[], allTrailerBookings: TrailerBooking[], startDate: string, endDate: string, startTime: string, endTime: string) => Trailer[];
	onNewBooking: () => void;
	onEditVehicleBooking: (booking: VehicleBooking) => void;
	onEditTrailerBooking: (booking: TrailerBooking) => void;
	onDeleteVehicleBooking: (id: string) => void;
	onDeleteTrailerBooking: (id: string) => void;
	onDayClick: (dateStr: string, bookings: CombinedBooking[]) => void;
}

export default function BookingsTab({
	vehicles,
	trailers,
	allBookings,
	allTrailerBookings,
	selectedBookingMonth,
	setSelectedBookingMonth,
	availabilityForm,
	setAvailabilityForm,
	getAvailableVehicles,
	getAvailableTrailers,
	onNewBooking,
	onEditVehicleBooking,
	onEditTrailerBooking,
	onDeleteVehicleBooking,
	onDeleteTrailerBooking,
	onDayClick,
}: BookingsTabProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const locale = getCurrentLocale();

	// Combined upcoming bookings sorted by date
	const combinedBookings: (
		| (VehicleBooking & { type: 'vehicle' })
		| (TrailerBooking & { type: 'trailer' })
	)[] = [
		...allBookings.map(b => ({ ...b, type: 'vehicle' as const })),
		...allTrailerBookings.map(b => ({ ...b, type: 'trailer' as const })),
	].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

	const availVehicles = getAvailableVehicles(
		vehicles,
		availabilityForm.startDate,
		availabilityForm.startDate,
		availabilityForm.startTime,
		availabilityForm.endTime
	);
	const availTrailers = getAvailableTrailers(
		trailers,
		allTrailerBookings as TrailerBooking[],
		availabilityForm.startDate,
		availabilityForm.startDate,
		availabilityForm.startTime,
		availabilityForm.endTime
	);
	const showingAll = availabilityForm.showAll === 'all';
	const displayVehicles = showingAll ? vehicles.filter(v => v.isFunctional) : availVehicles;
	const displayTrailers = showingAll ? trailers.filter(t => t.isFunctional) : availTrailers;

	return (
		<div className="card">
			<div
				className="card-header"
				style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
			>
				<h2 className="card-title">
					<CalendarCheck size={20} style={{ marginRight: '8px' }} />
					{t('transport.allBookings')}
				</h2>
				<div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
					<div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginRight: '16px', fontSize: '12px' }}>
						<span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
							<span style={{ width: '12px', height: '12px', borderRadius: '2px', background: '#4d81b4' }} />
							Vehicle
						</span>
						<span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
							<span style={{ width: '12px', height: '12px', borderRadius: '2px', background: 'var(--olive-dark)' }} />
							Vehicle (Log Plt)
						</span>
						<span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
							<span style={{ width: '12px', height: '12px', borderRadius: '2px', background: '#8b5a2b' }} />
							Trailer
						</span>
					</div>
					<input
						type="month"
						className="form-input"
						value={selectedBookingMonth}
						onChange={e => setSelectedBookingMonth(e.target.value)}
						style={{ width: '180px' }}
					/>
					<button className="btn btn-primary" onClick={onNewBooking}>
						<Plus size={16} /> {t('transport.newBooking')}
					</button>
				</div>
			</div>

			{/* Calendar Grid */}
			<div style={{ marginTop: '20px' }}>
				<BookingCalendar
					vehicles={vehicles}
					trailers={trailers}
					allBookings={allBookings}
					allTrailerBookings={allTrailerBookings}
					selectedBookingMonth={selectedBookingMonth}
					onDayClick={onDayClick}
					onBookingClick={(booking, type) => {
						if (type === 'vehicle') onEditVehicleBooking(booking as VehicleBooking);
						else onEditTrailerBooking(booking as TrailerBooking);
					}}
				/>
			</div>

			{/* Check Availability Section */}
			<div style={{ marginTop: '32px' }}>
				<div style={{ padding: '20px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
					<h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
						<Search size={18} style={{ marginRight: '8px' }} />
						{t('transport.checkVehicleTrailerAvailability')}
					</h3>

					<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr 1fr auto', gap: '12px', alignItems: 'end' }}>
						<div className="form-group" style={{ margin: 0 }}>
							<label className="form-label">{t('common.date')}</label>
							<input
								type="date"
								className="form-input"
								value={availabilityForm.startDate}
								onChange={e => setAvailabilityForm({ ...availabilityForm, startDate: e.target.value, endDate: e.target.value })}
							/>
						</div>
						<div className="form-group" style={{ margin: 0 }}>
							<label className="form-label">{t('transport.startTime')}</label>
							<input
								type="time"
								step="60"
								className="form-input"
								value={availabilityForm.startTime}
								onChange={e => {
									const newStartTime = e.target.value;
									let endTime = availabilityForm.endTime;
									if (endTime && newStartTime) {
										const sm = parseInt(newStartTime.split(':')[0]) * 60 + parseInt(newStartTime.split(':')[1]);
										const em = parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
										if (em <= sm) endTime = '';
									}
									setAvailabilityForm({ ...availabilityForm, startTime: newStartTime, endTime });
								}}
							/>
						</div>
						<div className="form-group" style={{ margin: 0 }}>
							<label className="form-label">{t('transport.endTime')}</label>
							<input
								type="time"
								step="60"
								className="form-input"
								value={availabilityForm.endTime}
								onChange={e => {
									const newEndTime = e.target.value;
									if (newEndTime && availabilityForm.startTime) {
										const sm = parseInt(availabilityForm.startTime.split(':')[0]) * 60 + parseInt(availabilityForm.startTime.split(':')[1]);
										const em = parseInt(newEndTime.split(':')[0]) * 60 + parseInt(newEndTime.split(':')[1]);
										if (em <= sm) {
											alert(t('transport.endTimeAfterStartTime'));
											e.target.value = availabilityForm.endTime;
											return;
										}
									}
									setAvailabilityForm({ ...availabilityForm, endTime: newEndTime });
								}}
							/>
						</div>
						<div className="form-group" style={{ margin: 0 }}>
							<label className="form-label">{t('common.show')}</label>
							<select
								className="form-select"
								value={availabilityForm.showAll || 'available'}
								onChange={e => setAvailabilityForm({ ...availabilityForm, showAll: e.target.value })}
							>
								<option value="available">{t('transport.availableOnly')}</option>
								<option value="all">{t('transport.allVehicles')}</option>
							</select>
						</div>
						<button
							className="btn btn-primary"
							onClick={() => setAvailabilityForm({ ...availabilityForm, timestamp: Date.now() })}
							style={{ marginBottom: 0 }}
						>
							<Search size={16} style={{ marginRight: '6px' }} />
							{t('common.check')}
						</button>
					</div>

					{/* Results */}
					{availabilityForm.startDate && availabilityForm.startTime && availabilityForm.endTime && availabilityForm.timestamp > 0 && (
						<div style={{ marginTop: '20px' }}>
							<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '12px', background: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
								<div>
									<strong>{availVehicles.length}</strong> of <strong>{vehicles.filter(v => v.isFunctional).length}</strong> vehicles available
								</div>
								<div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
									{new Date(availabilityForm.startDate).toLocaleDateString(locale)} • {availabilityForm.startTime} - {availabilityForm.endTime}
								</div>
							</div>
							<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px', maxHeight: '400px', overflowY: 'auto', padding: '4px' }}>
								{displayVehicles.map(vehicle => {
									const isAvailable = availVehicles.some(v => v.id === vehicle.id);
									const fuelPercent = vehicle.fuelCapacity ? Math.round((vehicle.currentFuel / vehicle.fuelCapacity) * 100) : 0;
									return (
										<div key={vehicle.id} style={{ padding: '12px', border: `2px solid ${isAvailable ? 'var(--success)' : 'var(--danger)'}`, borderRadius: '8px', background: isAvailable ? 'rgba(34, 197, 94, 0.05)' : 'rgba(239, 68, 68, 0.05)' }}>
											<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
												<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
													{vehicle.isLogisticPlatoon && <Shield size={14} color="var(--olive-dark)" />}
													<strong style={{ fontSize: '15px' }}>{vehicle.name}</strong>
												</div>
												<span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', background: isAvailable ? 'var(--success)' : 'var(--danger)', color: 'white' }}>
													{isAvailable ? 'AVAILABLE' : 'BOOKED'}
												</span>
											</div>
											<div style={{ fontSize: '13px', color: 'var(--text-muted)', fontFamily: 'monospace', marginBottom: '8px' }}>{vehicle.licensePlate}</div>
											<div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{vehicle.vehicleType}</div>
											<div style={{ marginTop: '8px', padding: '6px 8px', background: 'var(--bg-primary)', borderRadius: '4px', fontSize: '12px', display: 'flex', justifyContent: 'space-between' }}>
												<span>Fuel: {fuelPercent}%</span>
											</div>
										</div>
									);
								})}
							</div>

							{/* Trailers availability */}
							{displayTrailers.length > 0 && (
								<>
									<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', marginBottom: '12px', padding: '12px', background: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
										<div>
											<strong>{availTrailers.length}</strong> of <strong>{trailers.filter(t => t.isFunctional).length}</strong> trailers available
										</div>
									</div>
									<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px', maxHeight: '400px', overflowY: 'auto', padding: '4px' }}>
										{displayTrailers.map(trailer => {
											const isAvailable = availTrailers.some(t => t.id === trailer.id);
											return (
												<div key={trailer.id} style={{ padding: '12px', border: `2px solid ${isAvailable ? 'var(--success)' : 'var(--danger)'}`, borderRadius: '8px', background: isAvailable ? 'rgba(34, 197, 94, 0.05)' : 'rgba(239, 68, 68, 0.05)' }}>
													<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
														<strong style={{ fontSize: '15px' }}>{trailer.name}</strong>
														<span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold', background: isAvailable ? 'var(--success)' : 'var(--danger)', color: 'white' }}>
															{isAvailable ? 'AVAILABLE' : 'BOOKED'}
														</span>
													</div>
													<div style={{ fontSize: '13px', color: 'var(--text-muted)', fontFamily: 'monospace', marginBottom: '8px' }}>{trailer.licensePlate}</div>
													<div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{trailer.trailerType}{trailer.customTrailerType && ` - ${trailer.customTrailerType}`}</div>
												</div>
											);
										})}
									</div>
								</>
							)}
						</div>
					)}
				</div>
			</div>

			{/* Upcoming Bookings List */}
			<div style={{ marginTop: '32px' }}>
				<h3 style={{ marginBottom: '20px', fontSize: '18px', fontWeight: 'bold' }}>
					{t('transport.upcomingBookings')}
				</h3>
				{combinedBookings.length === 0 ? (
					<p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 20px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px dashed var(--border-color)' }}>
						{t('transport.noUpcomingBookings')}
					</p>
				) : (
					<div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '520px', overflowY: 'auto', paddingRight: '8px' }}>
						{combinedBookings.map(booking => {
							const isVehicle = booking.type === 'vehicle';
							const vehicleBooking = isVehicle ? (booking as VehicleBooking & { type: 'vehicle' }) : null;
							const trailerBooking = !isVehicle ? (booking as TrailerBooking & { type: 'trailer' }) : null;
							const vehicle = isVehicle ? vehicles.find(v => v.id === vehicleBooking?.vehicleId) : null;
							const trailer = !isVehicle ? trailers.find(tr => tr.id === trailerBooking?.trailerId) : null;
							const bookerName = `${booking.customName}${booking.customUnit ? ` (${booking.customUnit})` : ''}`;
							const isMultiDay = booking.startDate.split('T')[0] !== booking.endDate.split('T')[0];

							return (
								<div
									key={`${booking.type}-${booking.id}`}
									style={{
										padding: isMobile ? '12px' : '16px',
										background: 'white',
										border: '1px solid var(--border-color)',
										borderLeft: `4px solid ${isVehicle ? (vehicle?.isLogisticPlatoon ? 'var(--olive-dark)' : '#4d81b4') : '#8b5a2b'}`,
										borderRadius: '8px',
										display: isMobile ? 'flex' : 'grid',
										flexDirection: isMobile ? 'column' : undefined,
										gridTemplateColumns: isMobile ? undefined : '200px 1fr 180px 140px auto',
										gap: isMobile ? '12px' : '16px',
										alignItems: isMobile ? undefined : 'center',
									}}
								>
									<div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
										<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
											{isVehicle ? (
												<>
													{vehicle?.isLogisticPlatoon && <Shield size={16} color="var(--olive-dark)" />}
													<Truck size={16} />
													<strong style={{ fontSize: '15px' }}>{vehicle?.name || 'Unknown'}</strong>
												</>
											) : (
												<>
													<Caravan size={16} />
													<strong style={{ fontSize: '15px' }}>{trailer?.name || 'Unknown'}</strong>
												</>
											)}
										</div>
										<span style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '13px' }}>
											{isVehicle ? vehicle?.licensePlate : trailer?.licensePlate}
										</span>
										<span style={{ fontSize: '10px', padding: '2px 6px', background: isVehicle ? '#4d81b4' : '#8b5a2b', color: 'white', borderRadius: '4px', width: 'fit-content' }}>
											{isVehicle ? t('transport.vehicle') : t('transport.trailer')}
										</span>
									</div>

									<div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
										<div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
											<strong>{t('transport.bookedBy')}:</strong> {bookerName}
										</div>
										{booking.purpose && <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>{booking.purpose}</div>}
									</div>

									<div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
										<div style={{ fontSize: '14px', fontWeight: '500' }}>
											{isMultiDay ? (
												<>
													<div>{new Date(booking.startDate).toLocaleDateString(locale)}</div>
													<div style={{ color: 'var(--text-muted)' }}>{t('common.to')} {new Date(booking.endDate).toLocaleDateString(locale)}</div>
												</>
											) : (
												new Date(booking.startDate).toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
											)}
										</div>
									</div>

									<div style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: '500', color: 'var(--olive-dark)' }}>
										{booking.startTime} - {booking.endTime}
									</div>

									<div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
										<button
											className="btn btn-small btn-secondary"
											onClick={() => {
												if (isVehicle && vehicleBooking) onEditVehicleBooking(vehicleBooking);
												else if (trailerBooking) onEditTrailerBooking(trailerBooking);
											}}
											style={{ padding: '8px 12px' }}
											title={t('transport.editBooking')}
										>
											<Edit2 size={16} />
										</button>
										<button
											className="btn btn-small btn-danger"
											onClick={() => {
												if (isVehicle) onDeleteVehicleBooking(booking.id);
												else onDeleteTrailerBooking(booking.id);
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
	);
}
