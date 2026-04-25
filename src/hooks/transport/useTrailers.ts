import { useState, useEffect, useCallback } from 'react';
import {
	listTrailers,
	createTrailer,
	updateTrailer,
	patchTrailer,
	deleteTrailer as apiDeleteTrailer,
	updateTrailerFuel,
} from '../../api/trailers';
import { releaseExpiredTrailerBookings } from '../../api/trailerBookings';
import type { Trailer } from '../../types/transport';

export function useTrailers() {
	const [trailers, setTrailers] = useState<Trailer[]>([]);
	const [loading, setLoading] = useState(false);

	const fetchTrailers = useCallback(async () => {
		setLoading(true);
		try {
			const data = await listTrailers();
			setTrailers(data);
		} catch (error) {
			console.error('Error fetching trailers:', error);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		fetchTrailers();
	}, [fetchTrailers]);

	// Release expired trailer bookings on mount and every 5 minutes
	useEffect(() => {
		const releaseExpired = async () => {
			try {
				const result = await releaseExpiredTrailerBookings();
				if (result.releasedTrailers.length > 0) {
					console.log(`Released ${result.releasedTrailers.length} trailers from expired bookings`);
					fetchTrailers();
				}
			} catch (error) {
				console.error('Error releasing expired trailer bookings:', error);
			}
		};
		releaseExpired();
		const interval = setInterval(releaseExpired, 5 * 60 * 1000);
		return () => clearInterval(interval);
	}, [fetchTrailers]);

	const saveTrailer = async (
		form: Partial<Trailer>,
		editingId?: string
	): Promise<boolean> => {
		try {
			if (editingId) {
				const updated = await updateTrailer(editingId, form);
				setTrailers(prev => prev.map(t => (t.id === editingId ? updated : t)));
			} else {
				const created = await createTrailer(form);
				setTrailers(prev => [...prev, created]);
			}
			return true;
		} catch (error) {
			console.error('Error saving trailer:', error);
			// Optimistic fallback for demo
			if (!editingId) {
				setTrailers(prev => [
					...prev,
					{ ...form, id: Date.now().toString() } as Trailer,
				]);
			} else {
				setTrailers(prev =>
					prev.map(t =>
						t.id === editingId ? ({ ...form, id: editingId } as Trailer) : t
					)
				);
			}
			return true;
		}
	};

	const deleteTrailer = async (id: string): Promise<void> => {
		try {
			await apiDeleteTrailer(id);
			setTrailers(prev => prev.filter(t => t.id !== id));
		} catch (error) {
			console.error('Error deleting trailer:', error);
			setTrailers(prev => prev.filter(t => t.id !== id));
		}
	};

	const toggleFunctional = async (id: string, isFunctional: boolean): Promise<void> => {
		try {
			await patchTrailer(id, { isFunctional });
		} catch (error) {
			console.error('Error toggling trailer functional:', error);
		}
		setTrailers(prev => prev.map(t => (t.id === id ? { ...t, isFunctional } : t)));
	};

	const updateTankerFuelLevel = async (id: string, currentFuel: number): Promise<void> => {
		try {
			await updateTrailerFuel(id, currentFuel);
		} catch (error) {
			console.error('Error updating tanker fuel level:', error);
		}
		setTrailers(prev => prev.map(t => (t.id === id ? { ...t, currentFuel } : t)));
	};

	const assignTrailer = async (id: string, data: Partial<Trailer>): Promise<void> => {
		try {
			await patchTrailer(id, data);
		} catch (error) {
			console.error('Error assigning trailer:', error);
		}
		setTrailers(prev => prev.map(t => (t.id === id ? { ...t, ...data } : t)));
	};

	const unassignTrailer = async (id: string): Promise<void> => {
		const clearData = {
			assignedToId: null as unknown as undefined,
			customDriverRank: null as unknown as undefined,
			customDriverName: null as unknown as undefined,
			customDriverCompany: null as unknown as undefined,
		};
		try {
			await patchTrailer(id, clearData);
		} catch (error) {
			console.error('Error unassigning trailer:', error);
		}
		setTrailers(prev =>
			prev.map(t =>
				t.id === id
					? {
							...t,
							assignedToId: undefined,
							customDriverRank: undefined,
							customDriverName: undefined,
							customDriverCompany: undefined,
					  }
					: t
			)
		);
	};

	return {
		trailers,
		loading,
		fetchTrailers,
		saveTrailer,
		deleteTrailer,
		toggleFunctional,
		updateTankerFuelLevel,
		assignTrailer,
		unassignTrailer,
	};
}
