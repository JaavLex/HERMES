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

	const gridStyle = isMobile
		? { display: 'flex' as const, flexDirection: 'column' as const, gap: '12px' }
		: {
				display: 'grid' as const,
				gridTemplateColumns: '1fr 1fr 1fr',
				gap: '16px',
		  };

	return (
		<div className="card" style={{ marginBottom: '20px' }}>
			<div className="card-header">
				<h2 className="card-title">
					{editing ? t('supplies.editItem') : t('supplies.addItem')}
				</h2>
			</div>
			<form onSubmit={handleSubmit}>
				<div style={gridStyle}>
					<div className="form-group">
						<label className="form-label">{t('supplies.natoClass')} *</label>
						<select
							className="form-select"
							value={formData.natoClass || 'CLASS_I'}
							onChange={e =>
								onChange({ natoClass: e.target.value as NATOSupplyClass })
							}
							required
						>
							{NATO_CLASSES.map(cls => (
								<option key={cls} value={cls}>
									{NATO_CLASS_ICONS[cls]} {t(`supplies.natoClasses.${cls}`)}
								</option>
							))}
						</select>
					</div>
					<div className="form-group">
						<label className="form-label">{t('common.name')} *</label>
						<input
							type="text"
							className="form-input"
							value={formData.name || ''}
							onChange={e => onChange({ name: e.target.value })}
							placeholder="e.g., Combat Rations (EPA)"
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('common.description')}</label>
						<input
							type="text"
							className="form-input"
							value={formData.description || ''}
							onChange={e => onChange({ description: e.target.value })}
							placeholder={t('supplies.optionalDetails')}
						/>
					</div>
				</div>

				<div style={gridStyle}>
					<div className="form-group">
						<label className="form-label">{t('supplies.quantity')} *</label>
						<input
							type="number"
							className="form-input"
							value={formData.quantity || ''}
							onChange={e =>
								onChange({ quantity: parseFloat(e.target.value) || 0 })
							}
							placeholder="0"
							min="0"
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('supplies.unit')} *</label>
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
					<div className="form-group">
						<label className="form-label">{t('supplies.minStock')}</label>
						<input
							type="number"
							className="form-input"
							value={formData.minLevel || ''}
							onChange={e =>
								onChange({
									minLevel: e.target.value ? parseFloat(e.target.value) : undefined,
								})
							}
							placeholder="Optional - triggers low stock alert"
							min="0"
						/>
					</div>
				</div>

				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
					<button type="button" className="btn btn-secondary" onClick={onClose}>
						Cancel
					</button>
					<button type="submit" className="btn btn-primary">
						{editing ? 'Update' : 'Add'} Supply
					</button>
				</div>
			</form>
		</div>
	);
}
