import type { Personnel } from './personnel';

export type TrailerType = 'FUEL_TANKER' | 'CARGO' | 'KITCHEN' | 'GENERATOR' | 'OTHER';

export interface VehicleBooking {
	id: string;
	vehicleId: string;
	customName: string;
	customUnit?: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	vehicle?: Vehicle;
	assignedDriverId?: string | null;
	customDriverName?: string | null;
	customDriverRank?: string | null;
	customDriverCompany?: string | null;
	assignedDriver?: Personnel | null;
}

export interface Vehicle {
	id: string;
	licensePlate: string;
	name: string;
	vehicleType: string;
	isFunctional: boolean;
	fuelCapacity: number;
	currentFuel: number;
	weightCapacity?: number;
	maxPalettes?: number;
	passengerCapacity?: number;
	isFuelTanker?: boolean;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	litersPerMinute?: number;
	linkedSupplyId?: string;
	notes?: string;
	ownerUnit?: string;
	isLogisticPlatoon: boolean;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	bookings?: VehicleBooking[];
	assignedTo?: Personnel | null;
}

export interface TrailerBooking {
	id: string;
	trailerId: string;
	customName: string;
	customUnit?: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	trailer?: Trailer;
	assignedDriverId?: string | null;
	customDriverName?: string | null;
	customDriverRank?: string | null;
	customDriverCompany?: string | null;
}

export interface Trailer {
	id: string;
	licensePlate: string;
	name: string;
	trailerType: TrailerType;
	customTrailerType?: string;
	isFunctional: boolean;
	fuelCapacity?: number;
	currentFuel?: number;
	ownerUnit?: string;
	isLogisticPlatoon?: boolean;
	weightCapacity?: number;
	maxPalettes?: number;
	maxJerrycans?: number;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	litersPerMinute?: number;
	linkedSupplyId?: string;
	notes?: string;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	bookings?: TrailerBooking[];
	assignedTo?: Personnel | null;
}
