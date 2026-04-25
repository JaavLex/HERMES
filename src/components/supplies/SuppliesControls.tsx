import { useTranslation } from 'react-i18next';
import { Plus, Printer } from 'lucide-react';
import type { NATOSupplyClass } from '../../types/supplies';
import { NATO_CLASSES, NATO_CLASS_ICONS } from '../../constants/supplies';

interface Props {
	isMobile: boolean;
	filterClass: NATOSupplyClass | 'ALL';
	onFilterChange: (v: NATOSupplyClass | 'ALL') => void;
	onAddClick: () => void;
	onExpandAll: () => void;
	onCollapseAll: () => void;
	onPrint: () => void;
}

export default function SuppliesControls({
	isMobile,
	filterClass,
	onFilterChange,
	onAddClick,
	onExpandAll,
	onCollapseAll,
	onPrint,
}: Props) {
	const { t } = useTranslation();

	return (
		<div className="filter-row" style={{ marginBottom: '20px', flexWrap: isMobile ? 'wrap' : 'nowrap' }}>
			<button
				className="btn btn-primary btn-sm"
				onClick={onAddClick}
				style={isMobile ? { width: '100%', justifyContent: 'center' } : {}}
			>
				<Plus size={16} /> {t('supplies.addSupplyItem')}
			</button>
			<select
				className="form-select"
				value={filterClass}
				onChange={e => onFilterChange(e.target.value as NATOSupplyClass | 'ALL')}
				style={isMobile ? { width: '100%' } : { width: '250px' }}
			>
				<option value="ALL">{t('supplies.allClasses')}</option>
				{NATO_CLASSES.map(cls => (
					<option key={cls} value={cls}>
						{NATO_CLASS_ICONS[cls]} {t(`supplies.natoClasses.${cls}`)}
					</option>
				))}
			</select>
			<button className="btn btn-ghost btn-sm" onClick={onExpandAll}>
				{t('common.expandAll')}
			</button>
			<button className="btn btn-ghost btn-sm" onClick={onCollapseAll}>
				{t('common.collapseAll')}
			</button>
			{!isMobile && (
				<button className="btn btn-ghost btn-sm" onClick={onPrint} style={{ marginLeft: 'auto' }}>
					<Printer size={16} /> {t('supplies.printInventory')}
				</button>
			)}
		</div>
	);
}
