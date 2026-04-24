import { apiFetch } from '../hooks/useApi';
import type { LogisticalOrder, OrderStatus } from '../types/logistics';

export const listOrders = () =>
	apiFetch<LogisticalOrder[]>('/api/orders');

export const getOrder = (id: string) =>
	apiFetch<LogisticalOrder>(`/api/orders/${id}`);

export const createOrder = (data: Partial<LogisticalOrder>) =>
	apiFetch<LogisticalOrder>('/api/orders', {
		method: 'POST',
		body: JSON.stringify(data),
	});

export const updateOrder = (id: string, data: Partial<LogisticalOrder>) =>
	apiFetch<LogisticalOrder>(`/api/orders/${id}`, {
		method: 'PUT',
		body: JSON.stringify(data),
	});

export const deleteOrder = (id: string) =>
	apiFetch<void>(`/api/orders/${id}`, { method: 'DELETE' });

/** Delete order and restore inventory quantities. */
export const restoreOrder = (id: string) =>
	apiFetch<void>(`/api/orders/${id}/restore`, { method: 'DELETE' });

export const setOrderStatus = (id: string, status: OrderStatus) =>
	apiFetch<LogisticalOrder>(`/api/orders/${id}/status`, {
		method: 'PATCH',
		body: JSON.stringify({ status }),
	});

export interface ReturnItem {
	itemIndex: number;
	returnQuantity: number;
}

export const returnOrder = (id: string, returns: ReturnItem[]) =>
	apiFetch<LogisticalOrder>(`/api/orders/${id}/return`, {
		method: 'POST',
		body: JSON.stringify({ returns }),
	});
