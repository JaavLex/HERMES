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
				className="modal-shell"
				onClick={e => e.stopPropagation()}
				style={{
					maxWidth: isMobile ? '95%' : '600px',
					width: '90%',
					maxHeight: '90vh',
					overflowY: 'auto',
				}}
			>
				<div className="modal-head">
					<h3>
						<Undo2 size={18} />
						{t('orders.processItemReturns')}
					</h3>
				</div>

				<div className="modal-body">
					<div className="panel" style={{ marginBottom: '16px' }}>
						<div className="panel-body">
							<p style={{ margin: 0 }}>
								<strong>{t('orders.order')}:</strong>{' '}
								{format(new Date(order.orderDate), 'dd MMM yyyy')} — {order.platoon}, {order.company}
							</p>
							<p className="cell-muted" style={{ margin: '4px 0 0 0', fontSize: '13px' }}>
								{order.personInChargeRank} {order.personInChargeName}
							</p>
						</div>
					</div>

					<p className="cell-muted" style={{ fontSize: '13px', marginBottom: '16px' }}>
						{t('orders.returnInstructions')}
					</p>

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
						<table className="data-table">
							<thead>
								<tr>
									<th>{t('orders.item')}</th>
									<th style={{ textAlign: 'right', width: '100px' }}>{t('orders.ordered')}</th>
									<th style={{ textAlign: 'right', width: '100px' }}>{t('orders.returned')}</th>
									<th style={{ textAlign: 'center', width: '140px' }}>{t('orders.returnNow')}</th>
								</tr>
							</thead>
							<tbody>
								{items.map((item, idx) => {
									const alreadyReturned = item.returned || 0;
									const maxCanReturn = item.quantity - alreadyReturned;
									const isFuelTankerItem = !!item.trailerId || !!item.vehicleId;
									return (
										<tr key={idx} style={{ opacity: isFuelTankerItem ? 0.6 : 1 }}>
											<td>
												<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
													<span className="chip" style={{ minWidth: '28px', textAlign: 'center', fontSize: '11px' }}>
														{NATO_CLASS_ICONS[item.natoClass]}
													</span>
													<div>
														<div style={{ fontWeight: 500 }}>{item.name}</div>
														{item.sourceName && (
															<div className="cell-muted" style={{ fontSize: '11px' }}>
																{t('orders.source')}: {item.sourceName}
															</div>
														)}
													</div>
													{isFuelTankerItem && (
														<span className="status-badge is-warn" style={{ marginLeft: 'auto' }}>No return</span>
													)}
												</div>
											</td>
											<td className="cell-id" style={{ textAlign: 'right' }}>
												{item.quantity.toLocaleString()} {item.unit}
											</td>
											<td className={`cell-id ${alreadyReturned > 0 ? '' : 'cell-muted'}`} style={{ textAlign: 'right' }}>
												{alreadyReturned > 0 ? `${alreadyReturned.toLocaleString()} ${item.unit}` : '—'}
											</td>
											<td style={{ textAlign: 'center' }}>
												{isFuelTankerItem ? (
													<span className="cell-muted" style={{ fontSize: '12px', fontStyle: 'italic' }}>Fuel cannot be returned</span>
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
															className="form-input"
															style={{ width: '70px', textAlign: 'right' }}
														/>
														<span className="cell-muted" style={{ fontSize: '12px' }}>{item.unit}</span>
													</div>
												) : (
													<span className="status-badge is-ok">✓ {t('orders.allReturned')}</span>
												)}
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					)}
				</div>
				</div>

				<div className="modal-foot">
					<button className="btn btn-ghost" onClick={onClose}>
						{t('common.cancel')}
					</button>
					<button className="btn btn-primary" onClick={onConfirm} disabled={!hasReturns}>
						<CheckCircle size={16} /> {t('orders.confirmReturns')}
					</button>
				</div>
			</div>
		</div>
	);
}
