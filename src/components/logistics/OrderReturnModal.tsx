import { useTranslation } from 'react-i18next';
import { Undo2, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import type { LogisticalOrder, OrderItem } from '../../types/logistics';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const NATO_CLASS_ICONS: Record<string, string> = {
	CLASS_I: 'I', CLASS_II: 'II', CLASS_III: 'III', CLASS_IV: 'IV', CLASS_V: 'V',
	CLASS_VI: 'VI', CLASS_VII: 'VII', CLASS_VIII: 'VIII', CLASS_IX: 'IX', CLASS_X: 'X',
};

interface Props {
	order: LogisticalOrder;
	items: OrderItem[];
	returnQuantities: Record<number, number>;
	onQuantityChange: (idx: number, val: number) => void;
	onConfirm: () => void;
	onClose: () => void;
}

export default function OrderReturnModal({
	order,
	items,
	returnQuantities,
	onQuantityChange,
	onConfirm,
	onClose,
}: Props) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const hasReturns = Object.values(returnQuantities).some(v => v && v > 0);

	return (
		<div className="modal-overlay" onClick={onClose}>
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
					<Undo2 size={isMobile ? 18 : 20} />
					{isMobile ? t('orders.mobile.returnsShort') : t('orders.processItemReturns')}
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
						{format(new Date(order.orderDate), isMobile ? 'dd/MM/yy' : 'dd MMM yyyy')} -{' '}
						{order.platoon}, {order.company}
					</p>
					<p style={{ margin: '4px 0 0 0', fontSize: isMobile ? '12px' : '14px', color: 'var(--text-muted)' }}>
						{order.personInChargeRank} {order.personInChargeName}
					</p>
				</div>

				{!isMobile && (
					<p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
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
						<div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
							{items.map((item, idx) => {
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
										<div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
											<span style={{ fontSize: '14px', fontWeight: 'bold' }}>
												{NATO_CLASS_ICONS[item.natoClass]}
											</span>
											<div style={{ flex: 1 }}>
												<div style={{ fontWeight: '600', fontSize: '13px' }}>{item.name}</div>
												{item.sourceName && (
													<div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{item.sourceName}</div>
												)}
											</div>
											{isFuelTankerItem && (
												<span style={{ fontSize: '9px', color: 'var(--warning)', background: 'rgba(234, 179, 8, 0.15)', padding: '2px 4px', borderRadius: '3px' }}>
													No return
												</span>
											)}
										</div>
										<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '8px', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
											<span>
												<span style={{ color: 'var(--text-muted)' }}>Ordered:</span>{' '}
												<span style={{ fontFamily: 'monospace', fontWeight: '600' }}>
													{item.quantity.toLocaleString()} {item.unit}
												</span>
											</span>
											<span>
												<span style={{ color: 'var(--text-muted)' }}>Returned:</span>{' '}
												<span style={{ fontFamily: 'monospace', color: alreadyReturned > 0 ? 'var(--success)' : 'var(--text-muted)', fontWeight: alreadyReturned > 0 ? '600' : 'normal' }}>
													{alreadyReturned > 0 ? `${alreadyReturned} ${item.unit}` : '-'}
												</span>
											</span>
										</div>
										{isFuelTankerItem ? (
											<div style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '6px' }}>
												Fuel cannot be returned
											</div>
										) : maxCanReturn > 0 ? (
											<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
												<label style={{ fontSize: '11px', flex: 1 }}>Return now:</label>
												<input
													type="number"
													min="0"
													max={maxCanReturn}
													value={returnQuantities[idx] || 0}
													onChange={e => {
														const val = Math.min(maxCanReturn, Math.max(0, parseInt(e.target.value) || 0));
														onQuantityChange(idx, val);
													}}
													style={{ width: '60px', padding: '4px 6px', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '12px', textAlign: 'right', background: 'var(--bg-primary)' }}
												/>
												<span style={{ fontSize: '11px', color: 'var(--text-muted)', minWidth: '30px' }}>{item.unit}</span>
											</div>
										) : (
											<div style={{ fontSize: '11px', color: 'var(--success)', fontWeight: '600', textAlign: 'center', padding: '6px' }}>
												✓ All returned
											</div>
										)}
									</div>
								);
							})}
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
									<th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, borderBottom: '2px solid var(--border-color)', fontSize: '13px' }}>
										{t('orders.item')}
									</th>
									<th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, borderBottom: '2px solid var(--border-color)', fontSize: '13px', width: '100px' }}>
										{t('orders.ordered')}
									</th>
									<th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, borderBottom: '2px solid var(--border-color)', fontSize: '13px', width: '100px' }}>
										{t('orders.returned')}
									</th>
									<th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: 600, borderBottom: '2px solid var(--border-color)', fontSize: '13px', width: '140px' }}>
										{t('orders.returnNow')}
									</th>
								</tr>
							</thead>
							<tbody>
								{items.map((item, idx) => {
									const alreadyReturned = item.returned || 0;
									const maxCanReturn = item.quantity - alreadyReturned;
									const isFuelTankerItem = !!item.trailerId || !!item.vehicleId;
									return (
										<tr
											key={idx}
											style={{
												opacity: isFuelTankerItem ? 0.6 : 1,
												background: idx % 2 === 0 ? 'var(--bg-primary)' : 'var(--bg-secondary)',
											}}
										>
											<td style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)' }}>
												<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
													<span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderRadius: '4px', fontSize: '11px', fontWeight: 700, border: '1px solid var(--border-color)' }}>
														{NATO_CLASS_ICONS[item.natoClass]}
													</span>
													<div>
														<div style={{ fontWeight: 500 }}>{item.name}</div>
														{item.sourceName && (
															<div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
																{t('orders.source')}: {item.sourceName}
															</div>
														)}
													</div>
													{isFuelTankerItem && (
														<span style={{ fontSize: '10px', color: 'var(--warning)', background: 'rgba(234, 179, 8, 0.15)', padding: '2px 6px', borderRadius: '4px', marginLeft: 'auto' }}>
															No return
														</span>
													)}
												</div>
											</td>
											<td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: '13px', borderBottom: '1px solid var(--border-color)' }}>
												{item.quantity.toLocaleString()} {item.unit}
											</td>
											<td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: '13px', borderBottom: '1px solid var(--border-color)', color: alreadyReturned > 0 ? 'var(--success)' : 'var(--text-muted)' }}>
												{alreadyReturned > 0 ? `${alreadyReturned.toLocaleString()} ${item.unit}` : '-'}
											</td>
											<td style={{ padding: '12px 16px', textAlign: 'center', borderBottom: '1px solid var(--border-color)' }}>
												{isFuelTankerItem ? (
													<span style={{ color: 'var(--text-muted)', fontSize: '12px', fontStyle: 'italic' }}>
														Fuel cannot be returned
													</span>
												) : maxCanReturn > 0 ? (
													<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
														<input
															type="number"
															min="0"
															max={maxCanReturn}
															value={returnQuantities[idx] || 0}
															onChange={e => {
																const val = Math.min(maxCanReturn, Math.max(0, parseInt(e.target.value) || 0));
																onQuantityChange(idx, val);
															}}
															style={{ width: '70px', padding: '6px 8px', border: '1px solid var(--border-color)', borderRadius: '4px', fontSize: '13px', textAlign: 'right', background: 'var(--bg-primary)' }}
														/>
														<span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.unit}</span>
													</div>
												) : (
													<span style={{ color: 'var(--success)', fontSize: '12px', fontWeight: 500 }}>
														✓ {t('orders.allReturned')}
													</span>
												)}
											</td>
										</tr>
									);
								})}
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
						onClick={onClose}
						style={{ fontSize: isMobile ? '13px' : undefined }}
					>
						{t('common.cancel')}
					</button>
					<button
						className="btn btn-primary"
						onClick={onConfirm}
						disabled={!hasReturns}
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: isMobile ? '4px' : '6px',
							fontSize: isMobile ? '13px' : undefined,
							justifyContent: 'center',
						}}
					>
						<CheckCircle size={isMobile ? 14 : 16} />
						{isMobile ? 'Confirm' : t('orders.confirmReturns')}
					</button>
				</div>
			</div>
		</div>
	);
}
