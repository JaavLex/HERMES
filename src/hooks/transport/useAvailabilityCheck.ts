import { useState } from 'react';
import { checkBookingAvailability } from '../../api/bookings';
import { checkTrailerBookingAvailability } from '../../api/trailerBookings';
import type { Vehicle, Trailer, VehicleBooking } from '../../types/transport';

export type AvailabilityFormData = {
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	showAll: string;
	timestamp: number;
};

export type AvailabilityResult = {
	available: boolean;
	conflicts: VehicleBooking[];
};

export function useAvailabilityCheck() {
	const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
	const [availabilityCheckVehicle, setAvailabilityCheckVehicle] = useState<
		Vehicle | Trailer | null
	>(null);
	const [availabilityForm, setAvailabilityForm] = useState<AvailabilityFormData>({
		startDate: '',
		endDate: '',
		startTime: '08:00',
		endTime: '17:00',
		showAll: 'available',
		timestamp: 0,
	});
	const [availabilityResult, setAvailabilityResult] = useState<AvailabilityResult | null>(null);

	const openAvailabilityCheck = (vehicleOrTrailer: Vehicle | Trailer) => {
		setAvailabilityCheckVehicle(vehicleOrTrailer);
		const today = new Date().toISOString().split('T')[0];
		setAvailabilityForm({
			startDate: today,
			endDate: today,
			startTime: '08:00',
			endTime: '17:00',
			showAll: 'available',
			timestamp: 0,
		});
		setAvailabilityResult(null);
		setShowAvailabilityModal(true);
	};

	const closeAvailabilityModal = () => {
		setShowAvailabilityModal(false);
		setAvailabilityCheckVehicle(null);
		setAvailabilityResult(null);
	};

	const checkAvailability = async () => {
		if (!availabilityCheckVehicle) return;

		const isVehicle = 'vehicleType' in availabilityCheckVehicle;
		const idField = isVehicle ? 'vehicleId' : 'trailerId';

		try {
			const result = isVehicle
				? await checkBookingAvailability({
						[idField]: availabilityCheckVehicle.id,
						...availabilityForm,
				  })
				: await checkTrailerBookingAvailability({
						[idField]: availabilityCheckVehicle.id,
						...availabilityForm,
				  });

			setAvailabilityResult({
				available: result.available,
				conflicts: (result.conflicts as VehicleBooking[]) || [],
			});
		} catch (error) {
			console.error('Error checking availability:', error);
		}
	};

	return {
		showAvailabilityModal,
		availabilityCheckVehicle,
		availabilityForm,
		setAvailabilityForm,
		availabilityResult,
		openAvailabilityCheck,
		closeAvailabilityModal,
		checkAvailability,
	};
}
