import { useTranslation } from 'react-i18next';
import type { ReconFormData } from '../../hooks/recon/useReportForm';

type CheckboxKey = 'baseExplo' | 'pcCbtAct' | 'pcLogAct' | 'poObs' | 'relais' | 'ptLog';

interface Props {
	formData: ReconFormData;
	isMobile: boolean;
	onChange: (patch: Partial<ReconFormData>) => void;
}

const CHECKBOX_FIELDS: { key: CheckboxKey; labelKey: string }[] = [
	{ key: 'baseExplo', labelKey: 'recon.baseExplo' },
	{ key: 'pcCbtAct', labelKey: 'recon.pcCbt' },
	{ key: 'pcLogAct', labelKey: 'recon.pcLog' },
	{ key: 'poObs', labelKey: 'recon.poObs' },
	{ key: 'relais', labelKey: 'recon.relais' },
	{ key: 'ptLog', labelKey: 'recon.ptLog' },
];

export default function ReconIntendedUse({ formData, isMobile, onChange }: Props) {
	const { t } = useTranslation();

	return (
		<div
			style={{
				background: 'linear-gradient(135deg, #f5f7f6 0%, #e8ebe9 100%)',
				border: '2px solid var(--military-olive)',
				borderRadius: '8px',
				padding: isMobile ? '16px' : '24px',
				marginBottom: '24px',
				boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
			}}
		>
			<h3
				style={{
					margin: '0 0 20px 0',
					paddingBottom: '12px',
					color: 'var(--military-olive)',
					borderBottom: '2px solid var(--military-olive)',
					fontSize: '18px',
					fontWeight: 600,
					textTransform: 'uppercase',
					letterSpacing: '0.5px',
				}}
			>
				{t('recon.intendedUse')}
			</h3>

			<div
				style={{
					display: 'grid',
					gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
					gap: '12px',
					marginBottom: '16px',
				}}
			>
				{CHECKBOX_FIELDS.map(({ key, labelKey }) => {
					const checked = formData[key] as boolean;
					return (
						<label
							key={key}
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								cursor: 'pointer',
								padding: '12px 16px',
								background: checked ? 'var(--military-olive)' : '#fff',
								color: checked ? '#fff' : 'inherit',
								borderRadius: '6px',
								border: '2px solid var(--military-olive)',
								transition: 'all 0.2s',
								fontWeight: checked ? 600 : 400,
							}}
						>
							<input
								type="checkbox"
								checked={checked}
								onChange={e => onChange({ [key]: e.target.checked })}
								style={{ width: '18px', height: '18px' }}
							/>
							<span>{t(labelKey)}</span>
						</label>
					);
				})}
			</div>

			<div style={{ marginTop: '16px' }}>
				<label
					style={{
						fontWeight: '600',
						fontSize: '14px',
						marginBottom: '8px',
						display: 'block',
						color: '#666',
					}}
				>
					{t('recon.autre')}
				</label>
				<input
					type="text"
					value={formData.autre}
					onChange={e => onChange({ autre: e.target.value })}
					placeholder={t('recon.autrePlaceholder')}
					style={{
						width: '100%',
						padding: '10px',
						border: '1px solid #ddd',
						borderRadius: '4px',
						fontSize: '14px',
						backgroundColor: 'white',
					}}
				/>
			</div>
		</div>
	);
}
