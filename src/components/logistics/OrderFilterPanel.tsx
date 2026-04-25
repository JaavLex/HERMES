import { useTranslation } from 'react-i18next';
import { Search, ArrowUp, ArrowDown } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';

type SortKey = 'date' | 'platoon' | 'company' | 'status';

interface Props {
	searchTerm: string;
	onSearchChange: (value: string) => void;
	sortConfig: { key: SortKey; direction: 'asc' | 'desc' };
	onSort: (key: SortKey) => void;
}

export default function OrderFilterPanel({
	searchTerm,
	onSearchChange,
	sortConfig,
	onSort,
}: Props) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const sortKeys: { key: SortKey; label: string; mobileLabel: string }[] = [
		{ key: 'date', label: t('orders.date'), mobileLabel: t('orders.mobile.dateShort') },
		{ key: 'platoon', label: t('orders.platoon'), mobileLabel: t('orders.mobile.platoonShort') },
		{ key: 'company', label: t('orders.company'), mobileLabel: t('orders.mobile.companyShort') },
		{ key: 'status', label: t('common.status'), mobileLabel: t('orders.mobile.statusShort') },
	];

	return (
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
					placeholder={isMobile ? t('common.search') : t('orders.searchPlaceholder')}
					value={searchTerm}
					onChange={e => onSearchChange(e.target.value)}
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
						onClick={() => onSearchChange('')}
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
				<span style={{ fontWeight: 'bold', fontSize: isMobile ? '11px' : undefined }}>
					{t('orders.sortBy')}:
				</span>
				{sortKeys.map(({ key, label, mobileLabel }) => (
					<button
						key={key}
						className="btn btn-small btn-secondary"
						onClick={() => onSort(key)}
						style={{
							display: 'flex',
							alignItems: 'center',
							gap: '4px',
							background: sortConfig.key === key ? 'var(--olive-dark)' : 'transparent',
							color: sortConfig.key === key ? 'white' : 'inherit',
							fontSize: isMobile ? '11px' : undefined,
							padding: isMobile ? '4px 8px' : undefined,
						}}
					>
						{isMobile ? mobileLabel : label}
						{sortConfig.key === key &&
							(sortConfig.direction === 'asc' ? (
								<ArrowUp size={12} />
							) : (
								<ArrowDown size={12} />
							))}
					</button>
				))}
			</div>
		</div>
	);
}
