import { useState, useEffect, useCallback } from 'react';
import * as ordersApi from '../../api/orders';
import * as suppliesApi from '../../api/supplies';
import * as trailersApi from '../../api/trailers';
import * as vehiclesApi from '../../api/vehicles';
import type { LogisticalOrder, OrderItem, OrderStatus } from '../../types/logistics';
import type { Supply } from '../../types/supplies';
import type { Trailer, Vehicle } from '../../types/transport';
import { useMemberVault } from '../../contexts/MemberVaultContext';
import { encryptOrderNotes, decryptOrderNotes } from '../../utils/orderCrypto';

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
	const vault = useMemberVault();
	const [orders, setOrders] = useState<LogisticalOrder[]>([]);
	const [supplies, setSupplies] = useState<Supply[]>([]);
	const [fuelSources, setFuelSources] = useState<FuelSource[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Decrypt the `notes` field of every row using the active platoon
	// master key. Encrypted rows the caller cannot decrypt come back with
	// notes=null and would render as "🔒 locked" in the UI.
	const decryptList = useCallback(
		async (raw: LogisticalOrder[]): Promise<LogisticalOrder[]> => {
			return Promise.all(
				raw.map(async o => {
					const { notes } = await decryptOrderNotes(
						o as unknown as Parameters<typeof decryptOrderNotes>[0],
						vault.platoonKey,
					);
					return { ...o, notes: notes ?? '' } as LogisticalOrder;
				}),
			);
		},
		[vault.platoonKey],
	);

	const loadOrders = useCallback(async () => {
		try {
			const data = await ordersApi.listOrders();
			setOrders(await decryptList(data));
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
		}
	}, [decryptList]);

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
			let payload: Partial<LogisticalOrder> = data;
			// If the platoon vault is unlocked, encrypt the notes field
			// before sending. Otherwise the row is written plaintext —
			// caller is expected to gate this in the UI when E2EE is
			// required.
			if (vault.platoonKey) {
				const enc = await encryptOrderNotes(
					data.notes ?? null,
					vault.platoonKey,
					vault.keyVersion,
				);
				payload = {
					...data,
					notes: undefined,
					...(enc as unknown as Partial<LogisticalOrder>),
				};
			}
			const created = await ordersApi.createOrder(payload);
			const [decrypted] = await decryptList([created]);
			setOrders(prev => [decrypted, ...prev]);
			await Promise.all([loadSupplies(), loadFuelSources()]);
			return decrypted;
		},
		[loadSupplies, loadFuelSources, vault.platoonKey, vault.keyVersion, decryptList],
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

	const updateStatus = useCallback(
		async (id: string, status: OrderStatus) => {
			const updated = await ordersApi.setOrderStatus(id, status);
			const [decrypted] = await decryptList([updated]);
			setOrders(prev => prev.map(o => (o.id === id ? decrypted : o)));
		},
		[decryptList],
	);

	const processReturn = useCallback(
		async (id: string, returns: ordersApi.ReturnItem[]) => {
			const updated = await ordersApi.returnOrder(id, returns);
			const [decrypted] = await decryptList([updated]);
			setOrders(prev => prev.map(o => (o.id === id ? decrypted : o)));
			await Promise.all([loadSupplies(), loadFuelSources()]);
			return decrypted;
		},
		[loadSupplies, loadFuelSources, decryptList],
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
