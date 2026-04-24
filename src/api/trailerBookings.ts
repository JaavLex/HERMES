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
	if (params.upcoming) qs.set('upcoming', 'true');
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<TrailerBooking[]>(`/api/trailer-bookings${suffix}`);
};

export const listTrailerBookingsByEvent = (eventId: string) =>
	apiFetch<TrailerBooking[]>(`/api/trailer-bookings/event/${eventId}`);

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
