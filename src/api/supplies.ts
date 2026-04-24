import { apiFetch } from '../hooks/useApi';
import type { Supply } from '../types/supplies';

export const listSupplies = () => apiFetch<Supply[]>('/api/supplies');

export const getSupply = (id: string) =>
	apiFetch<Supply>(`/api/supplies/${id}`);

export const createSupply = (data: Partial<Supply>) =>
	apiFetch<Supply>('/api/supplies', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateSupply = (id: string, data: Partial<Supply>) =>
	apiFetch<Supply>(`/api/supplies/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const patchSupply = (id: string, data: Partial<Supply>) =>
	apiFetch<Supply>(`/api/supplies/${id}`, {
		method: 'PATCH',
		body: JSON.stringify(data),
	});

export const deleteSupply = (id: string) =>
	apiFetch<void>(`/api/supplies/${id}`, { method: 'DELETE' });
