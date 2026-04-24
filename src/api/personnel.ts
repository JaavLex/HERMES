import { apiFetch } from '../hooks/useApi';
import type { Personnel } from '../types/personnel';

export const listPersonnel = () => apiFetch<Personnel[]>('/api/personnel');

export const getPersonnel = (id: string) =>
	apiFetch<Personnel>(`/api/personnel/${id}`);

export const createPersonnel = (data: Partial<Personnel>) =>
	apiFetch<Personnel>('/api/personnel', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updatePersonnel = (id: string, data: Partial<Personnel>) =>
	apiFetch<Personnel>(`/api/personnel/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const patchPersonnel = (id: string, data: Partial<Personnel>) =>
	apiFetch<Personnel>(`/api/personnel/${id}`, {
		method: 'PATCH',
		body: JSON.stringify(data),
	});

export const deletePersonnel = (id: string) =>
	apiFetch<void>(`/api/personnel/${id}`, { method: 'DELETE' });

export const getPersonnelSquad = (id: string) =>
	apiFetch<{ squadId: string | null; platoonId: string | null }>(
		`/api/personnel/${id}/squad`
	);

export const updatePersonnelReadiness = (
	updates?: Array<{ id: string; readiness: 'AVAILABLE' | 'BUSY' | null }>
) =>
	apiFetch<void>('/api/personnel/update-readiness', {
		method: 'POST',
		body: updates ? JSON.stringify(updates) : undefined,
	});
