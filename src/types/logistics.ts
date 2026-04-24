export type OrderStatus = 'PENDING' | 'DELIVERED';

export type NATOSupplyClass =
	| 'CLASS_I'
	| 'CLASS_II'
	| 'CLASS_III'
	| 'CLASS_IV'
	| 'CLASS_V'
	| 'CLASS_VI'
	| 'CLASS_VII'
	| 'CLASS_VIII'
	| 'CLASS_IX'
	| 'CLASS_X';

export interface OrderItem {
	supplyId?: string;
	trailerId?: string;
	vehicleId?: string;
	name: string;
	natoClass: string;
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
