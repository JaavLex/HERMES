import type { TFunction } from 'i18next';
import { format } from 'date-fns';
import type { Personnel, SquadAssignment } from '../../types/personnel';

interface PrintArgs {
	sortedPersonnel: Personnel[];
	squadAssignments: Record<string, SquadAssignment>;
	RANKS: Record<string, string>;
	FUNCTIONS: Record<string, string>;
	t: TFunction;
}

export function printPersonnelRoster({
	sortedPersonnel,
	squadAssignments,
	RANKS,
	FUNCTIONS,
	t,
}: PrintArgs): void {
	const printDate = format(new Date(), 'dd MMM yyyy HH:mm');

	const getSquadLabel = (person: Personnel): string => {
		const info = squadAssignments[person.id];
		if (!info || info.type === 'none' || !info.squadName) return '-';
		let role = '';
		if (info.isPlatoonLeader) role = t('personnel.platoonLeader');
		else if (info.isHelper) role = t('personnel.helper');
		else if (info.isSquadLeader) role = t('personnel.squadLeader');
		else if (info.isActingSquadLeader) role = t('personnel.actingSquadLeader');
		return role ? `${info.squadName} (${role})` : info.squadName;
	};

	const rows = sortedPersonnel
		.map((person, index) => {
			const squadLabel = getSquadLabel(person);
			const licenses =
				(person.licenses ?? [])
					.map((l) => `<span class="badge badge-license">${l}</span>`)
					.join('') || '-';
			const restrictions = [
				person.weaponRestriction
					? `<span class="badge badge-restriction">${t('personnel.weapon')}</span>`
					: '',
				person.medicalExemption
					? `<span class="badge badge-restriction">${t('personnel.medical')}</span>`
					: '',
			]
				.filter(Boolean)
				.join('') || '-';

			return `
				<tr>
					<td>${index + 1}</td>
					<td>
						<strong>${person.lastName}, ${person.firstName}</strong>
						${person.notes ? `<div class="notes">${person.notes}</div>` : ''}
					</td>
					<td>${RANKS[person.rank] ?? person.rank}</td>
					<td>${FUNCTIONS[person.function] ?? person.function}</td>
					<td>${licenses}</td>
					<td>${squadLabel}</td>
					<td><span class="badge ${person.presence ? 'badge-present' : 'badge-absent'}">${
				person.presence ? t('personnel.presentLabel') : t('personnel.absentLabel')
			}</span></td>
					<td><span class="badge ${person.readiness === 'AVAILABLE' ? 'badge-available' : 'badge-busy'}">${
				person.readiness === 'AVAILABLE' ? t('personnel.availableLabel') : t('personnel.busyLabel')
			}</span></td>
					<td>${restrictions}</td>
				</tr>
			`;
		})
		.join('');

	const printContent = `
		<!DOCTYPE html>
		<html>
		<head>
			<title>Personnel Roster</title>
			<meta charset="utf-8">
			<style>
				@page { size: A4 landscape; margin: 10mm; }
				* { box-sizing: border-box; }
				body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.3; color: #000; font-size: 10px; }
				.header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px; }
				.header h1 { margin: 0; font-size: 18px; font-weight: bold; }
				.header .meta { text-align: right; font-size: 9px; color: #444; }
				.summary { display: flex; gap: 20px; margin-bottom: 12px; padding: 8px; background: #f5f5f5; border: 1px solid #ccc; font-size: 9px; }
				.summary-item { display: flex; gap: 4px; }
				.summary-item strong { color: #333; }
				table { width: 100%; border-collapse: collapse; font-size: 9px; }
				th, td { border: 1px solid #333; padding: 5px 6px; text-align: left; }
				th { background: #1e3a5f; color: white; font-weight: bold; font-size: 9px; }
				tr:nth-child(even) { background: #f9f9f9; }
				.badge { display: inline-block; padding: 1px 4px; border-radius: 3px; font-size: 8px; margin-right: 2px; }
				.badge-license { background: #4a5d23; color: white; }
				.badge-present { background: #166534; color: white; }
				.badge-absent { background: #991b1b; color: white; }
				.badge-available { background: #166534; color: white; }
				.badge-busy { background: #92400e; color: white; }
				.badge-restriction { background: #991b1b; color: white; }
				.notes { font-size: 8px; color: #666; font-style: italic; }
				@media print { body { margin: 0; padding: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
			</style>
		</head>
		<body>
			<div class="header">
				<h1>${t('personnel.roster')}</h1>
				<div class="meta">
					<div>HERMES</div>
					<div>${printDate}</div>
				</div>
			</div>
			<div class="summary">
				<div class="summary-item"><strong>${t('personnel.total')}:</strong> ${sortedPersonnel.length}</div>
				<div class="summary-item"><strong>${t('personnel.presentLabel')}:</strong> ${sortedPersonnel.filter((p) => p.presence).length}</div>
				<div class="summary-item"><strong>${t('personnel.absentLabel')}:</strong> ${sortedPersonnel.filter((p) => !p.presence).length}</div>
				<div class="summary-item"><strong>${t('personnel.availableLabel')}:</strong> ${sortedPersonnel.filter((p) => p.readiness === 'AVAILABLE').length}</div>
				<div class="summary-item"><strong>${t('personnel.busyLabel')}:</strong> ${sortedPersonnel.filter((p) => p.readiness === 'BUSY').length}</div>
				<div class="summary-item"><strong>${t('personnel.medical')}:</strong> ${sortedPersonnel.filter((p) => p.medicalExemption).length}</div>
				<div class="summary-item"><strong>${t('personnel.weaponRestriction')}:</strong> ${sortedPersonnel.filter((p) => p.weaponRestriction).length}</div>
			</div>
			<table>
				<thead>
					<tr>
						<th style="width: 5%">#</th>
						<th style="width: 15%">${t('personnel.name')}</th>
						<th style="width: 12%">${t('personnel.rank')}</th>
						<th style="width: 14%">${t('personnel.function')}</th>
						<th style="width: 10%">${t('personnel.licenses')}</th>
						<th style="width: 14%">${t('personnel.squad')}</th>
						<th style="width: 8%">${t('personnel.status')}</th>
						<th style="width: 8%">${t('personnel.readiness')}</th>
						<th style="width: 10%">${t('personnel.restrictions')}</th>
					</tr>
				</thead>
				<tbody>${rows}</tbody>
			</table>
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
