import { useEffect, useState, useCallback } from 'react';
import * as suppliesApi from '../../api/supplies';
import * as trailersApi from '../../api/trailers';
import * as vehiclesApi from '../../api/vehicles';
import type { Supply } from '../../types/supplies';
import type { Trailer, Vehicle } from '../../types/transport';

export function useSupplies() {
	const [supplies, setSupplies] = useState<Supply[]>([]);
	const [trailers, setTrailers] = useState<Trailer[]>([]);
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async () => {
		setLoading(true);
		setError(null);
		try {
			const [s, t, v] = await Promise.all([
				suppliesApi.listSupplies(),
				trailersApi.listTrailers(),
				vehiclesApi.listVehicles(),
			]);
			setSupplies(s);
			setTrailers(t);
			setVehicles(v);
		} catch (e) {
			setError(e instanceof Error ? e.message : String(e));
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const create = useCallback(async (data: Partial<Supply>) => {
		const created = await suppliesApi.createSupply(data);
		setSupplies(prev => [...prev, created]);
		return created;
	}, []);

	const update = useCallback(async (id: string, data: Partial<Supply>) => {
		const updated = await suppliesApi.updateSupply(id, data);
		setSupplies(prev => prev.map(s => (s.id === id ? updated : s)));
		return updated;
	}, []);

	const remove = useCallback(async (id: string) => {
		await suppliesApi.deleteSupply(id);
		setSupplies(prev => prev.filter(s => s.id !== id));
	}, []);

	const patch = useCallback(async (id: string, data: Partial<Supply>) => {
		const updated = await suppliesApi.patchSupply(id, data);
		setSupplies(prev => prev.map(s => (s.id === id ? updated : s)));
		return updated;
	}, []);

	return {
		supplies,
		trailers,
		vehicles,
		loading,
		error,
		reload: load,
		create,
		update,
		remove,
		patch,
	};
}
