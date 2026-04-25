import type { NATOSupplyClass } from '../types/supplies';

export const NATO_CLASS_ICONS: Record<NATOSupplyClass, string> = {
	CLASS_I: '[I]',
	CLASS_II: '[II]',
	CLASS_III: '[III]',
	CLASS_IV: '[IV]',
	CLASS_V: '[V]',
	CLASS_VI: '[VI]',
	CLASS_VII: '[VII]',
	CLASS_VIII: '[VIII]',
	CLASS_IX: '[IX]',
	CLASS_X: '[X]',
};

export const NATO_CLASSES: NATOSupplyClass[] = [
	'CLASS_I',
	'CLASS_II',
	'CLASS_III',
	'CLASS_IV',
	'CLASS_V',
	'CLASS_VI',
	'CLASS_VII',
	'CLASS_VIII',
	'CLASS_IX',
	'CLASS_X',
];

export const UNITS: string[] = [
	'pcs',
	'kg',
	'L',
	'boxes',
	'pallets',
	'cases',
	'rolls',
	'bottles',
	'cans',
	'bags',
];
