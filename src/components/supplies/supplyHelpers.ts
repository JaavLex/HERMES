import type { Supply } from '../../types/supplies';
import type { Trailer, Vehicle } from '../../types/transport';

export function isBelowMin(s: Supply): boolean {
	return !!s.minLevel && s.quantity < s.minLevel;
}

export function isLinkedToFuelSource(s: Supply): boolean {
	return !!(s.linkedTrailerId || s.linkedVehicleId);
}

export function linkedSourceInRepair(
	s: Supply,
	trailers: Trailer[],
	vehicles: Vehicle[]
): boolean {
	if (s.linkedTrailerId) {
		const tr = trailers.find(t => t.id === s.linkedTrailerId);
		return tr ? !tr.isFunctional : false;
	}
	if (s.linkedVehicleId) {
		const v = vehicles.find(x => x.id === s.linkedVehicleId);
		return v ? !v.isFunctional : false;
	}
	return false;
}
