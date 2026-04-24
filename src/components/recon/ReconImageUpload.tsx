import { useTranslation } from 'react-i18next';
import { X, Upload } from 'lucide-react';
import type { ReconFormData } from '../../hooks/recon/useReportForm';

type ImageField = 'overviewImage' | 'detailImage' | 'mapImage';

interface Props {
	formData: ReconFormData;
	onUpload: (field: ImageField) => void;
	onRemove: (field: ImageField) => void;
}

const IMAGE_FIELDS: { key: ImageField; labelKey: string }[] = [
	{ key: 'overviewImage', labelKey: 'recon.overviewImage' },
	{ key: 'detailImage', labelKey: 'recon.detailImage' },
	{ key: 'mapImage', labelKey: 'recon.mapImage' },
];

export default function ReconImageUpload({ formData, onUpload, onRemove }: Props) {
	const { t } = useTranslation();

	return (
		<div
			style={{
				display: 'grid',
				gridTemplateColumns: 'repeat(3, 1fr)',
				gap: '24px',
				marginBottom: '24px',
			}}
		>
			{IMAGE_FIELDS.map(({ key, labelKey }) => {
				const label = t(labelKey);
				const value = formData[key];
				return (
					<div
						key={key}
						style={{
							border: '2px solid var(--military-olive)',
							borderRadius: '8px',
							overflow: 'hidden',
							boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
							background: 'white',
						}}
					>
						<div
							style={{
								padding: '16px',
								background: '#f5f5f5',
								borderBottom: '3px solid var(--military-olive)',
								fontWeight: 600,
								color: '#333',
								fontSize: '15px',
								textAlign: 'center',
							}}
						>
							{label}
						</div>
						<div style={{ padding: '16px' }}>
							{value ? (
								<div>
									<img
										src={value}
										alt={label}
										style={{
											width: '100%',
											height: '200px',
											objectFit: 'cover',
											borderRadius: '4px',
											marginBottom: '12px',
										}}
									/>
									<button
										type="button"
										onClick={() => onRemove(key)}
										style={{
											width: '100%',
											padding: '8px',
											background: '#dc3545',
											color: 'white',
											border: 'none',
											borderRadius: '4px',
											cursor: 'pointer',
											fontSize: '14px',
											fontWeight: 500,
										}}
									>
										<X
											size={16}
											style={{ marginRight: '6px', verticalAlign: 'middle' }}
										/>
										{t('recon.removeImage')}
									</button>
								</div>
							) : (
								<div
									onClick={() => onUpload(key)}
									style={{
										padding: '60px 20px',
										border: '2px dashed #ddd',
										borderRadius: '4px',
										textAlign: 'center',
										cursor: 'pointer',
										background: '#fafafa',
										transition: 'all 0.2s ease',
									}}
								>
									<Upload
										size={32}
										style={{ color: '#666', marginBottom: '12px' }}
									/>
									<div style={{ color: '#666', fontSize: '14px' }}>
										{t('recon.clickToUpload')}
									</div>
								</div>
							)}
						</div>
					</div>
				);
			})}
		</div>
	);
}
