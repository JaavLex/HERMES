import { apiFetch } from '../hooks/useApi';
import type { Route, RouteExportFormat } from '../types/route';

export const listRoutes = () => apiFetch<Route[]>('/api/routes');

export const getRoute = (id: string) =>
	apiFetch<Route>(`/api/routes/${id}`);

export const createRoute = (data: Partial<Route>) =>
	apiFetch<Route>('/api/routes', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateRoute = (id: string, data: Partial<Route>) =>
	apiFetch<Route>(`/api/routes/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteRoute = (id: string) =>
	apiFetch<void>(`/api/routes/${id}`, { method: 'DELETE' });

export const generateRoutes = (payload: unknown) =>
	apiFetch<Route[]>('/api/routes/generate', {
		method: 'POST',
		body: JSON.stringify(payload),
	});

/** Returns a URL string for use in <a href> or window.open — not a fetch. */
export const exportRouteUrl = (id: string, format: RouteExportFormat) =>
	`/api/routes/${id}/export?format=${format}`;
