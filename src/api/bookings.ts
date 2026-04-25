import { apiFetch } from '../hooks/useApi';
import type { VehicleBooking } from '../types/transport';

export interface ListBookingsParams {
	startDate?: string;
	endDate?: string;
	status?: string;
	upcoming?: boolean;
}

export const listBookings = (params: ListBookingsParams = {}) => {
	const qs = new URLSearchParams();
	if (params.startDate) qs.set('startDate', params.startDate);
	if (params.endDate) qs.set('endDate', params.endDate);
	if (params.status) qs.set('status', params.status);
	if (params.upcoming !== undefined) qs.set('upcoming', String(params.upcoming));
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<VehicleBooking[]>(`/api/bookings${suffix}`);
};

export const checkBookingAvailability = (data: Record<string, unknown>) =>
	apiFetch<{ available: boolean; conflicts?: VehicleBooking[] }>(
		'/api/bookings/check-availability',
		{ method: 'POST', body: JSON.stringify(data) }
	);

export const createBooking = (data: Partial<VehicleBooking>) =>
	apiFetch<VehicleBooking>('/api/bookings', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateBooking = (id: string, data: Partial<VehicleBooking>) =>
	apiFetch<VehicleBooking>(`/api/bookings/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteBooking = (id: string) =>
	apiFetch<void>(`/api/bookings/${id}`, { method: 'DELETE' });

export const deleteBookingsByEvent = (eventId: string) =>
	apiFetch<void>(`/api/bookings/event/${eventId}`, { method: 'DELETE' });

export const releaseExpiredBookings = () =>
	apiFetch<{ releasedVehicles: string[] }>('/api/bookings/release-expired', {
		method: 'POST',
	});
