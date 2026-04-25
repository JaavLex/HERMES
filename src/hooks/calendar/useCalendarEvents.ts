import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import type { CalendarEvent, ViewMode } from '../../types/calendar';
import {
	listEvents,
	createEvent,
	updateEvent,
	deleteEvent,
} from '../../api/events';
import {
	listBookings,
	createBooking,
	deleteBookingsByEvent,
} from '../../api/bookings';
import {
	listTrailerBookings,
	createTrailerBooking,
	deleteTrailerBookingsByEvent,
} from '../../api/trailerBookings';
import { updatePersonnelReadiness } from '../../api/personnel';
import type { VehicleBooking, TrailerBooking } from '../../types/transport';
import { isSameDay, parseISO } from 'date-fns';

interface UseCalendarEventsOptions {
	currentDate: Date;
	viewMode: ViewMode;
	weekStart: Date;
	weekEnd: Date;
}

interface BookingPayload {
	vehicleIds: string[];
	trailerIds: string[];
	vehicleDriverAssignments: Record<string, string>;
	trailerDriverAssignments: Record<string, string>;
	date: string;
	startTime: string;
	endTime: string;
	title: string;
}

export function useCalendarEvents({
	currentDate,
	viewMode,
	weekStart,
	weekEnd,
}: UseCalendarEventsOptions) {
	const [events, setEvents] = useState<CalendarEvent[]>([]);
	const [vehicleBookings, setVehicleBookings] = useState<VehicleBooking[]>([]);
	const [trailerBookings, setTrailerBookings] = useState<TrailerBooking[]>([]);
	const [loading, setLoading] = useState(false);

	const fetchBookings = useCallback(async () => {
		const params =
			viewMode === 'week'
				? {
						startDate: format(weekStart, 'yyyy-MM-dd'),
						endDate: format(weekEnd, 'yyyy-MM-dd'),
						status: 'ACTIVE',
				  }
				: {
						startDate: format(currentDate, 'yyyy-MM-dd'),
						endDate: format(currentDate, 'yyyy-MM-dd'),
						status: 'ACTIVE',
				  };
		const [vb, tb] = await Promise.all([
			listBookings(params),
			listTrailerBookings(params),
		]);
		setVehicleBookings(vb);
		setTrailerBookings(tb);
	}, [currentDate, viewMode, weekStart, weekEnd]);

	const fetchEvents = useCallback(async () => {
		const params =
			viewMode === 'week'
				? {
						startDate: format(weekStart, 'yyyy-MM-dd'),
						endDate: format(weekEnd, 'yyyy-MM-dd'),
				  }
				: { date: format(currentDate, 'yyyy-MM-dd') };
		const data = await listEvents(params);
		setEvents(data);
	}, [currentDate, viewMode, weekStart, weekEnd]);

	useEffect(() => {
		let alive = true;
		setLoading(true);

		const run = async () => {
			try {
				await Promise.all([fetchEvents(), fetchBookings()]);
				updatePersonnelReadiness().catch(console.error);
			} catch (err) {
				console.error('Error fetching calendar data:', err);
			} finally {
				if (alive) setLoading(false);
			}
		};
		run();

		const readinessInterval = setInterval(() => {
			updatePersonnelReadiness().catch(console.error);
		}, 60_000);

		return () => {
			alive = false;
			clearInterval(readinessInterval);
		};
	}, [fetchEvents, fetchBookings]);

	/** Merge bookings for a specific event date into local state (for modal open) */
	const fetchBookingsForDate = useCallback(async (eventDate: string) => {
		const params = { startDate: eventDate, endDate: eventDate, status: 'ACTIVE' };
		const [vb, tb] = await Promise.all([
			listBookings(params),
			listTrailerBookings(params),
		]);
		setVehicleBookings(prev => {
			const ids = new Set(prev.map(b => b.id));
			return [...prev, ...vb.filter(b => !ids.has(b.id))];
		});
		setTrailerBookings(prev => {
			const ids = new Set(prev.map(b => b.id));
			return [...prev, ...tb.filter(b => !ids.has(b.id))];
		});
	}, []);

	const saveEvent = useCallback(
		async (
			formData: Partial<CalendarEvent>,
			editingEvent: CalendarEvent | null,
			bookingPayload: BookingPayload
		) => {
			const savedEvent = editingEvent
				? await updateEvent(editingEvent.id, formData)
				: await createEvent(formData);

			const eventId = savedEvent.id || editingEvent?.id;
			if (!eventId) return savedEvent;

			// Rebuild bookings (delete old, create new)
			if (editingEvent) {
				await Promise.all([
					deleteBookingsByEvent(eventId).catch(console.error),
					deleteTrailerBookingsByEvent(eventId).catch(console.error),
				]);
			}

			const { vehicleIds, trailerIds, vehicleDriverAssignments, trailerDriverAssignments } =
				bookingPayload;

			await Promise.all([
				...vehicleIds.map(vehicleId => {
					const assignedDriverId = vehicleDriverAssignments[vehicleId];
					const payload: Partial<VehicleBooking> & Record<string, unknown> = {
						vehicleId,
						customName: bookingPayload.title,
						startDate: bookingPayload.date,
						endDate: bookingPayload.date,
						startTime: bookingPayload.startTime || '08:00',
						endTime: bookingPayload.endTime || '17:00',
						purpose: `Event: ${bookingPayload.title}`,
						eventId,
						status: 'ACTIVE',
					};
					if (assignedDriverId) {
						payload.assignedDriverId = assignedDriverId;
					} else {
						payload.customDriverName = 'LOG Platoon';
						payload.customDriverRank = '';
						payload.customDriverCompany = '';
					}
					return createBooking(payload as Partial<VehicleBooking>).catch(console.error);
				}),
				...trailerIds.map(trailerId => {
					const assignedDriverId = trailerDriverAssignments[trailerId];
					const payload: Partial<TrailerBooking> & Record<string, unknown> = {
						trailerId,
						customName: bookingPayload.title,
						startDate: bookingPayload.date,
						endDate: bookingPayload.date,
						startTime: bookingPayload.startTime || '08:00',
						endTime: bookingPayload.endTime || '17:00',
						purpose: `Event: ${bookingPayload.title}`,
						eventId,
						status: 'ACTIVE',
					};
					if (assignedDriverId) {
						payload.assignedDriverId = assignedDriverId;
					} else {
						payload.customDriverName = 'LOG Platoon';
						payload.customDriverRank = '';
						payload.customDriverCompany = '';
					}
					return createTrailerBooking(payload as Partial<TrailerBooking>).catch(console.error);
				}),
			]);

			await Promise.all([fetchEvents(), fetchBookings()]);
			updatePersonnelReadiness().catch(console.error);
			return savedEvent;
		},
		[fetchEvents, fetchBookings]
	);

	const removeEvent = useCallback(
		async (eventId: string, currentVehicleBookings: VehicleBooking[], currentTrailerBookings: TrailerBooking[]) => {
			// Delete associated bookings first
			const eventVehicleBookings = currentVehicleBookings.filter(
				b => b.eventId === eventId
			);
			const eventTrailerBookings = currentTrailerBookings.filter(
				b => b.eventId === eventId
			);
			await Promise.all([
				...eventVehicleBookings.map(b =>
					deleteBookingsByEvent(b.id).catch(console.error)
				),
				...eventTrailerBookings.map(b =>
					deleteTrailerBookingsByEvent(b.id).catch(console.error)
				),
			]);
			await deleteEvent(eventId);
			await Promise.all([fetchEvents(), fetchBookings()]);
			updatePersonnelReadiness().catch(console.error);
		},
		[fetchEvents, fetchBookings]
	);

	const getEventsForDay = useCallback(
		(day: Date) => events.filter(e => isSameDay(parseISO(e.date), day)),
		[events]
	);

	return {
		events,
		vehicleBookings,
		trailerBookings,
		loading,
		fetchBookingsForDate,
		saveEvent,
		removeEvent,
		getEventsForDay,
		refetchBookings: fetchBookings,
	};
}
