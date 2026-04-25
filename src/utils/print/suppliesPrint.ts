import type { TFunction } from 'i18next';
import { getCurrentLocale } from '../../i18n';
import { NATO_CLASSES } from '../../constants/supplies';
import type { Supply } from '../../types/supplies';

interface PrintArgs {
	supplies: Supply[];
	suppliesByClass: Record<string, Supply[]>;
	totalItems: number;
	classesWithItems: number;
	lowStockItems: number;
	t: TFunction;
	logoSrc: string;
}

export function printSuppliesInventory({
	supplies: _supplies,
	suppliesByClass,
	totalItems,
	classesWithItems,
	lowStockItems,
	t,
	logoSrc,
}: PrintArgs): void {
	const printDate = new Date().toLocaleDateString(getCurrentLocale(), {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});

	const generateClassRows = () =>
		NATO_CLASSES.map(cls => {
			const classSupplies = suppliesByClass[cls] || [];
			if (classSupplies.length === 0) return '';

			const className = t(`supplies.natoClasses.${cls}`);
			const classRows = classSupplies
				.map(
					(s, idx) => `
						<tr>
							<td style="padding: 8px; border: 1px solid #ccc;">${idx + 1}</td>
							<td style="padding: 8px; border: 1px solid #ccc;">${s.name}</td>
							<td style="padding: 8px; border: 1px solid #ccc; text-align: right; font-weight: bold;">${s.quantity.toLocaleString()}</td>
							<td style="padding: 8px; border: 1px solid #ccc;">${s.unit}</td>
							<td style="padding: 8px; border: 1px solid #ccc; text-align: right;">${s.minLevel || '-'}</td>
							<td style="padding: 8px; border: 1px solid #ccc; text-align: center;">
								${
									s.minLevel && s.quantity < s.minLevel
										? `<span style="color: #e74c3c; font-weight: bold;">! ${t('supplies.low')}</span>`
										: `<span style="color: #27ae60;">${t('supplies.ok')}</span>`
								}
							</td>
						</tr>
					`
				)
				.join('');

			return `
						<tr style="background: #4a5d23; color: white;">
							<td colspan="6" style="padding: 12px; font-weight: bold; font-size: 14px;">
								${className}
							</td>
						</tr>
						${classRows}
					`;
		}).join('');

	const printContent = `
		<!DOCTYPE html>
		<html>
		<head>
			<title>Supply Inventory - ${printDate}</title>
			<style>
				* { margin: 0; padding: 0; box-sizing: border-box; }
				body { font-family: 'Arial', sans-serif; font-size: 12px; color: #333; margin: 0; padding: 0; }
				@page { size: A4; margin: 15mm; }
				@media print {
					html, body { width: 210mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
				}
				.page { padding: 20px; }
				.header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #4a5d23; padding-bottom: 15px; margin-bottom: 20px; }
				.logo { font-size: 36px; }
				.title h1 { font-size: 20px; color: #4a5d23; margin: 0; }
				.title h2 { font-size: 14px; color: #666; margin: 4px 0 0 0; font-weight: normal; }
				.print-date { font-size: 11px; color: #666; text-align: right; }
				.stats { display: flex; gap: 20px; margin-bottom: 20px; padding: 15px; background: #f5f5f5; border-radius: 8px; }
				.stat-box { flex: 1; text-align: center; padding: 10px; background: white; border-radius: 4px; border: 1px solid #ddd; }
				.stat-value { font-size: 24px; font-weight: bold; color: #4a5d23; }
				.stat-label { font-size: 11px; color: #666; margin-top: 4px; }
				.stat-warning .stat-value { color: #e74c3c; }
				table { width: 100%; border-collapse: collapse; margin-top: 10px; }
				th { background: #4a5d23; color: white; padding: 10px 8px; text-align: left; font-size: 11px; text-transform: uppercase; }
				td { padding: 8px; border: 1px solid #ddd; font-size: 11px; }
				tbody tr:nth-child(even) { background: #f9f9f9; }
				.footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #ddd; text-align: center; font-size: 10px; color: #999; }
			</style>
		</head>
		<body>
			<div class="page">
				<div class="header">
					<div class="logo"><img src="${logoSrc}" style="height: 36px; width: auto;" /></div>
					<div class="title">
						<h1>HERMES</h1>
						<h2>Supply Inventory Report</h2>
					</div>
					<div class="print-date"><div>Printed: ${printDate}</div></div>
				</div>

				<div class="stats">
					<div class="stat-box"><div class="stat-value">${totalItems}</div><div class="stat-label">Total Items</div></div>
					<div class="stat-box"><div class="stat-value">${classesWithItems}/10</div><div class="stat-label">Active Classes</div></div>
					<div class="stat-box ${lowStockItems > 0 ? 'stat-warning' : ''}">
						<div class="stat-value">${lowStockItems}</div><div class="stat-label">Low Stock Alerts</div>
					</div>
					<div class="stat-box">
						<div class="stat-value">${totalItems > 0 ? Math.round(((totalItems - lowStockItems) / totalItems) * 100) : 100}%</div>
						<div class="stat-label">${t('supplies.stockLevelOK')}</div>
					</div>
				</div>

				<table>
					<thead>
						<tr>
							<th style="width: 40px;">#</th>
							<th>${t('supplies.itemName')}</th>
							<th style="width: 100px; text-align: right;">${t('supplies.quantity')}</th>
							<th style="width: 60px;">${t('supplies.unit')}</th>
							<th style="width: 80px; text-align: right;">${t('supplies.minLevel')}</th>
							<th style="width: 70px; text-align: center;">${t('common.status')}</th>
						</tr>
					</thead>
					<tbody>${generateClassRows()}</tbody>
				</table>

				<div class="footer"><p>${t('print.generatedBy')} | ${printDate}</p></div>
			</div>
		</body>
		</html>
	`;

	const blob = new Blob([printContent], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const printWindow = window.open(
		url,
		'_blank',
		'width=900,height=700,scrollbars=yes,resizable=yes'
	);
	if (printWindow) {
		setTimeout(() => {
			printWindow.print();
			URL.revokeObjectURL(url);
		}, 500);
	} else {
		URL.revokeObjectURL(url);
	}
}
