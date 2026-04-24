import { apiFetch } from '../hooks/useApi';
import type { ConvoyItinerary } from '../types/convoy';

export const listConvoys = () =>
	apiFetch<ConvoyItinerary[]>('/api/convoys');

export const getConvoy = (id: string) =>
	apiFetch<ConvoyItinerary>(`/api/convoys/${id}`);

export const createConvoy = (data: Partial<ConvoyItinerary>) =>
	apiFetch<ConvoyItinerary>('/api/convoys', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateConvoy = (id: string, data: Partial<ConvoyItinerary>) =>
	apiFetch<ConvoyItinerary>(`/api/convoys/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteConvoy = (id: string) =>
	apiFetch<void>(`/api/convoys/${id}`, { method: 'DELETE' });
