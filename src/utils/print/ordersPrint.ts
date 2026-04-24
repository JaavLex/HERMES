import type { TFunction } from 'i18next';
import { format } from 'date-fns';
import type { LogisticalOrder } from '../../types/logistics';
import type { OrderItem } from '../../types/logistics';

const NATO_CLASS_ICONS: Record<string, string> = {
	CLASS_I: 'I',
	CLASS_II: 'II',
	CLASS_III: 'III',
	CLASS_IV: 'IV',
	CLASS_V: 'V',
	CLASS_VI: 'VI',
	CLASS_VII: 'VII',
	CLASS_VIII: 'VIII',
	CLASS_IX: 'IX',
	CLASS_X: 'X',
};

interface PrintOrderArgs {
	order: LogisticalOrder;
	items: OrderItem[];
	rankAbbr: string;
	t: TFunction;
	logoSrc: string;
}

export function printOrder({ order, items, rankAbbr, t, logoSrc }: PrintOrderArgs): void {
	const orderDate = format(new Date(order.orderDate), 'dd.MM.yyyy');
	const printDate = format(new Date(), 'dd.MM.yyyy HH:mm');

	const itemRows = items
		.map((item, idx) => {
			const alreadyReturned = item.returned || 0;
			const netQuantity = item.quantity - alreadyReturned;
			return `
			<tr>
				<td style="padding: 8px; border: 1px solid #ccc;">${idx + 1}</td>
				<td style="padding: 8px; border: 1px solid #ccc; font-weight: bold;">${NATO_CLASS_ICONS[item.natoClass] || ''}</td>
				<td style="padding: 8px; border: 1px solid #ccc;">${item.name}${item.sourceName ? ` (${item.sourceName})` : ''}</td>
				<td style="padding: 8px; border: 1px solid #ccc; text-align: right;">${item.quantity.toLocaleString()} ${item.unit}</td>
				<td style="padding: 8px; border: 1px solid #ccc; text-align: right;">${alreadyReturned > 0 ? alreadyReturned.toLocaleString() + ' ' + item.unit : '-'}</td>
				<td style="padding: 8px; border: 1px solid #ccc; text-align: right; font-weight: bold;">${netQuantity.toLocaleString()} ${item.unit}</td>
			</tr>
		`;
		})
		.join('');

	const generatePage = (isCopy: boolean) => `
		<div class="page${isCopy ? ' page-break' : ''}">
			${isCopy ? `<div class="watermark">${t('orders.copy')}</div>` : ''}
			<div class="header">
				<div class="logo"><img src="${logoSrc}" style="height: 36px; width: auto;" /></div>
				<div class="title">
					<h1>HERMES</h1>
					<h2>${t('orders.materialDeliveryOrder')}</h2>
				</div>
				<div class="order-info">
					<div class="order-number">${t('orders.orderNumber')} #${order.id.slice(-8).toUpperCase()}</div>
					<div class="order-date">${orderDate}</div>
				</div>
			</div>

			<div class="info-section">
				<div class="info-box">
					<h3>${t('orders.recipient')}</h3>
					<p class="recipient-name">${rankAbbr} ${order.personInChargeName}</p>
					<p>${order.platoon} - ${order.company}</p>
				</div>
				<div class="info-box">
					<h3>${t('common.status')}</h3>
					<p class="status ${order.status.toLowerCase()}">${t(`orders.status.${order.status.toLowerCase()}`)}</p>
				</div>
			</div>

			${order.notes ? `
			<div class="notes-section">
				<h3>${t('common.notes')}</h3>
				<p>${order.notes}</p>
			</div>
			` : ''}

			<div class="items-section">
				<h3>${t('orders.orderedItems')}</h3>
				<table>
					<thead>
						<tr>
							<th style="width: 40px;">#</th>
							<th style="width: 50px;">${t('orders.class')}</th>
							<th>${t('orders.itemDescription')}</th>
							<th style="width: 100px; text-align: right;">${t('orders.ordered')}</th>
							<th style="width: 100px; text-align: right;">${t('orders.returned')}</th>
							<th style="width: 100px; text-align: right;">${t('orders.netQty')}</th>
						</tr>
					</thead>
					<tbody>${itemRows}</tbody>
				</table>
			</div>

			<div class="signatures">
				<div class="signature-box">
					<h4>${t('orders.deliverer')}</h4>
					<div class="signature-line"></div>
					<p class="signature-label">${t('orders.nameRankSignature')}</p>
					<p class="signature-date">${t('orders.signatureDate')}: _______________</p>
				</div>
				<div class="signature-box">
					<h4>${t('orders.recipient')}</h4>
					<div class="signature-line"></div>
					<p class="signature-label">${t('orders.nameRankSignature')}</p>
					<p class="signature-date">${t('orders.signatureDate')}: _______________</p>
					<p class="signature-note">${t('orders.recipientConfirmation')}</p>
				</div>
			</div>

			<div class="footer">
				<p>${t('common.printed')}: ${printDate} | ${isCopy ? t('orders.recipientCopy') : t('orders.original')}</p>
			</div>
		</div>
	`;

	const printContent = `<!DOCTYPE html>
<html>
<head>
	<title>Order - ${order.platoon}/${order.company} - ${orderDate}</title>
	<style>
		* { margin: 0; padding: 0; box-sizing: border-box; }
		body { font-family: 'Arial', sans-serif; font-size: 12px; color: #333; margin: 0; padding: 0; }
		@page { size: A4; margin: 0; }
		@media print {
			html, body { width: 210mm; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
			.page { margin: 0; page-break-inside: avoid; page-break-after: auto; }
			.page-break { page-break-before: always; }
		}
		.page { width: 210mm; height: 297mm; padding: 15mm; margin: 0; position: relative; overflow: hidden; box-sizing: border-box; }
		.page-break { page-break-before: always; }
		.watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 120px; font-weight: bold; color: rgba(0, 0, 0, 0.06); pointer-events: none; z-index: 0; letter-spacing: 20px; }
		.header { display: flex; align-items: center; border-bottom: 3px solid #4a5d23; padding-bottom: 15px; margin-bottom: 20px; position: relative; z-index: 1; }
		.logo { margin-right: 15px; display: flex; align-items: center; }
		.logo img { height: 48px; width: auto; }
		.title { flex: 1; }
		.title h1 { font-size: 20px; color: #4a5d23; letter-spacing: 2px; }
		.title h2 { font-size: 14px; font-weight: normal; color: #666; margin-top: 4px; }
		.order-info { text-align: right; }
		.order-number { font-size: 14px; font-weight: bold; color: #4a5d23; }
		.order-date { font-size: 12px; color: #666; margin-top: 4px; }
		.info-section { display: flex; gap: 20px; margin-bottom: 20px; position: relative; z-index: 1; }
		.info-box { flex: 1; background: #f5f5f5; padding: 12px; border-radius: 4px; border-left: 4px solid #4a5d23; }
		.info-box h3 { font-size: 10px; text-transform: uppercase; color: #666; margin-bottom: 6px; }
		.recipient-name { font-size: 16px; font-weight: bold; }
		.status { font-size: 14px; font-weight: bold; text-transform: uppercase; }
		.status.delivered { color: #22c55e; }
		.status.pending { color: #f59e0b; }
		.notes-section { background: #fffbeb; padding: 12px; border-radius: 4px; border-left: 4px solid #f59e0b; margin-bottom: 20px; position: relative; z-index: 1; }
		.notes-section h3 { font-size: 10px; text-transform: uppercase; color: #666; margin-bottom: 6px; }
		.items-section { margin-bottom: 30px; position: relative; z-index: 1; }
		.items-section h3 { font-size: 12px; text-transform: uppercase; color: #4a5d23; margin-bottom: 10px; letter-spacing: 1px; }
		table { width: 100%; border-collapse: collapse; }
		th { background: #4a5d23; color: white; padding: 10px 8px; text-align: left; font-size: 11px; text-transform: uppercase; }
		td { padding: 8px; border: 1px solid #ddd; }
		tbody tr:nth-child(even) { background: #f9f9f9; }
		.signatures { display: flex; gap: 40px; margin-top: 40px; position: relative; z-index: 1; }
		.signature-box { flex: 1; padding: 15px; border: 2px solid #4a5d23; border-radius: 4px; }
		.signature-box h4 { font-size: 12px; text-transform: uppercase; color: #4a5d23; margin-bottom: 20px; letter-spacing: 1px; }
		.signature-line { border-bottom: 1px solid #333; height: 50px; margin-bottom: 8px; }
		.signature-label { font-size: 10px; color: #666; }
		.signature-date { font-size: 10px; color: #666; margin-top: 10px; }
		.signature-note { font-size: 9px; color: #888; font-style: italic; margin-top: 10px; border-top: 1px dashed #ccc; padding-top: 8px; }
		.footer { position: absolute; bottom: 15mm; left: 15mm; right: 15mm; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #ddd; padding-top: 10px; }
	</style>
</head>
<body>
	${generatePage(false)}
	${generatePage(true)}
</body>
</html>`;

	const blob = new Blob([printContent], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const printWindow = window.open(url, '_blank', 'width=900,height=700,scrollbars=yes,resizable=yes');
	if (printWindow) {
		setTimeout(() => {
			printWindow.print();
			URL.revokeObjectURL(url);
		}, 500);
	} else {
		URL.revokeObjectURL(url);
	}
}
