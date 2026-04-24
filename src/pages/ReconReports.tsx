import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReconReports } from '../hooks/recon/useReconReports';
import { useReportForm } from '../hooks/recon/useReportForm';
import ReconReportForm from '../components/recon/ReconReportForm';
import ReconReportList from '../components/recon/ReconReportList';
import { printReconReport } from '../utils/print/reconPrint';
import type { ReconReport } from '../types/recon';

export default function ReconReports() {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const { reports, loading, create, update, remove } = useReconReports();
	const form = useReportForm();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			if (form.editingReport) {
				await update(form.editingReport.id, form.formData);
				alert(t('recon.reportUpdated'));
			} else {
				await create(form.formData);
				alert(t('recon.reportCreated'));
			}
			form.close();
		} catch (err) {
			console.error('Error saving report:', err);
			alert('Error saving report');
		}
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('recon.confirmDelete'))) return;
		try {
			await remove(id);
			alert(t('recon.reportDeleted'));
		} catch (err) {
			console.error('Error deleting report:', err);
		}
	};

	const handlePrint = (report: ReconReport) => printReconReport({ report, t });

	const handleImageUpload = (field: 'overviewImage' | 'detailImage' | 'mapImage') =>
		form.handleImageUpload(field, isMobile, t);

	if (loading) {
		return <div className="card">{t('common.loading')}</div>;
	}

	return (
		<div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
			<div
				style={{
					marginBottom: '20px',
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
				}}
			>
				<div>
					<h1 style={{ marginBottom: '8px' }}>{t('recon.title')}</h1>
					<p style={{ color: 'var(--text-muted)' }}>{t('recon.subtitle')}</p>
				</div>
				{!form.showForm && (
					<button className="btn btn-primary" onClick={form.openCreate}>
						<Plus size={16} />
						{t('recon.newReport')}
					</button>
				)}
			</div>

			{form.showForm && (
				<ReconReportForm
					formData={form.formData}
					editingReport={form.editingReport}
					isMobile={isMobile}
					saving={false}
					onChange={form.updateField}
					onImageUpload={handleImageUpload}
					onImageRemove={form.removeImage}
					onSubmit={handleSubmit}
					onClose={form.close}
				/>
			)}

			<ReconReportList
				reports={reports}
				isMobile={isMobile}
				onPrint={handlePrint}
				onEdit={form.openEdit}
				onDelete={handleDelete}
			/>
		</div>
	);
}
