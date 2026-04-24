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
		<div
			style={
				isMobile
					? {
							display: 'flex',
							flexDirection: 'column',
							gap: '12px',
							marginBottom: '20px',
							padding: '0 16px',
					  }
					: {
							display: 'flex',
							gap: '16px',
							marginBottom: '20px',
							alignItems: 'center',
					  }
			}
		>
			<button
				className="btn btn-primary"
				onClick={onAddClick}
				style={isMobile ? { width: '100%', justifyContent: 'center' } : {}}
			>
				<Plus size={16} /> {t('supplies.addSupplyItem')}
			</button>
			<select
				className="form-select"
				value={filterClass}
				onChange={e => onFilterChange(e.target.value as NATOSupplyClass | 'ALL')}
				style={isMobile ? { width: '100%', fontSize: '16px' } : { width: '250px' }}
			>
				<option value="ALL">{t('supplies.allClasses')}</option>
				{NATO_CLASSES.map(cls => (
					<option key={cls} value={cls}>
						{NATO_CLASS_ICONS[cls]} {t(`supplies.natoClasses.${cls}`)}
					</option>
				))}
			</select>
			<div
				style={
					isMobile
						? { display: 'flex', gap: '8px', width: '100%' }
						: { display: 'flex', gap: '16px', flex: 1 }
				}
			>
				<button
					className="btn btn-secondary"
					onClick={onExpandAll}
					style={isMobile ? { flex: 1, fontSize: '0.85rem', padding: '8px' } : {}}
				>
					{t('common.expandAll')}
				</button>
				<button
					className="btn btn-secondary"
					onClick={onCollapseAll}
					style={isMobile ? { flex: 1, fontSize: '0.85rem', padding: '8px' } : {}}
				>
					{t('common.collapseAll')}
				</button>
			</div>
			{!isMobile && (
				<button
					className="btn btn-secondary"
					onClick={onPrint}
					style={{ marginLeft: 'auto' }}
				>
					<Printer size={16} /> {t('supplies.printInventory')}
				</button>
			)}
		</div>
	);
}
