import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import {
	Trash2,
	RotateCcw,
	ChevronDown,
	ChevronRight,
	CheckCircle,
	Clock,
	Undo2,
	Printer,
} from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import OrderItemsTable from './OrderItemsTable';
import type { LogisticalOrder, OrderItem, OrderStatus } from '../../types/logistics';

const NATO_CLASS_ICONS: Record<string, string> = {
	CLASS_I: 'I', CLASS_II: 'II', CLASS_III: 'III', CLASS_IV: 'IV', CLASS_V: 'V',
	CLASS_VI: 'VI', CLASS_VII: 'VII', CLASS_VIII: 'VIII', CLASS_IX: 'IX', CLASS_X: 'X',
};

type ItemSortKey = 'class' | 'item' | 'source' | 'ordered' | 'returned' | 'used';

interface Props {
	orders: LogisticalOrder[];
	expandedOrders: Set<string>;
	itemSortConfigs: Record<string, { key: ItemSortKey; direction: 'asc' | 'desc' }>;
	parseItems: (order: LogisticalOrder) => OrderItem[];
	getSortedItems: (orderId: string, items: OrderItem[]) => OrderItem[];
	onToggleExpand: (id: string) => void;
	onUpdateStatus: (id: string, status: OrderStatus) => void;
	onRemoveOrder: (id: string) => void;
	onRestoreOrder: (id: string) => void;
	onOpenReturn: (order: LogisticalOrder) => void;
	onPrint: (order: LogisticalOrder, items: OrderItem[]) => void;
	onItemSort: (orderId: string, key: ItemSortKey) => void;
	getRankAbbr: (rank: string) => string;
}

function getOrderTotalsByClass(items: OrderItem[]) {
	const totals: Record<string, number> = {};
	for (const item of items) {
		totals[item.natoClass] = (totals[item.natoClass] || 0) + 1;
	}
	return totals;
}

export default function OrderList({
	orders,
	expandedOrders,
	itemSortConfigs,
	parseItems,
	getSortedItems,
	onToggleExpand,
	onUpdateStatus,
	onRemoveOrder,
	onRestoreOrder,
	onOpenReturn,
	onPrint,
	onItemSort,
	getRankAbbr,
}: Props) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	if (orders.length === 0) {
		return (
			<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
				{t('orders.noOrdersYet')}
			</div>
		);
	}

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
			{orders.map(order => {
				const items = parseItems(order);
				const isExpanded = expandedOrders.has(order.id);
				const classTotals = getOrderTotalsByClass(items);
				const sortedItems = getSortedItems(order.id, items);

				return (
					<div
						key={order.id}
						style={{ border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}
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
							onClick={() => onToggleExpand(order.id)}
						>
							{isMobile ? (
								<>
									<div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
										{isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
										<div style={{ fontWeight: 'bold', fontFamily: 'monospace', fontSize: '14px' }}>
											{format(new Date(order.orderDate), 'dd.MM.yy')}
										</div>
										<div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
											#{order.id.slice(-6).toUpperCase()}
										</div>
										<span
											style={{
												fontSize: '10px',
												padding: '3px 8px',
												background: order.status === 'DELIVERED' ? 'var(--success)' : 'var(--warning)',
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
										<div style={{ fontWeight: 'bold', fontSize: '13px', marginBottom: '4px' }}>
											{order.platoon} - {order.company}
										</div>
										<div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
											{getRankAbbr(order.personInChargeRank)} {order.personInChargeName}
										</div>
										<div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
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
													{NATO_CLASS_ICONS[cls]} {count}
												</span>
											))}
											<span style={{ fontSize: '11px', color: 'var(--text-muted)', marginLeft: '4px' }}>
												{items.length} items
											</span>
										</div>
									</div>
								</>
							) : (
								<>
									{isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
									<div style={{ fontWeight: 'bold', minWidth: '100px', fontFamily: 'monospace' }}>
										{format(new Date(order.orderDate), 'dd.MM.yyyy')}
									</div>
									<div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace', minWidth: '90px' }}>
										#{order.id.slice(-8).toUpperCase()}
									</div>
									<div style={{ flex: 1 }}>
										<div style={{ fontWeight: 'bold' }}>{order.platoon} - {order.company}</div>
										<div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
											{getRankAbbr(order.personInChargeRank)} {order.personInChargeName}
										</div>
									</div>
									<div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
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
												{NATO_CLASS_ICONS[cls]} {count}
											</span>
										))}
									</div>
									<span
										style={{
											fontSize: '11px',
											padding: '4px 10px',
											background: order.status === 'DELIVERED' ? 'var(--success)' : 'var(--warning)',
											color: 'white',
											borderRadius: '12px',
											fontWeight: 'bold',
											display: 'flex',
											alignItems: 'center',
											gap: '4px',
										}}
									>
										{order.status === 'DELIVERED' ? <CheckCircle size={12} /> : <Clock size={12} />}
										{order.status === 'DELIVERED' ? t('orders.status.delivered') : t('orders.status.pending')}
									</span>
									<div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
										{items.length} {t('orders.items')}
									</div>
								</>
							)}
						</div>

						{/* Expanded Details */}
						{isExpanded && (
							<div style={{ padding: '16px', borderTop: '1px solid var(--border-color)' }}>
								{/* Status Toggle + Actions */}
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
									<span style={{ fontWeight: 'bold', fontSize: isMobile ? '12px' : undefined }}>
										{t('orders.statusLabel')}
									</span>
									<div style={{ display: 'flex', gap: '8px', flex: isMobile ? 1 : undefined }}>
										<button
											className={`btn btn-small ${order.status === 'PENDING' ? 'btn-primary' : 'btn-secondary'}`}
											onClick={e => { e.stopPropagation(); onUpdateStatus(order.id, 'PENDING'); }}
											style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: isMobile ? '11px' : undefined, flex: isMobile ? 1 : undefined, justifyContent: 'center' }}
										>
											<Clock size={isMobile ? 12 : 14} />
											{isMobile ? t('orders.mobile.pendingShort') : t('orders.status.pending')}
										</button>
										<button
											className={`btn btn-small ${order.status === 'DELIVERED' ? 'btn-primary' : 'btn-secondary'}`}
											onClick={e => { e.stopPropagation(); onUpdateStatus(order.id, 'DELIVERED'); }}
											style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: isMobile ? '11px' : undefined, flex: isMobile ? 1 : undefined, justifyContent: 'center' }}
										>
											<CheckCircle size={isMobile ? 12 : 14} />
											{isMobile ? t('orders.mobile.deliveredShort') : t('orders.status.delivered')}
										</button>
									</div>
									<div style={{ marginLeft: isMobile ? 0 : 'auto', display: 'flex', gap: '8px', flex: isMobile ? 1 : undefined }}>
										<button
											className="btn btn-small btn-secondary"
											onClick={e => { e.stopPropagation(); onPrint(order, items); }}
											style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '4px' : '6px', fontSize: isMobile ? '11px' : undefined, flex: isMobile ? 1 : undefined, justifyContent: 'center' }}
										>
											<Printer size={isMobile ? 12 : 14} /> {t('common.print')}
										</button>
										<button
											className="btn btn-small btn-secondary"
											onClick={e => { e.stopPropagation(); onOpenReturn(order); }}
											style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '4px' : '6px', fontSize: isMobile ? '11px' : undefined, flex: isMobile ? 1 : undefined, justifyContent: 'center' }}
										>
											<Undo2 size={isMobile ? 12 : 14} />
											{isMobile ? t('orders.mobile.returnsShort') : t('orders.recipientReturn')}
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

								{/* Items Table */}
								<OrderItemsTable
									orderId={order.id}
									items={sortedItems}
									sortConfig={itemSortConfigs[order.id]}
									onSort={onItemSort}
								/>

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
										onClick={e => { e.stopPropagation(); onRestoreOrder(order.id); }}
										style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
									>
										<RotateCcw size={14} /> {t('orders.deleteAndRestore')}
									</button>
									<button
										className="btn btn-small btn-danger"
										onClick={e => { e.stopPropagation(); onRemoveOrder(order.id); }}
										style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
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
	);
}
