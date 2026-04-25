import { useState } from 'react';
import type { Vehicle, Trailer } from '../../types/transport';

const defaultVehicleForm = (): Partial<Vehicle> => ({
	licensePlate: '',
	name: '',
	vehicleType: '',
	isFunctional: true,
	fuelCapacity: 200,
	currentFuel: 0,
	weightCapacity: undefined,
	maxPalettes: undefined,
	passengerCapacity: undefined,
	notes: '',
	ownerUnit: '',
	isLogisticPlatoon: false,
	isFuelTanker: false,
	fuelSupplyCapacity: undefined,
	currentFuelSupply: undefined,
	litersPerMinute: undefined,
	linkedSupplyId: undefined,
});

const defaultTrailerForm = (): Partial<Trailer> => ({
	licensePlate: '',
	name: '',
	trailerType: 'CARGO',
	customTrailerType: '',
	isFunctional: true,
	isLogisticPlatoon: false,
	fuelCapacity: undefined,
	currentFuel: undefined,
	maxPalettes: undefined,
	maxJerrycans: undefined,
	notes: '',
});

export function useTransportForms() {
	const [showForm, setShowForm] = useState(false);
	const [editingItem, setEditingItem] = useState<Vehicle | Trailer | null>(null);
	const [vehicleForm, setVehicleForm] = useState<Partial<Vehicle>>(defaultVehicleForm());
	const [trailerForm, setTrailerForm] = useState<Partial<Trailer>>(defaultTrailerForm());

	const resetForm = () => {
		setShowForm(false);
		setEditingItem(null);
		setVehicleForm(defaultVehicleForm());
		setTrailerForm(defaultTrailerForm());
	};

	const startEditVehicle = (vehicle: Vehicle) => {
		setEditingItem(vehicle);
		setVehicleForm(vehicle);
		setShowForm(true);
	};

	const startEditTrailer = (trailer: Trailer) => {
		setEditingItem(trailer);
		setTrailerForm(trailer);
		setShowForm(true);
	};

	const startAddNew = () => {
		setEditingItem(null);
		setVehicleForm(defaultVehicleForm());
		setTrailerForm(defaultTrailerForm());
		setShowForm(true);
	};

	return {
		showForm,
		setShowForm,
		editingItem,
		vehicleForm,
		setVehicleForm,
		trailerForm,
		setTrailerForm,
		resetForm,
		startEditVehicle,
		startEditTrailer,
		startAddNew,
	};
}
