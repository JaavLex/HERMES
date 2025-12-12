import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import {
	Plus,
	Trash2,
	RotateCcw,
	Package,
	Fuel,
	Calendar,
	User,
	ChevronDown,
	ChevronRight,
	AlertTriangle,
	CheckCircle,
	Clock,
	Undo2,
	ArrowUp,
	ArrowDown,
	Printer,
	Search,
} from 'lucide-react';
import { format } from 'date-fns';
import logoSrc from '../assets/logo.svg';

// Types
interface Supply {
	id: string;
	natoClass: NATOSupplyClass;
	name: string;
	quantity: number;
	unit: string;
	description?: string;
	linkedTrailerId?: string;
}

interface Trailer {
	id: string;
	name: string;
	trailerType: string;
	isFunctional: boolean;
	fuelCapacity?: number;
	currentFuel?: number;
}

interface Vehicle {
	id: string;
	name: string;
	vehicleType: string;
	isFunctional: boolean;
	isFuelTanker?: boolean;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
}

type FuelSource = (Trailer | Vehicle) & { sourceType: 'trailer' | 'vehicle' };

interface OrderItem {
	supplyId?: string;
	trailerId?: string;
	vehicleId?: string;
	name: string;
	natoClass: string;
	quantity: number;
	returned?: number; // Quantity returned (optional, defaults to 0)
	unit: string;
	sourceName?: string;
}

type OrderStatus = 'PENDING' | 'DELIVERED';

interface LogisticalOrder {
	id: string;
	orderDate: string;
	platoon: string;
	company: string;
	personInChargeRank: string;
	personInChargeName: string;
	status: OrderStatus;
	notes?: string;
	orderItems: string; // JSON string
	createdAt: string;
}

type NATOSupplyClass =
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

// NATO Supply Class keys (for iteration)
const NATO_CLASS_KEYS: NATOSupplyClass[] = [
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

// NATO Supply Class icons only (static, no translation needed)
const NATO_CLASS_ICONS: Record<NATOSupplyClass, string> = {
	CLASS_I: 'I',
	CLASS_II: 'II',
	CLASS_III: 'III',
	CLASS_IV: 'IV',
	CLASS_V: 'V',
	CLASS_VI: 'VI',
	CLASS_VII: 'VII',
	CLASS_VIII: 'VIII',
	CLASS_IX: 'IX',
	CLASS_X: 'X',
};

const RANKS: Record<string, string> = {
	SOLDIER: 'Sdt',
	CORPORAL: 'Cpl',
	SERGEANT: 'Sgt',
	STAFF_SERGEANT: 'Sgt-Chef',
	LIEUTENANT: 'Lt',
	CAPTAIN: 'Cpt',
	MAJOR: 'Maj',
};

// Translation-aware getter
const getRankAbbr = (rank: string, t: (key: string) => string): string => {
	const translated = t(`personnel.rankAbbreviations.${rank}`);
	return translated && !translated.includes('rankAbbreviations')
		? translated
		: RANKS[rank] || rank;
};

// Mobile detection hook
const useMediaQuery = (query: string) => {
	const [matches, setMatches] = useState(false);
	useEffect(() => {
		const media = window.matchMedia(query);
		if (media.matches !== matches) setMatches(media.matches);
		const listener = () => setMatches(media.matches);
		media.addEventListener('change', listener);
		return () => media.removeEventListener('change', listener);
	}, [matches, query]);
	return matches;
};

export default function LogisticalOrders() {
	const { t } = useTranslation();
	const { currentPlatoon } = useAuth();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const [orders, setOrders] = useState<LogisticalOrder[]>([]);
	const [supplies, setSupplies] = useState<Supply[]>([]);
	const [fuelSources, setFuelSources] = useState<FuelSource[]>([]);
	const [showForm, setShowForm] = useState(false);
	const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());

	// Search state
	const [searchTerm, setSearchTerm] = useState('');

	// Sorting state for orders list
	const [sortConfig, setSortConfig] = useState<{
		key: 'date' | 'platoon' | 'company' | 'status';
		direction: 'asc' | 'desc';
	}>({ key: 'date', direction: 'desc' });

	// Sorting state for individual order items (per order)
	const [itemSortConfigs, setItemSortConfigs] = useState<
		Record<
			string,
			{
				key: 'class' | 'item' | 'source' | 'ordered' | 'returned' | 'used';
				direction: 'asc' | 'desc';
			}
		>
	>({});

	// Return modal state
	const [showReturnModal, setShowReturnModal] = useState(false);
	const [returningOrder, setReturningOrder] = useState<LogisticalOrder | null>(null);
	const [returnQuantities, setReturnQuantities] = useState<Record<number, number>>(
		{}
	);

	// Form state
	const [formData, setFormData] = useState({
		orderDate: format(new Date(), 'yyyy-MM-dd'),
		platoon: currentPlatoon?.name || '',
		company: '',
		personInChargeRank: 'SERGEANT',
		personInChargeName: '',
		notes: '',
	});

	const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
	const [showAddItem, setShowAddItem] = useState(false);
	const [selectedClass, setSelectedClass] = useState<NATOSupplyClass>('CLASS_I');

	// Fetch data
	const fetchOrders = async () => {
		try {
			const res = await fetch('/api/orders');
			if (res.ok) {
				const data = await res.json();
				setOrders(data);
			}
		} catch (error) {
			console.error('Error fetching orders:', error);
		}
	};

	const fetchSupplies = async () => {
		try {
			const res = await fetch('/api/supplies');
			if (res.ok) {
				const data = await res.json();
				setSupplies(data);
			}
		} catch (error) {
			console.error('Error fetching supplies:', error);
			// Mock data
			setSupplies([
				{
					id: '1',
					natoClass: 'CLASS_I',
					name: 'Combat Rations (EPA)',
					quantity: 500,
					unit: 'pcs',
				},
				{
					id: '2',
					natoClass: 'CLASS_III',
					name: 'Diesel Fuel',
					quantity: 5000,
					unit: 'L',
				},
				{
					id: '3',
					natoClass: 'CLASS_V',
					name: '5.56mm NATO',
					quantity: 25000,
					unit: 'pcs',
				},
			]);
		}
	};

	const fetchFuelTankers = async () => {
		try {
			// Fetch trailers
			const trailersRes = await fetch('/api/trailers');
			const trailers: Trailer[] = trailersRes.ok ? await trailersRes.json() : [];

			// Fetch vehicles
			const vehiclesRes = await fetch('/api/vehicles');
			const vehicles: Vehicle[] = vehiclesRes.ok ? await vehiclesRes.json() : [];

			// Combine functional fuel tankers from both sources
			const trailerSources: FuelSource[] = trailers
				.filter(t => t.trailerType === 'FUEL_TANKER' && t.isFunctional)
				.map(t => ({ ...t, sourceType: 'trailer' as const }));

			const vehicleSources: FuelSource[] = vehicles
				.filter(v => v.isFuelTanker && v.isFunctional && v.fuelSupplyCapacity)
				.map(v => ({ ...v, sourceType: 'vehicle' as const }));

			setFuelSources([...trailerSources, ...vehicleSources]);
		} catch (error) {
			console.error('Error fetching fuel sources:', error);
			// Mock data
			setFuelSources([
				{
					id: '1',
					name: 'Fuel Tanker Alpha',
					trailerType: 'FUEL_TANKER',
					isFunctional: true,
					fuelCapacity: 5000,
					currentFuel: 3500,
					sourceType: 'trailer',
				} as FuelSource,
			]);
		}
	};

	useEffect(() => {
		fetchOrders();
		fetchSupplies();
		fetchFuelTankers();
	}, []);

	// Sort handler for table columns
	const handleSort = (key: typeof sortConfig.key) => {
		setSortConfig(prev => ({
			key,
			direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
		}));
	};

	// Compute sorted and filtered orders based on sortConfig and searchTerm
	const sortedOrders = useMemo(() => {
		// First filter by search term
		const filtered = orders.filter(order => {
			if (!searchTerm.trim()) return true;
			const search = searchTerm.toLowerCase().trim();
			const orderId = order.id.slice(-8).toUpperCase();
			return (
				orderId.toLowerCase().includes(search) ||
				order.platoon.toLowerCase().includes(search) ||
				order.company.toLowerCase().includes(search) ||
				order.personInChargeName.toLowerCase().includes(search)
			);
		});

		// Then sort
		return filtered.sort((a, b) => {
			const direction = sortConfig.direction === 'asc' ? 1 : -1;

			switch (sortConfig.key) {
				case 'date':
					return (
						direction *
						(new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime())
					);
				case 'platoon':
					return direction * a.platoon.localeCompare(b.platoon);
				case 'company':
					return direction * a.company.localeCompare(b.company);
				case 'status':
					return direction * a.status.localeCompare(b.status);
				default:
					return 0;
			}
		});
	}, [orders, sortConfig, searchTerm]);

	// Sort handler for individual order items
	const handleItemSort = (
		orderId: string,
		key: 'class' | 'item' | 'source' | 'ordered' | 'returned' | 'used'
	) => {
		setItemSortConfigs(prev => {
			const currentConfig = prev[orderId];
			return {
				...prev,
				[orderId]: {
					key,
					direction:
						currentConfig?.key === key && currentConfig.direction === 'asc'
							? 'desc'
							: 'asc',
				},
			};
		});
	};

	// Sort items for a specific order
	const getSortedItems = (orderId: string, items: OrderItem[]): OrderItem[] => {
		const sortConfig = itemSortConfigs[orderId];
		if (!sortConfig) return items;

		return [...items].sort((a, b) => {
			const direction = sortConfig.direction === 'asc' ? 1 : -1;

			switch (sortConfig.key) {
				case 'class':
					return direction * a.natoClass.localeCompare(b.natoClass);
				case 'item':
					return direction * a.name.localeCompare(b.name);
				case 'source':
					return direction * (a.sourceName || '').localeCompare(b.sourceName || '');
				case 'ordered':
					return direction * (a.quantity - b.quantity);
				case 'returned':
					return direction * ((a.returned || 0) - (b.returned || 0));
				case 'used': {
					const aUsed = a.quantity - (a.returned || 0);
					const bUsed = b.quantity - (b.returned || 0);
					return direction * (aUsed - bUsed);
				}
				default:
					return 0;
			}
		});
	};

	// Get available quantity for a supply
	const getAvailableQuantity = (supplyId: string): number => {
		const supply = supplies.find(s => s.id === supplyId);
		if (!supply) return 0;

		// Subtract already added items from this order
		const alreadyOrdered = orderItems
			.filter(item => item.supplyId === supplyId)
			.reduce((sum, item) => sum + item.quantity, 0);

		return Math.max(0, supply.quantity - alreadyOrdered);
	};

	// Get available fuel for a tanker (trailer or vehicle)
	const getAvailableFuel = (sourceId: string): number => {
		const source = fuelSources.find(t => t.id === sourceId);
		if (!source) return 0;

		const currentFuel =
			source.sourceType === 'vehicle'
				? (source as Vehicle).currentFuelSupply || 0
				: (source as Trailer).currentFuel || 0;

		// Subtract already added items from this order (check both trailerId and vehicleId)
		const alreadyOrdered = orderItems
			.filter(item => item.trailerId === sourceId || item.vehicleId === sourceId)
			.reduce((sum, item) => sum + item.quantity, 0);

		return Math.max(0, currentFuel - alreadyOrdered);
	};

	// Add item to order
	const addOrderItem = (supply: Supply, quantity: number) => {
		const available = getAvailableQuantity(supply.id);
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
	};

	// Add fuel from tanker (trailer or vehicle)
	const addFuelItem = (source: FuelSource, quantity: number) => {
		const available = getAvailableFuel(source.id);
		const actualQuantity = Math.min(quantity, available);

		if (actualQuantity <= 0) return;

		const item: OrderItem = {
			name: `Fuel from ${source.name} [${
				source.sourceType === 'vehicle' ? 'Vehicle' : 'Trailer'
			}]`,
			natoClass: 'CLASS_III',
			quantity: actualQuantity,
			unit: 'L',
			sourceName: source.name,
		};

		// Set the correct ID based on source type
		if (source.sourceType === 'vehicle') {
			item.vehicleId = source.id;
		} else {
			item.trailerId = source.id;
		}

		setOrderItems(prev => [...prev, item]);
		setShowAddItem(false);
	};

	// Remove item from order
	const removeOrderItem = (index: number) => {
		setOrderItems(prev => prev.filter((_, i) => i !== index));
	};

	// Submit order
	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (orderItems.length === 0) {
			alert(t('orders.addAtLeastOneItem'));
			return;
		}

		try {
			const res = await fetch('/api/orders', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					...formData,
					orderItems,
				}),
			});

			if (res.ok) {
				fetchOrders();
				fetchSupplies();
				fetchFuelTankers();
				resetForm();
			}
		} catch (error) {
			console.error('Error creating order:', error);
			// For demo - create local order
			const orderId = crypto.randomUUID();
			const newOrder: LogisticalOrder = {
				id: orderId,
				...formData,
				status: 'PENDING',
				orderItems: JSON.stringify(orderItems),
				createdAt: new Date().toISOString(),
			};
			setOrders(prev => [newOrder, ...prev]);
			resetForm();
		}
	};

	// Delete order (simple)
	const deleteOrder = async (id: string) => {
		if (!confirm(t('orders.deleteConfirm'))) return;

		try {
			await fetch(`/api/orders/${id}`, { method: 'DELETE' });
			setOrders(prev => prev.filter(o => o.id !== id));
		} catch (error) {
			console.error('Error deleting order:', error);
			setOrders(prev => prev.filter(o => o.id !== id));
		}
	};

	// Delete order and restore inventory
	const deleteAndRestore = async (id: string) => {
		if (!confirm(t('orders.deleteRestoreConfirm'))) return;

		try {
			await fetch(`/api/orders/${id}/restore`, { method: 'DELETE' });
			fetchOrders();
			fetchSupplies();
			fetchFuelTankers();
		} catch (error) {
			console.error('Error deleting order:', error);
			setOrders(prev => prev.filter(o => o.id !== id));
		}
	};

	// Update order status
	const updateOrderStatus = async (id: string, status: OrderStatus) => {
		try {
			const res = await fetch(`/api/orders/${id}/status`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ status }),
			});
			if (res.ok) {
				setOrders(prev => prev.map(o => (o.id === id ? { ...o, status } : o)));
			}
		} catch (error) {
			console.error('Error updating order status:', error);
			// Update locally anyway
			setOrders(prev => prev.map(o => (o.id === id ? { ...o, status } : o)));
		}
	};

	// Open return modal
	const openReturnModal = (order: LogisticalOrder) => {
		setReturningOrder(order);
		setReturnQuantities({});
		setShowReturnModal(true);
	};

	// Close return modal
	const closeReturnModal = () => {
		setShowReturnModal(false);
		setReturningOrder(null);
		setReturnQuantities({});
	};

	// Process returns
	const processReturns = async () => {
		if (!returningOrder) return;

		const returns = Object.entries(returnQuantities)
			.filter(([, qty]) => qty > 0)
			.map(([idx, qty]) => ({
				itemIndex: parseInt(idx),
				returnQuantity: qty,
			}));

		if (returns.length === 0) {
			alert(t('orders.enterReturnQty'));
			return;
		}

		try {
			const res = await fetch(`/api/orders/${returningOrder.id}/return`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ returns }),
			});

			if (res.ok) {
				fetchOrders();
				fetchSupplies();
				fetchFuelTankers();
				closeReturnModal();
				alert(t('orders.returnsProcessed'));
			} else {
				const error = await res.json();
				alert(
					`${t('common.error')}: ${
						error.error || t('orders.failedToProcessReturns')
					}`
				);
			}
		} catch (error) {
			console.error('Error processing returns:', error);
			alert(t('orders.failedToProcessReturns'));
		}
	};

	// Print order
	const printOrder = (order: LogisticalOrder) => {
		const items: OrderItem[] = JSON.parse(order.orderItems);
		const orderDate = format(new Date(order.orderDate), 'dd.MM.yyyy');
		const printDate = format(new Date(), 'dd.MM.yyyy HH:mm');

		// Group items by NATO class
		const itemRows = items
			.map((item, idx) => {
				const alreadyReturned = item.returned || 0;
				const netQuantity = item.quantity - alreadyReturned;
				return `
				<tr>
					<td style="padding: 8px; border: 1px solid #ccc;">${idx + 1}</td>
					<td style="padding: 8px; border: 1px solid #ccc; font-weight: bold;">${
						NATO_CLASS_ICONS[item.natoClass as NATOSupplyClass] || ''
					}</td>
					<td style="padding: 8px; border: 1px solid #ccc;">${item.name}${
					item.sourceName ? ` (${item.sourceName})` : ''
				}</td>
					<td style="padding: 8px; border: 1px solid #ccc; text-align: right;">${item.quantity.toLocaleString()} ${
					item.unit
				}</td>
					<td style="padding: 8px; border: 1px solid #ccc; text-align: right;">${
						alreadyReturned > 0
							? alreadyReturned.toLocaleString() + ' ' + item.unit
							: '-'
					}</td>
					<td style="padding: 8px; border: 1px solid #ccc; text-align: right; font-weight: bold;">${netQuantity.toLocaleString()} ${
					item.unit
				}</td>
				</tr>
			`;
			})
			.join('');

		const generatePage = (isCopy: boolean) => `
			<div class="page${isCopy ? ' page-break' : ''}">
				${isCopy ? `<div class="watermark">${t('orders.copy')}</div>` : ''}
				<div class="header">
					<div class="logo"><img src="${logoSrc}" style="height: 36px; width: auto;" /></div>
					<div class="title">
						<h1>HERMES</h1>
						<h2>${t('orders.materialDeliveryOrder')}</h2>
					</div>
					<div class="order-info">
						<div class="order-number">${t('orders.orderNumber')} #${order.id
			.slice(-8)
			.toUpperCase()}</div>
						<div class="order-date">${orderDate}</div>
					</div>
				</div>

				<div class="info-section">
					<div class="info-box">
						<h3>${t('orders.recipient')}</h3>
						<p class="recipient-name">${getRankAbbr(order.personInChargeRank, t)} ${
			order.personInChargeName
		}</p>
						<p>${order.platoon} - ${order.company}</p>
					</div>
					<div class="info-box">
						<h3>${t('common.status')}</h3>
						<p class="status ${order.status.toLowerCase()}">${t(
			`orders.status.${order.status.toLowerCase()}`
		)}</p>
					</div>
				</div>

				${
					order.notes
						? `
				<div class="notes-section">
					<h3>${t('common.notes')}</h3>
					<p>${order.notes}</p>
				</div>
				`
						: ''
				}

				<div class="items-section">
					<h3>${t('orders.orderedItems')}</h3>
					<table>
						<thead>
							<tr>
								<th style="width: 40px;">#</th>
								<th style="width: 50px;">${t('orders.class')}</th>
								<th>${t('orders.itemDescription')}</th>
								<th style="width: 100px; text-align: right;">${t('orders.ordered')}</th>
								<th style="width: 100px; text-align: right;">${t('orders.returned')}</th>
								<th style="width: 100px; text-align: right;">${t('orders.netQty')}</th>
							</tr>
						</thead>
						<tbody>
							${itemRows}
						</tbody>
					</table>
				</div>

				<div class="signatures">
					<div class="signature-box">
						<h4>${t('orders.deliverer')}</h4>
						<div class="signature-line"></div>
						<p class="signature-label">${t('orders.nameRankSignature')}</p>
						<p class="signature-date">${t('orders.signatureDate')}: _______________</p>
					</div>
					<div class="signature-box">
						<h4>${t('orders.recipient')}</h4>
						<div class="signature-line"></div>
						<p class="signature-label">${t('orders.nameRankSignature')}</p>
						<p class="signature-date">${t('orders.signatureDate')}: _______________</p>
						<p class="signature-note">${t('orders.recipientConfirmation')}</p>
					</div>
				</div>

				<div class="footer">
					<p>${t('common.printed')}: ${printDate} | ${
			isCopy ? t('orders.recipientCopy') : t('orders.original')
		}</p>
				</div>
			</div>
		`;

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Order - ${order.platoon}/${order.company} - ${orderDate}</title>
				<style>
					* { margin: 0; padding: 0; box-sizing: border-box; }
					body { font-family: 'Arial', sans-serif; font-size: 12px; color: #333; margin: 0; padding: 0; }
					
					@page { 
						size: A4;
						margin: 0; 
					}
					
					@media print {
						html, body { 
							width: 210mm;
							margin: 0;
							padding: 0;
							-webkit-print-color-adjust: exact; 
							print-color-adjust: exact;
						}
						.page { 
							margin: 0;
							page-break-inside: avoid;
							page-break-after: auto;
						}
						.page-break {
							page-break-before: always;
						}
					}
					
					.page {
						width: 210mm;
						height: 297mm;
						padding: 15mm;
						margin: 0;
						position: relative;
						overflow: hidden;
						box-sizing: border-box;
					}
					
					.page-break {
						page-break-before: always;
					}
					
					.watermark {
						position: absolute;
						top: 50%;
						left: 50%;
						transform: translate(-50%, -50%) rotate(-45deg);
						font-size: 120px;
						font-weight: bold;
						color: rgba(0, 0, 0, 0.06);
						pointer-events: none;
						z-index: 0;
						letter-spacing: 20px;
					}
					
					.header {
						display: flex;
						align-items: center;
						border-bottom: 3px solid #4a5d23;
						padding-bottom: 15px;
						margin-bottom: 20px;
						position: relative;
						z-index: 1;
					}
					.logo { margin-right: 15px; display: flex; align-items: center; }
					.logo img { height: 48px; width: auto; }
					.title { flex: 1; }
					.title h1 { font-size: 20px; color: #4a5d23; letter-spacing: 2px; }
					.title h2 { font-size: 14px; font-weight: normal; color: #666; margin-top: 4px; }
					.order-info { text-align: right; }
					.order-number { font-size: 14px; font-weight: bold; color: #4a5d23; }
					.order-date { font-size: 12px; color: #666; margin-top: 4px; }
					
					.info-section {
						display: flex;
						gap: 20px;
						margin-bottom: 20px;
						position: relative;
						z-index: 1;
					}
					.info-box {
						flex: 1;
						background: #f5f5f5;
						padding: 12px;
						border-radius: 4px;
						border-left: 4px solid #4a5d23;
					}
					.info-box h3 { font-size: 10px; text-transform: uppercase; color: #666; margin-bottom: 6px; }
					.recipient-name { font-size: 16px; font-weight: bold; }
					.status { font-size: 14px; font-weight: bold; text-transform: uppercase; }
					.status.delivered { color: #22c55e; }
					.status.pending { color: #f59e0b; }
					
					.notes-section {
						background: #fffbeb;
						padding: 12px;
						border-radius: 4px;
						border-left: 4px solid #f59e0b;
						margin-bottom: 20px;
						position: relative;
						z-index: 1;
					}
					.notes-section h3 { font-size: 10px; text-transform: uppercase; color: #666; margin-bottom: 6px; }
					
					.items-section {
						margin-bottom: 30px;
						position: relative;
						z-index: 1;
					}
					.items-section h3 { 
						font-size: 12px; 
						text-transform: uppercase; 
						color: #4a5d23; 
						margin-bottom: 10px;
						letter-spacing: 1px;
					}
					table { width: 100%; border-collapse: collapse; }
					th { 
						background: #4a5d23; 
						color: white; 
						padding: 10px 8px; 
						text-align: left; 
						font-size: 11px;
						text-transform: uppercase;
					}
					td { padding: 8px; border: 1px solid #ddd; }
					tbody tr:nth-child(even) { background: #f9f9f9; }
					
					.signatures {
						display: flex;
						gap: 40px;
						margin-top: 40px;
						position: relative;
						z-index: 1;
					}
					.signature-box {
						flex: 1;
						padding: 15px;
						border: 2px solid #4a5d23;
						border-radius: 4px;
					}
					.signature-box h4 { 
						font-size: 12px; 
						text-transform: uppercase; 
						color: #4a5d23; 
						margin-bottom: 20px;
						letter-spacing: 1px;
					}
					.signature-line {
						border-bottom: 1px solid #333;
						height: 50px;
						margin-bottom: 8px;
					}
					.signature-label { font-size: 10px; color: #666; }
					.signature-date { font-size: 10px; color: #666; margin-top: 10px; }
					.signature-note { 
						font-size: 9px; 
						color: #888; 
						font-style: italic; 
						margin-top: 10px;
						border-top: 1px dashed #ccc;
						padding-top: 8px;
					}
					
					.footer {
						position: absolute;
						bottom: 15mm;
						left: 15mm;
						right: 15mm;
						text-align: center;
						font-size: 10px;
						color: #999;
						border-top: 1px solid #ddd;
						padding-top: 10px;
					}
				</style>
			</head>
			<body>
				${generatePage(false)}
				${generatePage(true)}
			</body>
			</html>
		`;

		const printWindow = window.open(
			'',
			'_blank',
			'width=900,height=700,scrollbars=yes,resizable=yes'
		);
		if (printWindow) {
			printWindow.document.write(printContent);
			printWindow.document.close();
			setTimeout(() => {
				printWindow.print();
			}, 300);
		}
	};

	const resetForm = () => {
		setShowForm(false);
		setFormData({
			orderDate: format(new Date(), 'yyyy-MM-dd'),
			platoon: currentPlatoon?.name || '',
			company: '',
			personInChargeRank: 'SERGEANT',
			personInChargeName: '',
			notes: '',
		});
		setOrderItems([]);
		setShowAddItem(false);
	};

	const toggleOrderExpanded = (id: string) => {
		setExpandedOrders(prev => {
			const next = new Set(prev);
			if (next.has(id)) {
				next.delete(id);
			} else {
				next.add(id);
			}
			return next;
		});
	};

	// Get supplies filtered by class (excluding linked fuel tanker supplies)
	const getSuppliesByClass = (natoClass: NATOSupplyClass) => {
		return supplies.filter(s => s.natoClass === natoClass && !s.linkedTrailerId);
	};

	// Calculate total items in order by class
	const getOrderTotalsByClass = (items: OrderItem[]) => {
		const totals: Record<string, number> = {};
		for (const item of items) {
			totals[item.natoClass] = (totals[item.natoClass] || 0) + 1;
		}
		return totals;
	};

	return (
		<div>
			<div className="page-header">
				<h1>{t('orders.title')}</h1>
				<p>{t('orders.subtitle')}</p>
			</div>
			{/* Stats */}
			{isMobile ? (
				<div
					style={{
						padding: '10px 12px',
						background: 'var(--bg-secondary)',
						borderRadius: '6px',
						marginBottom: '16px',
						fontSize: '12px',
						display: 'flex',
						flexWrap: 'wrap',
						gap: '10px',
						lineHeight: '1.4',
					}}
				>
					<span>
						<strong>{orders.length}</strong> {t('orders.totalOrders')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong>
							{
								orders.filter(o => {
									const orderDate = new Date(o.orderDate);
									const today = new Date();
									return orderDate.toDateString() === today.toDateString();
								}).length
							}
						</strong>{' '}
						{t('orders.mobile.todayShort')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong>
							{fuelSources
								.reduce((sum: number, source: FuelSource) => {
									const fuelAmount =
										source.sourceType === 'vehicle'
											? (source as Vehicle).currentFuelSupply || 0
											: (source as Trailer).currentFuel || 0;
									return sum + fuelAmount;
								}, 0)
								.toLocaleString()}
							L
						</strong>{' '}
						{t('orders.mobile.fuelShort')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong style={{ color: 'var(--success)' }}>
							{supplies.filter(s => !s.linkedTrailerId && s.quantity > 0).length}
						</strong>{' '}
						{t('orders.mobile.inStockShort')}
					</span>
				</div>
			) : (
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: 'repeat(4, 1fr)',
						gap: '16px',
						marginBottom: '24px',
					}}
				>
					<div className="stat-card">
						<Package
							size={28}
							color="var(--olive-dark)"
							style={{ marginBottom: '12px' }}
						/>
						<div className="stat-value">{orders.length}</div>
						<div className="stat-label">{t('orders.totalOrders')}</div>
					</div>
					<div className="stat-card">
						<Calendar
							size={28}
							color="var(--olive-dark)"
							style={{ marginBottom: '12px' }}
						/>
						<div className="stat-value">
							{
								orders.filter(o => {
									const orderDate = new Date(o.orderDate);
									const today = new Date();
									return orderDate.toDateString() === today.toDateString();
								}).length
							}
						</div>
						<div className="stat-label">{t('orders.todaysOrders')}</div>
					</div>
					<div className="stat-card">
						<Fuel
							size={28}
							color="var(--olive-dark)"
							style={{ marginBottom: '12px' }}
						/>
						<div className="stat-value">
							{fuelSources
								.reduce((sum: number, source: FuelSource) => {
									const fuelAmount =
										source.sourceType === 'vehicle'
											? (source as Vehicle).currentFuelSupply || 0
											: (source as Trailer).currentFuel || 0;
									return sum + fuelAmount;
								}, 0)
								.toLocaleString()}
							L
						</div>
						<div className="stat-label">{t('orders.fuelAvailable')}</div>
					</div>
					<div className="stat-card">
						<CheckCircle
							size={28}
							color="var(--success)"
							style={{ marginBottom: '12px' }}
						/>
						<div className="stat-value" style={{ color: 'var(--success)' }}>
							{supplies.filter(s => !s.linkedTrailerId && s.quantity > 0).length}
						</div>
						<div className="stat-label">{t('orders.itemsInStock')}</div>
					</div>
				</div>
			)}{' '}
			{/* Create Order Button */}
			{!showForm && (
				<button
					className="btn btn-primary"
					onClick={() => setShowForm(true)}
					style={{
						marginBottom: '20px',
						fontSize: isMobile ? '13px' : undefined,
						padding: isMobile ? '10px 14px' : undefined,
					}}
				>
					<Plus size={isMobile ? 14 : 16} />{' '}
					{isMobile ? t('orders.mobile.newOrderShort') : t('orders.createNewOrder')}
				</button>
			)}{' '}
			{/* Order Form */}
			{showForm && (
				<div className="card" style={{ marginBottom: '24px' }}>
					<div className="card-header">
						<h2 className="card-title">{t('orders.newOrder')}</h2>
					</div>
					<form onSubmit={handleSubmit}>
						{/* Order Details */}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)',
								gap: isMobile ? '12px' : '16px',
								marginBottom: '20px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('orders.orderDate')} *</label>
								<input
									type="date"
									className="form-input"
									value={formData.orderDate}
									onChange={e =>
										setFormData(prev => ({ ...prev, orderDate: e.target.value }))
									}
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('orders.platoon')} *</label>
								<input
									type="text"
									className="form-input"
									value={formData.platoon}
									onChange={e =>
										setFormData(prev => ({ ...prev, platoon: e.target.value }))
									}
									placeholder={t('orders.platoonPlaceholder')}
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('orders.company')} *</label>
								<input
									type="text"
									className="form-input"
									value={formData.company}
									onChange={e =>
										setFormData(prev => ({ ...prev, company: e.target.value }))
									}
									placeholder={t('orders.companyPlaceholder')}
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('common.notes')}</label>
								<input
									type="text"
									className="form-input"
									value={formData.notes}
									onChange={e =>
										setFormData(prev => ({ ...prev, notes: e.target.value }))
									}
									placeholder={t('orders.optionalNotes')}
								/>
							</div>
						</div>

						{/* Person in Charge */}
						<div
							style={{
								padding: '16px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
								marginBottom: '20px',
							}}
						>
							<h3
								style={{
									fontSize: isMobile ? '13px' : '14px',
									marginBottom: '12px',
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
								}}
							>
								<User size={isMobile ? 14 : 16} />{' '}
								{isMobile ? 'Resp.' : t('orders.personInCharge')}
							</h3>
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: isMobile ? '1fr' : '150px 1fr',
									gap: isMobile ? '12px' : '16px',
								}}
							>
								<div className="form-group" style={{ marginBottom: 0 }}>
									<label className="form-label">{t('orders.rank')} *</label>
									<select
										className="form-select"
										value={formData.personInChargeRank}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												personInChargeRank: e.target.value,
											}))
										}
										required
									>
										{Object.entries(RANKS).map(([key, label]) => (
											<option key={key} value={key}>
												{label}
											</option>
										))}
									</select>
								</div>
								<div className="form-group" style={{ marginBottom: 0 }}>
									<label className="form-label">{t('common.name')} *</label>
									<input
										type="text"
										className="form-input"
										value={formData.personInChargeName}
										onChange={e =>
											setFormData(prev => ({
												...prev,
												personInChargeName: e.target.value,
											}))
										}
										placeholder={t('orders.namePlaceholder')}
										required
									/>
								</div>
							</div>
						</div>

						{/* Order Items */}
						<div
							style={{
								border: '2px solid var(--border-color)',
								borderRadius: '8px',
								padding: '16px',
								marginBottom: '20px',
							}}
						>
							<div
								style={{
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'center',
									marginBottom: '16px',
								}}
							>
								<h3
									style={{
										fontSize: '14px',
										margin: 0,
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
									}}
								>
									<Package size={16} /> {t('orders.orderItems')} ({orderItems.length}
									)
								</h3>
								<button
									type="button"
									className="btn btn-small btn-primary"
									onClick={() => setShowAddItem(true)}
								>
									<Plus size={14} /> {t('orders.addItem')}
								</button>
							</div>

							{/* Items List */}
							{orderItems.length === 0 ? (
								<div
									style={{
										textAlign: 'center',
										padding: isMobile ? '20px' : '30px',
										opacity: 0.6,
										fontSize: isMobile ? '13px' : undefined,
									}}
								>
									{t('orders.noItemsYet')}
								</div>
							) : isMobile ? (
								<div
									style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
								>
									{orderItems.map((item, index) => (
										<div
											key={index}
											style={{
												padding: '10px',
												border: '1px solid var(--border-color)',
												borderRadius: '6px',
												background: 'var(--bg-primary)',
												fontSize: '13px',
											}}
										>
											<div
												style={{
													display: 'flex',
													justifyContent: 'space-between',
													marginBottom: '6px',
												}}
											>
												<div
													style={{
														display: 'flex',
														alignItems: 'center',
														gap: '6px',
													}}
												>
													<span style={{ fontSize: '14px', fontWeight: 'bold' }}>
														{NATO_CLASS_ICONS[item.natoClass as NATOSupplyClass]}
													</span>
													<span
														style={{ fontSize: '11px', color: 'var(--text-muted)' }}
													>
														{t(`supplies.natoClasses.${item.natoClass}`)}
													</span>
												</div>
												<button
													type="button"
													className="btn btn-small btn-danger"
													onClick={() => removeOrderItem(index)}
													style={{ padding: '4px 8px' }}
												>
													<Trash2 size={10} />
												</button>
											</div>
											<div style={{ fontWeight: '600', marginBottom: '4px' }}>
												{item.name}
											</div>
											{item.sourceName && (
												<div
													style={{
														fontSize: '11px',
														color: 'var(--text-muted)',
														marginBottom: '4px',
													}}
												>
													{t('orders.source')}: {item.sourceName}
												</div>
											)}
											<div
												style={{
													fontFamily: 'monospace',
													fontSize: '12px',
													fontWeight: 'bold',
												}}
											>
												{item.quantity.toLocaleString()}{' '}
												<span
													style={{
														color: 'var(--text-muted)',
														fontWeight: 'normal',
													}}
												>
													{item.unit}
												</span>
											</div>
										</div>
									))}
								</div>
							) : (
								<table
									className="data-table"
									style={{
										marginBottom: 0,
										width: '100%',
										tableLayout: 'auto',
										borderCollapse: 'collapse',
									}}
								>
									<thead>
										<tr>
											<th
												style={{
													minWidth: '140px',
													width: '20%',
													border: '1px solid var(--border-color)',
													padding: '12px 16px',
												}}
											>
												{t('orders.class')}
											</th>
											<th
												style={{
													minWidth: '200px',
													width: '35%',
													border: '1px solid var(--border-color)',
													padding: '12px 16px',
												}}
											>
												{t('orders.item')}
											</th>
											<th
												style={{
													minWidth: '150px',
													width: '25%',
													border: '1px solid var(--border-color)',
													padding: '12px 16px',
												}}
											>
												{t('orders.source')}
											</th>
											<th
												style={{
													minWidth: '120px',
													width: '15%',
													textAlign: 'right',
													border: '1px solid var(--border-color)',
													padding: '12px 16px',
												}}
											>
												{t('orders.quantity')}
											</th>
											<th
												style={{
													width: '60px',
													textAlign: 'center',
													border: '1px solid var(--border-color)',
													padding: '12px 16px',
												}}
											></th>
										</tr>
									</thead>
									<tbody>
										{orderItems.map((item, index) => (
											<tr key={index}>
												<td
													style={{
														padding: '12px 16px',
														border: '1px solid var(--border-color)',
													}}
												>
													<span
														style={{
															display: 'inline-flex',
															alignItems: 'center',
															gap: '8px',
															fontSize: '14px',
														}}
													>
														<span style={{ fontSize: '16px' }}>
															{NATO_CLASS_ICONS[item.natoClass as NATOSupplyClass]}
														</span>
														<span style={{ fontWeight: '500' }}>
															{t(`supplies.natoClasses.${item.natoClass}`)}
														</span>
													</span>
												</td>
												<td
													style={{
														padding: '12px 16px',
														fontWeight: '500',
														border: '1px solid var(--border-color)',
													}}
												>
													{item.name}
												</td>
												<td
													style={{
														padding: '12px 16px',
														color: 'var(--text-muted)',
														border: '1px solid var(--border-color)',
													}}
												>
													{item.sourceName || '-'}
												</td>
												<td
													style={{
														padding: '12px 16px',
														textAlign: 'right',
														fontFamily: 'monospace',
														fontSize: '14px',
														whiteSpace: 'nowrap',
														border: '1px solid var(--border-color)',
													}}
												>
													{item.quantity.toLocaleString()}{' '}
													<span
														style={{ color: 'var(--text-muted)', fontSize: '13px' }}
													>
														{item.unit}
													</span>
												</td>
												<td
													style={{
														padding: '8px',
														textAlign: 'center',
														border: '1px solid var(--border-color)',
													}}
												>
													<button
														type="button"
														className="btn btn-small btn-danger"
														onClick={() => removeOrderItem(index)}
													>
														<Trash2 size={12} />
													</button>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							)}
						</div>

						{/* Vehicle Requirements Disclaimer */}
						{orderItems.length > 0 && (
							<div
								style={{
									background: 'var(--warning-bg)',
									border: '1px solid var(--warning)',
									borderRadius: '8px',
									padding: '16px',
									marginTop: '16px',
								}}
							>
								<div
									style={{
										fontSize: '14px',
										fontWeight: '600',
										marginBottom: '12px',
										color: 'var(--warning-dark)',
									}}
								>
									{t('orders.vehicleDisclaimerTitle')}
								</div>
								<div
									style={{
										fontSize: '13px',
										color: 'var(--text-primary)',
										lineHeight: '1.6',
									}}
								>
									<div style={{ marginBottom: '6px' }}>
										{t('orders.vehicleDisclaimerFood')}
									</div>
									<div style={{ marginBottom: '6px' }}>
										{t('orders.vehicleDisclaimerExplosives')}
									</div>
									<div style={{ marginBottom: '6px' }}>
										{t('orders.vehicleDisclaimerPlanning')}
									</div>
									<div
										style={{
											marginTop: '12px',
											paddingTop: '12px',
											borderTop: '1px solid var(--warning)',
											fontStyle: 'italic',
											fontSize: '12px',
										}}
									>
										{t('orders.vehicleDisclaimerNote')}
									</div>
								</div>
							</div>
						)}

						{/* Add Item Modal */}
						{showAddItem && (
							<div
								style={{
									position: 'fixed',
									top: 0,
									left: 0,
									right: 0,
									bottom: 0,
									background: 'rgba(0,0,0,0.6)',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									zIndex: 1000,
								}}
							>
								<div
									className="card"
									style={{
										width: '600px',
										maxHeight: '80vh',
										overflow: 'auto',
										boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
									}}
								>
									<div
										className="card-header"
										style={{
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'center',
											position: 'sticky',
											top: 0,
											background: 'var(--bg-primary)',
											zIndex: 1,
										}}
									>
										<h2 className="card-title">{t('orders.addItemToOrder')}</h2>
										<button
											type="button"
											className="btn btn-small btn-secondary"
											onClick={() => setShowAddItem(false)}
										>
											✕
										</button>
									</div>

									{/* Class Selector */}
									<div style={{ marginBottom: '16px' }}>
										<label className="form-label">{t('orders.selectClass')}</label>
										<select
											className="form-select"
											value={selectedClass}
											onChange={e =>
												setSelectedClass(e.target.value as NATOSupplyClass)
											}
										>
											{NATO_CLASS_KEYS.map(key => (
												<option key={key} value={key}>
													{NATO_CLASS_ICONS[key]} {t(`supplies.natoClasses.${key}`)}
												</option>
											))}
										</select>
									</div>

									{/* Fuel Tankers (only for CLASS_III) */}
									{selectedClass === 'CLASS_III' && fuelSources.length > 0 && (
										<div
											style={{
												marginBottom: '16px',
												padding: '12px',
												background:
													'linear-gradient(135deg, var(--olive-dark) 0%, #4a5c3a 100%)',
												borderRadius: '8px',
												color: 'white',
											}}
										>
											<h4
												style={{
													margin: '0 0 12px 0',
													fontSize: '13px',
													display: 'flex',
													alignItems: 'center',
													gap: '6px',
												}}
											>
												<Fuel size={14} /> {t('orders.fuelTankers')}
											</h4>
											{fuelSources.map(source => {
												const available = getAvailableFuel(source.id);
												const capacity =
													source.sourceType === 'vehicle'
														? (source as Vehicle).fuelSupplyCapacity || 0
														: (source as Trailer).fuelCapacity || 0;
												const sourceLabel =
													source.sourceType === 'vehicle'
														? t('orders.vehicle')
														: t('orders.trailer');
												return (
													<div
														key={source.id}
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '12px',
															padding: '8px',
															background: 'rgba(255,255,255,0.1)',
															borderRadius: '6px',
															marginBottom: '8px',
														}}
													>
														<div style={{ flex: 1 }}>
															<div
																style={{
																	fontWeight: 'bold',
																	display: 'flex',
																	alignItems: 'center',
																	gap: '6px',
																}}
															>
																<span>{source.name}</span>
																<span style={{ fontSize: '10px', opacity: 0.7 }}>
																	{sourceLabel}
																</span>
															</div>
															<div style={{ fontSize: '12px', opacity: 0.8 }}>
																{t('orders.available')}: {available.toLocaleString()}
																L / {capacity.toLocaleString()}L
															</div>
														</div>
														{available > 0 && (
															<AddQuantityButton
																maxQuantity={available}
																unit="L"
																onAdd={qty => addFuelItem(source, qty)}
															/>
														)}
														{available === 0 && (
															<span style={{ fontSize: '12px', opacity: 0.6 }}>
																{t('orders.empty')}
															</span>
														)}
													</div>
												);
											})}
										</div>
									)}

									{/* Supplies List */}
									<div>
										<h4 style={{ margin: '0 0 12px 0', fontSize: '13px' }}>
											{NATO_CLASS_ICONS[selectedClass]}{' '}
											{t(`supplies.natoClasses.${selectedClass}`)} -{' '}
											{t('orders.items')}
										</h4>
										{getSuppliesByClass(selectedClass).length === 0 ? (
											<div
												style={{
													textAlign: 'center',
													padding: '20px',
													opacity: 0.6,
												}}
											>
												{t('orders.noItemsInClass')}
											</div>
										) : (
											<div
												style={{
													display: 'flex',
													flexDirection: 'column',
													gap: '8px',
												}}
											>
												{getSuppliesByClass(selectedClass).map(supply => {
													const available = getAvailableQuantity(supply.id);
													return (
														<div
															key={supply.id}
															style={{
																display: 'flex',
																alignItems: 'center',
																gap: '12px',
																padding: '10px',
																background: 'var(--bg-secondary)',
																borderRadius: '6px',
																border:
																	available === 0
																		? '1px solid var(--warning)'
																		: '1px solid var(--border-color)',
															}}
														>
															<div style={{ flex: 1 }}>
																<div style={{ fontWeight: 'bold' }}>
																	{supply.name}
																</div>
																<div
																	style={{
																		fontSize: '12px',
																		color:
																			available === 0
																				? 'var(--warning)'
																				: 'var(--text-muted)',
																	}}
																>
																	{t('orders.available')}:{' '}
																	{available.toLocaleString()} {supply.unit}
																</div>
															</div>
															{available > 0 && (
																<AddQuantityButton
																	maxQuantity={available}
																	unit={supply.unit}
																	onAdd={qty => addOrderItem(supply, qty)}
																/>
															)}
															{available === 0 && (
																<span
																	style={{
																		fontSize: '12px',
																		color: 'var(--warning)',
																	}}
																>
																	<AlertTriangle size={12} />{' '}
																	{t('orders.outOfStock')}
																</span>
															)}
														</div>
													);
												})}
											</div>
										)}
									</div>
								</div>
							</div>
						)}

						{/* Form Actions */}
						<div
							style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
						>
							<button
								type="button"
								className="btn btn-secondary"
								onClick={resetForm}
							>
								{t('common.cancel')}
							</button>
							<button
								type="submit"
								className="btn btn-primary"
								disabled={orderItems.length === 0}
							>
								<CheckCircle size={16} style={{ marginRight: '6px' }} />
								{t('orders.createOrder')}
							</button>
						</div>
					</form>
				</div>
			)}
			{/* Orders History */}
			<div className="card">
				<div className="card-header">
					<h2 className="card-title">{t('orders.orderHistory')}</h2>
				</div>

				{orders.length === 0 ? (
					<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
						{t('orders.noOrdersYet')}
					</div>
				) : (
					<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
						{/* Search and Sort Controls */}
						<div
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: isMobile ? '12px' : '16px',
								padding: isMobile ? '10px' : '12px 16px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
								fontSize: isMobile ? '12px' : '13px',
								flexWrap: 'wrap',
							}}
						>
							{/* Search Input */}
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									flex: '1',
									minWidth: isMobile ? '100%' : '200px',
								}}
							>
								<Search size={isMobile ? 14 : 16} color="var(--text-muted)" />
								<input
									type="text"
									placeholder={
										isMobile ? t('common.search') : t('orders.searchPlaceholder')
									}
									value={searchTerm}
									onChange={e => setSearchTerm(e.target.value)}
									style={{
										flex: 1,
										padding: isMobile ? '6px 8px' : '6px 10px',
										border: '1px solid var(--border-color)',
										borderRadius: '4px',
										fontSize: isMobile ? '12px' : '13px',
										background: 'var(--bg-primary)',
									}}
								/>
								{searchTerm && (
									<button
										className="btn btn-small"
										onClick={() => setSearchTerm('')}
										style={{ padding: '4px 8px', fontSize: '11px' }}
									>
										{t('orders.clear')}
									</button>
								)}
							</div>

							{/* Sort Buttons */}
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									flexWrap: 'wrap',
									width: isMobile ? '100%' : 'auto',
								}}
							>
								<span
									style={{
										fontWeight: 'bold',
										fontSize: isMobile ? '11px' : undefined,
									}}
								>
									{t('orders.sortBy')}:
								</span>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => handleSort('date')}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '4px',
										background:
											sortConfig.key === 'date'
												? 'var(--olive-dark)'
												: 'transparent',
										color: sortConfig.key === 'date' ? 'white' : 'inherit',
										fontSize: isMobile ? '11px' : undefined,
										padding: isMobile ? '4px 8px' : undefined,
									}}
								>
									{isMobile ? t('orders.mobile.dateShort') : t('orders.date')}
									{sortConfig.key === 'date' &&
										(sortConfig.direction === 'asc' ? (
											<ArrowUp size={12} />
										) : (
											<ArrowDown size={12} />
										))}
								</button>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => handleSort('platoon')}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '4px',
										background:
											sortConfig.key === 'platoon'
												? 'var(--olive-dark)'
												: 'transparent',
										color: sortConfig.key === 'platoon' ? 'white' : 'inherit',
										fontSize: isMobile ? '11px' : undefined,
										padding: isMobile ? '4px 8px' : undefined,
									}}
								>
									{isMobile ? t('orders.mobile.platoonShort') : t('orders.platoon')}
									{sortConfig.key === 'platoon' &&
										(sortConfig.direction === 'asc' ? (
											<ArrowUp size={12} />
										) : (
											<ArrowDown size={12} />
										))}
								</button>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => handleSort('company')}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '4px',
										background:
											sortConfig.key === 'company'
												? 'var(--olive-dark)'
												: 'transparent',
										color: sortConfig.key === 'company' ? 'white' : 'inherit',
										fontSize: isMobile ? '11px' : undefined,
										padding: isMobile ? '4px 8px' : undefined,
									}}
								>
									{isMobile ? t('orders.mobile.companyShort') : t('orders.company')}
									{sortConfig.key === 'company' &&
										(sortConfig.direction === 'asc' ? (
											<ArrowUp size={12} />
										) : (
											<ArrowDown size={12} />
										))}
								</button>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => handleSort('status')}
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '4px',
										background:
											sortConfig.key === 'status'
												? 'var(--olive-dark)'
												: 'transparent',
										color: sortConfig.key === 'status' ? 'white' : 'inherit',
										fontSize: isMobile ? '11px' : undefined,
										padding: isMobile ? '4px 8px' : undefined,
									}}
								>
									{isMobile ? t('orders.mobile.statusShort') : t('common.status')}
									{sortConfig.key === 'status' &&
										(sortConfig.direction === 'asc' ? (
											<ArrowUp size={12} />
										) : (
											<ArrowDown size={12} />
										))}
								</button>
							</div>
						</div>
						{sortedOrders.map(order => {
							const items: OrderItem[] = JSON.parse(order.orderItems);
							const isExpanded = expandedOrders.has(order.id);
							const classTotals = getOrderTotalsByClass(items);

							return (
								<div
									key={order.id}
									style={{
										border: '1px solid var(--border-color)',
										borderRadius: '8px',
										overflow: 'hidden',
									}}
								>
									{/* Order Header */}
									<div
										style={{
											display: 'flex',
											alignItems: isMobile ? 'flex-start' : 'center',
											flexDirection: isMobile ? 'column' : 'row',
											gap: isMobile ? '8px' : '16px',
											padding: isMobile ? '12px' : '16px',
											background: 'var(--bg-secondary)',
											cursor: 'pointer',
										}}
										onClick={() => toggleOrderExpanded(order.id)}
									>
										{isMobile ? (
											<>
												<div
													style={{
														display: 'flex',
														alignItems: 'center',
														gap: '8px',
														width: '100%',
													}}
												>
													{isExpanded ? (
														<ChevronDown size={18} />
													) : (
														<ChevronRight size={18} />
													)}
													<div
														style={{
															fontWeight: 'bold',
															fontFamily: 'monospace',
															fontSize: '14px',
														}}
													>
														{format(new Date(order.orderDate), 'dd.MM.yy')}
													</div>
													<div
														style={{
															fontSize: '10px',
															color: 'var(--text-muted)',
															fontFamily: 'monospace',
														}}
													>
														#{order.id.slice(-6).toUpperCase()}
													</div>
													<span
														style={{
															fontSize: '10px',
															padding: '3px 8px',
															background:
																order.status === 'DELIVERED'
																	? 'var(--success)'
																	: 'var(--warning)',
															color: 'white',
															borderRadius: '10px',
															fontWeight: 'bold',
															marginLeft: 'auto',
														}}
													>
														{order.status === 'DELIVERED' ? '✓' : '⏱'}
													</span>
												</div>
												<div style={{ paddingLeft: '26px', width: '100%' }}>
													<div
														style={{
															fontWeight: 'bold',
															fontSize: '13px',
															marginBottom: '4px',
														}}
													>
														{order.platoon} - {order.company}
													</div>
													<div
														style={{
															fontSize: '11px',
															color: 'var(--text-muted)',
															marginBottom: '6px',
														}}
													>
														{getRankAbbr(order.personInChargeRank, t)}{' '}
														{order.personInChargeName}
													</div>
													<div
														style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}
													>
														{Object.entries(classTotals).map(([cls, count]) => (
															<span
																key={cls}
																style={{
																	fontSize: '10px',
																	padding: '2px 5px',
																	background: 'var(--olive-dark)',
																	color: 'white',
																	borderRadius: '3px',
																}}
															>
																{NATO_CLASS_ICONS[cls as NATOSupplyClass]} {count}
															</span>
														))}
														<span
															style={{
																fontSize: '11px',
																color: 'var(--text-muted)',
																marginLeft: '4px',
															}}
														>
															{items.length} items
														</span>
													</div>
												</div>
											</>
										) : (
											<>
												{isExpanded ? (
													<ChevronDown size={20} />
												) : (
													<ChevronRight size={20} />
												)}

												<div
													style={{
														fontWeight: 'bold',
														minWidth: '100px',
														fontFamily: 'monospace',
													}}
												>
													{format(new Date(order.orderDate), 'dd.MM.yyyy')}
												</div>

												<div
													style={{
														fontSize: '11px',
														color: 'var(--text-muted)',
														fontFamily: 'monospace',
														minWidth: '90px',
													}}
												>
													#{order.id.slice(-8).toUpperCase()}
												</div>

												<div style={{ flex: 1 }}>
													<div style={{ fontWeight: 'bold' }}>
														{order.platoon} - {order.company}
													</div>
													<div
														style={{ fontSize: '12px', color: 'var(--text-muted)' }}
													>
														{getRankAbbr(order.personInChargeRank, t)}{' '}
														{order.personInChargeName}
													</div>
												</div>

												<div
													style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
												>
													{Object.entries(classTotals).map(([cls, count]) => (
														<span
															key={cls}
															style={{
																fontSize: '11px',
																padding: '2px 6px',
																background: 'var(--olive-dark)',
																color: 'white',
																borderRadius: '4px',
															}}
														>
															{NATO_CLASS_ICONS[cls as NATOSupplyClass]} {count}
														</span>
													))}
												</div>

												{/* Status Badge */}
												<span
													style={{
														fontSize: '11px',
														padding: '4px 10px',
														background:
															order.status === 'DELIVERED'
																? 'var(--success)'
																: 'var(--warning)',
														color: 'white',
														borderRadius: '12px',
														fontWeight: 'bold',
														display: 'flex',
														alignItems: 'center',
														gap: '4px',
													}}
												>
													{order.status === 'DELIVERED' ? (
														<CheckCircle size={12} />
													) : (
														<Clock size={12} />
													)}
													{order.status === 'DELIVERED'
														? t('orders.status.delivered')
														: t('orders.status.pending')}
												</span>

												<div
													style={{ fontSize: '12px', color: 'var(--text-muted)' }}
												>
													{items.length} {t('orders.items')}
												</div>
											</>
										)}
									</div>

									{/* Order Details (expanded) */}
									{isExpanded && (
										<div
											style={{
												padding: '16px',
												borderTop: '1px solid var(--border-color)',
											}}
										>
											{/* Status Toggle */}
											<div
												style={{
													display: 'flex',
													flexDirection: isMobile ? 'column' : 'row',
													alignItems: isMobile ? 'stretch' : 'center',
													gap: isMobile ? '8px' : '16px',
													marginBottom: '16px',
													padding: isMobile ? '10px' : '12px',
													background: 'var(--bg-secondary)',
													borderRadius: '8px',
												}}
											>
												<span
													style={{
														fontWeight: 'bold',
														fontSize: isMobile ? '12px' : undefined,
													}}
												>
													{t('orders.statusLabel')}
												</span>
												<div
													style={{
														display: 'flex',
														gap: '8px',
														flex: isMobile ? 1 : undefined,
													}}
												>
													<button
														className={`btn btn-small ${
															order.status === 'PENDING'
																? 'btn-primary'
																: 'btn-secondary'
														}`}
														onClick={e => {
															e.stopPropagation();
															updateOrderStatus(order.id, 'PENDING');
														}}
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '4px',
															fontSize: isMobile ? '11px' : undefined,
															flex: isMobile ? 1 : undefined,
															justifyContent: 'center',
														}}
													>
														<Clock size={isMobile ? 12 : 14} />{' '}
														{isMobile
															? t('orders.mobile.pendingShort')
															: t('orders.status.pending')}
													</button>
													<button
														className={`btn btn-small ${
															order.status === 'DELIVERED'
																? 'btn-primary'
																: 'btn-secondary'
														}`}
														onClick={e => {
															e.stopPropagation();
															updateOrderStatus(order.id, 'DELIVERED');
														}}
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '4px',
															fontSize: isMobile ? '11px' : undefined,
															flex: isMobile ? 1 : undefined,
															justifyContent: 'center',
														}}
													>
														<CheckCircle size={isMobile ? 12 : 14} />{' '}
														{isMobile
															? t('orders.mobile.deliveredShort')
															: t('orders.status.delivered')}
													</button>
												</div>{' '}
												<div
													style={{
														marginLeft: isMobile ? 0 : 'auto',
														display: 'flex',
														gap: '8px',
														flex: isMobile ? 1 : undefined,
													}}
												>
													<button
														className="btn btn-small btn-secondary"
														onClick={e => {
															e.stopPropagation();
															printOrder(order);
														}}
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: isMobile ? '4px' : '6px',
															fontSize: isMobile ? '11px' : undefined,
															flex: isMobile ? 1 : undefined,
															justifyContent: 'center',
														}}
													>
														<Printer size={isMobile ? 12 : 14} />{' '}
														{isMobile ? t('common.print') : t('common.print')}
													</button>
													<button
														className="btn btn-small btn-secondary"
														onClick={e => {
															e.stopPropagation();
															openReturnModal(order);
														}}
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: isMobile ? '4px' : '6px',
															fontSize: isMobile ? '11px' : undefined,
															flex: isMobile ? 1 : undefined,
															justifyContent: 'center',
														}}
													>
														<Undo2 size={isMobile ? 12 : 14} />{' '}
														{isMobile
															? t('orders.mobile.returnsShort')
															: t('orders.recipientReturn')}
													</button>
												</div>
											</div>

											{order.notes && (
												<div
													style={{
														marginBottom: '16px',
														padding: isMobile ? '6px' : '8px',
														background: 'var(--bg-secondary)',
														borderRadius: '4px',
														fontSize: isMobile ? '12px' : '13px',
													}}
												>
													<strong>{t('common.notes')}:</strong> {order.notes}
												</div>
											)}

											{isMobile ? (
												<div
													style={{
														display: 'flex',
														flexDirection: 'column',
														gap: '8px',
														marginBottom: '16px',
													}}
												>
													{getSortedItems(order.id, items).map((item, idx) => {
														const returned = item.returned || 0;
														const used = item.quantity - returned;
														return (
															<div
																key={idx}
																style={{
																	padding: '10px',
																	border: '1px solid var(--border-color)',
																	borderRadius: '6px',
																	background: 'var(--bg-primary)',
																	fontSize: '12px',
																}}
															>
																<div
																	style={{
																		display: 'flex',
																		justifyContent: 'space-between',
																		marginBottom: '6px',
																		alignItems: 'start',
																	}}
																>
																	<div
																		style={{
																			display: 'flex',
																			alignItems: 'center',
																			gap: '6px',
																		}}
																	>
																		<span
																			style={{
																				fontSize: '14px',
																				fontWeight: 'bold',
																			}}
																		>
																			{
																				NATO_CLASS_ICONS[
																					item.natoClass as NATOSupplyClass
																				]
																			}
																		</span>
																		<span
																			style={{
																				fontSize: '11px',
																				color: 'var(--text-muted)',
																			}}
																		>
																			{t(`supplies.natoClasses.${item.natoClass}`)}
																		</span>
																	</div>
																	<div style={{ textAlign: 'right' }}>
																		<div
																			style={{
																				fontFamily: 'monospace',
																				fontWeight: 'bold',
																				fontSize: '13px',
																			}}
																		>
																			{used.toLocaleString()}{' '}
																			<span
																				style={{
																					fontSize: '11px',
																					color: 'var(--text-muted)',
																					fontWeight: 'normal',
																				}}
																			>
																				{item.unit}
																			</span>
																		</div>
																		<div
																			style={{
																				fontSize: '10px',
																				color: 'var(--text-muted)',
																			}}
																		>
																			used
																		</div>
																	</div>
																</div>
																<div
																	style={{
																		fontWeight: '600',
																		marginBottom: '4px',
																		fontSize: '13px',
																	}}
																>
																	{item.name}
																</div>
																{item.sourceName && (
																	<div
																		style={{
																			fontSize: '11px',
																			color: 'var(--text-muted)',
																			marginBottom: '6px',
																		}}
																	>
																		{t('orders.source')}: {item.sourceName}
																	</div>
																)}
																<div
																	style={{
																		display: 'flex',
																		justifyContent: 'space-between',
																		fontSize: '11px',
																		paddingTop: '6px',
																		borderTop: '1px solid var(--border-color)',
																	}}
																>
																	<span>
																		<span style={{ color: 'var(--text-muted)' }}>
																			Ordered:
																		</span>{' '}
																		<span style={{ fontFamily: 'monospace' }}>
																			{item.quantity.toLocaleString()} {item.unit}
																		</span>
																	</span>
																	{returned > 0 && (
																		<span
																			style={{
																				color: 'var(--success)',
																				fontWeight: '600',
																			}}
																		>
																			+{returned.toLocaleString()} {item.unit}{' '}
																			returned
																		</span>
																	)}
																</div>
															</div>
														);
													})}
												</div>
											) : (
												<table
													className="data-table"
													style={{
														marginBottom: '16px',
														width: '100%',
														tableLayout: 'auto',
														borderCollapse: 'collapse',
													}}
												>
													<thead>
														<tr>
															<th
																style={{
																	minWidth: '140px',
																	width: '15%',
																	border: '1px solid var(--border-color)',
																	padding: '12px 16px',
																	cursor: 'pointer',
																	userSelect: 'none',
																}}
																onClick={() => handleItemSort(order.id, 'class')}
															>
																<span
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		gap: '6px',
																	}}
																>
																	{t('orders.class')}
																	{itemSortConfigs[order.id]?.key === 'class' &&
																		(itemSortConfigs[order.id].direction ===
																		'asc' ? (
																			<ArrowUp size={14} />
																		) : (
																			<ArrowDown size={14} />
																		))}
																</span>
															</th>
															<th
																style={{
																	minWidth: '200px',
																	width: '30%',
																	border: '1px solid var(--border-color)',
																	padding: '12px 16px',
																	cursor: 'pointer',
																	userSelect: 'none',
																}}
																onClick={() => handleItemSort(order.id, 'item')}
															>
																<span
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		gap: '6px',
																	}}
																>
																	{t('orders.item')}
																	{itemSortConfigs[order.id]?.key === 'item' &&
																		(itemSortConfigs[order.id].direction ===
																		'asc' ? (
																			<ArrowUp size={14} />
																		) : (
																			<ArrowDown size={14} />
																		))}
																</span>
															</th>
															<th
																style={{
																	minWidth: '150px',
																	width: '20%',
																	border: '1px solid var(--border-color)',
																	padding: '12px 16px',
																	cursor: 'pointer',
																	userSelect: 'none',
																}}
																onClick={() => handleItemSort(order.id, 'source')}
															>
																<span
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		gap: '6px',
																	}}
																>
																	{t('orders.source')}
																	{itemSortConfigs[order.id]?.key === 'source' &&
																		(itemSortConfigs[order.id].direction ===
																		'asc' ? (
																			<ArrowUp size={14} />
																		) : (
																			<ArrowDown size={14} />
																		))}
																</span>
															</th>
															<th
																style={{
																	minWidth: '100px',
																	width: '12%',
																	textAlign: 'right',
																	border: '1px solid var(--border-color)',
																	padding: '12px 16px',
																	cursor: 'pointer',
																	userSelect: 'none',
																}}
																onClick={() => handleItemSort(order.id, 'ordered')}
															>
																<span
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		justifyContent: 'flex-end',
																		gap: '6px',
																	}}
																>
																	{t('orders.ordered')}
																	{itemSortConfigs[order.id]?.key === 'ordered' &&
																		(itemSortConfigs[order.id].direction ===
																		'asc' ? (
																			<ArrowUp size={14} />
																		) : (
																			<ArrowDown size={14} />
																		))}
																</span>
															</th>
															<th
																style={{
																	minWidth: '100px',
																	width: '12%',
																	textAlign: 'right',
																	border: '1px solid var(--border-color)',
																	padding: '12px 16px',
																	cursor: 'pointer',
																	userSelect: 'none',
																}}
																onClick={() => handleItemSort(order.id, 'returned')}
															>
																<span
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		justifyContent: 'flex-end',
																		gap: '6px',
																	}}
																>
																	{t('orders.returned')}
																	{itemSortConfigs[order.id]?.key === 'returned' &&
																		(itemSortConfigs[order.id].direction ===
																		'asc' ? (
																			<ArrowUp size={14} />
																		) : (
																			<ArrowDown size={14} />
																		))}
																</span>
															</th>
															<th
																style={{
																	minWidth: '100px',
																	width: '11%',
																	textAlign: 'right',
																	border: '1px solid var(--border-color)',
																	padding: '12px 16px',
																	cursor: 'pointer',
																	userSelect: 'none',
																}}
																onClick={() => handleItemSort(order.id, 'used')}
															>
																<span
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		justifyContent: 'flex-end',
																		gap: '6px',
																	}}
																>
																	{t('orders.used')}
																	{itemSortConfigs[order.id]?.key === 'used' &&
																		(itemSortConfigs[order.id].direction ===
																		'asc' ? (
																			<ArrowUp size={14} />
																		) : (
																			<ArrowDown size={14} />
																		))}
																</span>
															</th>
														</tr>
													</thead>
													<tbody>
														{getSortedItems(order.id, items).map((item, idx) => {
															const returned = item.returned || 0;
															const used = item.quantity - returned;
															return (
																<tr key={idx}>
																	<td
																		style={{
																			padding: '12px 16px',
																			border: '1px solid var(--border-color)',
																		}}
																	>
																		<span
																			style={{
																				display: 'inline-flex',
																				alignItems: 'center',
																				gap: '8px',
																				fontSize: '14px',
																			}}
																		>
																			<span style={{ fontSize: '16px' }}>
																				{
																					NATO_CLASS_ICONS[
																						item.natoClass as NATOSupplyClass
																					]
																				}
																			</span>
																			<span style={{ fontWeight: '500' }}>
																				{t(`supplies.natoClasses.${item.natoClass}`)}
																			</span>
																		</span>
																	</td>
																	<td
																		style={{
																			padding: '12px 16px',
																			fontWeight: '500',
																			border: '1px solid var(--border-color)',
																		}}
																	>
																		{item.name}
																	</td>
																	<td
																		style={{
																			padding: '12px 16px',
																			color: 'var(--text-muted)',
																			border: '1px solid var(--border-color)',
																		}}
																	>
																		{item.sourceName || '-'}
																	</td>
																	<td
																		style={{
																			padding: '12px 16px',
																			textAlign: 'right',
																			fontFamily: 'monospace',
																			fontSize: '14px',
																			whiteSpace: 'nowrap',
																			border: '1px solid var(--border-color)',
																		}}
																	>
																		{item.quantity.toLocaleString()}{' '}
																		<span
																			style={{
																				color: 'var(--text-muted)',
																				fontSize: '13px',
																			}}
																		>
																			{item.unit}
																		</span>
																	</td>
																	<td
																		style={{
																			padding: '12px 16px',
																			textAlign: 'right',
																			fontFamily: 'monospace',
																			fontSize: '14px',
																			whiteSpace: 'nowrap',
																			color:
																				returned > 0
																					? 'var(--success)'
																					: 'var(--text-muted)',
																			fontWeight: returned > 0 ? '600' : 'normal',
																			border: '1px solid var(--border-color)',
																		}}
																	>
																		{returned > 0
																			? `+${returned.toLocaleString()} ${item.unit}`
																			: '-'}
																	</td>
																	<td
																		style={{
																			padding: '12px 16px',
																			textAlign: 'right',
																			fontFamily: 'monospace',
																			fontWeight: 'bold',
																			fontSize: '14px',
																			whiteSpace: 'nowrap',
																			border: '1px solid var(--border-color)',
																		}}
																	>
																		{used.toLocaleString()}{' '}
																		<span
																			style={{
																				color: 'var(--text-muted)',
																				fontSize: '13px',
																				fontWeight: 'normal',
																			}}
																		>
																			{item.unit}
																		</span>
																	</td>
																</tr>
															);
														})}
													</tbody>
												</table>
											)}

											{/* Delete Actions */}
											<div
												style={{
													display: 'flex',
													flexDirection: isMobile ? 'column' : 'row',
													gap: '12px',
													justifyContent: 'flex-end',
												}}
											>
												<button
													className="btn btn-small btn-secondary"
													onClick={e => {
														e.stopPropagation();
														deleteAndRestore(order.id);
													}}
													style={{
														display: 'flex',
														alignItems: 'center',
														gap: '6px',
													}}
												>
													<RotateCcw size={14} /> {t('orders.deleteAndRestore')}
												</button>
												<button
													className="btn btn-small btn-danger"
													onClick={e => {
														e.stopPropagation();
														deleteOrder(order.id);
													}}
													style={{
														display: 'flex',
														alignItems: 'center',
														gap: '6px',
													}}
												>
													<Trash2 size={14} /> {t('common.delete')}
												</button>
											</div>
										</div>
									)}
								</div>
							);
						})}
					</div>
				)}
			</div>
			{/* Return Modal */}
			{showReturnModal && returningOrder && (
				<div className="modal-overlay" onClick={() => setShowReturnModal(false)}>
					<div
						className="modal-content"
						onClick={e => e.stopPropagation()}
						style={{
							maxWidth: isMobile ? '95%' : '600px',
							width: '90%',
							maxHeight: isMobile ? '90vh' : undefined,
							overflowY: isMobile ? 'auto' : undefined,
						}}
					>
						<h3
							style={{
								marginBottom: isMobile ? '12px' : '16px',
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								fontSize: isMobile ? '16px' : undefined,
							}}
						>
							<Undo2 size={isMobile ? 18 : 20} />{' '}
							{isMobile
								? t('orders.mobile.returnsShort')
								: t('orders.processItemReturns')}
						</h3>

						<div
							style={{
								marginBottom: isMobile ? '12px' : '16px',
								padding: isMobile ? '10px' : '12px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
							}}
						>
							<p style={{ margin: 0, fontSize: isMobile ? '12px' : '14px' }}>
								<strong>{t('orders.order')}:</strong>{' '}
								{format(
									new Date(returningOrder.orderDate),
									isMobile ? 'dd/MM/yy' : 'dd MMM yyyy'
								)}{' '}
								- {returningOrder.platoon}, {returningOrder.company}
							</p>
							<p
								style={{
									margin: '4px 0 0 0',
									fontSize: isMobile ? '12px' : '14px',
									color: 'var(--text-muted)',
								}}
							>
								{returningOrder.personInChargeRank}{' '}
								{returningOrder.personInChargeName}
							</p>
						</div>

						{!isMobile && (
							<p
								style={{
									fontSize: '13px',
									color: 'var(--text-muted)',
									marginBottom: '16px',
								}}
							>
								{t('orders.returnInstructions')}
							</p>
						)}

						<div
							style={{
								maxHeight: isMobile ? 'none' : '400px',
								overflowY: isMobile ? 'visible' : 'auto',
								marginBottom: isMobile ? '12px' : '16px',
							}}
						>
							{isMobile ? (
								<div
									style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
								>
									{(() => {
										const items: OrderItem[] = JSON.parse(returningOrder.orderItems);
										return items.map((item, idx) => {
											const alreadyReturned = item.returned || 0;
											const maxCanReturn = item.quantity - alreadyReturned;
											const isFuelTankerItem = !!item.trailerId || !!item.vehicleId;
											return (
												<div
													key={idx}
													style={{
														padding: '10px',
														border: '1px solid var(--border-color)',
														borderRadius: '6px',
														background: 'var(--bg-primary)',
														opacity: isFuelTankerItem ? 0.6 : 1,
													}}
												>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '6px',
															marginBottom: '6px',
														}}
													>
														<span style={{ fontSize: '14px', fontWeight: 'bold' }}>
															{NATO_CLASS_ICONS[item.natoClass as NATOSupplyClass]}
														</span>
														<div style={{ flex: 1 }}>
															<div style={{ fontWeight: '600', fontSize: '13px' }}>
																{item.name}
															</div>
															{item.sourceName && (
																<div
																	style={{
																		fontSize: '10px',
																		color: 'var(--text-muted)',
																	}}
																>
																	{item.sourceName}
																</div>
															)}
														</div>
														{isFuelTankerItem && (
															<span
																style={{
																	fontSize: '9px',
																	color: 'var(--warning)',
																	background: 'rgba(234, 179, 8, 0.15)',
																	padding: '2px 4px',
																	borderRadius: '3px',
																}}
															>
																No return
															</span>
														)}
													</div>
													<div
														style={{
															display: 'flex',
															justifyContent: 'space-between',
															fontSize: '11px',
															marginBottom: '8px',
															paddingTop: '6px',
															borderTop: '1px solid var(--border-color)',
														}}
													>
														<span>
															<span style={{ color: 'var(--text-muted)' }}>
																Ordered:
															</span>{' '}
															<span
																style={{
																	fontFamily: 'monospace',
																	fontWeight: '600',
																}}
															>
																{item.quantity.toLocaleString()} {item.unit}
															</span>
														</span>
														<span>
															<span style={{ color: 'var(--text-muted)' }}>
																Returned:
															</span>{' '}
															<span
																style={{
																	fontFamily: 'monospace',
																	color:
																		alreadyReturned > 0
																			? 'var(--success)'
																			: 'var(--text-muted)',
																	fontWeight: alreadyReturned > 0 ? '600' : 'normal',
																}}
															>
																{alreadyReturned > 0
																	? `${alreadyReturned} ${item.unit}`
																	: '-'}
															</span>
														</span>
													</div>
													{isFuelTankerItem ? (
														<div
															style={{
																fontSize: '11px',
																color: 'var(--text-muted)',
																fontStyle: 'italic',
																textAlign: 'center',
																padding: '6px',
															}}
														>
															Fuel cannot be returned
														</div>
													) : maxCanReturn > 0 ? (
														<div
															style={{
																display: 'flex',
																alignItems: 'center',
																gap: '6px',
															}}
														>
															<label style={{ fontSize: '11px', flex: 1 }}>
																Return now:
															</label>
															<input
																type="number"
																min="0"
																max={maxCanReturn}
																value={returnQuantities[idx] || 0}
																onChange={e => {
																	const val = Math.min(
																		maxCanReturn,
																		Math.max(0, parseInt(e.target.value) || 0)
																	);
																	setReturnQuantities(prev => ({
																		...prev,
																		[idx]: val,
																	}));
																}}
																style={{
																	width: '60px',
																	padding: '4px 6px',
																	border: '1px solid var(--border-color)',
																	borderRadius: '4px',
																	fontSize: '12px',
																	textAlign: 'right',
																	background: 'var(--bg-primary)',
																}}
															/>
															<span
																style={{
																	fontSize: '11px',
																	color: 'var(--text-muted)',
																	minWidth: '30px',
																}}
															>
																{item.unit}
															</span>
														</div>
													) : (
														<div
															style={{
																fontSize: '11px',
																color: 'var(--success)',
																fontWeight: '600',
																textAlign: 'center',
																padding: '6px',
															}}
														>
															✓ All returned
														</div>
													)}
												</div>
											);
										});
									})()}
								</div>
							) : (
								<table
									style={{
										width: '100%',
										borderCollapse: 'separate',
										borderSpacing: 0,
										border: '1px solid var(--border-color)',
										borderRadius: '8px',
										overflow: 'hidden',
									}}
								>
									<thead>
										<tr style={{ background: 'var(--bg-tertiary)' }}>
											<th
												style={{
													padding: '12px 16px',
													textAlign: 'left',
													fontWeight: 600,
													borderBottom: '2px solid var(--border-color)',
													fontSize: '13px',
												}}
											>
												{t('orders.item')}
											</th>
											<th
												style={{
													padding: '12px 16px',
													textAlign: 'right',
													fontWeight: 600,
													borderBottom: '2px solid var(--border-color)',
													fontSize: '13px',
													width: '100px',
												}}
											>
												{t('orders.ordered')}
											</th>
											<th
												style={{
													padding: '12px 16px',
													textAlign: 'right',
													fontWeight: 600,
													borderBottom: '2px solid var(--border-color)',
													fontSize: '13px',
													width: '100px',
												}}
											>
												{t('orders.returned')}
											</th>
											<th
												style={{
													padding: '12px 16px',
													textAlign: 'center',
													fontWeight: 600,
													borderBottom: '2px solid var(--border-color)',
													fontSize: '13px',
													width: '140px',
												}}
											>
												{t('orders.returnNow')}
											</th>
										</tr>
									</thead>
									<tbody>
										{(() => {
											const items: OrderItem[] = JSON.parse(
												returningOrder.orderItems
											);
											return items.map((item, idx) => {
												const alreadyReturned = item.returned || 0;
												const maxCanReturn = item.quantity - alreadyReturned;
												const isFuelTankerItem =
													!!item.trailerId || !!item.vehicleId;
												return (
													<tr
														key={idx}
														style={{
															opacity: isFuelTankerItem ? 0.6 : 1,
															background:
																idx % 2 === 0
																	? 'var(--bg-primary)'
																	: 'var(--bg-secondary)',
														}}
													>
														<td
															style={{
																padding: '12px 16px',
																borderBottom: '1px solid var(--border-color)',
															}}
														>
															<div
																style={{
																	display: 'flex',
																	alignItems: 'center',
																	gap: '8px',
																}}
															>
																<span
																	style={{
																		display: 'inline-flex',
																		alignItems: 'center',
																		justifyContent: 'center',
																		width: '28px',
																		height: '28px',
																		background: 'var(--bg-tertiary)',
																		color: 'var(--text-primary)',
																		borderRadius: '4px',
																		fontSize: '11px',
																		fontWeight: 700,
																		border: '1px solid var(--border-color)',
																	}}
																>
																	{
																		NATO_CLASS_ICONS[
																			item.natoClass as NATOSupplyClass
																		]
																	}
																</span>
																<div>
																	<div style={{ fontWeight: 500 }}>{item.name}</div>
																	{item.sourceName && (
																		<div
																			style={{
																				fontSize: '11px',
																				color: 'var(--text-muted)',
																				marginTop: '2px',
																			}}
																		>
																			{t('orders.source')}: {item.sourceName}
																		</div>
																	)}
																</div>
																{isFuelTankerItem && (
																	<span
																		style={{
																			fontSize: '10px',
																			color: 'var(--warning)',
																			background: 'rgba(234, 179, 8, 0.15)',
																			padding: '2px 6px',
																			borderRadius: '4px',
																			marginLeft: 'auto',
																		}}
																	>
																		No return
																	</span>
																)}
															</div>
														</td>
														<td
															style={{
																padding: '12px 16px',
																textAlign: 'right',
																fontFamily: 'monospace',
																fontSize: '13px',
																borderBottom: '1px solid var(--border-color)',
															}}
														>
															{item.quantity.toLocaleString()} {item.unit}
														</td>
														<td
															style={{
																padding: '12px 16px',
																textAlign: 'right',
																fontFamily: 'monospace',
																fontSize: '13px',
																borderBottom: '1px solid var(--border-color)',
																color:
																	alreadyReturned > 0
																		? 'var(--success)'
																		: 'var(--text-muted)',
															}}
														>
															{alreadyReturned > 0
																? `${alreadyReturned.toLocaleString()} ${item.unit}`
																: '-'}
														</td>
														<td
															style={{
																padding: '12px 16px',
																textAlign: 'center',
																borderBottom: '1px solid var(--border-color)',
															}}
														>
															{isFuelTankerItem ? (
																<span
																	style={{
																		color: 'var(--text-muted)',
																		fontSize: '12px',
																		fontStyle: 'italic',
																	}}
																>
																	Fuel cannot be returned
																</span>
															) : maxCanReturn > 0 ? (
																<div
																	style={{
																		display: 'flex',
																		alignItems: 'center',
																		justifyContent: 'center',
																		gap: '6px',
																	}}
																>
																	<input
																		type="number"
																		min="0"
																		max={maxCanReturn}
																		value={returnQuantities[idx] || 0}
																		onChange={e => {
																			const val = Math.min(
																				maxCanReturn,
																				Math.max(0, parseInt(e.target.value) || 0)
																			);
																			setReturnQuantities(prev => ({
																				...prev,
																				[idx]: val,
																			}));
																		}}
																		style={{
																			width: '70px',
																			padding: '6px 8px',
																			border: '1px solid var(--border-color)',
																			borderRadius: '4px',
																			fontSize: '13px',
																			textAlign: 'right',
																			background: 'var(--bg-primary)',
																		}}
																	/>
																	<span
																		style={{
																			fontSize: '12px',
																			color: 'var(--text-muted)',
																		}}
																	>
																		{item.unit}
																	</span>
																</div>
															) : (
																<span
																	style={{
																		color: 'var(--success)',
																		fontSize: '12px',
																		fontWeight: 500,
																	}}
																>
																	✓ {t('orders.allReturned')}
																</span>
															)}
														</td>
													</tr>
												);
											});
										})()}
									</tbody>
								</table>
							)}
						</div>

						<div
							style={{
								display: 'flex',
								flexDirection: isMobile ? 'column' : 'row',
								justifyContent: 'flex-end',
								gap: isMobile ? '8px' : '12px',
							}}
						>
							<button
								className="btn btn-secondary"
								onClick={() => setShowReturnModal(false)}
								style={{ fontSize: isMobile ? '13px' : undefined }}
							>
								{t('common.cancel')}
							</button>
							<button
								className="btn btn-primary"
								onClick={processReturns}
								disabled={Object.values(returnQuantities).every(v => !v || v === 0)}
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: isMobile ? '4px' : '6px',
									fontSize: isMobile ? '13px' : undefined,
									justifyContent: 'center',
								}}
							>
								<CheckCircle size={isMobile ? 14 : 16} />{' '}
								{isMobile ? 'Confirm' : t('orders.confirmReturns')}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}

// Helper component for adding quantity
function AddQuantityButton({
	maxQuantity,
	unit,
	onAdd,
}: {
	maxQuantity: number;
	unit: string;
	onAdd: (qty: number) => void;
}) {
	const [quantity, setQuantity] = useState<number>(1);

	const handleAdd = () => {
		if (quantity > 0 && quantity <= maxQuantity) {
			onAdd(quantity);
			setQuantity(1);
		}
	};

	return (
		<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
			<input
				type="number"
				min="1"
				max={maxQuantity}
				value={quantity}
				onChange={e =>
					setQuantity(
						Math.min(maxQuantity, Math.max(1, parseInt(e.target.value) || 1))
					)
				}
				style={{
					width: '80px',
					padding: '4px 8px',
					border: '1px solid var(--border-color)',
					borderRadius: '4px',
					fontSize: '13px',
				}}
				onClick={e => e.stopPropagation()}
			/>
			<span style={{ fontSize: '12px', opacity: 0.8 }}>{unit}</span>
			<button
				type="button"
				className="btn btn-small btn-primary"
				onClick={e => {
					e.stopPropagation();
					handleAdd();
				}}
			>
				<Plus size={14} />
			</button>
		</div>
	);
}
