import { useTranslation } from 'react-i18next';
import { AlertTriangle, Wrench, Edit2, Trash2 } from 'lucide-react';
import type { Supply } from '../../types/supplies';
import type { Trailer, Vehicle } from '../../types/transport';
import {
	isBelowMin,
	isLinkedToFuelSource,
	linkedSourceInRepair,
} from './supplyHelpers';

interface Props {
	supply: Supply;
	trailers: Trailer[];
	vehicles: Vehicle[];
	onEdit: (s: Supply) => void;
	onDelete: (id: string) => void;
	onQuantityChange: (id: string, quantity: number) => void;
}

export default function SupplyCardMobile({
	supply,
	trailers,
	vehicles,
	onEdit,
	onDelete,
	onQuantityChange,
}: Props) {
	const { t } = useTranslation();
	const below = isBelowMin(supply);
	const linked = isLinkedToFuelSource(supply);
	const inRepair = linkedSourceInRepair(supply, trailers, vehicles);

	return (
		<div
			className="panel"
			style={{
				marginBottom: '12px',
				padding: '12px',
				opacity: inRepair ? 0.6 : 1,
				borderLeft: below ? '3px solid var(--warning)' : undefined,
			}}
		>
			<div className="filter-row" style={{ marginBottom: '8px', flexWrap: 'wrap' }}>
				{below && <AlertTriangle size={16} color="var(--warning)" style={{ flexShrink: 0 }} />}
				<strong style={{ flex: 1, minWidth: '150px' }}>{supply.name}</strong>
				{linked && (
					<span className={`status-badge ${inRepair ? 'is-danger' : 'is-ok'}`} style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
						{inRepair && <Wrench size={10} />}
						{inRepair ? 'In Repair' : supply.linkedVehicleId ? 'Vehicle' : 'Trailer'}
					</span>
				)}
			</div>

			<div style={{ marginBottom: '8px' }}>
				<span className="cell-muted" style={{ fontSize: '12px', marginRight: '8px' }}>
					{t('supplies.quantity')}:
				</span>
				<strong style={{ fontSize: '14px', color: below ? 'var(--warning)' : undefined }}>
					{supply.quantity} {supply.unit}
				</strong>
				{supply.minLevel && (
					<span className="cell-muted" style={{ fontSize: '12px', marginLeft: '8px' }}>
						(min: {supply.minLevel} {supply.unit})
					</span>
				)}
			</div>

			{supply.description && (
				<div className="cell-muted" style={{ marginBottom: '8px', fontSize: '12px' }}>
					{supply.description}
				</div>
			)}

			<div className="filter-row" style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
				{linked ? (
					<span className="cell-muted" style={{ fontSize: '11px', fontStyle: 'italic' }}>
						Update via Transport Central
					</span>
				) : (
					<>
						<input
							type="number"
							className="form-input"
							style={{ flex: 1 }}
							placeholder="New quantity"
							min="0"
							onBlur={e => {
								const value = parseFloat(e.target.value);
								if (value >= 0) {
									onQuantityChange(supply.id, value);
									e.target.value = '';
								}
							}}
							onKeyDown={e => {
								if (e.key === 'Enter') e.currentTarget.blur();
							}}
						/>
						<button className="btn btn-ghost btn-icon btn-sm" onClick={() => onEdit(supply)}>
							<Edit2 size={14} />
						</button>
						<button className="btn btn-danger btn-icon btn-sm" onClick={() => onDelete(supply.id)}>
							<Trash2 size={14} />
						</button>
					</>
				)}
			</div>
		</div>
	);
}
