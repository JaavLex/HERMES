import { useState, useEffect, useCallback } from 'react';
import {
	listBookings,
	createBooking,
	updateBooking,
	deleteBooking as apiDeleteBooking,
	checkBookingAvailability,
} from '../../api/bookings';
import type { Vehicle, Trailer, VehicleBooking } from '../../types/transport';

export type BookingFormData = {
	bookingType: 'vehicle' | 'trailer';
	vehicleId: string;
	trailerId: string;
	customName: string;
	customUnit: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose: string;
	notes: string;
};

const defaultBookingForm = (): BookingFormData => {
	const today = new Date().toISOString().split('T')[0];
	return {
		bookingType: 'vehicle',
		vehicleId: '',
		trailerId: '',
		customName: '',
		customUnit: '',
		startDate: today,
		endDate: today,
		startTime: '08:00',
		endTime: '17:00',
		purpose: '',
		notes: '',
	};
};

export function useVehicleBookings() {
	const [allBookings, setAllBookings] = useState<(VehicleBooking & { vehicle?: Vehicle })[]>([]);

	const fetchBookings = useCallback(async () => {
		try {
			const data = await listBookings({ upcoming: true });
			setAllBookings(data as (VehicleBooking & { vehicle?: Vehicle })[]);
		} catch (error) {
			console.error('Error fetching bookings:', error);
		}
	}, []);

	useEffect(() => {
		fetchBookings();
	}, [fetchBookings]);

	const [showBookingModal, setShowBookingModal] = useState(false);
	const [editingBooking, setEditingBooking] = useState<VehicleBooking | null>(null);
	const [bookingForm, setBookingForm] = useState<BookingFormData>(defaultBookingForm());
	const [bookingConflicts, setBookingConflicts] = useState<VehicleBooking[]>([]);

	const openBookingModal = (
		vehicle?: Vehicle,
		trailer?: Trailer,
		booking?: VehicleBooking
	) => {
		if (booking) {
			setEditingBooking(booking);
			setBookingForm({
				bookingType: 'vehicle',
				vehicleId: booking.vehicleId,
				trailerId: '',
				customName: booking.customName,
				customUnit: booking.customUnit || '',
				startDate: booking.startDate.split('T')[0],
				endDate: booking.endDate.split('T')[0],
				startTime: booking.startTime,
				endTime: booking.endTime,
				purpose: booking.purpose || '',
				notes: booking.notes || '',
			});
		} else {
			setEditingBooking(null);
			const today = new Date().toISOString().split('T')[0];
			setBookingForm({
				bookingType: trailer ? 'trailer' : 'vehicle',
				vehicleId: vehicle?.id || '',
				trailerId: trailer?.id || '',
				customName: '',
				customUnit: '',
				startDate: today,
				endDate: today,
				startTime: '08:00',
				endTime: '17:00',
				purpose: '',
				notes: '',
			});
		}
		setBookingConflicts([]);
		setShowBookingModal(true);
	};

	const closeBookingModal = () => {
		setShowBookingModal(false);
		setEditingBooking(null);
		setBookingConflicts([]);
	};

	const submitVehicleBooking = async (
		onRefreshVehicles: () => void
	): Promise<boolean> => {
		const form = bookingForm;
		const payload = {
			vehicleId: form.vehicleId,
			customName: form.customName,
			customUnit: form.customUnit || undefined,
			startDate: form.startDate,
			endDate: form.endDate,
			startTime: form.startTime,
			endTime: form.endTime,
			purpose: form.purpose,
			notes: form.notes,
		};

		try {
			if (editingBooking) {
				await updateBooking(editingBooking.id, payload);
			} else {
				await createBooking(payload);
			}
			await fetchBookings();
			onRefreshVehicles();
			closeBookingModal();
			return true;
		} catch (err: unknown) {
			// Check for 409 conflict — the error message from apiFetch contains the conflict info
			// We try to re-fetch conflict data via check-availability
			console.error('Error saving vehicle booking:', err);
			try {
				const result = await checkBookingAvailability({
					vehicleId: form.vehicleId,
					startDate: form.startDate,
					endDate: form.endDate,
					startTime: form.startTime,
					endTime: form.endTime,
					excludeBookingId: editingBooking?.id,
				});
				if (!result.available && result.conflicts) {
					setBookingConflicts(result.conflicts);
				}
			} catch {
				// ignore
			}
			return false;
		}
	};

	const deleteBooking = async (id: string, onRefreshVehicles: () => void): Promise<void> => {
		try {
			await apiDeleteBooking(id);
		} catch (error) {
			console.error('Error deleting booking:', error);
		}
		await fetchBookings();
		onRefreshVehicles();
	};

	const getAvailableVehicles = (
		vehicles: Vehicle[],
		startDate: string,
		endDate: string,
		startTime: string,
		endTime: string,
		excludeBookingId?: string
	): Vehicle[] => {
		if (!startDate || !endDate || !startTime || !endTime) {
			return vehicles.filter(v => v.isFunctional);
		}

		return vehicles.filter(vehicle => {
			if (!vehicle.isFunctional) return false;
			const conflicting = vehicle.bookings?.filter(booking => {
				if (excludeBookingId && booking.id === excludeBookingId) return false;
				if (booking.status !== 'ACTIVE') return false;
				const bookingStart = booking.startDate.split('T')[0];
				const bookingEnd = booking.endDate.split('T')[0];
				const hasDateOverlap = !(endDate < bookingStart || startDate > bookingEnd);
				if (!hasDateOverlap) return false;
				const requestStart =
					parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
				const requestEnd =
					parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
				const bookingStartMin =
					parseInt(booking.startTime.split(':')[0]) * 60 +
					parseInt(booking.startTime.split(':')[1]);
				const bookingEndMin =
					parseInt(booking.endTime.split(':')[0]) * 60 +
					parseInt(booking.endTime.split(':')[1]);
				return requestStart < bookingEndMin && requestEnd > bookingStartMin;
			});
			return !conflicting || conflicting.length === 0;
		});
	};

	return {
		allBookings,
		fetchBookings,
		showBookingModal,
		editingBooking,
		bookingForm,
		setBookingForm,
		bookingConflicts,
		openBookingModal,
		closeBookingModal,
		submitVehicleBooking,
		deleteBooking,
		getAvailableVehicles,
	};
}
