import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../../i18n';
import { Caravan, Truck } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../../types/transport';

export type CombinedBooking =
	| (VehicleBooking & { type: 'vehicle' })
	| (TrailerBooking & { type: 'trailer' });

interface BookingCalendarProps {
	vehicles: Vehicle[];
	trailers: Trailer[];
	allBookings: (VehicleBooking & { vehicle?: Vehicle })[];
	allTrailerBookings: (TrailerBooking & { trailer?: Trailer })[];
	selectedBookingMonth: string;
	onDayClick: (dateStr: string, dayBookings: CombinedBooking[]) => void;
	onBookingClick: (booking: VehicleBooking | TrailerBooking, type: 'vehicle' | 'trailer') => void;
}

export default function BookingCalendar({
	vehicles,
	trailers,
	allBookings,
	allTrailerBookings,
	selectedBookingMonth,
	onDayClick,
	onBookingClick,
}: BookingCalendarProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const [year, month] = selectedBookingMonth.split('-').map(Number);

	const firstDay = new Date(year, month - 1, 1);
	const lastDay = new Date(year, month, 0);
	const daysInMonth = lastDay.getDate();
	const startDayOfWeek = firstDay.getDay() || 7;

	const days: (number | null)[] = [];
	for (let i = 1; i < startDayOfWeek; i++) days.push(null);
	for (let d = 1; d <= daysInMonth; d++) days.push(d);

	const getAllBookingsForDay = (day: number): CombinedBooking[] => {
		const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
		const vehicleBookingsForDay: CombinedBooking[] = allBookings
			.filter(booking => {
				const start = booking.startDate.split('T')[0];
				const end = booking.endDate.split('T')[0];
				return dateStr >= start && dateStr <= end;
			})
			.map(b => ({ ...b, type: 'vehicle' as const }));
		const trailerBookingsForDay: CombinedBooking[] = allTrailerBookings
			.filter(booking => {
				const start = booking.startDate.split('T')[0];
				const end = booking.endDate.split('T')[0];
				return dateStr >= start && dateStr <= end;
			})
			.map(b => ({ ...b, type: 'trailer' as const }));
		return [...vehicleBookingsForDay, ...trailerBookingsForDay];
	};

	const handleDayClick = (day: number) => {
		const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
		const dayBookings = getAllBookingsForDay(day);
		onDayClick(dateStr, dayBookings);
	};

	if (isMobile) {
		const daysWithBookings = days.filter(d => d !== null && getAllBookingsForDay(d as number).length > 0);

		return (
			<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
				<div style={{ background: 'var(--olive-dark)', color: 'white', padding: '12px', borderRadius: '8px', fontWeight: '600', textAlign: 'center' }}>
					{new Date(year, month - 1, 1).toLocaleDateString(getCurrentLocale(), { month: 'long', year: 'numeric' })}
				</div>
				{daysWithBookings.length === 0 ? (
					<div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-secondary)', borderRadius: '8px' }}>
						{t('transport.noBookingsThisMonth')}
					</div>
				) : (
					days.filter(d => d !== null).map(day => {
						if (day === null) return null;
						const dayBookings = getAllBookingsForDay(day);
						if (dayBookings.length === 0) return null;
						const isToday = new Date().toISOString().split('T')[0] === `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

						return (
							<div key={day} style={{ background: isToday ? 'rgba(85, 107, 47, 0.1)' : 'white', border: isToday ? '2px solid var(--olive-dark)' : '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
								<div style={{ padding: '10px 12px', background: isToday ? 'var(--olive-dark)' : 'var(--bg-secondary)', color: isToday ? 'white' : 'inherit', fontWeight: '600', fontSize: '14px' }}>
									{new Date(year, month - 1, day).toLocaleDateString(getCurrentLocale(), { weekday: 'short', day: '2-digit', month: 'short' })}
									<span style={{ marginLeft: '8px', fontSize: '12px', fontWeight: '500', padding: '2px 6px', background: isToday ? 'rgba(255,255,255,0.2)' : 'var(--olive-dark)', color: 'white', borderRadius: '4px' }}>
										{dayBookings.length} {dayBookings.length === 1 ? 'booking' : 'bookings'}
									</span>
								</div>
								<div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
									{dayBookings.map(booking => {
										const isVehicle = booking.type === 'vehicle';
										const vehicle = isVehicle ? vehicles.find(v => v.id === (booking as VehicleBooking).vehicleId) : null;
										const trailer = !isVehicle ? trailers.find(tr => tr.id === (booking as TrailerBooking).trailerId) : null;
										return (
											<div
												key={`${booking.type}-${booking.id}`}
												onClick={() => onBookingClick(booking as VehicleBooking | TrailerBooking, booking.type)}
												style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 10px', background: isVehicle ? (vehicle?.isLogisticPlatoon ? 'var(--olive-dark)' : '#4d81b4') : '#8b5a2b', color: 'white', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}
											>
												{isVehicle ? <Truck size={14} /> : <Caravan size={14} />}
												<span style={{ fontWeight: '600' }}>{isVehicle ? vehicle?.licensePlate : trailer?.licensePlate}</span>
												<span style={{ opacity: 0.9 }}>{booking.startTime}-{booking.endTime}</span>
											</div>
										);
									})}
								</div>
							</div>
						);
					})
				)}
			</div>
		);
	}

	// Desktop calendar
	return (
		<div>
			<div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
				{[t('calendar.weekdaysShort.monday'), t('calendar.weekdaysShort.tuesday'), t('calendar.weekdaysShort.wednesday'), t('calendar.weekdaysShort.thursday'), t('calendar.weekdaysShort.friday'), t('calendar.weekdaysShort.saturday'), t('calendar.weekdaysShort.sunday')].map(day => (
					<div key={day} style={{ textAlign: 'center', fontWeight: 'bold', padding: '8px', background: 'var(--olive-dark)', color: 'white', fontSize: '12px' }}>
						{day}
					</div>
				))}
			</div>
			<div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
				{days.map((day, idx) => {
					if (day === null) {
						return <div key={`empty-${idx}`} style={{ minHeight: '100px', background: '#f5f5f5' }} />;
					}
					const dayBookings = getAllBookingsForDay(day);
					const isToday = new Date().toISOString().split('T')[0] === `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

					return (
						<div
							key={day}
							style={{ minHeight: '100px', border: isToday ? '2px solid var(--olive-dark)' : '1px solid var(--border-color)', padding: '4px', background: isToday ? 'rgba(85, 107, 47, 0.1)' : 'white', overflow: 'hidden', cursor: 'pointer' }}
							onClick={() => handleDayClick(day)}
						>
							<div style={{ fontWeight: isToday ? 'bold' : 'normal', fontSize: '12px', marginBottom: '4px', color: isToday ? 'var(--olive-dark)' : 'inherit' }}>
								{day}
							</div>
							<div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
								{dayBookings.slice(0, 3).map(booking => {
									const isVehicle = booking.type === 'vehicle';
									const vehicle = isVehicle ? vehicles.find(v => v.id === (booking as VehicleBooking).vehicleId) : null;
									const trailer = !isVehicle ? trailers.find(tr => tr.id === (booking as TrailerBooking).trailerId) : null;

									return (
										<div
											key={`${booking.type}-${booking.id}`}
											onClick={e => {
												e.stopPropagation();
												onBookingClick(booking as VehicleBooking | TrailerBooking, booking.type);
											}}
											style={{ fontSize: '10px', padding: '2px 4px', background: isVehicle ? (vehicle?.isLogisticPlatoon ? 'var(--olive-dark)' : '#4d81b4') : '#8b5a2b', color: 'white', borderRadius: '2px', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
											title={`${isVehicle ? vehicle?.name : trailer?.name || 'Unknown'}: ${booking.startTime}-${booking.endTime}`}
										>
											{isVehicle ? vehicle?.licensePlate : `🚃 ${trailer?.licensePlate}`} {booking.startTime}
										</div>
									);
								})}
								{dayBookings.length > 3 && (
									<div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
										+{dayBookings.length - 3} more
									</div>
								)}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
