import { apiFetch } from '../hooks/useApi';
import type { TrailerBooking } from '../types/transport';

export interface ListTrailerBookingsParams {
	startDate?: string;
	endDate?: string;
	status?: string;
	upcoming?: boolean;
}

export const listTrailerBookings = (params: ListTrailerBookingsParams = {}) => {
	const qs = new URLSearchParams();
	if (params.startDate) qs.set('startDate', params.startDate);
	if (params.endDate) qs.set('endDate', params.endDate);
	if (params.status) qs.set('status', params.status);
	if (params.upcoming !== undefined) qs.set('upcoming', String(params.upcoming));
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<TrailerBooking[]>(`/api/trailer-bookings${suffix}`);
};

export const checkTrailerBookingAvailability = (data: Record<string, unknown>) =>
	apiFetch<{ available: boolean; conflicts?: TrailerBooking[] }>(
		'/api/trailer-bookings/check-availability',
		{ method: 'POST', body: JSON.stringify(data) }
	);

export const createTrailerBooking = (data: Partial<TrailerBooking>) =>
	apiFetch<TrailerBooking>('/api/trailer-bookings', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateTrailerBooking = (
	id: string,
	data: Partial<TrailerBooking>
) =>
	apiFetch<TrailerBooking>(`/api/trailer-bookings/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteTrailerBooking = (id: string) =>
	apiFetch<void>(`/api/trailer-bookings/${id}`, { method: 'DELETE' });

export const deleteTrailerBookingsByEvent = (eventId: string) =>
	apiFetch<void>(`/api/trailer-bookings/event/${eventId}`, {
		method: 'DELETE',
	});

export const releaseExpiredTrailerBookings = () =>
	apiFetch<{ releasedTrailers: string[] }>(
		'/api/trailer-bookings/release-expired',
		{ method: 'POST' }
	);
