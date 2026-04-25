import { useState, useEffect, useCallback } from 'react';
import * as ordersApi from '../../api/orders';
import * as suppliesApi from '../../api/supplies';
import * as trailersApi from '../../api/trailers';
import * as vehiclesApi from '../../api/vehicles';
import type { LogisticalOrder, OrderItem, OrderStatus } from '../../types/logistics';
import type { Supply } from '../../types/supplies';
import type { Trailer, Vehicle } from '../../types/transport';

export type FuelSource = (Trailer | Vehicle) & { sourceType: 'trailer' | 'vehicle' };

function parseItems(order: LogisticalOrder): OrderItem[] {
	if (Array.isArray(order.orderItems)) return order.orderItems as OrderItem[];
	try {
		return JSON.parse(order.orderItems as string) as OrderItem[];
	} catch {
		return [];
	}
}

export function useOrders() {
	const [orders, setOrders] = useState<LogisticalOrder[]>([]);
	const [supplies, setSupplies] = useState<Supply[]>([]);
	const [fuelSources, setFuelSources] = useState<FuelSource[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const loadOrders = useCallback(async () => {
		try {
			const data = await ordersApi.listOrders();
			setOrders(data);
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
		}
	}, []);

	const loadSupplies = useCallback(async () => {
		try {
			const data = await suppliesApi.listSupplies();
			setSupplies(data);
		} catch {
			// keep empty — non-fatal
		}
	}, []);

	const loadFuelSources = useCallback(async () => {
		try {
			const [trailers, vehicles] = await Promise.all([
				trailersApi.listTrailers(),
				vehiclesApi.listVehicles(),
			]);
			const trailerSources: FuelSource[] = trailers
				.filter(t => t.trailerType === 'FUEL_TANKER' && t.isFunctional)
				.map(t => ({ ...t, sourceType: 'trailer' as const }));
			const vehicleSources: FuelSource[] = vehicles
				.filter(v => v.isFuelTanker && v.isFunctional && v.fuelSupplyCapacity)
				.map(v => ({ ...v, sourceType: 'vehicle' as const }));
			setFuelSources([...trailerSources, ...vehicleSources]);
		} catch {
			// keep empty — non-fatal
		}
	}, []);

	const loadAll = useCallback(async () => {
		setLoading(true);
		await Promise.all([loadOrders(), loadSupplies(), loadFuelSources()]);
		setLoading(false);
	}, [loadOrders, loadSupplies, loadFuelSources]);

	useEffect(() => {
		loadAll();
	}, [loadAll]);

	const createOrder = useCallback(
		async (data: Partial<LogisticalOrder>) => {
			const created = await ordersApi.createOrder(data);
			setOrders(prev => [created, ...prev]);
			await Promise.all([loadSupplies(), loadFuelSources()]);
			return created;
		},
		[loadSupplies, loadFuelSources]
	);

	const removeOrder = useCallback(async (id: string) => {
		await ordersApi.deleteOrder(id);
		setOrders(prev => prev.filter(o => o.id !== id));
	}, []);

	const restoreOrder = useCallback(
		async (id: string) => {
			await ordersApi.restoreOrder(id);
			await loadAll();
		},
		[loadAll]
	);

	const updateStatus = useCallback(async (id: string, status: OrderStatus) => {
		const updated = await ordersApi.setOrderStatus(id, status);
		setOrders(prev => prev.map(o => (o.id === id ? updated : o)));
	}, []);

	const processReturn = useCallback(
		async (id: string, returns: ordersApi.ReturnItem[]) => {
			const updated = await ordersApi.returnOrder(id, returns);
			setOrders(prev => prev.map(o => (o.id === id ? updated : o)));
			await Promise.all([loadSupplies(), loadFuelSources()]);
			return updated;
		},
		[loadSupplies, loadFuelSources]
	);

	return {
		orders,
		supplies,
		fuelSources,
		loading,
		error,
		reload: loadAll,
		createOrder,
		removeOrder,
		restoreOrder,
		updateStatus,
		processReturn,
		parseItems,
	};
}
