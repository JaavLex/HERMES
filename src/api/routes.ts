import { apiFetch } from '../hooks/useApi';
import type { Route, RouteExportFormat } from '../types/route';

export const listRoutes = () => apiFetch<Route[]>('/api/routes');

export const deleteRoute = (id: string) =>
	apiFetch<void>(`/api/routes/${id}`, { method: 'DELETE' });

export const generateRoutes = (payload: unknown) =>
	apiFetch<Route[]>('/api/routes/generate', {
		method: 'POST',
		body: JSON.stringify(payload),
	});

/** Returns a URL string. Consumers can pass to `fetch`, `<a href>`, or `window.open`. */
export const exportRouteUrl = (id: string, format: RouteExportFormat) =>
	`/api/routes/${id}/export?format=${format}`;
