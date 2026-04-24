import type { NATOSupplyClass } from './supplies';
export type { NATOSupplyClass };

export type OrderStatus = 'PENDING' | 'DELIVERED';

export interface OrderItem {
	supplyId?: string;
	trailerId?: string;
	vehicleId?: string;
	name: string;
	natoClass: NATOSupplyClass;
	quantity: number;
	returned?: number;
	unit: string;
	sourceName?: string;
}

export interface LogisticalOrder {
	id: string;
	orderDate: string;
	platoon: string;
	company: string;
	personInChargeRank: string;
	personInChargeName: string;
	status: OrderStatus;
	notes?: string;
	orderItems: string | OrderItem[];
	createdAt: string;
}
