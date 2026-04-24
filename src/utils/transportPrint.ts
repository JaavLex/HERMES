import type { TFunction } from 'i18next';
import { getCurrentLocale } from '../i18n';
import type { Vehicle, Trailer } from '../types/transport';

function openPrintWindow(html: string, width = 1200, height = 800) {
	const blob = new Blob([html], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const win = window.open(url, '_blank', `width=${width},height=${height}`);
	if (win) { win.addEventListener('load', () => { win.print(); URL.revokeObjectURL(url); }); }
	else URL.revokeObjectURL(url);
}

const CSS_SHARED = `@page{size:A4 portrait;margin:15mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:11px;color:#000}
table{width:100%;border-collapse:collapse;font-size:10px;margin-bottom:8px}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}
th{background:#4a5d23;color:white;font-weight:bold}tr:nth-child(even){background:#f9f9f9}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;

export function printTransportOverview(
	vehicles: Vehicle[],
	trailers: Trailer[],
	getAssignedName: (item: Vehicle | Trailer) => string | null,
	getTrailerTypeDisplay: (t: Trailer) => string,
	isAssigned: (item: Vehicle | Trailer) => boolean,
	isVehicleCurrentlyBooked: (v: Vehicle) => boolean,
	isTrailerCurrentlyBooked: (t: Trailer) => boolean,
	availableVehicles: number,
	availableTrailers: number,
	functionalVehicles: number,
	functionalTrailers: number,
	usedVehicles: number,
	usedTrailers: number,
	tFn: TFunction
): void {
	const locale = getCurrentLocale();
	const now = new Date();
	const printedAt = `${now.toLocaleDateString(locale)} ${now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`;
	const avVehicles = vehicles.filter(v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v));
	const avTrailers = trailers.filter(t => t.isFunctional && !isAssigned(t) && !isTrailerCurrentlyBooked(t));
	const inUseV = vehicles.filter(v => isAssigned(v) || isVehicleCurrentlyBooked(v));
	const inUseT = trailers.filter(t => isAssigned(t) || isTrailerCurrentlyBooked(t));
	const repairV = vehicles.filter(v => !v.isFunctional);
	const repairT = trailers.filter(t => !t.isFunctional);

	const renderRow = (type: string, name: string, plate: string, cat: string, wt: string, pal: string, pax: string, lpm: string, jc: string, fuel: string, notes: string, assignee?: string) =>
		`<tr><td>${type}</td><td><strong>${name}</strong></td><td style="font-family:monospace">${plate}</td><td>${cat}</td><td>${wt}</td><td>${pal}</td><td>${pax}</td><td>${lpm}</td><td>${jc}</td><td>${fuel}</td>${assignee !== undefined ? `<td><strong>${assignee}</strong></td>` : ''}<td style="font-size:9px">${notes}</td></tr>`;

	const vRow = (v: Vehicle, showA = false) => renderRow(
		tFn('orders.vehicle'), v.name, v.licensePlate, v.vehicleType,
		v.weightCapacity ? `${v.weightCapacity} kg` : '-', String(v.maxPalettes || '-'), String(v.passengerCapacity || '-'),
		v.isFuelTanker && v.litersPerMinute ? String(v.litersPerMinute) : '-', '-',
		v.isFuelTanker && v.fuelSupplyCapacity ? `${v.currentFuelSupply || 0}L/${v.fuelSupplyCapacity}L` : '-',
		v.notes || '-', showA ? (getAssignedName(v) || '-') : undefined
	);
	const tRow = (tr: Trailer, showA = false) => renderRow(
		tFn('orders.trailer'), tr.name, tr.licensePlate, getTrailerTypeDisplay(tr),
		'-', String(tr.maxPalettes || '-'), '-', '-', String(tr.maxJerrycans || '-'),
		tr.trailerType === 'FUEL_TANKER' && tr.fuelCapacity ? `${tr.currentFuel || 0}L/${tr.fuelCapacity}L` : '-',
		tr.notes || '-', showA ? (getAssignedName(tr) || '-') : undefined
	);

	const cols = `<th>${tFn('transport.type')}</th><th>${tFn('common.name')}</th><th>${tFn('transport.licensePlate')}</th><th>${tFn('supplies.category')}</th><th>${tFn('transport.weightCapacity')}</th><th>${tFn('transport.maxPalettes')}</th><th>${tFn('transport.passengerCapacity')}</th><th>${tFn('transport.litersPerMinute')}</th><th>${tFn('transport.maxJerrycans')}</th><th>${tFn('transport.fuelSupply')}</th>`;
	const colsA = cols + `<th>${tFn('transport.assignedTo')}</th>`;
	const noteCol = `<th>${tFn('common.notes')}</th>`;

	const html = `<!DOCTYPE html><html><head><title>${tFn('transport.overview')}</title><meta charset="utf-8"><style>
		${CSS_SHARED}
		.header{display:flex;justify-content:space-between;border-bottom:2px solid #4a5d23;padding-bottom:10px;margin-bottom:16px}
		.header h1{margin:0;font-size:20px;color:#4a5d23}.header .meta{text-align:right;font-size:10px;color:#666}
		.stats{display:flex;gap:12px;margin-bottom:20px}.stat{flex:1;padding:10px;background:#f5f5f5;border:1px solid #ddd;border-radius:4px;text-align:center}
		.stat .v{font-size:20px;font-weight:bold;color:#4a5d23}.stat .l{font-size:9px;color:#666;text-transform:uppercase}
		.section{margin-bottom:20px}.sec-title{font-size:14px;font-weight:bold;color:#4a5d23;border-bottom:1px solid #4a5d23;padding-bottom:4px;margin-bottom:10px}
		.empty{text-align:center;padding:16px;color:#666;font-style:italic}
	</style></head><body>
	<div class="header"><h1>${tFn('transport.overview')}</h1><div class="meta"><div>${tFn('common.printed')}: ${printedAt}</div></div></div>
	<div class="stats">
		<div class="stat"><div class="v">${availableVehicles}</div><div class="l">${tFn('transport.vehiclesAvailableLabel')}</div></div>
		<div class="stat"><div class="v">${availableTrailers}</div><div class="l">${tFn('transport.trailersAvailableLabel')}</div></div>
		<div class="stat"><div class="v">${functionalVehicles}/${vehicles.length}</div><div class="l">${tFn('transport.vehiclesOperational')}</div></div>
		<div class="stat"><div class="v">${functionalTrailers}/${trailers.length}</div><div class="l">${tFn('transport.trailersOperational')}</div></div>
		<div class="stat"><div class="v">${usedVehicles + usedTrailers}</div><div class="l">${tFn('transport.inUse')}</div></div>
	</div>
	<div class="section"><div class="sec-title">${tFn('common.available')} (${avVehicles.length + avTrailers.length})</div>
		${avVehicles.length + avTrailers.length > 0
			? `<table><thead><tr>${cols}${noteCol}</tr></thead><tbody>${avVehicles.map(v => vRow(v)).join('')}${avTrailers.map(tr => tRow(tr)).join('')}</tbody></table>`
			: `<div class="empty">${tFn('transport.noVehiclesOrTrailers')}</div>`}
	</div>
	<div class="section"><div class="sec-title">${tFn('transport.inUse')} (${inUseV.length + inUseT.length})</div>
		${inUseV.length + inUseT.length > 0
			? `<table><thead><tr>${colsA}${noteCol}</tr></thead><tbody>${inUseV.map(v => vRow(v, true)).join('')}${inUseT.map(tr => tRow(tr, true)).join('')}</tbody></table>`
			: `<div class="empty">${tFn('transport.noVehiclesOrTrailersInUse')}</div>`}
	</div>
	${repairV.length + repairT.length > 0 ? `
	<div class="section"><div class="sec-title">${tFn('transport.inRepair')} (${repairV.length + repairT.length})</div>
		<table><thead><tr>${cols}${noteCol}</tr></thead><tbody>${repairV.map(v => vRow(v)).join('')}${repairT.map(tr => tRow(tr)).join('')}</tbody></table>
	</div>` : ''}
	</body></html>`;

	openPrintWindow(html);
}

export function printFleetInventory(
	vehicles: Vehicle[],
	trailers: Trailer[],
	getTrailerTypeDisplay: (t: Trailer) => string,
	tFn: TFunction
): void {
	const locale = getCurrentLocale();
	const now = new Date();
	const printedAt = `${now.toLocaleDateString(locale)} ${now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`;

	const html = `<!DOCTYPE html><html><head><title>${tFn('transport.fleetInventory')}</title><meta charset="utf-8"><style>
		@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:10px;color:#000}
		.header{display:flex;justify-content:space-between;border-bottom:2px solid #4a5d23;padding-bottom:8px;margin-bottom:12px}
		.header h1{margin:0;font-size:18px;color:#4a5d23}.header .meta{text-align:right;font-size:9px;color:#666}
		.section{margin-bottom:20px}.sec-title{font-size:14px;font-weight:bold;color:#4a5d23;margin-bottom:8px;padding-bottom:4px;border-bottom:1px solid #4a5d23}
		table{width:100%;border-collapse:collapse;font-size:9px}th,td{border:1px solid #ccc;padding:4px 6px;text-align:left}
		th{background:#4a5d23;color:white;font-weight:bold;white-space:nowrap}tr:nth-child(even){background:#f9f9f9}
		.ft{background:#e0f2fe}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
	</style></head><body>
	<div class="header"><h1>${tFn('transport.fleetInventory')}</h1>
		<div class="meta"><div>${tFn('common.printed')}: ${printedAt}</div><div>${tFn('transport.totalVehicles')}: ${vehicles.length} | ${tFn('transport.totalTrailers')}: ${trailers.length}</div></div>
	</div>
	<div class="section"><div class="sec-title">${tFn('nav.vehicles')} (${vehicles.length})</div>
		<table><thead><tr><th>${tFn('transport.licensePlate')}</th><th>${tFn('common.name')}</th><th>${tFn('transport.type')}</th><th>${tFn('transport.weightCapacity')}</th><th>${tFn('transport.maxPalettes')}</th><th>${tFn('transport.passengerCapacity')}</th><th>${tFn('transport.litersPerMinute')}</th><th>${tFn('transport.fuelSupply')}</th><th>${tFn('common.notes')}</th></tr></thead>
		<tbody>${vehicles.map(v => `<tr class="${v.isFuelTanker ? 'ft' : ''}"><td style="font-family:monospace;font-weight:bold">${v.licensePlate}</td><td>${v.name}</td><td>${v.vehicleType}</td><td>${v.weightCapacity ? `${v.weightCapacity} kg` : '-'}</td><td>${v.maxPalettes || '-'}</td><td>${v.passengerCapacity || '-'}</td><td>${v.isFuelTanker && v.litersPerMinute ? v.litersPerMinute : '-'}</td><td>${v.isFuelTanker && v.fuelSupplyCapacity ? `${v.fuelSupplyCapacity}L` : '-'}</td><td style="font-size:8px">${v.notes || '-'}</td></tr>`).join('')}</tbody>
		</table>
	</div>
	<div class="section"><div class="sec-title">${tFn('nav.trailers')} (${trailers.length})</div>
		<table><thead><tr><th>${tFn('transport.licensePlate')}</th><th>${tFn('common.name')}</th><th>${tFn('transport.type')}</th><th>${tFn('transport.maxPalettes')}</th><th>${tFn('transport.maxJerrycans')}</th><th>${tFn('transport.fuelSupply')}</th><th>${tFn('common.notes')}</th></tr></thead>
		<tbody>${trailers.map(tr => `<tr class="${tr.trailerType === 'FUEL_TANKER' ? 'ft' : ''}"><td style="font-family:monospace;font-weight:bold">${tr.licensePlate}</td><td>${tr.name}</td><td>${getTrailerTypeDisplay(tr)}</td><td>${tr.maxPalettes || '-'}</td><td>${tr.maxJerrycans || '-'}</td><td>${tr.trailerType === 'FUEL_TANKER' && tr.fuelCapacity ? `${tr.fuelCapacity}L` : '-'}</td><td style="font-size:8px">${tr.notes || '-'}</td></tr>`).join('')}</tbody>
		</table>
	</div>
	</body></html>`;

	openPrintWindow(html);
}
