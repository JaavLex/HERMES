import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../types/transport';
import type { Personnel } from '../types/personnel';

export function isVehicleCurrentlyBooked(vehicle: Vehicle): boolean {
	if (!vehicle.bookings || vehicle.bookings.length === 0) return false;
	const now = new Date();
	const today = now.toISOString().split('T')[0];
	const ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
	return vehicle.bookings.some(b => {
		const s = b.startDate.split('T')[0]; const e = b.endDate.split('T')[0];
		return today >= s && today <= e && ct >= b.startTime && ct <= b.endTime;
	});
}

export function isTrailerCurrentlyBooked(
	trailer: Trailer,
	allTrailerBookings: (TrailerBooking & { trailer?: Trailer })[]
): boolean {
	const now = new Date();
	const today = now.toISOString().split('T')[0];
	const ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
	const fromTrailer = trailer.bookings?.some(b => {
		const s = b.startDate.split('T')[0]; const e = b.endDate.split('T')[0];
		return today >= s && today <= e && ct >= b.startTime && ct <= b.endTime;
	}) || false;
	const fromAll = allTrailerBookings.some(b => {
		if (b.trailerId !== trailer.id || b.status !== 'ACTIVE') return false;
		const s = b.startDate.split('T')[0]; const e = b.endDate.split('T')[0];
		return today >= s && today <= e && ct >= b.startTime && ct <= b.endTime;
	});
	return fromTrailer || fromAll;
}

export function isAssigned(item: Vehicle | Trailer): boolean {
	return !!(item.assignedToId || item.customDriverName);
}

export function getFuelPercentage(vehicle: Vehicle): number {
	if (!vehicle.fuelCapacity || vehicle.fuelCapacity === 0) return 0;
	return Math.round(((vehicle.currentFuel || 0) / vehicle.fuelCapacity) * 100);
}

export function getTankerFuelPercentage(trailer: Trailer): number {
	if (!trailer.fuelCapacity || trailer.fuelCapacity === 0) return 0;
	return Math.round(((trailer.currentFuel || 0) / trailer.fuelCapacity) * 100);
}

export function getTrailerTypeDisplay(trailer: Trailer, tFn: (key: string) => string): string {
	if (trailer.trailerType === 'OTHER' && trailer.customTrailerType) return trailer.customTrailerType;
	return tFn(`transport.trailerTypes.${trailer.trailerType}`);
}

export function getAssignedName(
	item: Vehicle | Trailer,
	personnel: Personnel[],
	getRankAbbr: (rank: string) => string,
	tFn: (key: string) => string
): string | null {
	if (item.assignedToId) {
		const person = personnel.find(p => p.id === item.assignedToId);
		return person ? `${getRankAbbr(person.rank)} ${person.lastName}` : tFn('common.unknown');
	}
	if (item.customDriverName) {
		return `${getRankAbbr(item.customDriverRank || '')} ${item.customDriverName}${item.customDriverCompany ? ` (${item.customDriverCompany})` : ''}`;
	}
	// Check if currently booked (vehicle only)
	if ('fuelCapacity' in item) {
		const v = item as Vehicle;
		if (!v.bookings) return null;
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const ct = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
		const booking = v.bookings.find(b => {
			const s = b.startDate.split('T')[0]; const e = b.endDate.split('T')[0];
			return today >= s && today <= e && ct >= b.startTime && ct <= b.endTime;
		}) as VehicleBooking | undefined;
		if (booking?.customName) return `${booking.customName} (${tFn('transport.booked')})`;
	}
	return null;
}
