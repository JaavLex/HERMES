import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { useLookups } from '../../contexts/LookupsContext';
import type { Personnel } from '../../types/personnel';

interface PersonnelFormProps {
	formData: Partial<Personnel>;
	editingPersonnel: Personnel | null;
	newLicense: string;
	isMobile: boolean;
	onFieldChange: (patch: Partial<Personnel>) => void;
	onNewLicenseChange: (value: string) => void;
	onAddLicense: () => void;
	onRemoveLicense: (license: string) => void;
	onSubmit: (e: React.FormEvent) => void;
	onCancel: () => void;
}

export default function PersonnelForm({
	formData,
	editingPersonnel,
	newLicense,
	isMobile,
	onFieldChange,
	onNewLicenseChange,
	onAddLicense,
	onRemoveLicense,
	onSubmit,
	onCancel,
}: PersonnelFormProps) {
	const { t } = useTranslation();
	const { rank: rankDefs, function: functionDefs, getLabel } = useLookups();

	return (
		<div className="card">
			<div className="card-header">
				<h2 className="card-title">
					{editingPersonnel ? t('personnel.editPerson') : t('personnel.addPerson')}
				</h2>
			</div>
			<form onSubmit={onSubmit}>
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
						gap: '16px',
					}}
				>
					<div className="form-group">
						<label className="form-label">{t('personnel.firstName')}</label>
						<input
							type="text"
							className="form-input"
							value={formData.firstName ?? ''}
							onChange={(e) => onFieldChange({ firstName: e.target.value })}
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('personnel.lastName')}</label>
						<input
							type="text"
							className="form-input"
							value={formData.lastName ?? ''}
							onChange={(e) => onFieldChange({ lastName: e.target.value })}
							required
						/>
					</div>
					<div className="form-group">
						<label className="form-label">{t('personnel.rank')}</label>
						<select
							className="form-select"
							value={formData.rank ?? 'SOLDIER'}
							onChange={(e) =>
								onFieldChange({ rank: e.target.value as Personnel['rank'] })
							}
						>
							{rankDefs.map((r) => (
								<option key={r.key} value={r.key}>
									{getLabel('rank', r.key)}
								</option>
							))}
						</select>
					</div>
					<div className="form-group">
						<label className="form-label">{t('personnel.function')}</label>
						<select
							className="form-select"
							value={formData.function ?? 'LOGISTICS_HANDLER'}
							onChange={(e) =>
								onFieldChange({ function: e.target.value as Personnel['function'] })
							}
						>
							{functionDefs.map((f) => (
								<option key={f.key} value={f.key}>
									{getLabel('function', f.key)}
								</option>
							))}
						</select>
					</div>
				</div>

				<div className="form-group">
					<label className="form-label">{t('personnel.licenses')}</label>
					<div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
						<input
							type="text"
							className="form-input"
							value={newLicense}
							onChange={(e) => onNewLicenseChange(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter') {
									e.preventDefault();
									onAddLicense();
								}
							}}
							placeholder={t('personnel.addLicensePlaceholder')}
							style={{ flex: 1 }}
						/>
						<button
							type="button"
							className="btn btn-secondary"
							onClick={onAddLicense}
							style={{ padding: '8px 12px' }}
						>
							<Plus size={16} />
						</button>
					</div>
					{(formData.licenses ?? []).length > 0 && (
						<div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
							{(formData.licenses ?? []).map((license) => (
								<span
									key={license}
									style={{
										background: '#556b2f',
										color: 'white',
										padding: '4px 8px',
										borderRadius: '4px',
										fontSize: '12px',
										display: 'flex',
										alignItems: 'center',
										gap: '6px',
									}}
								>
									{license}
									<button
										type="button"
										onClick={() => onRemoveLicense(license)}
										style={{
											background: 'none',
											border: 'none',
											color: 'white',
											cursor: 'pointer',
											padding: 0,
											fontSize: '14px',
											lineHeight: 1,
										}}
									>
										×
									</button>
								</span>
							))}
						</div>
					)}
				</div>

				<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
					<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<input
							type="checkbox"
							className="form-checkbox"
							checked={formData.weaponRestriction ?? false}
							onChange={(e) => onFieldChange({ weaponRestriction: e.target.checked })}
						/>
						{t('personnel.restrictions.noWeapon')}
					</label>
					<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<input
							type="checkbox"
							className="form-checkbox"
							checked={formData.presence ?? true}
							onChange={(e) => onFieldChange({ presence: e.target.checked })}
						/>
						{t('dashboard.present')}
					</label>
					<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<input
							type="checkbox"
							className="form-checkbox"
							checked={formData.medicalExemption ?? false}
							onChange={(e) => onFieldChange({ medicalExemption: e.target.checked })}
						/>
						{t('personnel.restrictions.medical')}
					</label>
				</div>

				<div className="form-group">
					<label className="form-label">{t('common.notes')}</label>
					<textarea
						className="form-textarea"
						value={formData.notes ?? ''}
						onChange={(e) => onFieldChange({ notes: e.target.value })}
						placeholder={t('personnel.notesPlaceholder')}
					/>
				</div>

				<div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
					<button type="button" className="btn btn-secondary" onClick={onCancel}>
						{t('common.cancel')}
					</button>
					<button type="submit" className="btn btn-primary">
						{editingPersonnel ? t('common.update') : t('common.add')}
					</button>
				</div>
			</form>
		</div>
	);
}
