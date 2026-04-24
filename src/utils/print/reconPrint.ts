import type { TFunction } from 'i18next';
import type { ReconReport } from '../../types/recon';

interface PrintArgs {
	report: ReconReport;
	t: TFunction;
}

export function printReconReport({ report, t }: PrintArgs): void {
	const variantRetainedLabel =
		report.variantRetained === 'YES'
			? t('recon.yes')
			: report.variantRetained === 'NO'
			? t('recon.no')
			: t('recon.neither');

	const intendedUseFlags = [
		{ key: 'baseExplo', label: t('recon.baseExplo') },
		{ key: 'pcCbtAct', label: t('recon.pcCbt') },
		{ key: 'pcLogAct', label: t('recon.pcLog') },
		{ key: 'poObs', label: t('recon.poObs') },
		{ key: 'relais', label: t('recon.relais') },
		{ key: 'ptLog', label: t('recon.ptLog') },
	] as const;

	const intendedUseHtml = intendedUseFlags
		.map(f => `<span>${f.label}: ${report[f.key] ? '&#9745;' : '&#9744;'}</span>`)
		.join(' ');

	const autreHtml = report.autre
		? `<span>${t('recon.other')}: ${report.autre}</span>`
		: '';

	const printContent = `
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

		.header-info {
			font-size: 8px;
			margin: 2px 0;
		}
	</style>
</head>
<body>
	<div class="container">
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
				<div class="header-info"><strong>${t('recon.variantName')}:</strong> ${report.variantName}</div>
				<div class="header-info"><strong>${t('recon.variantRetained')}:</strong> ${variantRetainedLabel}</div>
				<div class="header-info"><strong>${t('recon.coordinates')}:</strong></div>
				<div class="section-content">${report.coordinates}</div>
			</div>
		</div>

		<div class="header" style="border-bottom: none;">
			<div class="header-section" style="padding: 3px 10px;">
				<div class="header-info"><strong>${t('recon.remarks')}:</strong> ${report.remarks}</div>
			</div>
			<div class="header-section" style="padding: 3px 10px;">
				<div class="header-info"><strong>${t('recon.missionReceived')}:</strong> ${report.missionReceived}</div>
			</div>
			<div class="header-section" style="padding: 3px 10px;">
				<div class="header-info"><strong>${t('recon.intendedUse')}:</strong></div>
				<div style="display: flex; flex-wrap: wrap; gap: 8px; font-size: 7px;">
					${intendedUseHtml}
					${autreHtml}
				</div>
			</div>
		</div>

		<div class="main-grid">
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
	<script>setTimeout(function() { window.print(); }, 300);<\/script>
</body>
</html>
	`;

	const blob = new Blob([printContent], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const printWindow = window.open(url, '_blank', 'width=1200,height=800,scrollbars=yes,resizable=yes');
	if (printWindow) {
		setTimeout(() => {
			URL.revokeObjectURL(url);
		}, 1000);
	} else {
		URL.revokeObjectURL(url);
	}
}
