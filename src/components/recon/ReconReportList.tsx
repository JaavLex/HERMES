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
		<section className="section">
			<div className="section-head">
				<h2>{t('recon.title')}</h2>
			</div>
			<div className="panel">
				{reports.length === 0 ? (
					<div className="cell-muted" style={{ textAlign: 'center', padding: '40px' }}>
						{t('recon.noReports')}
					</div>
				) : (
					<div
						style={{
							display: 'grid',
							gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(300px, 1fr))',
							gap: '16px',
							padding: '16px',
						}}
					>
						{reports.map(report => (
							<div key={report.id} className="panel" style={{ padding: '16px' }}>
								<strong style={{ fontSize: '16px', display: 'block', marginBottom: '8px' }}>
									{report.variantName}
								</strong>
								<div className="cell-muted" style={{ fontSize: '13px', marginBottom: '8px' }}>
									{format(new Date(report.createdAt), 'dd.MM.yyyy HH:mm')}
								</div>
								<div style={{ fontSize: '13px', marginBottom: '12px' }}>
									{report.bprDescription?.substring(0, 100)}
									{report.bprDescription?.length > 100 ? '...' : ''}
								</div>
								<div className="filter-row">
									<button
										className="btn btn-ghost btn-icon btn-sm"
										onClick={() => onPrint(report)}
										title={t('recon.printReport')}
									>
										<Printer size={14} />
									</button>
									<button
										className="btn btn-ghost btn-icon btn-sm"
										onClick={() => onEdit(report)}
										title={t('common.edit')}
									>
										<Edit2 size={14} />
									</button>
									<button
										className="btn btn-danger btn-icon btn-sm"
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
		</section>
	);
}
