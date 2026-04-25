import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, Package, AlertTriangle, Fuel } from 'lucide-react';
import type { OrderItem, NATOSupplyClass } from '../../types/logistics';
import type { Supply } from '../../types/supplies';
import type { FuelSource } from '../../hooks/logistics/useOrders';
import type { Trailer, Vehicle } from '../../types/transport';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const NATO_CLASS_ICONS: Record<string, string> = {
	CLASS_I: 'I', CLASS_II: 'II', CLASS_III: 'III', CLASS_IV: 'IV', CLASS_V: 'V',
	CLASS_VI: 'VI', CLASS_VII: 'VII', CLASS_VIII: 'VIII', CLASS_IX: 'IX', CLASS_X: 'X',
};

const NATO_CLASS_KEYS: NATOSupplyClass[] = [
	'CLASS_I', 'CLASS_II', 'CLASS_III', 'CLASS_IV', 'CLASS_V',
	'CLASS_VI', 'CLASS_VII', 'CLASS_VIII', 'CLASS_IX', 'CLASS_X',
];

interface AddQuantityButtonProps {
	maxQuantity: number;
	unit: string;
	onAdd: (qty: number) => void;
}

function AddQuantityButton({ maxQuantity, unit, onAdd }: AddQuantityButtonProps) {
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
					setQuantity(Math.min(maxQuantity, Math.max(1, parseInt(e.target.value) || 1)))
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

interface Props {
	orderItems: OrderItem[];
	supplies: Supply[];
	fuelSources: FuelSource[];
	showAddItem: boolean;
	selectedClass: NATOSupplyClass;
	onSelectedClassChange: (cls: NATOSupplyClass) => void;
	onShowAddItem: (show: boolean) => void;
	onAddSupply: (supply: Supply, qty: number, available: number) => void;
	onAddFuel: (source: FuelSource, qty: number, available: number) => void;
	onRemoveItem: (index: number) => void;
	getAvailableQuantity: (supplyId: string, supplies: Supply[]) => number;
	getAvailableFuel: (sourceId: string, fuelSources: FuelSource[]) => number;
}

export default function OrderItemEditor({
	orderItems,
	supplies,
	fuelSources,
	showAddItem,
	selectedClass,
	onSelectedClassChange,
	onShowAddItem,
	onAddSupply,
	onAddFuel,
	onRemoveItem,
	getAvailableQuantity,
	getAvailableFuel,
}: Props) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const suppliesByClass = supplies.filter(
		s => s.natoClass === selectedClass && !s.linkedTrailerId
	);

	return (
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
					<Package size={16} /> {t('orders.orderItems')} ({orderItems.length})
				</h3>
				<button
					type="button"
					className="btn btn-small btn-primary"
					onClick={() => onShowAddItem(true)}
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
				<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
								<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
									<span style={{ fontSize: '14px', fontWeight: 'bold' }}>
										{NATO_CLASS_ICONS[item.natoClass]}
									</span>
									<span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
										{t(`supplies.natoClasses.${item.natoClass}`)}
									</span>
								</div>
								<button
									type="button"
									className="btn btn-small btn-danger"
									onClick={() => onRemoveItem(index)}
									style={{ padding: '4px 8px' }}
								>
									<Trash2 size={10} />
								</button>
							</div>
							<div style={{ fontWeight: '600', marginBottom: '4px' }}>{item.name}</div>
							{item.sourceName && (
								<div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>
									{t('orders.source')}: {item.sourceName}
								</div>
							)}
							<div style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 'bold' }}>
								{item.quantity.toLocaleString()}{' '}
								<span style={{ color: 'var(--text-muted)', fontWeight: 'normal' }}>{item.unit}</span>
							</div>
						</div>
					))}
				</div>
			) : (
				<table
					className="data-table"
					style={{ marginBottom: 0, width: '100%', tableLayout: 'auto', borderCollapse: 'collapse' }}
				>
					<thead>
						<tr>
							<th style={{ minWidth: '140px', width: '20%', border: '1px solid var(--border-color)', padding: '12px 16px' }}>
								{t('orders.class')}
							</th>
							<th style={{ minWidth: '200px', width: '35%', border: '1px solid var(--border-color)', padding: '12px 16px' }}>
								{t('orders.item')}
							</th>
							<th style={{ minWidth: '150px', width: '25%', border: '1px solid var(--border-color)', padding: '12px 16px' }}>
								{t('orders.source')}
							</th>
							<th style={{ minWidth: '120px', width: '15%', textAlign: 'right', border: '1px solid var(--border-color)', padding: '12px 16px' }}>
								{t('orders.quantity')}
							</th>
							<th style={{ width: '60px', textAlign: 'center', border: '1px solid var(--border-color)', padding: '12px 16px' }} />
						</tr>
					</thead>
					<tbody>
						{orderItems.map((item, index) => (
							<tr key={index}>
								<td style={{ padding: '12px 16px', border: '1px solid var(--border-color)' }}>
									<span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
										<span style={{ fontSize: '16px' }}>{NATO_CLASS_ICONS[item.natoClass]}</span>
										<span style={{ fontWeight: '500' }}>{t(`supplies.natoClasses.${item.natoClass}`)}</span>
									</span>
								</td>
								<td style={{ padding: '12px 16px', fontWeight: '500', border: '1px solid var(--border-color)' }}>
									{item.name}
								</td>
								<td style={{ padding: '12px 16px', color: 'var(--text-muted)', border: '1px solid var(--border-color)' }}>
									{item.sourceName || '-'}
								</td>
								<td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: '14px', whiteSpace: 'nowrap', border: '1px solid var(--border-color)' }}>
									{item.quantity.toLocaleString()}{' '}
									<span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{item.unit}</span>
								</td>
								<td style={{ padding: '8px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
									<button
										type="button"
										className="btn btn-small btn-danger"
										onClick={() => onRemoveItem(index)}
									>
										<Trash2 size={12} />
									</button>
								</td>
							</tr>
						))}
					</tbody>
				</table>
			)}

			{/* Add Item Modal */}
			{showAddItem && (
				<div
					style={{
						position: 'fixed',
						top: 0, left: 0, right: 0, bottom: 0,
						background: 'rgba(0,0,0,0.6)',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						zIndex: 1000,
					}}
				>
					<div
						className="card"
						style={{ width: '600px', maxHeight: '80vh', overflow: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}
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
								onClick={() => onShowAddItem(false)}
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
								onChange={e => onSelectedClassChange(e.target.value as NATOSupplyClass)}
							>
								{NATO_CLASS_KEYS.map(key => (
									<option key={key} value={key}>
										{NATO_CLASS_ICONS[key]} {t(`supplies.natoClasses.${key}`)}
									</option>
								))}
							</select>
						</div>

						{/* Fuel Tankers (CLASS_III only) */}
						{selectedClass === 'CLASS_III' && fuelSources.length > 0 && (
							<div
								style={{
									marginBottom: '16px',
									padding: '12px',
									background: 'linear-gradient(135deg, var(--olive-dark) 0%, #4a5c3a 100%)',
									borderRadius: '8px',
									color: 'white',
								}}
							>
								<h4 style={{ margin: '0 0 12px 0', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
									<Fuel size={14} /> {t('orders.fuelTankers')}
								</h4>
								{fuelSources.map(source => {
									const available = getAvailableFuel(source.id, fuelSources);
									const capacity =
										source.sourceType === 'vehicle'
											? (source as Vehicle).fuelSupplyCapacity || 0
											: (source as Trailer).fuelCapacity || 0;
									const sourceLabel =
										source.sourceType === 'vehicle' ? t('orders.vehicle') : t('orders.trailer');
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
												<div style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
													<span>{source.name}</span>
													<span style={{ fontSize: '10px', opacity: 0.7 }}>{sourceLabel}</span>
												</div>
												<div style={{ fontSize: '12px', opacity: 0.8 }}>
													{t('orders.available')}: {available.toLocaleString()}L / {capacity.toLocaleString()}L
												</div>
											</div>
											{available > 0 ? (
												<AddQuantityButton
													maxQuantity={available}
													unit="L"
													onAdd={qty => onAddFuel(source, qty, available)}
												/>
											) : (
												<span style={{ fontSize: '12px', opacity: 0.6 }}>{t('orders.empty')}</span>
											)}
										</div>
									);
								})}
							</div>
						)}

						{/* Supplies List */}
						<div>
							<h4 style={{ margin: '0 0 12px 0', fontSize: '13px' }}>
								{NATO_CLASS_ICONS[selectedClass]} {t(`supplies.natoClasses.${selectedClass}`)} - {t('orders.items')}
							</h4>
							{suppliesByClass.length === 0 ? (
								<div style={{ textAlign: 'center', padding: '20px', opacity: 0.6 }}>
									{t('orders.noItemsInClass')}
								</div>
							) : (
								<div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
									{suppliesByClass.map(supply => {
										const available = getAvailableQuantity(supply.id, supplies);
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
													border: available === 0 ? '1px solid var(--warning)' : '1px solid var(--border-color)',
												}}
											>
												<div style={{ flex: 1 }}>
													<div style={{ fontWeight: 'bold' }}>{supply.name}</div>
													<div style={{ fontSize: '12px', color: available === 0 ? 'var(--warning)' : 'var(--text-muted)' }}>
														{t('orders.available')}: {available.toLocaleString()} {supply.unit}
													</div>
												</div>
												{available > 0 ? (
													<AddQuantityButton
														maxQuantity={available}
														unit={supply.unit}
														onAdd={qty => onAddSupply(supply, qty, available)}
													/>
												) : (
													<span style={{ fontSize: '12px', color: 'var(--warning)' }}>
														<AlertTriangle size={12} /> {t('orders.outOfStock')}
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
		</div>
	);
}
