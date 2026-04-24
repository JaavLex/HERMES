import { apiFetch } from '../hooks/useApi';
import type { CalendarEvent } from '../types/calendar';

export interface ListEventsParams {
	date?: string;
	startDate?: string;
	endDate?: string;
}

export const listEvents = (params: ListEventsParams = {}) => {
	const qs = new URLSearchParams();
	if (params.date) qs.set('date', params.date);
	if (params.startDate) qs.set('startDate', params.startDate);
	if (params.endDate) qs.set('endDate', params.endDate);
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<CalendarEvent[]>(`/api/calendar${suffix}`);
};

export const getEvent = (id: string) =>
	apiFetch<CalendarEvent>(`/api/calendar/${id}`);

export const createEvent = (data: Partial<CalendarEvent>) =>
	apiFetch<CalendarEvent>('/api/calendar', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateEvent = (id: string, data: Partial<CalendarEvent>) =>
	apiFetch<CalendarEvent>(`/api/calendar/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteEvent = (id: string) =>
	apiFetch<void>(`/api/calendar/${id}`, { method: 'DELETE' });
