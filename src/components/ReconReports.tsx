import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
	Plus,
	Trash2,
	Printer,
	Edit2,
	X,
	Upload,
	Image as ImageIcon,
} from 'lucide-react';
import { format } from 'date-fns';

interface ReconReport {
	id: string;
	variantName: string;
	variantRetained: string | null;
	coordinates: string;
	bprDescription: string;
	remarks: string;
	missionReceived: string;
	baseExplo: boolean;
	pcCbtAct: boolean;
	pcLogAct: boolean;
	poObs: boolean;
	relais: boolean;
	ptLog: boolean;
	autre: string;
	parBpc: boolean;
	liaisons: string;
	capacityDuration: string;
	approcheFuite: string;
	camouflageSurete: string;
	logistique: string;
	forces: string;
	faiblesses: string;
	divers: string;
	ownerContact: string;
	overviewImage: string | null;
	detailImage: string | null;
	mapImage: string | null;
	createdAt: string;
	updatedAt: string;
}

// Hook for responsive design
function useMediaQuery(query: string): boolean {
	const [matches, setMatches] = useState(false);
	useEffect(() => {
		const media = window.matchMedia(query);
		if (media.matches !== matches) {
			setMatches(media.matches);
		}
		const listener = () => setMatches(media.matches);
		media.addEventListener('change', listener);
		return () => media.removeEventListener('change', listener);
	}, [matches, query]);
	return matches;
}

export default function ReconReports() {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const [reports, setReports] = useState<ReconReport[]>([]);
	const [showForm, setShowForm] = useState(false);
	const [editingReport, setEditingReport] = useState<ReconReport | null>(null);
	const [loading, setLoading] = useState(true);

	// Form state
	const [formData, setFormData] = useState({
		variantName: '',
		variantRetained: null as string | null,
		coordinates: '',
		bprDescription: '',
		remarks: '',
		missionReceived: '',
		baseExplo: false,
		pcCbtAct: false,
		pcLogAct: false,
		poObs: false,
		relais: false,
		ptLog: false,
		autre: '',
		parBpc: false,
		liaisons: '',
		capacityDuration: '',
		approcheFuite: '',
		camouflageSurete: '',
		logistique: '',
		forces: '',
		faiblesses: '',
		divers: '',
		ownerContact: '',
		overviewImage: null as string | null,
		detailImage: null as string | null,
		mapImage: null as string | null,
	});

	useEffect(() => {
		fetchReports();
	}, []);

	const fetchReports = async () => {
		try {
			const response = await fetch('/api/recon-reports', {
				credentials: 'include',
			});
			if (response.ok) {
				const data = await response.json();
				setReports(data);
			}
		} catch (error) {
			console.error('Error fetching reports:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleImageUpload = (
		field: 'overviewImage' | 'detailImage' | 'mapImage'
	) => {
		if (isMobile) {
			alert(t('recon.imageUploadDisabled'));
			return;
		}

		const input = document.createElement('input');
		input.type = 'file';
		input.accept = 'image/*';
		input.onchange = async e => {
			const file = (e.target as HTMLInputElement).files?.[0];
			if (file) {
				// Convert to base64
				const reader = new FileReader();
				reader.onload = () => {
					setFormData(prev => ({
						...prev,
						[field]: reader.result as string,
					}));
				};
				reader.readAsDataURL(file);
			}
		};
		input.click();
	};

	const removeImage = (field: 'overviewImage' | 'detailImage' | 'mapImage') => {
		setFormData(prev => ({ ...prev, [field]: null }));
	};

	const resetForm = () => {
		setFormData({
			variantName: '',
			variantRetained: null,
			coordinates: '',
			bprDescription: '',
			remarks: '',
			missionReceived: '',
			baseExplo: false,
			poObs: false,
			relais: false,
			ptLog: false,
			pcCbtAct: false,
			pcLogAct: false,
			autre: '',
			parBpc: false,
			liaisons: '',
			capacityDuration: '',
			approcheFuite: '',
			camouflageSurete: '',
			logistique: '',
			forces: '',
			faiblesses: '',
			divers: '',
			ownerContact: '',
			overviewImage: null,
			detailImage: null,
			mapImage: null,
		});
		setEditingReport(null);
		setShowForm(false);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		try {
			const url = editingReport
				? `/api/recon-reports/${editingReport.id}`
				: '/api/recon-reports';

			const method = editingReport ? 'PUT' : 'POST';

			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify(formData),
			});

			if (response.ok) {
				alert(t(editingReport ? 'recon.reportUpdated' : 'recon.reportCreated'));
				fetchReports();
				resetForm();
			}
		} catch (error) {
			console.error('Error saving report:', error);
			alert('Error saving report');
		}
	};

	const handleEdit = (report: ReconReport) => {
		setEditingReport(report);
		setFormData({
			variantName: report.variantName,
			variantRetained: report.variantRetained,
			coordinates: report.coordinates,
			bprDescription: report.bprDescription,
			remarks: report.remarks,
			missionReceived: report.missionReceived,
			baseExplo: report.baseExplo,
			pcCbtAct: report.pcCbtAct,
			poObs: report.poObs,
			relais: report.relais,
			ptLog: report.ptLog,
			pcLogAct: report.pcLogAct,
			autre: report.autre,
			parBpc: report.parBpc,
			liaisons: report.liaisons,
			capacityDuration: report.capacityDuration,
			approcheFuite: report.approcheFuite,
			camouflageSurete: report.camouflageSurete,
			logistique: report.logistique,
			forces: report.forces,
			faiblesses: report.faiblesses,
			divers: report.divers,
			ownerContact: report.ownerContact,
			overviewImage: report.overviewImage,
			detailImage: report.detailImage,
			mapImage: report.mapImage,
		});
		setShowForm(true);
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('recon.confirmDelete'))) return;

		try {
			const response = await fetch(`/api/recon-reports/${id}`, {
				method: 'DELETE',
				credentials: 'include',
			});

			if (response.ok) {
				alert(t('recon.reportDeleted'));
				fetchReports();
			}
		} catch (error) {
			console.error('Error deleting report:', error);
		}
	};

	const printReport = (report: ReconReport) => {
		const printWindow = window.open('', '_blank');
		if (!printWindow) return;

		const printContent = generatePrintContent(report);
		printWindow.document.write(printContent);
		printWindow.document.close();
		printWindow.focus();
		setTimeout(() => {
			printWindow.print();
		}, 250);
	};

	const generatePrintContent = (report: ReconReport) => {
		return `
<!DOCTYPE html>
<html>
<head>
	<title>${t('recon.reconReport')} - ${report.variantName}</title>
	<meta charset="utf-8">
	<style>
		@page {
			size: A4 landscape;
			margin: 10mm;
		}
		
		* { box-sizing: border-box; margin: 0; padding: 0; }
		
		body {
			font-family: Arial, sans-serif;
			font-size: 9px;
			color: #000;
			line-height: 1.2;
		}
		
		.container {
			width: 100%;
			border: 2px solid #000;
		}
		
		.header {
			display: grid;
			grid-template-columns: auto 1fr auto;
			border-bottom: 2px solid #000;
			background: #f0f0f0;
		}
		
		.header-section {
			padding: 5px 10px;
			border-right: 2px solid #000;
		}
		
		.header-section:last-child {
			border-right: none;
		}
		
		.title {
			font-size: 14px;
			font-weight: bold;
			text-align: center;
			margin-bottom: 3px;
		}
		
		.subtitle {
			font-size: 10px;
			text-align: center;
		}
		
		.main-grid {
			display: grid;
			grid-template-columns: 1fr 1fr 1fr;
			min-height: 700px;
			gap: 0;
		}
		
		.left-column, .middle-column, .right-column {
			border-right: 2px solid #000;
			display: flex;
			flex-direction: column;
		}
		
		.right-column {
			border-right: none;
		}
		
		.section {
			padding: 6px 8px;
			border-bottom: 1px solid #666;
			flex-shrink: 0;
			min-height: 50px;
		}
		
		.section:last-child {
			border-bottom: none;
		}
		
		.section-title {
			font-weight: bold;
			font-size: 9px;
			margin-bottom: 3px;
			text-decoration: underline;
			color: #000;
		}
		
		.section-content {
			font-size: 8px;
			white-space: pre-wrap;
			line-height: 1.3;
		}
		
		.image-section {
			padding: 6px;
			border-bottom: 1px solid #666;
			text-align: center;
			display: flex;
			flex-direction: column;
			height: 220px;
		}
		
		.image-section:last-child {
			border-bottom: 1px solid #666;
		}
		
		.image-title {
			font-weight: bold;
			font-size: 8px;
			margin-bottom: 3px;
			text-decoration: underline;
		}
		
		.image-container {
			flex: 1;
			display: flex;
			align-items: center;
			justify-content: center;
			background: #fafafa;
			border: 1px solid #999;
			min-height: 180px;
			overflow: hidden;
		}
		
		.image-container img {
			max-width: 100%;
			max-height: 100%;
			object-fit: contain;
		}
		
		.checkbox-group {
			display: flex;
			flex-direction: column;
			gap: 3px;
		}
		
		.checkbox-item {
			display: flex;
			align-items: center;
			gap: 5px;
		}
		
		.checkbox {
			width: 12px;
			height: 12px;
			border: 1px solid #000;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			font-weight: bold;
		}
		
		.header-info {
			font-size: 8px;
			margin: 2px 0;
		}
		
		.color-section {
			display: flex;
			flex-direction: column;
			gap: 2px;
			font-size: 7px;
		}
		
		.color-row {
			display: flex;
			align-items: center;
			gap: 4px;
		}
		
		.color-box {
			width: 15px;
			height: 10px;
			border: 1px solid #000;
		}
	</style>
</head>
<body>
	<div class="container">
		<!-- Header -->
		<div class="header">
			<div class="header-section">
				<div class="title">${t('engagement')}</div>
				<div class="header-info"><strong>BPR</strong></div>
			</div>
			<div class="header-section">
				<div class="header-info"><strong>${t('recon.bprDescription')}:</strong></div>
				<div class="section-content">${report.bprDescription || ''}</div>
			</div>
			<div class="header-section">
				<div class="header-info"><strong>${t('recon.variantName')}:</strong> ${
			report.variantName
		}</div>
				<div class="header-info"><strong>${t('recon.variantRetained')}:</strong> ${
			report.variantRetained === 'YES'
				? t('recon.yes')
				: report.variantRetained === 'NO'
				? t('recon.no')
				: t('recon.neither')
		}</div>
				<div class="header-info"><strong>${t('recon.coordinates')}:</strong></div>
				<div class="section-content">${report.coordinates}</div>
			</div>
		</div>
		
		<div class="header" style="border-bottom: none;">
			<div class="header-section" style="padding: 3px 10px;">
				<div class="header-info"><strong>${t('recon.remarks')}:</strong> ${
			report.remarks
		}</div>
			</div>
			<div class="header-section" style="padding: 3px 10px;">
				<div class="header-info"><strong>${t('recon.missionReceived')}:</strong> ${
			report.missionReceived
		}</div>
			</div>
			<div class="header-section" style="padding: 3px 10px;">
				<div class="header-info"><strong>${t('recon.intendedUse')}:</strong></div>
				<div style="display: flex; flex-wrap: wrap; gap: 8px; font-size: 7px;">
					<span>${t('recon.baseExplo')}: ${report.baseExplo ? '☑' : '☐'}</span>
					<span>${t('recon.pcCbt')}: ${report.pcCbtAct ? '☑' : '☐'}</span>
					<span>${t('recon.pcLog')}: ${report.pcLogAct ? '☑' : '☐'}</span>
					<span>${t('recon.poObs')}: ${report.poObs ? '☑' : '☐'}</span>
					<span>${t('recon.relais')}: ${report.relais ? '☑' : '☐'}</span>
					<span>${t('recon.ptLog')}: ${report.ptLog ? '☑' : '☐'}</span>
					${report.autre ? `<span>${t('recon.other')}: ${report.autre}</span>` : ''}
				</div>
			</div>
		</div>
		
		<!-- Main Grid -->
		<div class="main-grid">
			<!-- Left Column: Images -->
			<div class="left-column">
				<div class="image-section">
					<div class="image-title">${t('recon.overviewImage')}</div>
					<div class="image-container">
						${report.overviewImage ? `<img src="${report.overviewImage}" alt="Overview" />` : ''}
					</div>
				</div>
				<div class="image-section">
					<div class="image-title">${t('recon.detailImage')}</div>
					<div class="image-container">
						${report.detailImage ? `<img src="${report.detailImage}" alt="Detail" />` : ''}
					</div>
				</div>
			</div>
			
			<!-- Middle Column: Report Details -->
			<div class="middle-column">
				<div class="section">
					<div class="section-title">${t('recon.liaisons')}</div>
					<div class="section-content">${report.liaisons || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.capacityDuration')}</div>
					<div class="section-content">${report.capacityDuration || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.approachEscape')}</div>
					<div class="section-content">${report.approcheFuite || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.camouflageSafety')}</div>
					<div class="section-content">${report.camouflageSurete || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.logistics')}</div>
					<div class="section-content">${report.logistique || ''}</div>
				</div>
			</div>
			
			<!-- Right Column: Map + Strengths/Weaknesses -->
			<div class="right-column">
				<div class="image-section" style="flex: 1.2;">
					<div class="image-title">${t('recon.mapImage')}</div>
					<div class="image-container">
						${report.mapImage ? `<img src="${report.mapImage}" alt="Map" />` : ''}
					</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.strengths')}</div>
					<div class="section-content">${report.forces || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.weaknesses')}</div>
					<div class="section-content">${report.faiblesses || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.miscellaneous')}</div>
					<div class="section-content">${report.divers || ''}</div>
				</div>
				<div class="section">
					<div class="section-title">${t('recon.ownerContact')}</div>
					<div class="section-content">${report.ownerContact || ''}</div>
				</div>
			</div>
		</div>
	</div>
</body>
</html>
		`;
	};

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
				{!showForm && (
					<button className="btn btn-primary" onClick={() => setShowForm(true)}>
						<Plus size={16} />
						{t('recon.newReport')}
					</button>
				)}
			</div>

			{/* Form */}
			{showForm && (
				<div className="card" style={{ marginBottom: '20px' }}>
					<div
						className="card-header"
						style={{
							display: 'flex',
							justifyContent: 'space-between',
							alignItems: 'center',
						}}
					>
						<h2 className="card-title">
							{editingReport ? t('recon.editReport') : t('recon.newReport')}
						</h2>
						<button className="btn btn-secondary btn-small" onClick={resetForm}>
							<X size={16} />
						</button>
					</div>

					<form
						onSubmit={handleSubmit}
						style={{
							maxWidth: isMobile ? '100%' : '1200px',
							margin: '0 auto',
							padding: '24px',
						}}
					>
						{/* Header Section - 4 columns */}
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
									<label
										style={{
											display: 'block',
											marginBottom: '8px',
											fontWeight: 600,
											color: 'var(--military-olive)',
										}}
									>
										{t('recon.variantName')} *
									</label>
									<input
										type="text"
										value={formData.variantName}
										onChange={e =>
											setFormData({ ...formData, variantName: e.target.value })
										}
										style={{
											width: '100%',
											padding: '10px',
											border: '1px solid #ddd',
											borderRadius: '4px',
											fontSize: '14px',
										}}
										required
									/>
								</div>

								<div>
									<label
										style={{
											display: 'block',
											marginBottom: '8px',
											fontWeight: 600,
											color: 'var(--military-olive)',
										}}
									>
										{t('recon.variantRetained')}
									</label>
									<select
										value={
											formData.variantRetained === null
												? ''
												: formData.variantRetained
										}
										onChange={e =>
											setFormData({
												...formData,
												variantRetained:
													e.target.value === '' ? null : e.target.value,
											})
										}
										style={{
											width: '100%',
											padding: '10px',
											border: '1px solid #ddd',
											borderRadius: '4px',
											fontSize: '14px',
											backgroundColor: 'white',
										}}
									>
										<option value="">{t('recon.neither')}</option>
										<option value="YES">{t('recon.yes')}</option>
										<option value="NO">{t('recon.no')}</option>
									</select>
								</div>

								<div>
									<label
										style={{
											display: 'block',
											marginBottom: '8px',
											fontWeight: 600,
											color: 'var(--military-olive)',
										}}
									>
										{t('recon.coordinates')}
									</label>
									<input
										type="text"
										value={formData.coordinates}
										onChange={e =>
											setFormData({ ...formData, coordinates: e.target.value })
										}
										placeholder="CH1903+ / WGS84"
										style={{
											width: '100%',
											padding: '10px',
											border: '1px solid #ddd',
											borderRadius: '4px',
											fontSize: '14px',
										}}
									/>
								</div>

								<div>
									<label
										style={{
											display: 'block',
											marginBottom: '8px',
											fontWeight: 600,
											color: 'var(--military-olive)',
										}}
									>
										{t('recon.bprDescription')} *
									</label>
									<input
										type="text"
										value={formData.bprDescription}
										onChange={e =>
											setFormData({ ...formData, bprDescription: e.target.value })
										}
										style={{
											width: '100%',
											padding: '10px',
											border: '1px solid #ddd',
											borderRadius: '4px',
											fontSize: '14px',
										}}
										required
									/>
								</div>
							</div>
						</div>

						{/* Two-column text areas: Remarks & Mission Received */}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '24px',
								marginBottom: '24px',
							}}
						>
							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.remarks')}
								</label>
								<textarea
									value={formData.remarks}
									onChange={e =>
										setFormData({ ...formData, remarks: e.target.value })
									}
									rows={6}
									placeholder={t('recon.remarksPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.missionReceived')}
								</label>
								<textarea
									value={formData.missionReceived}
									onChange={e =>
										setFormData({ ...formData, missionReceived: e.target.value })
									}
									rows={6}
									placeholder={t('recon.missionPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>
						</div>

						{/* Utilisation prévue section with checkboxes */}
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
								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										cursor: 'pointer',
										padding: '12px 16px',
										background: formData.baseExplo
											? 'var(--military-olive)'
											: '#fff',
										color: formData.baseExplo ? '#fff' : 'inherit',
										borderRadius: '6px',
										border: '2px solid var(--military-olive)',
										transition: 'all 0.2s',
										fontWeight: formData.baseExplo ? 600 : 400,
									}}
								>
									<input
										type="checkbox"
										checked={formData.baseExplo}
										onChange={e =>
											setFormData({ ...formData, baseExplo: e.target.checked })
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<span>{t('recon.baseExplo')}</span>
								</label>

								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										cursor: 'pointer',
										padding: '12px 16px',
										background: formData.pcCbtAct ? 'var(--military-olive)' : '#fff',
										color: formData.pcCbtAct ? '#fff' : 'inherit',
										borderRadius: '6px',
										border: '2px solid var(--military-olive)',
										transition: 'all 0.2s',
										fontWeight: formData.pcCbtAct ? 600 : 400,
									}}
								>
									<input
										type="checkbox"
										checked={formData.pcCbtAct}
										onChange={e =>
											setFormData({ ...formData, pcCbtAct: e.target.checked })
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<span>{t('recon.pcCbt')}</span>
								</label>

								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										cursor: 'pointer',
										padding: '12px 16px',
										background: formData.pcLogAct ? 'var(--military-olive)' : '#fff',
										color: formData.pcLogAct ? '#fff' : 'inherit',
										borderRadius: '6px',
										border: '2px solid var(--military-olive)',
										transition: 'all 0.2s',
										fontWeight: formData.pcLogAct ? 600 : 400,
									}}
								>
									<input
										type="checkbox"
										checked={formData.pcLogAct}
										onChange={e =>
											setFormData({ ...formData, pcLogAct: e.target.checked })
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<span>{t('recon.pcLog')}</span>
								</label>

								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										cursor: 'pointer',
										padding: '12px 16px',
										background: formData.poObs ? 'var(--military-olive)' : '#fff',
										color: formData.poObs ? '#fff' : 'inherit',
										borderRadius: '6px',
										border: '2px solid var(--military-olive)',
										transition: 'all 0.2s',
										fontWeight: formData.poObs ? 600 : 400,
									}}
								>
									<input
										type="checkbox"
										checked={formData.poObs}
										onChange={e =>
											setFormData({ ...formData, poObs: e.target.checked })
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<span>{t('recon.poObs')}</span>
								</label>

								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										cursor: 'pointer',
										padding: '12px 16px',
										background: formData.relais ? 'var(--military-olive)' : '#fff',
										color: formData.relais ? '#fff' : 'inherit',
										borderRadius: '6px',
										border: '2px solid var(--military-olive)',
										transition: 'all 0.2s',
										fontWeight: formData.relais ? 600 : 400,
									}}
								>
									<input
										type="checkbox"
										checked={formData.relais}
										onChange={e =>
											setFormData({ ...formData, relais: e.target.checked })
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<span>{t('recon.relais')}</span>
								</label>

								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										cursor: 'pointer',
										padding: '12px 16px',
										background: formData.ptLog ? 'var(--military-olive)' : '#fff',
										color: formData.ptLog ? '#fff' : 'inherit',
										borderRadius: '6px',
										border: '2px solid var(--military-olive)',
										transition: 'all 0.2s',
										fontWeight: formData.ptLog ? 600 : 400,
									}}
								>
									<input
										type="checkbox"
										checked={formData.ptLog}
										onChange={e =>
											setFormData({ ...formData, ptLog: e.target.checked })
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<span>{t('recon.ptLog')}</span>
								</label>
							</div>

							<div className="form-group" style={{ marginTop: '16px', margin: 0 }}>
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
									onChange={e => setFormData({ ...formData, autre: e.target.value })}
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

						{/* Two-column layout for remaining text areas */}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '24px',
								marginBottom: '24px',
							}}
						>
							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.liaisons')}
								</label>
								<textarea
									value={formData.liaisons}
									onChange={e =>
										setFormData({ ...formData, liaisons: e.target.value })
									}
									rows={4}
									placeholder={t('recon.liaisonsPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.capacityDuration')}
								</label>
								<textarea
									value={formData.capacityDuration}
									onChange={e =>
										setFormData({ ...formData, capacityDuration: e.target.value })
									}
									rows={4}
									placeholder={t('recon.capacityDurationPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.approcheFuite')}
								</label>
								<textarea
									value={formData.approcheFuite}
									onChange={e =>
										setFormData({ ...formData, approcheFuite: e.target.value })
									}
									rows={4}
									placeholder={t('recon.approcheFuitePlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.camouflageSurete')}
								</label>
								<textarea
									value={formData.camouflageSurete}
									onChange={e =>
										setFormData({ ...formData, camouflageSurete: e.target.value })
									}
									rows={4}
									placeholder={t('recon.camouflageSuretePlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.logistique')}
								</label>
								<textarea
									value={formData.logistique}
									onChange={e =>
										setFormData({ ...formData, logistique: e.target.value })
									}
									rows={4}
									placeholder={t('recon.logistiquePlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.forces')}
								</label>
								<textarea
									value={formData.forces}
									onChange={e =>
										setFormData({ ...formData, forces: e.target.value })
									}
									rows={4}
									placeholder={t('recon.forcesPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.faiblesses')}
								</label>
								<textarea
									value={formData.faiblesses}
									onChange={e =>
										setFormData({ ...formData, faiblesses: e.target.value })
									}
									rows={4}
									placeholder={t('recon.faiblessesPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.divers')}
								</label>
								<textarea
									value={formData.divers}
									onChange={e =>
										setFormData({ ...formData, divers: e.target.value })
									}
									rows={4}
									placeholder={t('recon.diversPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>

							<div
								style={{
									background: 'linear-gradient(to bottom, #f8f9fa, #ffffff)',
									border: '2px solid var(--military-olive)',
									borderRadius: '8px',
									padding: isMobile ? '16px' : '24px',
									boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
								}}
							>
								<label
									style={{
										display: 'block',
										marginBottom: '12px',
										fontWeight: 600,
										color: 'var(--military-olive)',
										fontSize: '16px',
										borderBottom: '2px solid var(--military-olive)',
										paddingBottom: '4px',
									}}
								>
									{t('recon.ownerContact')}
								</label>
								<textarea
									value={formData.ownerContact}
									onChange={e =>
										setFormData({ ...formData, ownerContact: e.target.value })
									}
									rows={4}
									placeholder={t('recon.ownerContactPlaceholder')}
									style={{
										width: '100%',
										padding: '12px',
										border: '1px solid #ddd',
										borderRadius: '4px',
										fontSize: '14px',
										fontFamily: 'inherit',
										resize: 'vertical',
									}}
								/>
							</div>
						</div>

						{/* Image Upload Section */}
						{!isMobile && (
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: 'repeat(3, 1fr)',
									gap: '24px',
									marginBottom: '24px',
								}}
							>
								{[
									{ key: 'overviewImage', label: t('recon.overviewImage') },
									{ key: 'detailImage', label: t('recon.detailImage') },
									{ key: 'mapImage', label: t('recon.mapImage') },
								].map(({ key, label }) => (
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
											{formData[key as keyof typeof formData] ? (
												<div>
													<img
														src={formData[key as keyof typeof formData] as string}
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
														onClick={() => setFormData({ ...formData, [key]: null })}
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
													onClick={() =>
														handleImageUpload(
															key as 'overviewImage' | 'detailImage' | 'mapImage'
														)
													}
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
								))}
							</div>
						)}

						{/* Submit Buttons */}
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
								onClick={resetForm}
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
								<X
									size={18}
									style={{ marginRight: '8px', verticalAlign: 'middle' }}
								/>
								{t('recon.cancel')}
							</button>
							<button
								type="submit"
								disabled={loading}
								style={{
									padding: '12px 32px',
									background: loading ? '#ccc' : '#6b7c4e',
									color: '#ffffff',
									border: 'none',
									borderRadius: '6px',
									cursor: loading ? 'not-allowed' : 'pointer',
									fontSize: '16px',
									fontWeight: 600,
									transition: 'all 0.2s ease',
									boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
								}}
								onMouseOver={e => {
									if (!loading) {
										e.currentTarget.style.background = '#5a6a3f';
									}
								}}
								onMouseOut={e => {
									if (!loading) {
										e.currentTarget.style.background = '#6b7c4e';
									}
								}}
							>
								{loading
									? t('recon.saving')
									: editingReport
									? t('recon.updateReport')
									: t('recon.createReport')}
							</button>
						</div>
					</form>
				</div>
			)}

			{/* Reports List */}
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
									style={{
										fontWeight: 'bold',
										fontSize: '16px',
										marginBottom: '8px',
									}}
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
										onClick={() => printReport(report)}
										title={t('recon.printReport')}
									>
										<Printer size={14} />
									</button>
									<button
										className="btn btn-small btn-secondary"
										onClick={() => handleEdit(report)}
										title={t('common.edit')}
									>
										<Edit2 size={14} />
									</button>
									<button
										className="btn btn-small btn-danger"
										onClick={() => handleDelete(report.id)}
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
		</div>
	);
}
