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
		<tr
			style={{
				backgroundColor: below
					? 'rgba(255, 152, 0, 0.1)'
					: linked
					? inRepair
						? 'rgba(255, 0, 0, 0.05)'
						: 'rgba(76, 175, 80, 0.05)'
					: undefined,
				opacity: inRepair ? 0.6 : 1,
			}}
		>
			<td>
				<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
					{below && <AlertTriangle size={14} color="var(--warning)" />}
					{linked && (
						<Link
							size={14}
							color={inRepair ? 'var(--danger)' : 'var(--success)'}
						/>
					)}
					<strong>{supply.name}</strong>
					{linked && (
						<span
							style={{
								fontSize: '10px',
								background: inRepair ? 'var(--danger)' : 'var(--success)',
								color: 'white',
								padding: '2px 6px',
								borderRadius: '4px',
								display: 'flex',
								alignItems: 'center',
								gap: '4px',
							}}
						>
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
				<span
					style={{
						fontWeight: 'bold',
						color: below ? 'var(--warning)' : undefined,
					}}
				>
					{supply.quantity} {supply.unit}
				</span>
			</td>
			<td>
				{supply.minLevel ? (
					<span style={{ opacity: 0.7 }}>
						{supply.minLevel} {supply.unit}
					</span>
				) : (
					<span style={{ opacity: 0.4 }}>-</span>
				)}
			</td>
			<td>
				{supply.description ? (
					<span style={{ fontSize: '12px' }}>{supply.description}</span>
				) : (
					<span style={{ opacity: 0.4 }}>-</span>
				)}
			</td>
			<td>
				{linked ? (
					<span style={{ fontSize: '12px', opacity: 0.6, fontStyle: 'italic' }}>
						Update via Transport Central
					</span>
				) : (
					<div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
						<input
							type="number"
							style={{
								width: '80px',
								padding: '4px 8px',
								fontSize: '12px',
								border: '1px solid var(--border-color)',
								borderRadius: '4px',
							}}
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
								if (e.key === 'Enter') {
									e.currentTarget.blur();
								}
							}}
						/>
					</div>
				)}
			</td>
			<td>
				{linked ? (
					<span style={{ fontSize: '11px', opacity: 0.5 }}>
						Linked to {supply.linkedVehicleId ? 'vehicle' : 'trailer'} tanker
					</span>
				) : (
					<div style={{ display: 'flex', gap: '8px' }}>
						<button
							className="btn btn-small btn-secondary"
							onClick={() => onEdit(supply)}
						>
							<Edit2 size={12} />
						</button>
						<button
							className="btn btn-small btn-danger"
							onClick={() => onDelete(supply.id)}
						>
							<Trash2 size={12} />
						</button>
					</div>
				)}
			</td>
		</tr>
	);
}
