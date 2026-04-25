import { apiFetch } from '../hooks/useApi';
import type { ActivityLog } from '../types/activityLog';

export interface ListActivityParams {
	entity?: string;
	entityId?: string;
	module?: string;
	action?: string;
	limit?: number;
}

export const listActivity = (params: ListActivityParams = {}) => {
	const qs = new URLSearchParams();
	if (params.entity) qs.set('entity', params.entity);
	if (params.entityId) qs.set('entityId', params.entityId);
	if (params.module) qs.set('module', params.module);
	if (params.action) qs.set('action', params.action);
	if (params.limit) qs.set('limit', String(params.limit));
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<ActivityLog[]>(`/api/activity-log${suffix}`);
};

export const listActivityForEntity = (entityId: string, params: ListActivityParams = {}) => {
	const qs = new URLSearchParams();
	if (params.entity) qs.set('entity', params.entity);
	if (params.limit) qs.set('limit', String(params.limit));
	const suffix = qs.toString() ? `?${qs.toString()}` : '';
	return apiFetch<ActivityLog[]>(`/api/activity-log/entity/${entityId}${suffix}`);
};
