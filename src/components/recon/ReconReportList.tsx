import { useTranslation } from 'react-i18next';
import { Printer, Edit2, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import type { ReconReport } from '../../types/recon';

interface Props {
	reports: ReconReport[];
	isMobile: boolean;
	onPrint: (report: ReconReport) => void;
	onEdit: (report: ReconReport) => void;
	onDelete: (id: string) => void;
}

export default function ReconReportList({
	reports,
	isMobile,
	onPrint,
	onEdit,
	onDelete,
}: Props) {
	const { t } = useTranslation();

	return (
		<div className="card">
			<div className="card-header">
				<h2 className="card-title">{t('recon.title')}</h2>
			</div>

			{reports.length === 0 ? (
				<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
					{t('recon.noReports')}
				</div>
			) : (
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile
							? '1fr'
							: 'repeat(auto-fill, minmax(300px, 1fr))',
						gap: '16px',
						padding: '16px',
					}}
				>
					{reports.map(report => (
						<div
							key={report.id}
							style={{
								padding: '16px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
								border: '1px solid var(--border-color)',
							}}
						>
							<div
								style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '8px' }}
							>
								{report.variantName}
							</div>
							<div
								style={{
									fontSize: '13px',
									color: 'var(--text-muted)',
									marginBottom: '8px',
								}}
							>
								{format(new Date(report.createdAt), 'dd.MM.yyyy HH:mm')}
							</div>
							<div style={{ fontSize: '13px', marginBottom: '12px' }}>
								{report.bprDescription?.substring(0, 100)}
								{report.bprDescription?.length > 100 ? '...' : ''}
							</div>
							<div style={{ display: 'flex', gap: '8px' }}>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => onPrint(report)}
									title={t('recon.printReport')}
								>
									<Printer size={14} />
								</button>
								<button
									className="btn btn-small btn-secondary"
									onClick={() => onEdit(report)}
									title={t('common.edit')}
								>
									<Edit2 size={14} />
								</button>
								<button
									className="btn btn-small btn-danger"
									onClick={() => onDelete(report.id)}
									title={t('common.delete')}
								>
									<Trash2 size={14} />
								</button>
							</div>
						</div>
					))}
				</div>
			)}
		</div>
	);
}
