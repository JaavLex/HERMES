import type { TFunction } from 'i18next';
import { format } from 'date-fns';
import type { CommandSquad, Squad } from '../../types/org';
import type { Personnel } from '../../types/personnel';

interface LabelFns {
	rankAbbr: (rank: string) => string;
	functionAbbr: (func: string) => string;
	licenseLabel: (license: string) => string;
	restrictionBadge: (type: 'noWeapon' | 'medical') => string;
}

// ── Shared HTML builders ────────────────────────────────────────────────────

function personCardHtml(person: Personnel, role: string | undefined, fns: LabelFns): string {
	const { rankAbbr, functionAbbr, licenseLabel, restrictionBadge } = fns;
	const restrictions: string[] = [];
	if (person.weaponRestriction) restrictions.push(restrictionBadge('noWeapon'));
	if (person.medicalExemption) restrictions.push(restrictionBadge('medical'));

	return `
		<div class="person-card">
			<div class="person-main">
				<span class="rank">${rankAbbr(person.rank)}</span>
				<span class="name">${person.lastName} ${person.firstName}</span>
				${role ? `<span class="role">${role}</span>` : ''}
			</div>
			<div class="person-details">
				<span class="function">${functionAbbr(person.function)}</span>
				${(person.licenses ?? []).length > 0
					? `<span class="licenses">${(person.licenses ?? []).map(l => licenseLabel(l)).join(', ')}</span>`
					: ''}
				${restrictions.length > 0 ? `<span class="restrictions">${restrictions.join(' ')}</span>` : ''}
			</div>
		</div>
	`;
}

function openBlobWindow(html: string, width: number, height: number): void {
	const blob = new Blob([html], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const win = window.open(url, '_blank', `width=${width},height=${height},scrollbars=yes,resizable=yes`);
	if (win) {
		setTimeout(() => {
			win.print();
			URL.revokeObjectURL(url);
		}, 500);
	} else {
		URL.revokeObjectURL(url);
	}
}

// ── Full organigram print ───────────────────────────────────────────────────

const orgStyles = `
	@page { size: A4 landscape; margin: 8mm; }
	* { box-sizing: border-box; }
	body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.3; color: #000; font-size: 9px; }
	.header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 16px; }
	.header h1 { margin: 0 0 4px 0; font-size: 20px; }
	.header .meta { font-size: 10px; color: #444; }
	.organigram { display: flex; flex-direction: column; align-items: center; gap: 16px; }
	.command-squad { background: #f8f9fa; border: 3px solid #1e3a5f; border-radius: 8px; padding: 12px 20px; min-width: 320px; text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
	.command-squad h2 { margin: 0 0 10px 0; font-size: 14px; color: #1e3a5f; border-bottom: 2px solid #1e3a5f; padding-bottom: 6px; }
	.command-squad .person-card { background: white; border: 1px solid #1e3a5f; border-radius: 4px; padding: 8px 12px; margin: 6px 0; }
	.command-squad .person-main { display: flex; justify-content: center; gap: 8px; font-weight: bold; color: #000; }
	.command-squad .person-details { font-size: 8px; color: #444; margin-top: 3px; }
	.command-squad .role { background: #1e3a5f; color: white; padding: 2px 8px; border-radius: 3px; font-size: 8px; }
	.command-squad .helpers-section { margin-top: 10px; padding-top: 10px; border-top: 1px solid #ccc; }
	.command-squad .helpers-title { font-size: 10px; margin-bottom: 6px; color: #666; font-weight: bold; }
	.command-squad .helpers-grid { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
	.connection-line { width: 2px; height: 20px; background: #333; }
	.horizontal-line { height: 2px; background: #333; width: 80%; max-width: 600px; }
	.squads-container { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; width: 100%; }
	.squad-branch { display: flex; flex-direction: column; align-items: center; }
	.squad-connector { width: 2px; height: 12px; background: #333; }
	.squad-card { background: #f8f9fa; border: 2px solid #4a5d23; border-radius: 6px; padding: 10px; min-width: 180px; max-width: 220px; }
	.squad-card h3 { margin: 0 0 8px 0; font-size: 12px; color: #1e3a5f; text-align: center; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
	.squad-leader { background: #e8f5e9; border: 1px solid #4caf50; border-radius: 4px; padding: 6px; margin-bottom: 6px; }
	.squad-leader .section-title { font-size: 8px; color: #2e7d32; font-weight: bold; margin-bottom: 4px; }
	.squad-members { border-top: 1px dashed #ccc; padding-top: 6px; }
	.squad-members .section-title { font-size: 8px; color: #666; margin-bottom: 4px; }
	.person-card { background: white; border: 1px solid #ddd; border-radius: 3px; padding: 4px 6px; margin: 3px 0; }
	.person-main { display: flex; gap: 6px; align-items: center; }
	.rank { font-weight: bold; color: #1e3a5f; }
	.name { flex: 1; }
	.role { background: #e3f2fd; color: #1565c0; padding: 1px 4px; border-radius: 2px; font-size: 7px; }
	.person-details { font-size: 7px; color: #666; margin-top: 2px; display: flex; gap: 6px; flex-wrap: wrap; }
	.licenses { background: #4a5d23; color: white; padding: 1px 4px; border-radius: 2px; }
	.restrictions { color: #c62828; font-weight: bold; }
	.empty-slot { color: #999; font-style: italic; text-align: center; padding: 4px; }
	@media print { body { margin: 0; padding: 8px; print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
`;

export function printFullOrganigram(organigram: CommandSquad, fns: LabelFns): void {
	const date = format(new Date(), 'dd MMM yyyy HH:mm');
	const squadsHtml = organigram.squads.map(squad => `
		<div class="squad-branch">
			<div class="squad-connector"></div>
			<div class="squad-card">
				<h3>${squad.name}</h3>
				<div class="squad-leader">
					<div class="section-title">Squad Leader</div>
					${squad.squadLeader
						? personCardHtml(squad.squadLeader, squad.squadLeaderActing ? 'Act. Plt Ldr' : '', fns)
						: '<div class="empty-slot">Not assigned</div>'}
				</div>
				<div class="squad-members">
					<div class="section-title">Members (${squad.members.length})</div>
					${squad.members.length > 0
						? squad.members
								.map(m => m.personnel
									? personCardHtml(m.personnel, m.isActingSquadLeader ? 'Act. Sqd Ldr' : '', fns)
									: '')
								.join('')
						: '<div class="empty-slot">No members</div>'}
				</div>
			</div>
		</div>
	`).join('');

	const html = `<!DOCTYPE html><html><head><title>Platoon Organigram</title><meta charset="utf-8"><style>${orgStyles}</style></head>
	<body>
		<div class="header">
			<h1>Platoon Organigram</h1>
			<div class="meta">${date} • HERMES</div>
		</div>
		<div class="organigram">
			<div class="command-squad">
				<h2>Command Squad</h2>
				${organigram.platoonLeader
					? personCardHtml(organigram.platoonLeader, 'Platoon Leader', fns)
					: '<div class="empty-slot">No Platoon Leader</div>'}
				${organigram.helpers.length > 0 ? `
					<div class="helpers-section">
						<div class="helpers-title">Helpers</div>
						<div class="helpers-grid">
							${organigram.helpers.map(h => personCardHtml(h, 'Helper', fns)).join('')}
						</div>
					</div>` : ''}
			</div>
			<div class="connection-line"></div>
			<div class="horizontal-line"></div>
			<div class="squads-container">${squadsHtml}</div>
		</div>
	</body></html>`;

	openBlobWindow(html, 1200, 800);
}

// ── Single squad print ──────────────────────────────────────────────────────

const squadStyles = `
	@page { size: A4 portrait; margin: 12mm; }
	* { box-sizing: border-box; }
	body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.4; color: #000; font-size: 11px; }
	.header { text-align: center; border-bottom: 3px solid #4a5d23; padding-bottom: 12px; margin-bottom: 20px; }
	.header h1 { margin: 0 0 4px 0; font-size: 24px; color: #1e3a5f; }
	.header .meta { font-size: 11px; color: #666; }
	.stats { display: flex; justify-content: center; gap: 20px; margin-bottom: 20px; padding: 10px; background: #f5f5f5; border-radius: 6px; }
	.stat { text-align: center; }
	.stat-value { font-size: 20px; font-weight: bold; color: #1e3a5f; }
	.stat-label { font-size: 10px; color: #666; }
	.roster { border: 1px solid #ddd; border-radius: 6px; overflow: hidden; }
	.roster-header { background: #1e3a5f; color: white; padding: 10px; font-weight: bold; font-size: 12px; }
	table { width: 100%; border-collapse: collapse; }
	th { background: #4a5d23; color: white; padding: 8px 10px; text-align: left; font-size: 10px; }
	td { padding: 8px 10px; border-bottom: 1px solid #eee; }
	tr:nth-child(even) { background: #f9f9f9; }
	tr.leader { background: #e8f5e9; }
	.rank-cell { font-weight: bold; color: #1e3a5f; }
	.role-badge { display: inline-block; padding: 2px 6px; border-radius: 3px; font-size: 9px; font-weight: bold; }
	.role-leader { background: #4caf50; color: white; }
	.role-acting { background: #ff9800; color: white; }
	.role-member { background: #e0e0e0; color: #666; }
	.license-badge { display: inline-block; background: #4a5d23; color: white; padding: 1px 4px; border-radius: 2px; font-size: 8px; margin-right: 2px; }
	.restriction { color: #c62828; font-weight: bold; font-size: 9px; }
	@media print { body { margin: 0; padding: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
`;

export function printSquad(squad: Squad, platoonName: string, fns: LabelFns, t: TFunction): void {
	const { rankAbbr, functionAbbr, licenseLabel } = fns;
	const date = format(new Date(), 'dd MMM yyyy HH:mm');

	const allMembers = [
		...(squad.squadLeader
			? [{ person: squad.squadLeader, role: squad.squadLeaderActing ? 'Squad Leader (Acting Plt Ldr)' : 'Squad Leader' }]
			: []),
		...squad.members.filter(m => m.personnel).map(m => ({
			person: m.personnel!,
			role: m.isActingSquadLeader ? 'Acting Squad Leader' : 'Member',
		})),
	];

	const rows = allMembers.map((m, idx) => {
		const isLeader = m.role.includes('Leader');
		const licenseBadges = (m.person.licenses ?? [])
			.map(l => `<span class="license-badge">${licenseLabel(l)}</span>`)
			.join('') || '-';
		const restrictions = [
			m.person.weaponRestriction ? `<span class="restriction">${t('personnel.weapon')}</span>` : '',
			m.person.medicalExemption ? `<span class="restriction">${t('personnel.medical')}</span>` : '',
		].filter(Boolean).join(' ') || '-';

		return `<tr class="${isLeader ? 'leader' : ''}">
			<td>${idx + 1}</td>
			<td class="rank-cell">${rankAbbr(m.person.rank)}</td>
			<td><strong>${m.person.lastName}</strong> ${m.person.firstName}</td>
			<td><span class="role-badge ${m.role.includes('Squad Leader') ? 'role-leader' : m.role.includes('Acting') ? 'role-acting' : 'role-member'}">${m.role}</span></td>
			<td>${functionAbbr(m.person.function)}</td>
			<td>${licenseBadges}</td>
			<td>${restrictions}</td>
		</tr>`;
	}).join('');

	const html = `<!DOCTYPE html><html><head><title>Squad - ${squad.name}</title><meta charset="utf-8"><style>${squadStyles}</style></head>
	<body>
		<div class="header">
			<h1>${squad.name}</h1>
			<div class="meta">${date} • Part of ${platoonName}</div>
		</div>
		<div class="stats">
			<div class="stat"><div class="stat-value">${allMembers.length}</div><div class="stat-label">Total Personnel</div></div>
			<div class="stat"><div class="stat-value">${squad.squadLeader ? '1' : '0'}</div><div class="stat-label">Squad Leader</div></div>
			<div class="stat"><div class="stat-value">${squad.members.length}</div><div class="stat-label">Members</div></div>
		</div>
		<div class="roster">
			<div class="roster-header">Squad Roster</div>
			<table>
				<thead>
					<tr>
						<th style="width:8%">#</th>
						<th style="width:10%">Rank</th>
						<th style="width:22%">Name</th>
						<th style="width:15%">Role</th>
						<th style="width:18%">Function</th>
						<th style="width:12%">Licenses</th>
						<th style="width:15%">Restrictions</th>
					</tr>
				</thead>
				<tbody>${rows}</tbody>
			</table>
		</div>
	</body></html>`;

	openBlobWindow(html, 800, 600);
}

// ── Command squad print ─────────────────────────────────────────────────────

const commandStyles = `
	@page { size: A4 portrait; margin: 12mm; }
	* { box-sizing: border-box; }
	body { font-family: Arial, sans-serif; margin: 0; padding: 0; line-height: 1.4; color: #000; font-size: 11px; }
	.header { text-align: center; border-bottom: 3px solid #1e3a5f; padding-bottom: 12px; margin-bottom: 20px; }
	.header h1 { margin: 0 0 4px 0; font-size: 24px; color: #1e3a5f; }
	.header .meta { font-size: 11px; color: #666; }
	.stats { display: flex; justify-content: center; gap: 20px; margin-bottom: 20px; padding: 10px; background: #f5f5f5; border-radius: 6px; }
	.stat { text-align: center; }
	.stat-value { font-size: 20px; font-weight: bold; color: #1e3a5f; }
	.stat-label { font-size: 10px; color: #666; }
	.roster { border: 1px solid #ddd; border-radius: 6px; overflow: hidden; }
	.roster-header { background: #1e3a5f; color: white; padding: 10px; font-weight: bold; font-size: 12px; }
	table { width: 100%; border-collapse: collapse; }
	th { background: #4a5d23; color: white; padding: 8px 10px; text-align: left; font-size: 10px; }
	td { padding: 8px 10px; border-bottom: 1px solid #eee; }
	tr:nth-child(even) { background: #f9f9f9; }
	tr.leader { background: #e3f2fd; }
	.rank-cell { font-weight: bold; color: #1e3a5f; }
	.role-badge { display: inline-block; padding: 2px 6px; border-radius: 3px; font-size: 9px; font-weight: bold; }
	.role-leader { background: #1e3a5f; color: white; }
	.role-helper { background: #4a5d23; color: white; }
	.license-badge { display: inline-block; background: #4a5d23; color: white; padding: 1px 4px; border-radius: 2px; font-size: 8px; margin-right: 2px; }
	.restriction { color: #c62828; font-weight: bold; font-size: 9px; }
	@media print { body { margin: 0; padding: 0; print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
`;

export function printCommandSquad(organigram: CommandSquad, fns: LabelFns, t: TFunction): void {
	const { rankAbbr, functionAbbr, licenseLabel } = fns;
	const date = format(new Date(), 'dd MMM yyyy HH:mm');

	const allMembers = [
		...(organigram.platoonLeader ? [{ person: organigram.platoonLeader, role: 'Platoon Leader' }] : []),
		...organigram.helpers.map(h => ({ person: h, role: 'Helper' })),
	];

	const rows = allMembers.map((m, idx) => {
		const isLeader = m.role === 'Platoon Leader';
		const licenseBadges = (m.person.licenses ?? [])
			.map(l => `<span class="license-badge">${licenseLabel(l)}</span>`)
			.join('') || '-';
		const restrictions = [
			m.person.weaponRestriction ? `<span class="restriction">${t('personnel.weapon')}</span>` : '',
			m.person.medicalExemption ? `<span class="restriction">${t('personnel.medical')}</span>` : '',
		].filter(Boolean).join(' ') || '-';

		return `<tr class="${isLeader ? 'leader' : ''}">
			<td>${idx + 1}</td>
			<td class="rank-cell">${rankAbbr(m.person.rank)}</td>
			<td><strong>${m.person.lastName}</strong> ${m.person.firstName}</td>
			<td><span class="role-badge ${isLeader ? 'role-leader' : 'role-helper'}">${m.role}</span></td>
			<td>${functionAbbr(m.person.function)}</td>
			<td>${licenseBadges}</td>
			<td>${restrictions}</td>
		</tr>`;
	}).join('');

	const html = `<!DOCTYPE html><html><head><title>Command Squad</title><meta charset="utf-8"><style>${commandStyles}</style></head>
	<body>
		<div class="header">
			<h1>Command Squad</h1>
			<div class="meta">${date} • Platoon Organigram</div>
		</div>
		<div class="stats">
			<div class="stat"><div class="stat-value">${allMembers.length}</div><div class="stat-label">Total Personnel</div></div>
			<div class="stat"><div class="stat-value">${organigram.platoonLeader ? '1' : '0'}</div><div class="stat-label">Platoon Leader</div></div>
			<div class="stat"><div class="stat-value">${organigram.helpers.length}</div><div class="stat-label">Helpers</div></div>
		</div>
		<div class="roster">
			<div class="roster-header">Command Squad Roster</div>
			<table>
				<thead>
					<tr>
						<th style="width:8%">#</th>
						<th style="width:10%">Rank</th>
						<th style="width:25%">Name</th>
						<th style="width:15%">Role</th>
						<th style="width:17%">Function</th>
						<th style="width:12%">Licenses</th>
						<th style="width:13%">Restrictions</th>
					</tr>
				</thead>
				<tbody>${rows}</tbody>
			</table>
		</div>
	</body></html>`;

	openBlobWindow(html, 800, 600);
}
