import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { ReconReport } from '../../types/recon';
import type { ReconFormData } from '../../hooks/recon/useReportForm';
import ReconIntendedUse from './ReconIntendedUse';
import ReconImageUpload from './ReconImageUpload';

type ImageField = 'overviewImage' | 'detailImage' | 'mapImage';

interface TextAreaDef {
	field: keyof ReconFormData;
	labelKey: string;
	placeholderKey: string;
}

const TEXT_AREAS: TextAreaDef[] = [
	{ field: 'liaisons', labelKey: 'recon.liaisons', placeholderKey: 'recon.liaisonsPlaceholder' },
	{ field: 'capacityDuration', labelKey: 'recon.capacityDuration', placeholderKey: 'recon.capacityDurationPlaceholder' },
	{ field: 'approcheFuite', labelKey: 'recon.approcheFuite', placeholderKey: 'recon.approcheFuitePlaceholder' },
	{ field: 'camouflageSurete', labelKey: 'recon.camouflageSurete', placeholderKey: 'recon.camouflageSuretePlaceholder' },
	{ field: 'logistique', labelKey: 'recon.logistique', placeholderKey: 'recon.logistiquePlaceholder' },
	{ field: 'forces', labelKey: 'recon.forces', placeholderKey: 'recon.forcesPlaceholder' },
	{ field: 'faiblesses', labelKey: 'recon.faiblesses', placeholderKey: 'recon.faiblessesPlaceholder' },
	{ field: 'divers', labelKey: 'recon.divers', placeholderKey: 'recon.diversPlaceholder' },
	{ field: 'ownerContact', labelKey: 'recon.ownerContact', placeholderKey: 'recon.ownerContactPlaceholder' },
];

const fieldStyle = {
	width: '100%',
	padding: '10px',
	border: '1px solid #ddd',
	borderRadius: '4px',
	fontSize: '14px',
} as const;

const cardStyle = (isMobile: boolean) =>
	({
		background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
		border: '2px solid var(--military-olive)',
		borderRadius: '8px',
		padding: isMobile ? '16px' : '24px',
		boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
	} as const);

const labelStyle = {
	display: 'block',
	marginBottom: '12px',
	fontWeight: 600,
	color: 'var(--military-olive)',
	fontSize: '16px',
	borderBottom: '2px solid var(--military-olive)',
	paddingBottom: '4px',
} as const;

interface Props {
	formData: ReconFormData;
	editingReport: ReconReport | null;
	isMobile: boolean;
	saving: boolean;
	onChange: (patch: Partial<ReconFormData>) => void;
	onImageUpload: (field: ImageField) => void;
	onImageRemove: (field: ImageField) => void;
	onSubmit: (e: React.FormEvent) => void;
	onClose: () => void;
}

export default function ReconReportForm({
	formData,
	editingReport,
	isMobile,
	saving,
	onChange,
	onImageUpload,
	onImageRemove,
	onSubmit,
	onClose,
}: Props) {
	const { t } = useTranslation();

	return (
		<div className="card" style={{ marginBottom: '20px' }}>
			<div
				className="card-header"
				style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
			>
				<h2 className="card-title">
					{editingReport ? t('recon.editReport') : t('recon.newReport')}
				</h2>
				<button className="btn btn-secondary btn-small" onClick={onClose}>
					<X size={16} />
				</button>
			</div>

			<form
				onSubmit={onSubmit}
				style={{
					maxWidth: isMobile ? '100%' : '1200px',
					margin: '0 auto',
					padding: '24px',
				}}
			>
				{/* Header fields: variantName, variantRetained, coordinates, bprDescription */}
				<div
					style={{
						background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
						border: '2px solid var(--military-olive)',
						borderRadius: '8px',
						padding: isMobile ? '16px' : '24px',
						marginBottom: '24px',
						boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
					}}
				>
					<div
						style={{
							display: 'grid',
							gridTemplateColumns: isMobile ? '1fr' : 'repeat(4, 1fr)',
							gap: '16px',
						}}
					>
						<div>
							<label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: 'var(--military-olive)' }}>
								{t('recon.variantName')} *
							</label>
							<input
								type="text"
								value={formData.variantName}
								onChange={e => onChange({ variantName: e.target.value })}
								style={fieldStyle}
								required
							/>
						</div>

						<div>
							<label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: 'var(--military-olive)' }}>
								{t('recon.variantRetained')}
							</label>
							<select
								value={formData.variantRetained === null ? '' : formData.variantRetained}
								onChange={e =>
									onChange({ variantRetained: e.target.value === '' ? null : e.target.value })
								}
								style={{ ...fieldStyle, backgroundColor: 'white' }}
							>
								<option value="">{t('recon.neither')}</option>
								<option value="YES">{t('recon.yes')}</option>
								<option value="NO">{t('recon.no')}</option>
							</select>
						</div>

						<div>
							<label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: 'var(--military-olive)' }}>
								{t('recon.coordinates')}
							</label>
							<input
								type="text"
								value={formData.coordinates}
								onChange={e => onChange({ coordinates: e.target.value })}
								placeholder="CH1903+ / WGS84"
								style={fieldStyle}
							/>
						</div>

						<div>
							<label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: 'var(--military-olive)' }}>
								{t('recon.bprDescription')} *
							</label>
							<input
								type="text"
								value={formData.bprDescription}
								onChange={e => onChange({ bprDescription: e.target.value })}
								style={fieldStyle}
								required
							/>
						</div>
					</div>
				</div>

				{/* Remarks & Mission Received */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
						gap: '24px',
						marginBottom: '24px',
					}}
				>
					<div style={cardStyle(isMobile)}>
						<label style={labelStyle}>{t('recon.remarks')}</label>
						<textarea
							value={formData.remarks}
							onChange={e => onChange({ remarks: e.target.value })}
							rows={6}
							placeholder={t('recon.remarksPlaceholder')}
							style={{ ...fieldStyle, fontFamily: 'inherit', resize: 'vertical' }}
						/>
					</div>

					<div style={cardStyle(isMobile)}>
						<label style={labelStyle}>{t('recon.missionReceived')}</label>
						<textarea
							value={formData.missionReceived}
							onChange={e => onChange({ missionReceived: e.target.value })}
							rows={6}
							placeholder={t('recon.missionPlaceholder')}
							style={{ ...fieldStyle, fontFamily: 'inherit', resize: 'vertical' }}
						/>
					</div>
				</div>

				{/* Intended Use checkboxes */}
				<ReconIntendedUse formData={formData} isMobile={isMobile} onChange={onChange} />

				{/* Two-column text areas */}
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
						gap: '24px',
						marginBottom: '24px',
					}}
				>
					{TEXT_AREAS.map(({ field, labelKey, placeholderKey }) => (
						<div key={field} style={cardStyle(isMobile)}>
							<label style={labelStyle}>{t(labelKey)}</label>
							<textarea
								value={(formData[field] as string) ?? ''}
								onChange={e => onChange({ [field]: e.target.value })}
								rows={4}
								placeholder={t(placeholderKey)}
								style={{ ...fieldStyle, fontFamily: 'inherit', resize: 'vertical' }}
							/>
						</div>
					))}
				</div>

				{/* Image Upload (desktop only) */}
				{!isMobile && (
					<ReconImageUpload
						formData={formData}
						onUpload={onImageUpload}
						onRemove={onImageRemove}
					/>
				)}

				{/* Submit / Cancel */}
				<div
					style={{
						display: 'flex',
						gap: '16px',
						justifyContent: 'flex-end',
						flexWrap: 'wrap',
						paddingTop: '16px',
						borderTop: '2px solid #e9ecef',
					}}
				>
					<button
						type="button"
						onClick={onClose}
						style={{
							padding: '12px 32px',
							background: '#6c757d',
							color: 'white',
							border: 'none',
							borderRadius: '6px',
							cursor: 'pointer',
							fontSize: '16px',
							fontWeight: 600,
							transition: 'all 0.2s ease',
						}}
					>
						<X size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
						{t('recon.cancel')}
					</button>
					<button
						type="submit"
						disabled={saving}
						style={{
							padding: '12px 32px',
							background: saving ? '#ccc' : '#6b7c4e',
							color: '#ffffff',
							border: 'none',
							borderRadius: '6px',
							cursor: saving ? 'not-allowed' : 'pointer',
							fontSize: '16px',
							fontWeight: 600,
							transition: 'all 0.2s ease',
							boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
						}}
					>
						{saving
							? t('recon.saving')
							: editingReport
							? t('recon.updateReport')
							: t('recon.createReport')}
					</button>
				</div>
			</form>
		</div>
	);
}
