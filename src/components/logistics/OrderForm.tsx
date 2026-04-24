import { useTranslation } from 'react-i18next';
import { User, CheckCircle, AlertTriangle } from 'lucide-react';
import { useLookups } from '../../contexts/LookupsContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { OrderFormData } from '../../hooks/logistics/useOrderForm';
import type { OrderItem, NATOSupplyClass } from '../../types/logistics';
import type { Supply } from '../../types/supplies';
import type { FuelSource } from '../../hooks/logistics/useOrders';
import OrderItemEditor from './OrderItemEditor';

interface Props {
	formData: OrderFormData;
	orderItems: OrderItem[];
	supplies: Supply[];
	fuelSources: FuelSource[];
	showAddItem: boolean;
	selectedClass: NATOSupplyClass;
	onFormChange: (updates: Partial<OrderFormData>) => void;
	onSelectedClassChange: (cls: NATOSupplyClass) => void;
	onShowAddItem: (show: boolean) => void;
	onAddSupply: (supply: Supply, qty: number, available: number) => void;
	onAddFuel: (source: FuelSource, qty: number, available: number) => void;
	onRemoveItem: (index: number) => void;
	onSubmit: (e: React.FormEvent) => void;
	onCancel: () => void;
	getAvailableQuantity: (supplyId: string, supplies: Supply[]) => number;
	getAvailableFuel: (sourceId: string, fuelSources: FuelSource[]) => number;
}

export default function OrderForm({
	formData,
	orderItems,
	supplies,
	fuelSources,
	showAddItem,
	selectedClass,
	onFormChange,
	onSelectedClassChange,
	onShowAddItem,
	onAddSupply,
	onAddFuel,
	onRemoveItem,
	onSubmit,
	onCancel,
	getAvailableQuantity,
	getAvailableFuel,
}: Props) {
	const { t } = useTranslation();
	const { rank: rankDefs, getLabel } = useLookups();
	const isMobile = useMediaQuery('(max-width: 768px)');

	return (
		<div className="card" style={{ marginBottom: '24px' }}>
			<div className="card-header">
				<h2 className="card-title">{t('orders.newOrder')}</h2>
			</div>
			<form onSubmit={onSubmit}>
				{/* Order Details */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)',
						gap: isMobile ? '12px' : '16px',
						marginBottom: '20px',
					}}
				>
					<div className="form-group">
						<label className="form-label">{t('orders.orderDate')} *</label>
						<input
							type="date"
							className="form-input"
							value={formData.orderDate}
							onChange={e => onFormChange({ orderDate: e.target.value })}
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('orders.platoon')} *</label>
						<input
							type="text"
							className="form-input"
							value={formData.platoon}
							onChange={e => onFormChange({ platoon: e.target.value })}
							placeholder={t('orders.platoonPlaceholder')}
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('orders.company')} *</label>
						<input
							type="text"
							className="form-input"
							value={formData.company}
							onChange={e => onFormChange({ company: e.target.value })}
							placeholder={t('orders.companyPlaceholder')}
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('common.notes')}</label>
						<input
							type="text"
							className="form-input"
							value={formData.notes}
							onChange={e => onFormChange({ notes: e.target.value })}
							placeholder={t('orders.optionalNotes')}
						/>
					</div>
				</div>

				{/* Person in Charge */}
				<div
					style={{
						padding: '16px',
						background: 'var(--bg-secondary)',
						borderRadius: '8px',
						marginBottom: '20px',
					}}
				>
					<h3
						style={{
							fontSize: isMobile ? '13px' : '14px',
							marginBottom: '12px',
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
						}}
					>
						<User size={isMobile ? 14 : 16} />
						{isMobile ? 'Resp.' : t('orders.personInCharge')}
					</h3>
					<div
						style={{
							display: 'grid',
							gridTemplateColumns: isMobile ? '1fr' : '150px 1fr',
							gap: isMobile ? '12px' : '16px',
						}}
					>
						<div className="form-group" style={{ marginBottom: 0 }}>
							<label className="form-label">{t('orders.rank')} *</label>
							<select
								className="form-select"
								value={formData.personInChargeRank}
								onChange={e => onFormChange({ personInChargeRank: e.target.value })}
								required
							>
								{rankDefs.map(r => (
									<option key={r.key} value={r.key}>
										{getLabel('rank', r.key)}
									</option>
								))}
							</select>
						</div>
						<div className="form-group" style={{ marginBottom: 0 }}>
							<label className="form-label">{t('common.name')} *</label>
							<input
								type="text"
								className="form-input"
								value={formData.personInChargeName}
								onChange={e => onFormChange({ personInChargeName: e.target.value })}
								placeholder={t('orders.namePlaceholder')}
								required
							/>
						</div>
					</div>
				</div>

				{/* Order Items */}
				<OrderItemEditor
					orderItems={orderItems}
					supplies={supplies}
					fuelSources={fuelSources}
					showAddItem={showAddItem}
					selectedClass={selectedClass}
					onSelectedClassChange={onSelectedClassChange}
					onShowAddItem={onShowAddItem}
					onAddSupply={onAddSupply}
					onAddFuel={onAddFuel}
					onRemoveItem={onRemoveItem}
					getAvailableQuantity={getAvailableQuantity}
					getAvailableFuel={getAvailableFuel}
				/>

				{/* Vehicle Requirements Disclaimer */}
				{orderItems.length > 0 && (
					<div
						style={{
							background: 'var(--warning-bg)',
							border: '1px solid var(--warning)',
							borderRadius: '8px',
							padding: '16px',
							marginTop: '16px',
						}}
					>
						<div
							style={{
								fontSize: '14px',
								fontWeight: '600',
								marginBottom: '12px',
								color: 'var(--warning-dark)',
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
							}}
						>
							<AlertTriangle size={16} />
							{t('orders.vehicleDisclaimerTitle')}
						</div>
						<div style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.6' }}>
							<div style={{ marginBottom: '6px' }}>{t('orders.vehicleDisclaimerFood')}</div>
							<div style={{ marginBottom: '6px' }}>{t('orders.vehicleDisclaimerExplosives')}</div>
							<div style={{ marginBottom: '6px' }}>{t('orders.vehicleDisclaimerPlanning')}</div>
							<div
								style={{
									marginTop: '12px',
									paddingTop: '12px',
									borderTop: '1px solid var(--warning)',
									fontStyle: 'italic',
									fontSize: '12px',
								}}
							>
								{t('orders.vehicleDisclaimerNote')}
							</div>
						</div>
					</div>
				)}

				{/* Form Actions */}
				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
					<button type="button" className="btn btn-secondary" onClick={onCancel}>
						{t('common.cancel')}
					</button>
					<button type="submit" className="btn btn-primary" disabled={orderItems.length === 0}>
						<CheckCircle size={16} style={{ marginRight: '6px' }} />
						{t('orders.createOrder')}
					</button>
				</div>
			</form>
		</div>
	);
}
