import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import type { Supply, NATOSupplyClass } from '../../types/supplies';
import type { Trailer, Vehicle } from '../../types/transport';
import { NATO_CLASS_ICONS } from '../../constants/supplies';
import { isBelowMin } from './supplyHelpers';
import SupplyCardMobile from './SupplyCardMobile';
import SupplyRowDesktop from './SupplyRowDesktop';

interface Props {
	natoClass: NATOSupplyClass;
	supplies: Supply[];
	expanded: boolean;
	isMobile: boolean;
	trailers: Trailer[];
	vehicles: Vehicle[];
	onToggle: () => void;
	onEdit: (s: Supply) => void;
	onDelete: (id: string) => void;
	onQuantityChange: (id: string, quantity: number) => void;
}

export default function CategoryAccordion({
	natoClass,
	supplies,
	expanded,
	isMobile,
	trailers,
	vehicles,
	onToggle,
	onEdit,
	onDelete,
	onQuantityChange,
}: Props) {
	const { t } = useTranslation();
	const hasLowStock = supplies.some(isBelowMin);

	return (
		<div
			className="panel"
			style={{
				marginBottom: '12px',
				borderLeft: hasLowStock ? '4px solid var(--warning)' : undefined,
			}}
		>
			<div
				className="panel-head"
				onClick={onToggle}
				style={{ cursor: 'pointer', justifyContent: 'space-between' }}
			>
				<div className="filter-row">
					{expanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
					<span style={{ fontSize: '24px' }}>{NATO_CLASS_ICONS[natoClass]}</span>
					<div>
						<h3 style={{ margin: 0 }}>
							{t(`supplies.natoClasses.${natoClass}`)}
						</h3>
						<div className="cell-muted" style={{ fontSize: '12px' }}>
							{t(`supplies.natoClassDescriptions.${natoClass}`)}
						</div>
					</div>
				</div>
				<div className="filter-row">
					<span className={`chip ${supplies.length > 0 ? '' : 'cell-muted'}`}>
						{supplies.length} items
					</span>
					{hasLowStock && <AlertTriangle size={18} color="var(--warning)" />}
				</div>
			</div>

			{expanded && (
				<div>
					{supplies.length === 0 ? (
						<div className="cell-muted" style={{ padding: '24px', textAlign: 'center' }}>
							{t('supplies.noItemsInClass')}
						</div>
					) : isMobile ? (
						<div style={{ padding: '12px' }}>
							{supplies.map(supply => (
								<SupplyCardMobile
									key={supply.id}
									supply={supply}
									trailers={trailers}
									vehicles={vehicles}
									onEdit={onEdit}
									onDelete={onDelete}
									onQuantityChange={onQuantityChange}
								/>
							))}
						</div>
					) : (
						<table className="data-table" style={{ marginBottom: 0 }}>
							<thead>
								<tr>
									<th>{t('supplies.itemName')}</th>
									<th>{t('supplies.quantity')}</th>
									<th>{t('supplies.minLevel')}</th>
									<th>{t('common.description')}</th>
									<th>{t('supplies.quickUpdate')}</th>
									<th>{t('common.actions')}</th>
								</tr>
							</thead>
							<tbody>
								{supplies.map(supply => (
									<SupplyRowDesktop
										key={supply.id}
										supply={supply}
										trailers={trailers}
										vehicles={vehicles}
										onEdit={onEdit}
										onDelete={onDelete}
										onQuantityChange={onQuantityChange}
									/>
								))}
							</tbody>
						</table>
					)}
				</div>
			)}
		</div>
	);
}
