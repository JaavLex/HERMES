import { useState, useEffect, useCallback } from 'react';
import {
	listVehicles,
	createVehicle,
	updateVehicle,
	patchVehicle,
	deleteVehicle as apiDeleteVehicle,
} from '../../api/vehicles';
import { releaseExpiredBookings } from '../../api/bookings';
import type { Vehicle } from '../../types/transport';

export function useVehicles() {
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [loading, setLoading] = useState(false);

	const fetchVehicles = useCallback(async () => {
		setLoading(true);
		try {
			const data = await listVehicles();
			setVehicles(data);
		} catch (error) {
			console.error('Error fetching vehicles:', error);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		fetchVehicles();
	}, [fetchVehicles]);

	// Release expired bookings on mount and every 5 minutes
	useEffect(() => {
		const releaseExpired = async () => {
			try {
				const result = await releaseExpiredBookings();
				if (result.releasedVehicles.length > 0) {
					console.log(`Released ${result.releasedVehicles.length} vehicles from expired bookings`);
					fetchVehicles();
				}
			} catch (error) {
				console.error('Error releasing expired vehicle bookings:', error);
			}
		};
		releaseExpired();
		const interval = setInterval(releaseExpired, 5 * 60 * 1000);
		return () => clearInterval(interval);
	}, [fetchVehicles]);

	const saveVehicle = async (
		form: Partial<Vehicle>,
		editingId?: string
	): Promise<boolean> => {
		try {
			if (editingId) {
				const updated = await updateVehicle(editingId, form);
				setVehicles(prev => prev.map(v => (v.id === editingId ? updated : v)));
			} else {
				const created = await createVehicle(form);
				setVehicles(prev => [...prev, created]);
			}
			return true;
		} catch (error) {
			console.error('Error saving vehicle:', error);
			// Optimistic fallback for demo
			if (!editingId) {
				setVehicles(prev => [
					...prev,
					{ ...form, id: Date.now().toString() } as Vehicle,
				]);
			} else {
				setVehicles(prev =>
					prev.map(v =>
						v.id === editingId ? ({ ...form, id: editingId } as Vehicle) : v
					)
				);
			}
			return true;
		}
	};

	const deleteVehicle = async (id: string): Promise<void> => {
		try {
			await apiDeleteVehicle(id);
			setVehicles(prev => prev.filter(v => v.id !== id));
		} catch (error) {
			console.error('Error deleting vehicle:', error);
			setVehicles(prev => prev.filter(v => v.id !== id));
		}
	};

	const toggleFunctional = async (id: string, isFunctional: boolean): Promise<void> => {
		try {
			await patchVehicle(id, { isFunctional });
		} catch (error) {
			console.error('Error toggling vehicle functional:', error);
		}
		setVehicles(prev => prev.map(v => (v.id === id ? { ...v, isFunctional } : v)));
	};

	const updateFuelLevel = async (id: string, currentFuel: number): Promise<void> => {
		try {
			await patchVehicle(id, { currentFuel });
		} catch (error) {
			console.error('Error updating fuel level:', error);
		}
		setVehicles(prev => prev.map(v => (v.id === id ? { ...v, currentFuel } : v)));
	};

	const assignVehicle = async (id: string, data: Partial<Vehicle>): Promise<void> => {
		try {
			await patchVehicle(id, data);
		} catch (error) {
			console.error('Error assigning vehicle:', error);
		}
		setVehicles(prev => prev.map(v => (v.id === id ? { ...v, ...data } : v)));
	};

	const unassignVehicle = async (id: string): Promise<void> => {
		const clearData = {
			assignedToId: null as unknown as undefined,
			customDriverRank: null as unknown as undefined,
			customDriverName: null as unknown as undefined,
			customDriverCompany: null as unknown as undefined,
		};
		try {
			await patchVehicle(id, clearData);
		} catch (error) {
			console.error('Error unassigning vehicle:', error);
		}
		setVehicles(prev =>
			prev.map(v =>
				v.id === id
					? {
							...v,
							assignedToId: undefined,
							customDriverRank: undefined,
							customDriverName: undefined,
							customDriverCompany: undefined,
					  }
					: v
			)
		);
	};

	return {
		vehicles,
		loading,
		fetchVehicles,
		saveVehicle,
		deleteVehicle,
		toggleFunctional,
		updateFuelLevel,
		assignVehicle,
		unassignVehicle,
	};
}
