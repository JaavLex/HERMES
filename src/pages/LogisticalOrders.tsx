import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Package, Calendar, Fuel, CheckCircle } from 'lucide-react';
import logoSrc from '../assets/logo.svg';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useLookups } from '../contexts/LookupsContext';
import { useOrders } from '../hooks/logistics/useOrders';
import { useOrderForm } from '../hooks/logistics/useOrderForm';
import { useOrderFilters } from '../hooks/logistics/useOrderFilters';
import { printOrder } from '../utils/print/ordersPrint';
import type { LogisticalOrder, OrderItem, OrderStatus } from '../types/logistics';
import type { ReturnItem } from '../api/orders';
import OrderForm from '../components/logistics/OrderForm';
import OrderFilterPanel from '../components/logistics/OrderFilterPanel';
import OrderList from '../components/logistics/OrderList';
import OrderReturnModal from '../components/logistics/OrderReturnModal';

export default function LogisticalOrders() {
	const { t } = useTranslation();
	const { getLabel } = useLookups();
	const { currentPlatoon } = useAuth();
	const isMobile = useMediaQuery('(max-width: 768px)');

	// Data hooks
	const {
		orders,
		supplies,
		fuelSources,
		createOrder,
		removeOrder,
		restoreOrder,
		updateStatus,
		processReturn,
		parseItems,
	} = useOrders();

	// Form hook
	const form = useOrderForm(currentPlatoon?.name ?? '');

	// Filter/sort hook
	const {
		searchTerm,
		setSearchTerm,
		sortConfig,
		handleSort,
		itemSortConfigs,
		handleItemSort,
		sortedOrders,
		getSortedItems,
	} = useOrderFilters(orders);

	// UI state
	const [showForm, setShowForm] = useState(false);
	const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set());

	// Return modal state
	const [returningOrder, setReturningOrder] = useState<LogisticalOrder | null>(null);
	const [returnQuantities, setReturnQuantities] = useState<Record<number, number>>({});

	// Rank abbreviation helper
	const getRankAbbr = (rank: string): string => {
		const translated = t(`personnel.rankAbbreviations.${rank}`);
		return translated && !translated.includes('rankAbbreviations')
			? translated
			: getLabel('rank', rank);
	};

	// Expand/collapse
	const toggleOrderExpanded = (id: string) => {
		setExpandedOrders(prev => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	// Create order
	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (form.orderItems.length === 0) {
			alert(t('orders.addAtLeastOneItem'));
			return;
		}
		await createOrder({ ...form.formData, orderItems: form.orderItems });
		setShowForm(false);
		form.reset(currentPlatoon?.name ?? '');
	};

	// Delete simple
	const handleRemoveOrder = async (id: string) => {
		if (!confirm(t('orders.deleteConfirm'))) return;
		await removeOrder(id);
	};

	// Delete + restore inventory
	const handleRestoreOrder = async (id: string) => {
		if (!confirm(t('orders.deleteRestoreConfirm'))) return;
		await restoreOrder(id);
	};

	// Status toggle
	const handleUpdateStatus = (id: string, status: OrderStatus) => {
		updateStatus(id, status);
	};

	// Return modal
	const openReturnModal = (order: LogisticalOrder) => {
		setReturningOrder(order);
		setReturnQuantities({});
	};

	const closeReturnModal = () => {
		setReturningOrder(null);
		setReturnQuantities({});
	};

	const handleConfirmReturn = async () => {
		if (!returningOrder) return;
		const returns: ReturnItem[] = Object.entries(returnQuantities)
			.filter(([, qty]) => qty > 0)
			.map(([idx, qty]) => ({ itemIndex: parseInt(idx), returnQuantity: qty }));
		if (returns.length === 0) {
			alert(t('orders.enterReturnQty'));
			return;
		}
		await processReturn(returningOrder.id, returns);
		closeReturnModal();
		alert(t('orders.returnsProcessed'));
	};

	// Print
	const handlePrint = (order: LogisticalOrder, items: OrderItem[]) => {
		printOrder({ order, items, rankAbbr: getRankAbbr(order.personInChargeRank), t, logoSrc });
	};

	// Stats helpers
	const todaysOrderCount = orders.filter(o => {
		const orderDate = new Date(o.orderDate);
		const today = new Date();
		return orderDate.toDateString() === today.toDateString();
	}).length;

	const totalFuel = fuelSources.reduce((sum, source) => {
		const fuel =
			source.sourceType === 'vehicle'
				? (source as { currentFuelSupply?: number }).currentFuelSupply || 0
				: (source as { currentFuel?: number }).currentFuel || 0;
		return sum + fuel;
	}, 0);

	const inStockCount = supplies.filter(s => !s.linkedTrailerId && s.quantity > 0).length;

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
					<span><strong>{orders.length}</strong> {t('orders.totalOrders')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span><strong>{todaysOrderCount}</strong> {t('orders.mobile.todayShort')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span><strong>{totalFuel.toLocaleString()}L</strong> {t('orders.mobile.fuelShort')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong style={{ color: 'var(--success)' }}>{inStockCount}</strong>{' '}
						{t('orders.mobile.inStockShort')}
					</span>
				</div>
			) : (
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
					<div className="stat-card">
						<Package size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
						<div className="stat-value">{orders.length}</div>
						<div className="stat-label">{t('orders.totalOrders')}</div>
					</div>
					<div className="stat-card">
						<Calendar size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
						<div className="stat-value">{todaysOrderCount}</div>
						<div className="stat-label">{t('orders.todaysOrders')}</div>
					</div>
					<div className="stat-card">
						<Fuel size={28} color="var(--olive-dark)" style={{ marginBottom: '12px' }} />
						<div className="stat-value">{totalFuel.toLocaleString()}L</div>
						<div className="stat-label">{t('orders.fuelAvailable')}</div>
					</div>
					<div className="stat-card">
						<CheckCircle size={28} color="var(--success)" style={{ marginBottom: '12px' }} />
						<div className="stat-value" style={{ color: 'var(--success)' }}>{inStockCount}</div>
						<div className="stat-label">{t('orders.itemsInStock')}</div>
					</div>
				</div>
			)}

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
			)}

			{/* Order Form */}
			{showForm && (
				<OrderForm
					formData={form.formData}
					orderItems={form.orderItems}
					supplies={supplies}
					fuelSources={fuelSources}
					showAddItem={form.showAddItem}
					selectedClass={form.selectedClass}
					onFormChange={updates => form.setFormData(prev => ({ ...prev, ...updates }))}
					onSelectedClassChange={form.setSelectedClass}
					onShowAddItem={form.setShowAddItem}
					onAddSupply={form.addSupplyItem}
					onAddFuel={form.addFuelItem}
					onRemoveItem={form.removeItem}
					onSubmit={handleSubmit}
					onCancel={() => { setShowForm(false); form.reset(currentPlatoon?.name ?? ''); }}
					getAvailableQuantity={(id) => form.getAvailableQuantity(id, supplies)}
					getAvailableFuel={(id) => form.getAvailableFuel(id, fuelSources)}
				/>
			)}

			{/* Orders History */}
			<div className="card">
				<div className="card-header">
					<h2 className="card-title">{t('orders.orderHistory')}</h2>
				</div>

				<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
					{orders.length > 0 && (
						<OrderFilterPanel
							searchTerm={searchTerm}
							onSearchChange={setSearchTerm}
							sortConfig={sortConfig}
							onSort={handleSort}
						/>
					)}

					<OrderList
						orders={sortedOrders}
						expandedOrders={expandedOrders}
						itemSortConfigs={itemSortConfigs}
						parseItems={parseItems}
						getSortedItems={getSortedItems}
						onToggleExpand={toggleOrderExpanded}
						onUpdateStatus={handleUpdateStatus}
						onRemoveOrder={handleRemoveOrder}
						onRestoreOrder={handleRestoreOrder}
						onOpenReturn={openReturnModal}
						onPrint={handlePrint}
						onItemSort={handleItemSort}
						getRankAbbr={getRankAbbr}
					/>
				</div>
			</div>

			{/* Return Modal */}
			{returningOrder && (
				<OrderReturnModal
					order={returningOrder}
					items={parseItems(returningOrder)}
					returnQuantities={returnQuantities}
					onQuantityChange={(idx, val) =>
						setReturnQuantities(prev => ({ ...prev, [idx]: val }))
					}
					onConfirm={handleConfirmReturn}
					onClose={closeReturnModal}
				/>
			)}
		</div>
	);
}
