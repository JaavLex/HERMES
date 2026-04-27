import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useMemberVault } from '../contexts/MemberVaultContext';
import { Plus, Package, Calendar, Fuel, CheckCircle } from 'lucide-react';
import logoSrc from '../assets/logo.svg';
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
	const vault = useMemberVault();
	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (form.orderItems.length === 0) {
			alert(t('orders.addAtLeastOneItem'));
			return;
		}
		// If the platoon vault is initialized but locked, the notes
		// field would be written plaintext — refuse and tell the user.
		// Uninitialized vault is fine: the platoon hasn't enabled E2EE.
		if (vault.state === 'locked' && form.formData.notes?.trim()) {
			alert(t('vault.locked'));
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
		<div className="page-container">
			<div className="page-header">
				<div>
					<h1>{t('orders.title')}</h1>
					<p className="cell-muted">{t('orders.subtitle')}</p>
				</div>
				<div className="page-header-actions">
					{!showForm && (
						<button className="btn btn-primary" onClick={() => setShowForm(true)}>
							<Plus size={16} /> {t('orders.createNewOrder')}
						</button>
					)}
				</div>
			</div>

			{/* KPI Grid */}
			<div className="kpi-grid">
				<div className="kpi">
					<div className="kpi-label"><Package size={12} /> {t('orders.totalOrders')}</div>
					<div className="kpi-value">{orders.length}</div>
				</div>
				<div className="kpi">
					<div className="kpi-label"><Calendar size={12} /> {t('orders.todaysOrders')}</div>
					<div className="kpi-value">{todaysOrderCount}</div>
				</div>
				<div className="kpi">
					<div className="kpi-label"><Fuel size={12} /> {t('orders.fuelAvailable')}</div>
					<div className="kpi-value">{totalFuel.toLocaleString()}<small>L</small></div>
				</div>
				<div className={`kpi ${inStockCount > 0 ? 'is-ok' : ''}`}>
					<div className="kpi-label"><CheckCircle size={12} /> {t('orders.itemsInStock')}</div>
					<div className="kpi-value">{inStockCount}</div>
				</div>
			</div>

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
			<section className="section">
				<div className="section-head">
					<h2>{t('orders.orderHistory')}</h2>
				</div>
				<div className="panel">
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
			</section>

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
