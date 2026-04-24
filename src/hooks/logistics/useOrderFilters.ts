import { useState, useMemo } from 'react';
import type { LogisticalOrder, OrderItem } from '../../types/logistics';

type SortKey = 'date' | 'platoon' | 'company' | 'status';
type ItemSortKey = 'class' | 'item' | 'source' | 'ordered' | 'returned' | 'used';

interface SortConfig<K extends string> {
	key: K;
	direction: 'asc' | 'desc';
}

export function useOrderFilters(orders: LogisticalOrder[]) {
	const [searchTerm, setSearchTerm] = useState('');
	const [sortConfig, setSortConfig] = useState<SortConfig<SortKey>>({
		key: 'date',
		direction: 'desc',
	});
	const [itemSortConfigs, setItemSortConfigs] = useState<
		Record<string, SortConfig<ItemSortKey>>
	>({});

	const handleSort = (key: SortKey) => {
		setSortConfig(prev => ({
			key,
			direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
		}));
	};

	const handleItemSort = (orderId: string, key: ItemSortKey) => {
		setItemSortConfigs(prev => {
			const current = prev[orderId];
			return {
				...prev,
				[orderId]: {
					key,
					direction: current?.key === key && current.direction === 'asc' ? 'desc' : 'asc',
				},
			};
		});
	};

	const sortedOrders = useMemo(() => {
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

		return filtered.sort((a, b) => {
			const dir = sortConfig.direction === 'asc' ? 1 : -1;
			switch (sortConfig.key) {
				case 'date':
					return dir * (new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime());
				case 'platoon':
					return dir * a.platoon.localeCompare(b.platoon);
				case 'company':
					return dir * a.company.localeCompare(b.company);
				case 'status':
					return dir * a.status.localeCompare(b.status);
				default:
					return 0;
			}
		});
	}, [orders, sortConfig, searchTerm]);

	const getSortedItems = (orderId: string, items: OrderItem[]): OrderItem[] => {
		const cfg = itemSortConfigs[orderId];
		if (!cfg) return items;
		return [...items].sort((a, b) => {
			const dir = cfg.direction === 'asc' ? 1 : -1;
			switch (cfg.key) {
				case 'class':
					return dir * a.natoClass.localeCompare(b.natoClass);
				case 'item':
					return dir * a.name.localeCompare(b.name);
				case 'source':
					return dir * (a.sourceName || '').localeCompare(b.sourceName || '');
				case 'ordered':
					return dir * (a.quantity - b.quantity);
				case 'returned':
					return dir * ((a.returned || 0) - (b.returned || 0));
				case 'used': {
					const aUsed = a.quantity - (a.returned || 0);
					const bUsed = b.quantity - (b.returned || 0);
					return dir * (aUsed - bUsed);
				}
				default:
					return 0;
			}
		});
	};

	return {
		searchTerm,
		setSearchTerm,
		sortConfig,
		handleSort,
		itemSortConfigs,
		handleItemSort,
		sortedOrders,
		getSortedItems,
	};
}
