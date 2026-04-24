import { apiFetch } from '../hooks/useApi';
import type { MapPoint } from '../types/route';

export const listPoints = () => apiFetch<MapPoint[]>('/api/points');

export const getPoint = (id: string) =>
	apiFetch<MapPoint>(`/api/points/${id}`);

export const createPoint = (data: Partial<MapPoint>) =>
	apiFetch<MapPoint>('/api/points', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updatePoint = (id: string, data: Partial<MapPoint>) =>
	apiFetch<MapPoint>(`/api/points/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deletePoint = (id: string) =>
	apiFetch<void>(`/api/points/${id}`, { method: 'DELETE' });
