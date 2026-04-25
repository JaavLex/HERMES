import { useTranslation } from 'react-i18next';
import { User, CheckCircle, AlertTriangle } from 'lucide-react';
import { useLookups } from '../../contexts/LookupsContext';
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

	return (
		<div className="panel" style={{ marginBottom: '24px' }}>
			<div className="panel-head">
				<h3>{t('orders.newOrder')}</h3>
			</div>
			<div className="panel-body">
			<form onSubmit={onSubmit}>
				{/* Order Details */}
				<div className="form-grid" style={{ marginBottom: '20px' }}>
					<div className="form-field">
						<label className="req">{t('orders.orderDate')}</label>
						<input
							type="date"
							className="form-input"
							value={formData.orderDate}
							onChange={e => onFormChange({ orderDate: e.target.value })}
							required
						/>
					</div>
					<div className="form-field">
						<label className="req">{t('orders.platoon')}</label>
						<input
							type="text"
							className="form-input"
							value={formData.platoon}
							onChange={e => onFormChange({ platoon: e.target.value })}
							placeholder={t('orders.platoonPlaceholder')}
							required
						/>
					</div>
					<div className="form-field">
						<label className="req">{t('orders.company')}</label>
						<input
							type="text"
							className="form-input"
							value={formData.company}
							onChange={e => onFormChange({ company: e.target.value })}
							placeholder={t('orders.companyPlaceholder')}
							required
						/>
					</div>
					<div className="form-field">
						<label>{t('common.notes')}</label>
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
				<div className="panel" style={{ marginBottom: '20px' }}>
					<div className="panel-head">
						<h3 style={{ fontSize: '14px' }}>
							<User size={14} /> {t('orders.personInCharge')}
						</h3>
					</div>
					<div className="panel-body">
						<div className="form-grid">
							<div className="form-field">
								<label className="req">{t('orders.rank')}</label>
								<select
									className="form-select"
									value={formData.personInChargeRank}
									onChange={e => onFormChange({ personInChargeRank: e.target.value })}
									required
								>
									{rankDefs.map(r => (
										<option key={r.key} value={r.key}>{getLabel('rank', r.key)}</option>
									))}
								</select>
							</div>
							<div className="form-field">
								<label className="req">{t('common.name')}</label>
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
					<div className="alert-strip is-warn" style={{ marginTop: '16px' }}>
						<AlertTriangle size={16} style={{ flexShrink: 0 }} />
						<div>
							<strong>{t('orders.vehicleDisclaimerTitle')}</strong>
							<div style={{ fontSize: '13px', lineHeight: '1.6', marginTop: '4px' }}>
								<div>{t('orders.vehicleDisclaimerFood')}</div>
								<div>{t('orders.vehicleDisclaimerExplosives')}</div>
								<div>{t('orders.vehicleDisclaimerPlanning')}</div>
								<div style={{ marginTop: '8px', fontStyle: 'italic', fontSize: '12px' }}>
									{t('orders.vehicleDisclaimerNote')}
								</div>
							</div>
						</div>
					</div>
				)}

				{/* Form Actions */}
				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
					<button type="button" className="btn btn-ghost" onClick={onCancel}>
						{t('common.cancel')}
					</button>
					<button type="submit" className="btn btn-primary" disabled={orderItems.length === 0}>
						<CheckCircle size={16} />
						{t('orders.createOrder')}
					</button>
				</div>
			</form>
			</div>
		</div>
	);
}
