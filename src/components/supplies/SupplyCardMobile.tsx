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
			style={{
				backgroundColor: below
					? 'rgba(255, 152, 0, 0.1)'
					: linked
					? inRepair
						? 'rgba(255, 0, 0, 0.05)'
						: 'rgba(76, 175, 80, 0.05)'
					: 'white',
				opacity: inRepair ? 0.6 : 1,
				border: '1px solid var(--border-color)',
				borderRadius: '8px',
				padding: '12px',
				marginBottom: '12px',
			}}
		>
			<div
				style={{
					marginBottom: '8px',
					display: 'flex',
					alignItems: 'flex-start',
					gap: '8px',
					flexWrap: 'wrap',
				}}
			>
				{below && (
					<AlertTriangle
						size={16}
						color="var(--warning)"
						style={{ flexShrink: 0, marginTop: '2px' }}
					/>
				)}
				<strong style={{ fontSize: '14px', flex: 1, minWidth: '150px' }}>
					{supply.name}
				</strong>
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
						{inRepair ? 'In Repair' : supply.linkedVehicleId ? 'Vehicle' : 'Trailer'}
					</span>
				)}
			</div>

			<div style={{ marginBottom: '8px' }}>
				<span
					style={{
						fontSize: '12px',
						color: 'var(--text-secondary)',
						marginRight: '8px',
					}}
				>
					{t('supplies.quantity')}:
				</span>
				<span
					style={{
						fontWeight: 'bold',
						fontSize: '14px',
						color: below ? 'var(--warning)' : 'inherit',
					}}
				>
					{supply.quantity} {supply.unit}
				</span>
				{supply.minLevel && (
					<span style={{ fontSize: '12px', opacity: 0.7, marginLeft: '8px' }}>
						(min: {supply.minLevel} {supply.unit})
					</span>
				)}
			</div>

			{supply.description && (
				<div style={{ marginBottom: '8px', fontSize: '12px', opacity: 0.8 }}>
					{supply.description}
				</div>
			)}

			<div
				style={{
					display: 'flex',
					flexWrap: 'wrap',
					gap: '8px',
					marginTop: '12px',
					paddingTop: '12px',
					borderTop: '1px solid var(--border-color)',
				}}
			>
				{linked ? (
					<span style={{ fontSize: '11px', opacity: 0.6, fontStyle: 'italic' }}>
						Update via Transport Central
					</span>
				) : (
					<>
						<input
							type="number"
							style={{
								flex: 1,
								padding: '8px',
								fontSize: '14px',
								border: '1px solid var(--border-color)',
								borderRadius: '4px',
							}}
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
								if (e.key === 'Enter') {
									e.currentTarget.blur();
								}
							}}
						/>
						<button
							className="btn btn-small btn-secondary"
							onClick={() => onEdit(supply)}
							style={{ padding: '8px 12px' }}
						>
							<Edit2 size={14} />
						</button>
						<button
							className="btn btn-small btn-danger"
							onClick={() => onDelete(supply.id)}
							style={{ padding: '8px 12px' }}
						>
							<Trash2 size={14} />
						</button>
					</>
				)}
			</div>
		</div>
	);
}
