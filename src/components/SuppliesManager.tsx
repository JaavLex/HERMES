import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../i18n';
import {
	Plus,
	Edit2,
	Trash2,
	Package,
	AlertTriangle,
	ChevronDown,
	ChevronRight,
	Link,
	Wrench,
	Printer,
	BarChart3,
	Target,
} from 'lucide-react';
import logoSrc from '../assets/logo.svg';

// Types
interface Supply {
	id: string;
	natoClass: NATOSupplyClass;
	name: string;
	quantity: number;
	unit: string;
	description?: string;
	minLevel?: number;
	linkedTrailerId?: string; // If linked to a trailer fuel tanker
	linkedVehicleId?: string; // If linked to a vehicle fuel tanker
}

interface Trailer {
	id: string;
	name: string;
	isFunctional: boolean;
}

interface Vehicle {
	id: string;
	name: string;
	isFunctional: boolean;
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

// NATO Supply Class icons only (names/descriptions come from translations)
const NATO_CLASS_ICONS: Record<NATOSupplyClass, string> = {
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

const NATO_CLASSES: NATOSupplyClass[] = [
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

const UNITS = [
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

export default function SuppliesManager() {
	const { t } = useTranslation();

	// Mobile detection
	const useMediaQuery = (query: string) => {
		const [matches, setMatches] = useState(false);
		useEffect(() => {
			const media = window.matchMedia(query);
			if (media.matches !== matches) {
				setMatches(media.matches);
			}
			const listener = () => setMatches(media.matches);
			media.addEventListener('change', listener);
			return () => media.removeEventListener('change', listener);
		}, [matches, query]);
		return matches;
	};

	const isMobile = useMediaQuery('(max-width: 768px)');

	const [supplies, setSupplies] = useState<Supply[]>([]);
	const [trailers, setTrailers] = useState<Trailer[]>([]);
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [showForm, setShowForm] = useState(false);
	const [editingSupply, setEditingSupply] = useState<Supply | null>(null);
	const [expandedClasses, setExpandedClasses] = useState<Set<NATOSupplyClass>>(
		new Set(['CLASS_I', 'CLASS_III', 'CLASS_V'])
	);
	const [filterClass, setFilterClass] = useState<NATOSupplyClass | 'ALL'>('ALL');

	const [formData, setFormData] = useState<Partial<Supply>>({
		natoClass: 'CLASS_I',
		name: '',
		quantity: 0,
		unit: 'pcs',
		description: '',
		minLevel: undefined,
	});

	const fetchSupplies = async () => {
		try {
			const res = await fetch('/api/supplies');
			if (res.ok) {
				const data = await res.json();
				setSupplies(data);
			}
		} catch (error) {
			console.error('Error fetching supplies:', error);
			// Mock data for development
			setSupplies([
				{
					id: '1',
					natoClass: 'CLASS_I',
					name: 'Combat Rations (EPA)',
					quantity: 500,
					unit: 'pcs',
					description: 'Emergency rations for 24h',
					minLevel: 100,
				},
				{
					id: '2',
					natoClass: 'CLASS_I',
					name: 'Drinking Water',
					quantity: 2000,
					unit: 'L',
					description: 'Bottled water 1.5L',
					minLevel: 500,
				},
				{
					id: '3',
					natoClass: 'CLASS_II',
					name: 'Combat Boots',
					quantity: 50,
					unit: 'pcs',
					description: 'Sizes 40-46',
					minLevel: 20,
				},
				{
					id: '4',
					natoClass: 'CLASS_III',
					name: 'Diesel Fuel',
					quantity: 5000,
					unit: 'L',
					description: 'For vehicles',
					minLevel: 1000,
				},
				{
					id: '5',
					natoClass: 'CLASS_III',
					name: 'Engine Oil 10W-40',
					quantity: 200,
					unit: 'L',
					minLevel: 50,
				},
				{
					id: '6',
					natoClass: 'CLASS_V',
					name: '5.56mm NATO',
					quantity: 25000,
					unit: 'pcs',
					description: 'Ball ammunition',
					minLevel: 5000,
				},
				{
					id: '7',
					natoClass: 'CLASS_V',
					name: '9mm Parabellum',
					quantity: 10000,
					unit: 'pcs',
					minLevel: 2000,
				},
				{
					id: '8',
					natoClass: 'CLASS_VIII',
					name: 'First Aid Kits',
					quantity: 100,
					unit: 'pcs',
					description: 'Individual soldier kits',
					minLevel: 30,
				},
				{
					id: '9',
					natoClass: 'CLASS_IX',
					name: 'Duro Brake Pads',
					quantity: 24,
					unit: 'pcs',
					description: 'Front and rear sets',
					minLevel: 8,
				},
				{
					id: '10',
					natoClass: 'CLASS_VI',
					name: 'Toiletries Kits',
					quantity: 150,
					unit: 'pcs',
					description: 'Soap, toothpaste, razors',
					minLevel: 50,
				},
			]);
		}
	};

	const fetchTrailers = async () => {
		try {
			const res = await fetch('/api/trailers');
			if (res.ok) {
				const data = await res.json();
				setTrailers(data);
			}
		} catch (error) {
			console.error('Error fetching trailers:', error);
		}
	};

	// Check if a linked trailer is in repair
	const isLinkedSourceInRepair = (supply: Supply): boolean => {
		if (supply.linkedTrailerId) {
			const trailer = trailers.find(t => t.id === supply.linkedTrailerId);
			return trailer ? !trailer.isFunctional : false;
		}
		if (supply.linkedVehicleId) {
			const vehicle = vehicles.find(v => v.id === supply.linkedVehicleId);
			return vehicle ? !vehicle.isFunctional : false;
		}
		return false;
	};

	const isLinkedToFuelSource = (supply: Supply): boolean => {
		return !!(supply.linkedTrailerId || supply.linkedVehicleId);
	};

	const fetchVehicles = async () => {
		try {
			const res = await fetch('/api/vehicles');
			if (res.ok) {
				const data = await res.json();
				setVehicles(data);
			}
		} catch (error) {
			console.error('Error fetching vehicles:', error);
		}
	};

	useEffect(() => {
		fetchSupplies();
		fetchTrailers();
		fetchVehicles();
	}, []);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			const method = editingSupply ? 'PUT' : 'POST';
			const url = editingSupply
				? `/api/supplies/${editingSupply.id}`
				: '/api/supplies';

			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(formData),
			});

			if (res.ok) {
				fetchSupplies();
				resetForm();
			}
		} catch (error) {
			console.error('Error saving supply:', error);
			// For demo, update local state
			if (!editingSupply) {
				setSupplies(prev => [
					...prev,
					{ ...formData, id: Date.now().toString() } as Supply,
				]);
			} else {
				setSupplies(prev =>
					prev.map(s =>
						s.id === editingSupply.id
							? ({ ...formData, id: editingSupply.id } as Supply)
							: s
					)
				);
			}
			resetForm();
		}
	};

	const handleEdit = (supply: Supply) => {
		setEditingSupply(supply);
		setFormData(supply);
		setShowForm(true);
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('supplies.confirmDelete'))) return;
		try {
			await fetch(`/api/supplies/${id}`, { method: 'DELETE' });
			setSupplies(prev => prev.filter(s => s.id !== id));
		} catch (error) {
			console.error('Error deleting supply:', error);
			setSupplies(prev => prev.filter(s => s.id !== id));
		}
	};

	const updateQuantity = async (id: string, quantity: number) => {
		try {
			await fetch(`/api/supplies/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ quantity }),
			});
			setSupplies(prev => prev.map(s => (s.id === id ? { ...s, quantity } : s)));
		} catch (error) {
			console.error('Error updating quantity:', error);
			setSupplies(prev => prev.map(s => (s.id === id ? { ...s, quantity } : s)));
		}
	};

	const resetForm = () => {
		setShowForm(false);
		setEditingSupply(null);
		setFormData({
			natoClass: 'CLASS_I',
			name: '',
			quantity: 0,
			unit: 'pcs',
			description: '',
			minLevel: undefined,
		});
	};

	const toggleClass = (natoClass: NATOSupplyClass) => {
		setExpandedClasses(prev => {
			const newSet = new Set(prev);
			if (newSet.has(natoClass)) {
				newSet.delete(natoClass);
			} else {
				newSet.add(natoClass);
			}
			return newSet;
		});
	};

	// Group supplies by NATO class
	const suppliesByClass = supplies.reduce((acc, supply) => {
		if (!acc[supply.natoClass]) {
			acc[supply.natoClass] = [];
		}
		acc[supply.natoClass].push(supply);
		return acc;
	}, {} as Record<NATOSupplyClass, Supply[]>);

	// Check if supply is below minimum level
	const isBelowMin = (supply: Supply) =>
		supply.minLevel && supply.quantity < supply.minLevel;

	// Calculate stats
	const totalItems = supplies.length;
	const lowStockItems = supplies.filter(s => isBelowMin(s)).length;
	const classesWithItems = Object.keys(suppliesByClass).length;

	// Filter supplies for display
	const filteredClasses = filterClass === 'ALL' ? NATO_CLASSES : [filterClass];

	// Print inventory function
	const printInventory = () => {
		const printDate = new Date().toLocaleDateString(getCurrentLocale(), {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit',
		});

		// Generate rows for each NATO class
		const generateClassRows = () => {
			return NATO_CLASSES.map(cls => {
				const classSupplies = suppliesByClass[cls] || [];
				if (classSupplies.length === 0) return '';

				const className = t(`supplies.natoClasses.${cls}`);
				const classRows = classSupplies
					.map(
						(s, idx) => `
						<tr>
							<td style="padding: 8px; border: 1px solid #ccc;">${idx + 1}</td>
							<td style="padding: 8px; border: 1px solid #ccc;">${s.name}</td>
							<td style="padding: 8px; border: 1px solid #ccc; text-align: right; font-weight: bold;">${s.quantity.toLocaleString()}</td>
							<td style="padding: 8px; border: 1px solid #ccc;">${s.unit}</td>
							<td style="padding: 8px; border: 1px solid #ccc; text-align: right;">${
								s.minLevel || '-'
							}</td>
							<td style="padding: 8px; border: 1px solid #ccc; text-align: center;">
								${
									s.minLevel && s.quantity < s.minLevel
										? `<span style="color: #e74c3c; font-weight: bold;">! ${t(
												'supplies.low'
										  )}</span>`
										: `<span style="color: #27ae60;">${t('supplies.ok')}</span>`
								}
							</td>
						</tr>
					`
					)
					.join('');

				return `
						<tr style="background: #4a5d23; color: white;">
							<td colspan="6" style="padding: 12px; font-weight: bold; font-size: 14px;">
								${className}
							</td>
						</tr>
						${classRows}
					`;
			}).join('');
		};

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Supply Inventory - ${printDate}</title>
				<style>
					* { margin: 0; padding: 0; box-sizing: border-box; }
					body { font-family: 'Arial', sans-serif; font-size: 12px; color: #333; margin: 0; padding: 0; }
					
					@page { 
						size: A4;
						margin: 15mm; 
					}
					
					@media print {
						html, body { 
							width: 210mm;
							-webkit-print-color-adjust: exact; 
							print-color-adjust: exact;
						}
					}
					
					.page {
						padding: 20px;
					}
					
					.header {
						display: flex;
						justify-content: space-between;
						align-items: center;
						border-bottom: 3px solid #4a5d23;
						padding-bottom: 15px;
						margin-bottom: 20px;
					}
					.logo { font-size: 36px; }
					.title h1 { font-size: 20px; color: #4a5d23; margin: 0; }
					.title h2 { font-size: 14px; color: #666; margin: 4px 0 0 0; font-weight: normal; }
					.print-date { font-size: 11px; color: #666; text-align: right; }
					
					.stats {
						display: flex;
						gap: 20px;
						margin-bottom: 20px;
						padding: 15px;
						background: #f5f5f5;
						border-radius: 8px;
					}
					.stat-box {
						flex: 1;
						text-align: center;
						padding: 10px;
						background: white;
						border-radius: 4px;
						border: 1px solid #ddd;
					}
					.stat-value { font-size: 24px; font-weight: bold; color: #4a5d23; }
					.stat-label { font-size: 11px; color: #666; margin-top: 4px; }
					.stat-warning .stat-value { color: #e74c3c; }
					
					table { width: 100%; border-collapse: collapse; margin-top: 10px; }
					th { 
						background: #4a5d23; 
						color: white; 
						padding: 10px 8px; 
						text-align: left; 
						font-size: 11px;
						text-transform: uppercase;
					}
					td { padding: 8px; border: 1px solid #ddd; font-size: 11px; }
					tbody tr:nth-child(even) { background: #f9f9f9; }
					
					.footer {
						margin-top: 30px;
						padding-top: 15px;
						border-top: 1px solid #ddd;
						text-align: center;
						font-size: 10px;
						color: #999;
					}
				</style>
			</head>
			<body>
				<div class="page">
					<div class="header">
						<div class="logo"><img src="${logoSrc}" style="height: 36px; width: auto;" /></div>
						<div class="title">
							<h1>HERMES</h1>
							<h2>Supply Inventory Report</h2>
						</div>
						<div class="print-date">
							<div>Printed: ${printDate}</div>
						</div>
					</div>

					<div class="stats">
						<div class="stat-box">
							<div class="stat-value">${totalItems}</div>
							<div class="stat-label">Total Items</div>
						</div>
						<div class="stat-box">
							<div class="stat-value">${classesWithItems}/10</div>
							<div class="stat-label">Active Classes</div>
						</div>
						<div class="stat-box ${lowStockItems > 0 ? 'stat-warning' : ''}">
							<div class="stat-value">${lowStockItems}</div>
							<div class="stat-label">Low Stock Alerts</div>
						</div>
						<div class="stat-box">
							<div class="stat-value">${
								totalItems > 0
									? Math.round(((totalItems - lowStockItems) / totalItems) * 100)
									: 100
							}%</div>
							<div class="stat-label">${t('supplies.stockLevelOK')}</div>
						</div>
					</div>

					<table>
						<thead>
							<tr>
								<th style="width: 40px;">#</th>
								<th>${t('supplies.itemName')}</th>
								<th style="width: 100px; text-align: right;">${t('supplies.quantity')}</th>
								<th style="width: 60px;">${t('supplies.unit')}</th>
								<th style="width: 80px; text-align: right;">${t('supplies.minLevel')}</th>
								<th style="width: 70px; text-align: center;">${t('common.status')}</th>
							</tr>
						</thead>
						<tbody>
							${generateClassRows()}
						</tbody>
					</table>

					<div class="footer">
						<p>${t('print.generatedBy')} | ${printDate}</p>
					</div>
				</div>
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

	return (
		<div>
			<div className="page-header" style={isMobile ? { padding: '16px' } : {}}>
				<h1 style={isMobile ? { fontSize: '1.25rem' } : {}}>
					{t('supplies.title')}
				</h1>
				{!isMobile && <p>{t('supplies.subtitle')}</p>}
			</div>

			{/* Stats Cards */}
			<div
				className="dashboard-grid"
				style={{
					marginBottom: '24px',
					...(isMobile && {
						gridTemplateColumns: '1fr 1fr',
						gap: '12px',
						padding: '0 16px',
					}),
				}}
			>
				<div className="stat-card">
					<Package
						size={isMobile ? 24 : 32}
						color="var(--olive-dark)"
						style={{ marginBottom: isMobile ? '8px' : '16px' }}
					/>
					<div className="stat-value" style={isMobile ? { fontSize: '1.5rem' } : {}}>
						{totalItems}
					</div>
					<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
						{t('supplies.totalItems')}
					</div>
				</div>
				<div className="stat-card">
					<BarChart3
						size={isMobile ? 24 : 32}
						color="var(--olive-dark)"
						style={{ marginBottom: isMobile ? '8px' : '16px' }}
					/>
					<div className="stat-value" style={isMobile ? { fontSize: '1.5rem' } : {}}>
						{classesWithItems}/10
					</div>
					<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
						{t('supplies.activeClasses')}
					</div>
				</div>
				<div
					className="stat-card"
					style={{ borderColor: lowStockItems > 0 ? 'var(--warning)' : undefined }}
				>
					<AlertTriangle
						size={isMobile ? 24 : 32}
						color={lowStockItems > 0 ? 'var(--warning)' : 'var(--olive-dark)'}
						style={{ marginBottom: isMobile ? '8px' : '16px' }}
					/>
					<div
						className="stat-value"
						style={{
							color: lowStockItems > 0 ? 'var(--warning)' : undefined,
							...(isMobile && { fontSize: '1.5rem' }),
						}}
					>
						{lowStockItems}
					</div>
					<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
						{t('supplies.lowStockAlerts')}
					</div>
				</div>
				<div className="stat-card">
					<Target
						size={isMobile ? 24 : 32}
						color="var(--olive-dark)"
						style={{ marginBottom: isMobile ? '8px' : '16px' }}
					/>
					<div className="stat-value" style={isMobile ? { fontSize: '1.5rem' } : {}}>
						{totalItems > 0
							? Math.round(((totalItems - lowStockItems) / totalItems) * 100)
							: 100}
						%
					</div>
					<div className="stat-label" style={isMobile ? { fontSize: '0.7rem' } : {}}>
						{t('supplies.stockLevelOK')}
					</div>
				</div>
			</div>

			{/* Controls */}
			<div
				style={
					isMobile
						? {
								display: 'flex',
								flexDirection: 'column',
								gap: '12px',
								marginBottom: '20px',
								padding: '0 16px',
						  }
						: {
								display: 'flex',
								gap: '16px',
								marginBottom: '20px',
								alignItems: 'center',
						  }
				}
			>
				<button
					className="btn btn-primary"
					onClick={() => setShowForm(true)}
					style={isMobile ? { width: '100%', justifyContent: 'center' } : {}}
				>
					<Plus size={16} /> {t('supplies.addSupplyItem')}
				</button>
				<select
					className="form-select"
					value={filterClass}
					onChange={e => setFilterClass(e.target.value as NATOSupplyClass | 'ALL')}
					style={isMobile ? { width: '100%', fontSize: '16px' } : { width: '250px' }}
				>
					<option value="ALL">{t('supplies.allClasses')}</option>
					{NATO_CLASSES.map(cls => (
						<option key={cls} value={cls}>
							{NATO_CLASS_ICONS[cls]} {t(`supplies.natoClasses.${cls}`)}
						</option>
					))}
				</select>
				<div
					style={
						isMobile
							? { display: 'flex', gap: '8px', width: '100%' }
							: { display: 'flex', gap: '16px', flex: 1 }
					}
				>
					<button
						className="btn btn-secondary"
						onClick={() => setExpandedClasses(new Set(NATO_CLASSES))}
						style={isMobile ? { flex: 1, fontSize: '0.85rem', padding: '8px' } : {}}
					>
						{t('common.expandAll')}
					</button>
					<button
						className="btn btn-secondary"
						onClick={() => setExpandedClasses(new Set())}
						style={isMobile ? { flex: 1, fontSize: '0.85rem', padding: '8px' } : {}}
					>
						{t('common.collapseAll')}
					</button>
				</div>
				{!isMobile && (
					<button
						className="btn btn-secondary"
						onClick={printInventory}
						style={{ marginLeft: 'auto' }}
					>
						<Printer size={16} /> {t('supplies.printInventory')}
					</button>
				)}
			</div>

			{/* Add/Edit Form */}
			{showForm && (
				<div className="card" style={{ marginBottom: '20px' }}>
					<div className="card-header">
						<h2 className="card-title">
							{editingSupply ? t('supplies.editItem') : t('supplies.addItem')}
						</h2>
					</div>
					<form onSubmit={handleSubmit}>
						<div
							style={
								isMobile
									? {
											display: 'flex',
											flexDirection: 'column',
											gap: '12px',
									  }
									: {
											display: 'grid',
											gridTemplateColumns: '1fr 1fr 1fr',
											gap: '16px',
									  }
							}
						>
							<div className="form-group">
								<label className="form-label">{t('supplies.natoClass')} *</label>
								<select
									className="form-select"
									value={formData.natoClass || 'CLASS_I'}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											natoClass: e.target.value as NATOSupplyClass,
										}))
									}
									required
								>
									{NATO_CLASSES.map(cls => (
										<option key={cls} value={cls}>
											{NATO_CLASS_ICONS[cls]} {t(`supplies.natoClasses.${cls}`)}
										</option>
									))}
								</select>
							</div>
							<div className="form-group">
								<label className="form-label">{t('common.name')} *</label>
								<input
									type="text"
									className="form-input"
									value={formData.name || ''}
									onChange={e =>
										setFormData(prev => ({ ...prev, name: e.target.value }))
									}
									placeholder="e.g., Combat Rations (EPA)"
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('common.description')}</label>
								<input
									type="text"
									className="form-input"
									value={formData.description || ''}
									onChange={e =>
										setFormData(prev => ({ ...prev, description: e.target.value }))
									}
									placeholder={t('supplies.optionalDetails')}
								/>
							</div>
						</div>

						<div
							style={
								isMobile
									? {
											display: 'flex',
											flexDirection: 'column',
											gap: '12px',
									  }
									: {
											display: 'grid',
											gridTemplateColumns: '1fr 1fr 1fr',
											gap: '16px',
									  }
							}
						>
							<div className="form-group">
								<label className="form-label">{t('supplies.quantity')} *</label>
								<input
									type="number"
									className="form-input"
									value={formData.quantity || ''}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											quantity: parseFloat(e.target.value) || 0,
										}))
									}
									placeholder="0"
									min="0"
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('supplies.unit')} *</label>
								<select
									className="form-select"
									value={formData.unit || 'pcs'}
									onChange={e =>
										setFormData(prev => ({ ...prev, unit: e.target.value }))
									}
									required
								>
									{UNITS.map(unit => (
										<option key={unit} value={unit}>
											{unit}
										</option>
									))}
								</select>
							</div>
							<div className="form-group">
								<label className="form-label">{t('supplies.minStock')}</label>
								<input
									type="number"
									className="form-input"
									value={formData.minLevel || ''}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											minLevel: e.target.value
												? parseFloat(e.target.value)
												: undefined,
										}))
									}
									placeholder="Optional - triggers low stock alert"
									min="0"
								/>
							</div>
						</div>

						<div
							style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
						>
							<button
								type="button"
								className="btn btn-secondary"
								onClick={resetForm}
							>
								Cancel
							</button>
							<button type="submit" className="btn btn-primary">
								{editingSupply ? 'Update' : 'Add'} Supply
							</button>
						</div>
					</form>
				</div>
			)}

			{/* NATO Classes Accordion */}
			{filteredClasses.map(natoClass => {
				const classSupplies = suppliesByClass[natoClass] || [];
				const isExpanded = expandedClasses.has(natoClass);
				const hasLowStock = classSupplies.some(s => isBelowMin(s));

				return (
					<div
						key={natoClass}
						className="card"
						style={{
							marginBottom: '12px',
							borderLeft: hasLowStock ? '4px solid var(--warning)' : undefined,
							...(isMobile && { margin: '0 16px 12px 16px' }),
						}}
					>
						<div
							className="card-header"
							onClick={() => toggleClass(natoClass)}
							style={{
								cursor: 'pointer',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
							}}
						>
							<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
								{isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
								<span style={{ fontSize: '24px' }}>
									{NATO_CLASS_ICONS[natoClass]}
								</span>
								<div>
									<h3 className="card-title" style={{ margin: 0 }}>
										{t(`supplies.natoClasses.${natoClass}`)}
									</h3>
									<div style={{ fontSize: '12px', opacity: 0.7 }}>
										{t(`supplies.natoClassDescriptions.${natoClass}`)}
									</div>
								</div>
							</div>
							<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
								<span
									style={{
										background:
											classSupplies.length > 0
												? 'var(--olive-dark)'
												: 'var(--border-color)',
										color: 'white',
										padding: '4px 12px',
										borderRadius: '12px',
										fontSize: '14px',
									}}
								>
									{classSupplies.length} items
								</span>
								{hasLowStock && <AlertTriangle size={18} color="var(--warning)" />}
							</div>
						</div>

						{isExpanded && (
							<div>
								{classSupplies.length > 0 ? (
									isMobile ? (
										// Mobile card layout
										<div style={{ padding: '12px' }}>
											{classSupplies.map(supply => (
												<div
													key={supply.id}
													style={{
														backgroundColor: isBelowMin(supply)
															? 'rgba(255, 152, 0, 0.1)'
															: isLinkedToFuelSource(supply)
															? isLinkedSourceInRepair(supply)
																? 'rgba(255, 0, 0, 0.05)'
																: 'rgba(76, 175, 80, 0.05)'
															: 'white',
														opacity: isLinkedSourceInRepair(supply) ? 0.6 : 1,
														border: '1px solid var(--border-color)',
														borderRadius: '8px',
														padding: '12px',
														marginBottom: '12px',
													}}
												>
													{/* Item name with badges */}
													<div
														style={{
															marginBottom: '8px',
															display: 'flex',
															alignItems: 'flex-start',
															gap: '8px',
															flexWrap: 'wrap',
														}}
													>
														{isBelowMin(supply) && (
															<AlertTriangle
																size={16}
																color="var(--warning)"
																style={{ flexShrink: 0, marginTop: '2px' }}
															/>
														)}
														<strong
															style={{
																fontSize: '14px',
																flex: 1,
																minWidth: '150px',
															}}
														>
															{supply.name}
														</strong>
														{isLinkedToFuelSource(supply) && (
															<span
																style={{
																	fontSize: '10px',
																	background: isLinkedSourceInRepair(supply)
																		? 'var(--danger)'
																		: 'var(--success)',
																	color: 'white',
																	padding: '2px 6px',
																	borderRadius: '4px',
																	display: 'flex',
																	alignItems: 'center',
																	gap: '4px',
																}}
															>
																{isLinkedSourceInRepair(supply) && (
																	<Wrench size={10} />
																)}
																{isLinkedSourceInRepair(supply)
																	? 'In Repair'
																	: supply.linkedVehicleId
																	? 'Vehicle'
																	: 'Trailer'}
															</span>
														)}
													</div>

													{/* Quantity */}
													<div style={{ marginBottom: '8px' }}>
														<span
															style={{
																fontSize: '12px',
																color: 'var(--text-secondary)',
																marginRight: '8px',
															}}
														>
															{t('supplies.quantity')}:
														</span>
														<span
															style={{
																fontWeight: 'bold',
																fontSize: '14px',
																color: isBelowMin(supply)
																	? 'var(--warning)'
																	: 'inherit',
															}}
														>
															{supply.quantity} {supply.unit}
														</span>
														{supply.minLevel && (
															<span
																style={{
																	fontSize: '12px',
																	opacity: 0.7,
																	marginLeft: '8px',
																}}
															>
																(min: {supply.minLevel} {supply.unit})
															</span>
														)}
													</div>

													{/* Description */}
													{supply.description && (
														<div
															style={{
																marginBottom: '8px',
																fontSize: '12px',
																opacity: 0.8,
															}}
														>
															{supply.description}
														</div>
													)}

													{/* Actions */}
													<div
														style={{
															display: 'flex',
															flexWrap: 'wrap',
															gap: '8px',
															marginTop: '12px',
															paddingTop: '12px',
															borderTop: '1px solid var(--border-color)',
														}}
													>
														{isLinkedToFuelSource(supply) ? (
															<span
																style={{
																	fontSize: '11px',
																	opacity: 0.6,
																	fontStyle: 'italic',
																}}
															>
																Update via Transport Central
															</span>
														) : (
															<>
																<input
																	type="number"
																	style={{
																		flex: 1,
																		padding: '8px',
																		fontSize: '14px',
																		border: '1px solid var(--border-color)',
																		borderRadius: '4px',
																	}}
																	placeholder="New quantity"
																	min="0"
																	onBlur={e => {
																		const value = parseFloat(e.target.value);
																		if (value >= 0) {
																			updateQuantity(supply.id, value);
																			e.target.value = '';
																		}
																	}}
																	onKeyPress={e => {
																		if (e.key === 'Enter') {
																			e.currentTarget.blur();
																		}
																	}}
																/>
																<button
																	className="btn btn-small btn-secondary"
																	onClick={() => handleEdit(supply)}
																	style={{ padding: '8px 12px' }}
																>
																	<Edit2 size={14} />
																</button>
																<button
																	className="btn btn-small btn-danger"
																	onClick={() => handleDelete(supply.id)}
																	style={{ padding: '8px 12px' }}
																>
																	<Trash2 size={14} />
																</button>
															</>
														)}
													</div>
												</div>
											))}
										</div>
									) : (
										<table className="table" style={{ marginBottom: 0 }}>
											<thead>
												<tr>
													<th>{t('supplies.itemName')}</th>
													<th>{t('supplies.quantity')}</th>
													<th>{t('supplies.minLevel')}</th>
													<th>{t('common.description')}</th>
													<th>{t('supplies.quickUpdate')}</th>
													<th>{t('common.actions')}</th>
												</tr>
											</thead>
											<tbody>
												{classSupplies.map(supply => (
													<tr
														key={supply.id}
														style={{
															backgroundColor: isBelowMin(supply)
																? 'rgba(255, 152, 0, 0.1)'
																: isLinkedToFuelSource(supply)
																? isLinkedSourceInRepair(supply)
																	? 'rgba(255, 0, 0, 0.05)'
																	: 'rgba(76, 175, 80, 0.05)'
																: undefined,
															opacity: isLinkedSourceInRepair(supply) ? 0.6 : 1,
														}}
													>
														<td>
															<div
																style={{
																	display: 'flex',
																	alignItems: 'center',
																	gap: '8px',
																}}
															>
																{isBelowMin(supply) && (
																	<AlertTriangle size={14} color="var(--warning)" />
																)}
																{isLinkedToFuelSource(supply) && (
																	<Link
																		size={14}
																		color={
																			isLinkedSourceInRepair(supply)
																				? 'var(--danger)'
																				: 'var(--success)'
																		}
																	/>
																)}
																<strong>{supply.name}</strong>
																{isLinkedToFuelSource(supply) && (
																	<span
																		style={{
																			fontSize: '10px',
																			background: isLinkedSourceInRepair(supply)
																				? 'var(--danger)'
																				: 'var(--success)',
																			color: 'white',
																			padding: '2px 6px',
																			borderRadius: '4px',
																			display: 'flex',
																			alignItems: 'center',
																			gap: '4px',
																		}}
																	>
																		{isLinkedSourceInRepair(supply) && (
																			<Wrench size={10} />
																		)}
																		{isLinkedSourceInRepair(supply)
																			? 'Tanker In Repair'
																			: supply.linkedVehicleId
																			? 'Vehicle Tanker'
																			: 'Trailer Tanker'}
																	</span>
																)}
															</div>
														</td>
														<td>
															<span
																style={{
																	fontWeight: 'bold',
																	color: isBelowMin(supply)
																		? 'var(--warning)'
																		: undefined,
																}}
															>
																{supply.quantity} {supply.unit}
															</span>
														</td>
														<td>
															{supply.minLevel ? (
																<span style={{ opacity: 0.7 }}>
																	{supply.minLevel} {supply.unit}
																</span>
															) : (
																<span style={{ opacity: 0.4 }}>-</span>
															)}
														</td>
														<td>
															{supply.description ? (
																<span style={{ fontSize: '12px' }}>
																	{supply.description}
																</span>
															) : (
																<span style={{ opacity: 0.4 }}>-</span>
															)}
														</td>
														<td>
															{isLinkedToFuelSource(supply) ? (
																<span
																	style={{
																		fontSize: '12px',
																		opacity: 0.6,
																		fontStyle: 'italic',
																	}}
																>
																	Update via Transport Central
																</span>
															) : (
																<div
																	style={{
																		display: 'flex',
																		gap: '4px',
																		alignItems: 'center',
																	}}
																>
																	<input
																		type="number"
																		style={{
																			width: '80px',
																			padding: '4px 8px',
																			fontSize: '12px',
																			border: '1px solid var(--border-color)',
																			borderRadius: '4px',
																		}}
																		placeholder="New qty"
																		min="0"
																		onBlur={e => {
																			const value = parseFloat(e.target.value);
																			if (value >= 0) {
																				updateQuantity(supply.id, value);
																				e.target.value = '';
																			}
																		}}
																		onKeyPress={e => {
																			if (e.key === 'Enter') {
																				e.currentTarget.blur();
																			}
																		}}
																	/>
																</div>
															)}
														</td>
														<td>
															{isLinkedToFuelSource(supply) ? (
																<span style={{ fontSize: '11px', opacity: 0.5 }}>
																	Linked to{' '}
																	{supply.linkedVehicleId ? 'vehicle' : 'trailer'}{' '}
																	tanker
																</span>
															) : (
																<div style={{ display: 'flex', gap: '8px' }}>
																	<button
																		className="btn btn-small btn-secondary"
																		onClick={() => handleEdit(supply)}
																	>
																		<Edit2 size={12} />
																	</button>
																	<button
																		className="btn btn-small btn-danger"
																		onClick={() => handleDelete(supply.id)}
																	>
																		<Trash2 size={12} />
																	</button>
																</div>
															)}
														</td>
													</tr>
												))}
											</tbody>
										</table>
									)
								) : (
									<div
										style={{ padding: '24px', textAlign: 'center', opacity: 0.6 }}
									>
										{t('supplies.noItemsInClass')}
									</div>
								)}
							</div>
						)}
					</div>
				);
			})}

			{/* Low Stock Summary */}
			{lowStockItems > 0 && (
				<div
					className="card"
					style={{ marginTop: '20px', borderLeft: '4px solid var(--warning)' }}
				>
					<div className="card-header">
						<h2
							className="card-title"
							style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
						>
							<AlertTriangle color="var(--warning)" size={20} />
							{t('supplies.lowStockAlerts')} ({lowStockItems})
						</h2>
					</div>
					<div
						style={{
							display: 'grid',
							gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
							gap: '16px',
						}}
					>
						{supplies
							.filter(s => isBelowMin(s))
							.map(supply => (
								<div
									key={supply.id}
									style={{
										padding: '12px',
										background: 'rgba(255, 152, 0, 0.1)',
										borderRadius: '8px',
										border: '1px solid var(--warning)',
									}}
								>
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											marginBottom: '4px',
										}}
									>
										<span>{NATO_CLASS_ICONS[supply.natoClass]}</span>
										<strong>{supply.name}</strong>
									</div>
									<div style={{ fontSize: '12px', color: 'var(--warning)' }}>
										Current: {supply.quantity} {supply.unit} / Min: {supply.minLevel}{' '}
										{supply.unit}
									</div>
									<div
										style={{
											marginTop: '8px',
											height: '4px',
											background: 'var(--border-color)',
											borderRadius: '2px',
											overflow: 'hidden',
										}}
									>
										<div
											style={{
												width: `${Math.min(
													(supply.quantity / (supply.minLevel || 1)) * 100,
													100
												)}%`,
												height: '100%',
												background: 'var(--warning)',
											}}
										/>
									</div>
								</div>
							))}
					</div>
				</div>
			)}
		</div>
	);
}
