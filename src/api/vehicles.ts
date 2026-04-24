import { apiFetch } from '../hooks/useApi';
import type { Vehicle, VehicleBooking } from '../types/transport';

export const listVehicles = () => apiFetch<Vehicle[]>('/api/vehicles');

export const getVehicle = (id: string) =>
	apiFetch<Vehicle>(`/api/vehicles/${id}`);

export const createVehicle = (data: Partial<Vehicle>) =>
	apiFetch<Vehicle>('/api/vehicles', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateVehicle = (id: string, data: Partial<Vehicle>) =>
	apiFetch<Vehicle>(`/api/vehicles/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const patchVehicle = (id: string, data: Partial<Vehicle>) =>
	apiFetch<Vehicle>(`/api/vehicles/${id}`, {
		method: 'PATCH',
		body: JSON.stringify(data),
	});

export const deleteVehicle = (id: string) =>
	apiFetch<void>(`/api/vehicles/${id}`, { method: 'DELETE' });

export const listVehicleBookings = (vehicleId: string) =>
	apiFetch<VehicleBooking[]>(`/api/vehicles/${vehicleId}/bookings`);
