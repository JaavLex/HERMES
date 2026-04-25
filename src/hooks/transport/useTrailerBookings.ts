import { useState, useEffect, useCallback } from 'react';
import {
	listTrailerBookings,
	createTrailerBooking,
	updateTrailerBooking,
	deleteTrailerBooking as apiDeleteTrailerBooking,
} from '../../api/trailerBookings';
import type { Trailer, TrailerBooking } from '../../types/transport';

export type TrailerBookingFormData = {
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

export function useTrailerBookings() {
	const [allTrailerBookings, setAllTrailerBookings] = useState<
		(TrailerBooking & { trailer?: Trailer })[]
	>([]);

	const fetchTrailerBookings = useCallback(async () => {
		try {
			const data = await listTrailerBookings({ upcoming: true });
			setAllTrailerBookings(data as (TrailerBooking & { trailer?: Trailer })[]);
		} catch (error) {
			console.error('Error fetching trailer bookings:', error);
		}
	}, []);

	useEffect(() => {
		fetchTrailerBookings();
	}, [fetchTrailerBookings]);

	const [showTrailerBookingModal, setShowTrailerBookingModal] = useState(false);
	const [editingTrailerBooking, setEditingTrailerBooking] =
		useState<TrailerBooking | null>(null);

	const defaultTrailerForm = (): TrailerBookingFormData => {
		const today = new Date().toISOString().split('T')[0];
		return {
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

	const [trailerBookingForm, setTrailerBookingForm] =
		useState<TrailerBookingFormData>(defaultTrailerForm());

	const openTrailerBookingModal = (trailer?: Trailer, booking?: TrailerBooking) => {
		if (booking) {
			setEditingTrailerBooking(booking);
			setTrailerBookingForm({
				trailerId: booking.trailerId,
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
			setEditingTrailerBooking(null);
			const today = new Date().toISOString().split('T')[0];
			setTrailerBookingForm({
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
		setShowTrailerBookingModal(true);
	};

	const closeTrailerBookingModal = () => {
		setShowTrailerBookingModal(false);
		setEditingTrailerBooking(null);
	};

	const submitTrailerBooking = async (
		onRefreshTrailers: () => void
	): Promise<boolean> => {
		const form = trailerBookingForm;
		const payload = {
			trailerId: form.trailerId,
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
			if (editingTrailerBooking) {
				await updateTrailerBooking(editingTrailerBooking.id, payload);
			} else {
				await createTrailerBooking(payload);
			}
			await fetchTrailerBookings();
			onRefreshTrailers();
			closeTrailerBookingModal();
			return true;
		} catch (error) {
			console.error('Error saving trailer booking:', error);
			const msg = error instanceof Error ? error.message : 'Error saving trailer booking';
			alert(msg);
			return false;
		}
	};

	const deleteTrailerBooking = async (
		id: string,
		onRefreshTrailers: () => void
	): Promise<void> => {
		try {
			await apiDeleteTrailerBooking(id);
		} catch (error) {
			console.error('Error deleting trailer booking:', error);
		}
		await fetchTrailerBookings();
		onRefreshTrailers();
	};

	const getAvailableTrailers = (
		trailers: Trailer[],
		trailerBookings: (TrailerBooking & { trailer?: Trailer })[],
		startDate: string,
		endDate: string,
		startTime: string,
		endTime: string,
		excludeBookingId?: string
	): Trailer[] => {
		if (!startDate || !endDate || !startTime || !endTime) {
			return trailers.filter(t => t.isFunctional);
		}

		return trailers.filter(trailer => {
			if (!trailer.isFunctional) return false;
			const conflicting = trailerBookings.filter(booking => {
				if (booking.trailerId !== trailer.id) return false;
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
			return conflicting.length === 0;
		});
	};

	return {
		allTrailerBookings,
		fetchTrailerBookings,
		showTrailerBookingModal,
		editingTrailerBooking,
		trailerBookingForm,
		setTrailerBookingForm,
		openTrailerBookingModal,
		closeTrailerBookingModal,
		submitTrailerBooking,
		deleteTrailerBooking,
		getAvailableTrailers,
	};
}
