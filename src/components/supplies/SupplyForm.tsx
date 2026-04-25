import { useTranslation } from 'react-i18next';
import type { Supply, NATOSupplyClass } from '../../types/supplies';
import { NATO_CLASSES, NATO_CLASS_ICONS, UNITS } from '../../constants/supplies';

interface Props {
	formData: Partial<Supply>;
	editing: boolean;
	isMobile: boolean;
	onChange: (patch: Partial<Supply>) => void;
	onSubmit: () => void;
	onClose: () => void;
}

export default function SupplyForm({
	formData,
	editing,
	isMobile,
	onChange,
	onSubmit,
	onClose,
}: Props) {
	const { t } = useTranslation();

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		onSubmit();
	};

	return (
		<div className="panel" style={{ marginBottom: '20px' }}>
			<div className="panel-head">
				<h3>{editing ? t('supplies.editItem') : t('supplies.addItem')}</h3>
			</div>
			<div className="panel-body">
				<form onSubmit={handleSubmit}>
					<div className={`form-grid${isMobile ? ' form-grid-1' : ''}`}>
						<div className="form-field">
							<label><span className="req">*</span> {t('supplies.natoClass')}</label>
							<select
								className="form-select"
								value={formData.natoClass || 'CLASS_I'}
								onChange={e => onChange({ natoClass: e.target.value as NATOSupplyClass })}
								required
							>
								{NATO_CLASSES.map(cls => (
									<option key={cls} value={cls}>
										{NATO_CLASS_ICONS[cls]} {t(`supplies.natoClasses.${cls}`)}
									</option>
								))}
							</select>
						</div>
						<div className="form-field">
							<label><span className="req">*</span> {t('common.name')}</label>
							<input
								type="text"
								className="form-input"
								value={formData.name || ''}
								onChange={e => onChange({ name: e.target.value })}
								placeholder="e.g., Combat Rations (EPA)"
								required
							/>
						</div>
						<div className="form-field">
							<label>{t('common.description')}</label>
							<input
								type="text"
								className="form-input"
								value={formData.description || ''}
								onChange={e => onChange({ description: e.target.value })}
								placeholder={t('supplies.optionalDetails')}
							/>
						</div>
					</div>

					<div className={`form-grid${isMobile ? ' form-grid-1' : ''}`} style={{ marginTop: '16px' }}>
						<div className="form-field">
							<label><span className="req">*</span> {t('supplies.quantity')}</label>
							<input
								type="number"
								className="form-input"
								value={formData.quantity || ''}
								onChange={e => onChange({ quantity: parseFloat(e.target.value) || 0 })}
								placeholder="0"
								min="0"
								required
							/>
						</div>
						<div className="form-field">
							<label><span className="req">*</span> {t('supplies.unit')}</label>
							<select
								className="form-select"
								value={formData.unit || 'pcs'}
								onChange={e => onChange({ unit: e.target.value })}
								required
							>
								{UNITS.map(unit => (
									<option key={unit} value={unit}>
										{unit}
									</option>
								))}
							</select>
						</div>
						<div className="form-field">
							<label>{t('supplies.minStock')}</label>
							<input
								type="number"
								className="form-input"
								value={formData.minLevel || ''}
								onChange={e => onChange({ minLevel: e.target.value ? parseFloat(e.target.value) : undefined })}
								placeholder="Optional - triggers low stock alert"
								min="0"
							/>
						</div>
					</div>

					<div className="filter-row" style={{ justifyContent: 'flex-end', marginTop: '16px' }}>
						<button type="button" className="btn btn-ghost" onClick={onClose}>
							{t('common.cancel')}
						</button>
						<button type="submit" className="btn btn-primary">
							{editing ? t('common.update') : t('common.add')}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
