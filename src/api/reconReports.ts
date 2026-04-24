import { apiFetch } from '../hooks/useApi';
import type { ReconReport } from '../types/recon';

export const listReconReports = () =>
	apiFetch<ReconReport[]>('/api/recon-reports');

export const getReconReport = (id: string) =>
	apiFetch<ReconReport>(`/api/recon-reports/${id}`);

export const createReconReport = (data: Partial<ReconReport>) =>
	apiFetch<ReconReport>('/api/recon-reports', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateReconReport = (id: string, data: Partial<ReconReport>) =>
	apiFetch<ReconReport>(`/api/recon-reports/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteReconReport = (id: string) =>
	apiFetch<void>(`/api/recon-reports/${id}`, { method: 'DELETE' });
