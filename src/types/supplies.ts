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

export interface Supply {
	id: string;
	natoClass: NATOSupplyClass;
	name: string;
	quantity: number;
	unit: string;
	description?: string;
	minLevel?: number;
	linkedTrailerId?: string;
	linkedVehicleId?: string;
}
