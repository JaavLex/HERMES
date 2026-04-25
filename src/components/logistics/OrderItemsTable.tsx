import { useTranslation } from 'react-i18next';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { OrderItem } from '../../types/logistics';

const NATO_CLASS_ICONS: Record<string, string> = {
	CLASS_I: 'I', CLASS_II: 'II', CLASS_III: 'III', CLASS_IV: 'IV', CLASS_V: 'V',
	CLASS_VI: 'VI', CLASS_VII: 'VII', CLASS_VIII: 'VIII', CLASS_IX: 'IX', CLASS_X: 'X',
};

type ItemSortKey = 'class' | 'item' | 'source' | 'ordered' | 'returned' | 'used';

interface SortConfig {
	key: ItemSortKey;
	direction: 'asc' | 'desc';
}

interface Props {
	orderId: string;
	items: OrderItem[];
	sortConfig?: SortConfig;
	onSort: (orderId: string, key: ItemSortKey) => void;
}

function SortIcon({
	colKey,
	sortConfig,
}: {
	colKey: ItemSortKey;
	sortConfig?: SortConfig;
}) {
	if (!sortConfig || sortConfig.key !== colKey) return null;
	return sortConfig.direction === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />;
}

export default function OrderItemsTable({ orderId, items, sortConfig, onSort }: Props) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const thStyle = (align: 'left' | 'right' = 'left') => ({
		border: '1px solid var(--border-color)',
		padding: '12px 16px',
		cursor: 'pointer',
		userSelect: 'none' as const,
		textAlign: align,
	});

	if (isMobile) {
		return (
			<div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
				{items.map((item, idx) => {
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
							<div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', alignItems: 'start' }}>
								<div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
									<span style={{ fontSize: '14px', fontWeight: 'bold' }}>
										{NATO_CLASS_ICONS[item.natoClass]}
									</span>
									<span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
										{t(`supplies.natoClasses.${item.natoClass}`)}
									</span>
								</div>
								<div style={{ textAlign: 'right' }}>
									<div style={{ fontFamily: 'monospace', fontWeight: 'bold', fontSize: '13px' }}>
										{used.toLocaleString()}{' '}
										<span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'normal' }}>
											{item.unit}
										</span>
									</div>
									<div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>used</div>
								</div>
							</div>
							<div style={{ fontWeight: '600', marginBottom: '4px', fontSize: '13px' }}>{item.name}</div>
							{item.sourceName && (
								<div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
									{t('orders.source')}: {item.sourceName}
								</div>
							)}
							<div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
								<span>
									<span style={{ color: 'var(--text-muted)' }}>Ordered:</span>{' '}
									<span style={{ fontFamily: 'monospace' }}>
										{item.quantity.toLocaleString()} {item.unit}
									</span>
								</span>
								{returned > 0 && (
									<span style={{ color: 'var(--success)', fontWeight: '600' }}>
										+{returned.toLocaleString()} {item.unit} returned
									</span>
								)}
							</div>
						</div>
					);
				})}
			</div>
		);
	}

	return (
		<table
			className="data-table"
			style={{ marginBottom: '16px', width: '100%', tableLayout: 'auto', borderCollapse: 'collapse' }}
		>
			<thead>
				<tr>
					<th style={{ ...thStyle(), minWidth: '140px', width: '15%' }} onClick={() => onSort(orderId, 'class')}>
						<span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
							{t('orders.class')}
							<SortIcon colKey="class" sortConfig={sortConfig} />
						</span>
					</th>
					<th style={{ ...thStyle(), minWidth: '200px', width: '30%' }} onClick={() => onSort(orderId, 'item')}>
						<span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
							{t('orders.item')}
							<SortIcon colKey="item" sortConfig={sortConfig} />
						</span>
					</th>
					<th style={{ ...thStyle(), minWidth: '150px', width: '20%' }} onClick={() => onSort(orderId, 'source')}>
						<span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
							{t('orders.source')}
							<SortIcon colKey="source" sortConfig={sortConfig} />
						</span>
					</th>
					<th style={{ ...thStyle('right'), minWidth: '100px', width: '12%' }} onClick={() => onSort(orderId, 'ordered')}>
						<span style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
							{t('orders.ordered')}
							<SortIcon colKey="ordered" sortConfig={sortConfig} />
						</span>
					</th>
					<th style={{ ...thStyle('right'), minWidth: '100px', width: '12%' }} onClick={() => onSort(orderId, 'returned')}>
						<span style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
							{t('orders.returned')}
							<SortIcon colKey="returned" sortConfig={sortConfig} />
						</span>
					</th>
					<th style={{ ...thStyle('right'), minWidth: '100px', width: '11%' }} onClick={() => onSort(orderId, 'used')}>
						<span style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
							{t('orders.used')}
							<SortIcon colKey="used" sortConfig={sortConfig} />
						</span>
					</th>
				</tr>
			</thead>
			<tbody>
				{items.map((item, idx) => {
					const returned = item.returned || 0;
					const used = item.quantity - returned;
					return (
						<tr key={idx}>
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
							<td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontSize: '14px', whiteSpace: 'nowrap', border: '1px solid var(--border-color)', color: returned > 0 ? 'var(--success)' : 'var(--text-muted)', fontWeight: returned > 0 ? '600' : 'normal' }}>
								{returned > 0 ? `+${returned.toLocaleString()} ${item.unit}` : '-'}
							</td>
							<td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 'bold', fontSize: '14px', whiteSpace: 'nowrap', border: '1px solid var(--border-color)' }}>
								{used.toLocaleString()}{' '}
								<span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 'normal' }}>{item.unit}</span>
							</td>
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}
