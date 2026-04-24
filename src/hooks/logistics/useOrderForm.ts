import { useState, useCallback } from 'react';
import { format } from 'date-fns';
import type { OrderItem, NATOSupplyClass } from '../../types/logistics';
import type { Supply } from '../../types/supplies';
import type { FuelSource } from './useOrders';
import type { Trailer, Vehicle } from '../../types/transport';

export interface OrderFormData {
	orderDate: string;
	platoon: string;
	company: string;
	personInChargeRank: string;
	personInChargeName: string;
	notes: string;
}

export function useOrderForm(initialPlatoon = '') {
	const [formData, setFormData] = useState<OrderFormData>({
		orderDate: format(new Date(), 'yyyy-MM-dd'),
		platoon: initialPlatoon,
		company: '',
		personInChargeRank: 'SERGEANT',
		personInChargeName: '',
		notes: '',
	});

	const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
	const [showAddItem, setShowAddItem] = useState(false);
	const [selectedClass, setSelectedClass] = useState<NATOSupplyClass>('CLASS_I');

	const reset = useCallback(
		(platoon = initialPlatoon) => {
			setFormData({
				orderDate: format(new Date(), 'yyyy-MM-dd'),
				platoon,
				company: '',
				personInChargeRank: 'SERGEANT',
				personInChargeName: '',
				notes: '',
			});
			setOrderItems([]);
			setShowAddItem(false);
		},
		[initialPlatoon]
	);

	const getAvailableQuantity = useCallback(
		(supplyId: string, supplies: Supply[]): number => {
			const supply = supplies.find(s => s.id === supplyId);
			if (!supply) return 0;
			const alreadyOrdered = orderItems
				.filter(item => item.supplyId === supplyId)
				.reduce((sum, item) => sum + item.quantity, 0);
			return Math.max(0, supply.quantity - alreadyOrdered);
		},
		[orderItems]
	);

	const getAvailableFuel = useCallback(
		(sourceId: string, fuelSources: FuelSource[]): number => {
			const source = fuelSources.find(t => t.id === sourceId);
			if (!source) return 0;
			const currentFuel =
				source.sourceType === 'vehicle'
					? (source as Vehicle).currentFuelSupply || 0
					: (source as Trailer).currentFuel || 0;
			const alreadyOrdered = orderItems
				.filter(item => item.trailerId === sourceId || item.vehicleId === sourceId)
				.reduce((sum, item) => sum + item.quantity, 0);
			return Math.max(0, currentFuel - alreadyOrdered);
		},
		[orderItems]
	);

	const addSupplyItem = useCallback(
		(supply: Supply, quantity: number, available: number) => {
			const actualQuantity = Math.min(quantity, available);
			if (actualQuantity <= 0) return;
			setOrderItems(prev => [
				...prev,
				{
					supplyId: supply.id,
					name: supply.name,
					natoClass: supply.natoClass,
					quantity: actualQuantity,
					unit: supply.unit,
				},
			]);
			setShowAddItem(false);
		},
		[]
	);

	const addFuelItem = useCallback(
		(source: FuelSource, quantity: number, available: number) => {
			const actualQuantity = Math.min(quantity, available);
			if (actualQuantity <= 0) return;
			const item: OrderItem = {
				name: `Fuel from ${source.name} [${source.sourceType === 'vehicle' ? 'Vehicle' : 'Trailer'}]`,
				natoClass: 'CLASS_III',
				quantity: actualQuantity,
				unit: 'L',
				sourceName: source.name,
			};
			if (source.sourceType === 'vehicle') {
				item.vehicleId = source.id;
			} else {
				item.trailerId = source.id;
			}
			setOrderItems(prev => [...prev, item]);
			setShowAddItem(false);
		},
		[]
	);

	const removeItem = useCallback((index: number) => {
		setOrderItems(prev => prev.filter((_, i) => i !== index));
	}, []);

	return {
		formData,
		setFormData,
		orderItems,
		setOrderItems,
		showAddItem,
		setShowAddItem,
		selectedClass,
		setSelectedClass,
		reset,
		getAvailableQuantity,
		getAvailableFuel,
		addSupplyItem,
		addFuelItem,
		removeItem,
	};
}
