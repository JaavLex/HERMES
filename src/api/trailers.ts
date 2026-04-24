import { apiFetch } from '../hooks/useApi';
import type { Trailer, TrailerBooking } from '../types/transport';

export const listTrailers = () => apiFetch<Trailer[]>('/api/trailers');

export const getTrailer = (id: string) =>
	apiFetch<Trailer>(`/api/trailers/${id}`);

export const createTrailer = (data: Partial<Trailer>) =>
	apiFetch<Trailer>('/api/trailers', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateTrailer = (id: string, data: Partial<Trailer>) =>
	apiFetch<Trailer>(`/api/trailers/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const patchTrailer = (id: string, data: Partial<Trailer>) =>
	apiFetch<Trailer>(`/api/trailers/${id}`, {
		method: 'PATCH',
		body: JSON.stringify(data),
	});

export const deleteTrailer = (id: string) =>
	apiFetch<void>(`/api/trailers/${id}`, { method: 'DELETE' });

/** Update fuel level on a fuel-tanker trailer (also syncs linked supply). */
export const updateTrailerFuel = (id: string, currentFuel: number) =>
	apiFetch<Trailer>(`/api/trailers/${id}/fuel`, {
		method: 'PATCH',
		body: JSON.stringify({ currentFuel }),
	});

export const listTrailerBookingsForTrailer = (trailerId: string) =>
	apiFetch<TrailerBooking[]>(`/api/trailers/${trailerId}/bookings`);
