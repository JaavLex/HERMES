import { AlertTriangle, Link, Wrench, Edit2, Trash2 } from 'lucide-react';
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

export default function SupplyRowDesktop({
	supply,
	trailers,
	vehicles,
	onEdit,
	onDelete,
	onQuantityChange,
}: Props) {
	const below = isBelowMin(supply);
	const linked = isLinkedToFuelSource(supply);
	const inRepair = linkedSourceInRepair(supply, trailers, vehicles);

	return (
		<tr style={{ opacity: inRepair ? 0.6 : 1 }}>
			<td>
				<div className="filter-row">
					{below && <AlertTriangle size={14} color="var(--warning)" />}
					{linked && (
						<Link size={14} color={inRepair ? 'var(--danger)' : 'var(--success)'} />
					)}
					<strong>{supply.name}</strong>
					{linked && (
						<span className={`status-badge ${inRepair ? 'is-danger' : 'is-ok'}`} style={{ fontSize: '10px', display: 'flex', alignItems: 'center', gap: '4px' }}>
							{inRepair && <Wrench size={10} />}
							{inRepair
								? 'Tanker In Repair'
								: supply.linkedVehicleId
								? 'Vehicle Tanker'
								: 'Trailer Tanker'}
						</span>
					)}
				</div>
			</td>
			<td>
				<span className={below ? '' : 'cell-id'} style={{ fontWeight: 'bold', color: below ? 'var(--warning)' : undefined }}>
					{supply.quantity} {supply.unit}
				</span>
			</td>
			<td>
				{supply.minLevel ? (
					<span className="cell-muted">{supply.minLevel} {supply.unit}</span>
				) : (
					<span className="cell-muted">-</span>
				)}
			</td>
			<td>
				{supply.description ? (
					<span style={{ fontSize: '12px' }}>{supply.description}</span>
				) : (
					<span className="cell-muted">-</span>
				)}
			</td>
			<td>
				{linked ? (
					<span className="cell-muted" style={{ fontSize: '12px', fontStyle: 'italic' }}>
						Update via Transport Central
					</span>
				) : (
					<input
						type="number"
						className="form-input"
						style={{ width: '80px', fontSize: '12px', padding: '4px 8px' }}
						placeholder="New qty"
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
				)}
			</td>
			<td>
				{linked ? (
					<span className="cell-muted" style={{ fontSize: '11px' }}>
						Linked to {supply.linkedVehicleId ? 'vehicle' : 'trailer'} tanker
					</span>
				) : (
					<div className="filter-row">
						<button className="btn btn-ghost btn-icon btn-sm" onClick={() => onEdit(supply)}>
							<Edit2 size={12} />
						</button>
						<button className="btn btn-danger btn-icon btn-sm" onClick={() => onDelete(supply.id)}>
							<Trash2 size={12} />
						</button>
					</div>
				)}
			</td>
		</tr>
	);
}
