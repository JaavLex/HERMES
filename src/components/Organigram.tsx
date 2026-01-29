import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
	Users,
	Plus,
	Trash2,
	ChevronDown,
	ChevronUp,
	Shield,
	Star,
	AlertTriangle,
	UserPlus,
	X,
	Check,
	Crown,
	User,
	Printer,
} from 'lucide-react';
import { format } from 'date-fns';

// Types
interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: 'SOLDIER' | 'CORPORAL' | 'SERGEANT' | 'STAFF_SERGEANT' | 'LIEUTENANT';
	function: 'LOGISTICS_HANDLER' | 'HEAVY_VEHICLE_DRIVER';
	licenses: string[];
	weaponRestriction: boolean;
	medicalExemption: boolean;
	presence: boolean;
}

interface SquadMember {
	id: string;
	personnelId: string;
	isActingSquadLeader: boolean;
	personnel?: Personnel;
}

interface Squad {
	id: string;
	name: string;
	order: number;
	squadLeaderId: string | null;
	squadLeaderActing: boolean;
	squadLeader?: Personnel;
	members: SquadMember[];
}

interface CommandSquad {
	id: string;
	name: string;
	platoonLeaderId: string | null;
	helperIds: string[];
	platoonLeader?: Personnel;
	helpers: Personnel[];
	squads: Squad[];
}

const RANKS: Record<string, string> = {
	SOLDIER: 'Sdt',
	CORPORAL: 'Cpl',
	SERGEANT: 'Sgt',
	STAFF_SERGEANT: 'SSgt',
	LIEUTENANT: 'Lt',
};

const FUNCTIONS: Record<string, string> = {
	LOGISTICS_HANDLER: 'Log Handler',
	HEAVY_VEHICLE_DRIVER: 'HV Driver',
};

const LICENSES: Record<string, string> = {
	CAR: 'Car',
	DURO: 'Duro',
	TRUCK: 'Truck',
};

// Translation-aware getters
const getRankAbbr = (rank: string, t: (key: string) => string): string => {
	return t(`personnel.rankAbbreviations.${rank}`) || RANKS[rank] || rank;
};

const getFunctionAbbr = (func: string, t: (key: string) => string): string => {
	return t(`personnel.functionAbbreviations.${func}`) || FUNCTIONS[func] || func;
};

const getLicenseAbbr = (license: string, t: (key: string) => string): string => {
	const translated = t(`personnel.licenseTypes.${license}`);
	// If translation key exists and is different from the key path, use it
	if (translated && !translated.includes('personnel.licenseTypes.')) {
		return translated;
	}
	return LICENSES[license] || license;
};

const getRestrictionBadge = (
	type: 'noWeapon' | 'medical',
	t: (key: string) => string
): string => {
	return t(`personnel.restrictionBadges.${type}`);
};

export default function Organigram() {
	const { t } = useTranslation();

	// Mobile detection
	const useMediaQuery = (query: string) => {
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
	};

	const isMobile = useMediaQuery('(max-width: 768px)');

	const [organigram, setOrganigram] = useState<CommandSquad | null>(null);
	const [availablePersonnel, setAvailablePersonnel] = useState<Personnel[]>([]);
	const [loading, setLoading] = useState(true);
	const [expandedSquads, setExpandedSquads] = useState<Set<string>>(new Set());
	const [editingSquadId, setEditingSquadId] = useState<string | null>(null);
	const [newSquadName, setNewSquadName] = useState('');
	const [showAddSquad, setShowAddSquad] = useState(false);
	const [selectingFor, setSelectingFor] = useState<{
		type: 'platoonLeader' | 'helper' | 'squadLeader' | 'member';
		squadId?: string;
	} | null>(null);

	useEffect(() => {
		fetchOrganigram();
		fetchAvailablePersonnel();
	}, []);

	const fetchOrganigram = async () => {
		try {
			const response = await fetch('/api/squads/organigram');
			if (response.ok) {
				const data = await response.json();
				setOrganigram(data);
				// Expand all squads by default
				setExpandedSquads(new Set(data.squads.map((s: Squad) => s.id)));
			}
		} catch (error) {
			console.error('Error fetching organigram:', error);
		} finally {
			setLoading(false);
		}
	};

	const fetchAvailablePersonnel = async () => {
		try {
			const response = await fetch('/api/squads/available-personnel');
			if (response.ok) {
				const data = await response.json();
				setAvailablePersonnel(data);
			}
		} catch (error) {
			console.error('Error fetching available personnel:', error);
		}
	};

	const toggleSquad = (squadId: string) => {
		setExpandedSquads(prev => {
			const next = new Set(prev);
			if (next.has(squadId)) {
				next.delete(squadId);
			} else {
				next.add(squadId);
			}
			return next;
		});
	};

	const updateCommandSquad = async (updates: {
		platoonLeaderId?: string;
		helperIds?: string[];
		name?: string;
	}) => {
		if (!organigram) return;
		try {
			await fetch(`/api/squads/command-squad/${organigram.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(updates),
			});
			fetchOrganigram();
			fetchAvailablePersonnel();
		} catch (error) {
			console.error('Error updating command squad:', error);
		}
	};

	const createSquad = async () => {
		if (!organigram || !newSquadName.trim()) return;
		try {
			await fetch('/api/squads/squads', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: newSquadName,
					commandSquadId: organigram.id,
				}),
			});
			setNewSquadName('');
			setShowAddSquad(false);
			fetchOrganigram();
		} catch (error) {
			console.error('Error creating squad:', error);
		}
	};

	const updateSquad = async (squadId: string, updates: Partial<Squad>) => {
		try {
			await fetch(`/api/squads/squads/${squadId}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(updates),
			});
			fetchOrganigram();
			fetchAvailablePersonnel();
		} catch (error) {
			console.error('Error updating squad:', error);
		}
	};

	const deleteSquad = async (squadId: string) => {
		if (!confirm(t('organigram.deleteSquadConfirm'))) return;
		try {
			await fetch(`/api/squads/squads/${squadId}`, { method: 'DELETE' });
			fetchOrganigram();
			fetchAvailablePersonnel();
		} catch (error) {
			console.error('Error deleting squad:', error);
		}
	};

	const addMemberToSquad = async (squadId: string, personnelId: string) => {
		try {
			await fetch(`/api/squads/squads/${squadId}/members`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ personnelId }),
			});
			setSelectingFor(null);
			fetchOrganigram();
			fetchAvailablePersonnel();
		} catch (error) {
			console.error('Error adding member:', error);
		}
	};

	const updateMember = async (
		memberId: string,
		updates: { isActingSquadLeader: boolean }
	) => {
		try {
			await fetch(`/api/squads/squad-members/${memberId}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(updates),
			});
			fetchOrganigram();
		} catch (error) {
			console.error('Error updating member:', error);
		}
	};

	const removeMember = async (memberId: string) => {
		try {
			await fetch(`/api/squads/squad-members/${memberId}`, { method: 'DELETE' });
			fetchOrganigram();
			fetchAvailablePersonnel();
		} catch (error) {
			console.error('Error removing member:', error);
		}
	};

	const selectPerson = (personnel: Personnel) => {
		if (!selectingFor || !organigram) return;

		if (selectingFor.type === 'platoonLeader') {
			updateCommandSquad({ platoonLeaderId: personnel.id });
		} else if (selectingFor.type === 'helper') {
			// Add to helpers array
			const newHelperIds = [...organigram.helperIds, personnel.id];
			updateCommandSquad({ helperIds: newHelperIds });
		} else if (selectingFor.type === 'squadLeader' && selectingFor.squadId) {
			updateSquad(selectingFor.squadId, { squadLeaderId: personnel.id });
		} else if (selectingFor.type === 'member' && selectingFor.squadId) {
			addMemberToSquad(selectingFor.squadId, personnel.id);
		}
		setSelectingFor(null);
	};

	const removeHelper = (helperId: string) => {
		if (!organigram) return;
		const newHelperIds = organigram.helperIds.filter(id => id !== helperId);
		updateCommandSquad({ helperIds: newHelperIds });
	};

	// Generate person HTML for print
	const getPersonHTML = (person: Personnel, role?: string) => {
		const restrictions = [];
		if (person.weaponRestriction)
			restrictions.push(getRestrictionBadge('noWeapon', t));
		if (person.medicalExemption)
			restrictions.push(getRestrictionBadge('medical', t));

		return `
			<div class="person-card">
				<div class="person-main">
					<span class="rank">${getRankAbbr(person.rank, t)}</span>
					<span class="name">${person.lastName} ${person.firstName}</span>
					${role ? `<span class="role">${role}</span>` : ''}
				</div>
				<div class="person-details">
					<span class="function">${getFunctionAbbr(person.function, t)}</span>
					${
						person.licenses.length > 0
							? `<span class="licenses">${person.licenses
									.map(l => getLicenseAbbr(l, t))
									.join(', ')}</span>`
							: ''
					}
					${
						restrictions.length > 0
							? `<span class="restrictions">${restrictions.join(' ')}</span>`
							: ''
					}
				</div>
			</div>
		`;
	};

	// Print whole organigram
	const handlePrintAll = () => {
		if (!organigram) return;

		const printWindow = window.open('', '_blank', 'width=1200,height=800');
		if (!printWindow) return;

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Platoon Organigram</title>
				<meta charset="utf-8">
				<style>
					@page {
						size: A4 landscape;
						margin: 8mm;
					}
					
					* { box-sizing: border-box; }
					
					body { 
						font-family: Arial, sans-serif; 
						margin: 0; 
						padding: 0;
						line-height: 1.3;
						color: #000;
						font-size: 9px;
					}
					
					.header { 
						text-align: center;
						border-bottom: 2px solid #000; 
						padding-bottom: 8px; 
						margin-bottom: 16px;
					}
					
					.header h1 { 
						margin: 0 0 4px 0; 
						font-size: 20px;
					}
					
					.header .meta {
						font-size: 10px;
						color: #444;
					}
					
					.organigram {
						display: flex;
						flex-direction: column;
						align-items: center;
						gap: 16px;
					}
					
					/* Command Squad - Top of hierarchy */
					.command-squad {
						background: #f8f9fa;
						border: 3px solid #1e3a5f;
						border-radius: 8px;
						padding: 12px 20px;
						min-width: 320px;
						text-align: center;
						box-shadow: 0 4px 12px rgba(0,0,0,0.15);
					}
					
					.command-squad h2 {
						margin: 0 0 10px 0;
						font-size: 14px;
						color: #1e3a5f;
						border-bottom: 2px solid #1e3a5f;
						padding-bottom: 6px;
					}
					
					.command-squad .person-card {
						background: white;
						border: 1px solid #1e3a5f;
						border-radius: 4px;
						padding: 8px 12px;
						margin: 6px 0;
					}
					
					.command-squad .person-main {
						display: flex;
						justify-content: center;
						gap: 8px;
						font-weight: bold;
						color: #000;
					}
					
					.command-squad .person-details {
						font-size: 8px;
						color: #444;
						margin-top: 3px;
					}
					
					.command-squad .role {
						background: #1e3a5f;
						color: white;
						padding: 2px 8px;
						border-radius: 3px;
						font-size: 8px;
					}
					
					.command-squad .helpers-section {
						margin-top: 10px;
						padding-top: 10px;
						border-top: 1px solid #ccc;
					}
					
					.command-squad .helpers-title {
						font-size: 10px;
						margin-bottom: 6px;
						color: #666;
						font-weight: bold;
					}
					
					.command-squad .helpers-grid {
						display: flex;
						flex-wrap: wrap;
						gap: 6px;
						justify-content: center;
					}
					
					/* Connection line from command to squads */
					.connection-line {
						width: 2px;
						height: 20px;
						background: #333;
					}
					
					.horizontal-line {
						height: 2px;
						background: #333;
						width: 80%;
						max-width: 600px;
					}
					
					/* Squads row */
					.squads-container {
						display: flex;
						justify-content: center;
						gap: 12px;
						flex-wrap: wrap;
						width: 100%;
					}
					
					.squad-branch {
						display: flex;
						flex-direction: column;
						align-items: center;
					}
					
					.squad-connector {
						width: 2px;
						height: 12px;
						background: #333;
					}
					
					.squad-card {
						background: #f8f9fa;
						border: 2px solid #4a5d23;
						border-radius: 6px;
						padding: 10px;
						min-width: 180px;
						max-width: 220px;
					}
					
					.squad-card h3 {
						margin: 0 0 8px 0;
						font-size: 12px;
						color: #1e3a5f;
						text-align: center;
						border-bottom: 1px solid #ddd;
						padding-bottom: 4px;
					}
					
					.squad-leader {
						background: #e8f5e9;
						border: 1px solid #4caf50;
						border-radius: 4px;
						padding: 6px;
						margin-bottom: 6px;
					}
					
					.squad-leader .section-title {
						font-size: 8px;
						color: #2e7d32;
						font-weight: bold;
						margin-bottom: 4px;
					}
					
					.squad-members {
						border-top: 1px dashed #ccc;
						padding-top: 6px;
					}
					
					.squad-members .section-title {
						font-size: 8px;
						color: #666;
						margin-bottom: 4px;
					}
					
					.person-card {
						background: white;
						border: 1px solid #ddd;
						border-radius: 3px;
						padding: 4px 6px;
						margin: 3px 0;
					}
					
					.person-main {
						display: flex;
						gap: 6px;
						align-items: center;
					}
					
					.rank {
						font-weight: bold;
						color: #1e3a5f;
					}
					
					.name {
						flex: 1;
					}
					
					.role {
						background: #e3f2fd;
						color: #1565c0;
						padding: 1px 4px;
						border-radius: 2px;
						font-size: 7px;
					}
					
					.person-details {
						font-size: 7px;
						color: #666;
						margin-top: 2px;
						display: flex;
						gap: 6px;
						flex-wrap: wrap;
					}
					
					.licenses {
						background: #4a5d23;
						color: white;
						padding: 1px 4px;
						border-radius: 2px;
					}
					
					.restrictions {
						color: #c62828;
						font-weight: bold;
					}
					
					.empty-slot {
						color: #999;
						font-style: italic;
						text-align: center;
						padding: 4px;
					}
					
					@media print {
						body { 
							margin: 0; 
							padding: 8px;
							print-color-adjust: exact;
							-webkit-print-color-adjust: exact;
						}
					}
				</style>
			</head>
			<body>
				<div class="header">
					<h1>Platoon Organigram</h1>
					<div class="meta">${format(new Date(), 'dd MMM yyyy HH:mm')} • HERMES</div>
				</div>
				
				<div class="organigram">
					<!-- Command Squad -->
					<div class="command-squad">
						<h2>Command Squad</h2>
						${
							organigram.platoonLeader
								? getPersonHTML(organigram.platoonLeader, 'Platoon Leader')
								: '<div class="empty-slot">No Platoon Leader</div>'
						}
						${
							organigram.helpers.length > 0
								? `
							<div class="helpers-section">
								<div class="helpers-title">Helpers</div>
								<div class="helpers-grid">
									${organigram.helpers.map(h => getPersonHTML(h, 'Helper')).join('')}
								</div>
							</div>
						`
								: ''
						}
					</div>
					
					<!-- Connection lines -->
					<div class="connection-line"></div>
					<div class="horizontal-line"></div>
					
					<!-- Squads -->
					<div class="squads-container">
						${organigram.squads
							.map(
								squad => `
							<div class="squad-branch">
								<div class="squad-connector"></div>
								<div class="squad-card">
									<h3>${squad.name}</h3>
									<div class="squad-leader">
										<div class="section-title">Squad Leader</div>
										${
											squad.squadLeader
												? getPersonHTML(
														squad.squadLeader,
														squad.squadLeaderActing ? 'Act. Plt Ldr' : ''
												  )
												: '<div class="empty-slot">Not assigned</div>'
										}
									</div>
									<div class="squad-members">
										<div class="section-title">Members (${squad.members.length})</div>
										${
											squad.members.length > 0
												? squad.members
														.map(m =>
															m.personnel
																? getPersonHTML(
																		m.personnel,
																		m.isActingSquadLeader ? 'Act. Sqd Ldr' : ''
																  )
																: ''
														)
														.join('')
												: '<div class="empty-slot">No members</div>'
										}
									</div>
								</div>
							</div>
						`
							)
							.join('')}
					</div>
				</div>
				
				<script>
					setTimeout(function() { window.print(); }, 300);
				<\/script>
			</body>
			</html>
		`;

		printWindow.document.write(printContent);
		printWindow.document.close();
	};

	// Print single squad
	const handlePrintSquad = (squad: Squad) => {
		if (!organigram) return;

		const printWindow = window.open('', '_blank', 'width=800,height=600');
		if (!printWindow) return;

		const allMembers = [
			...(squad.squadLeader
				? [
						{
							person: squad.squadLeader,
							role: squad.squadLeaderActing
								? 'Squad Leader (Acting Plt Ldr)'
								: 'Squad Leader',
						},
				  ]
				: []),
			...squad.members
				.filter(m => m.personnel)
				.map(m => ({
					person: m.personnel!,
					role: m.isActingSquadLeader ? 'Acting Squad Leader' : 'Member',
				})),
		];

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Squad - ${squad.name}</title>
				<meta charset="utf-8">
				<style>
					@page {
						size: A4 portrait;
						margin: 12mm;
					}
					
					* { box-sizing: border-box; }
					
					body { 
						font-family: Arial, sans-serif; 
						margin: 0; 
						padding: 0;
						line-height: 1.4;
						color: #000;
						font-size: 11px;
					}
					
					.header { 
						text-align: center;
						border-bottom: 3px solid #4a5d23; 
						padding-bottom: 12px; 
						margin-bottom: 20px;
					}
					
					.header h1 { 
						margin: 0 0 4px 0; 
						font-size: 24px;
						color: #1e3a5f;
					}
					
					.header .meta {
						font-size: 11px;
						color: #666;
					}
					
					.stats {
						display: flex;
						justify-content: center;
						gap: 20px;
						margin-bottom: 20px;
						padding: 10px;
						background: #f5f5f5;
						border-radius: 6px;
					}
					
					.stat {
						text-align: center;
					}
					
					.stat-value {
						font-size: 20px;
						font-weight: bold;
						color: #1e3a5f;
					}
					
					.stat-label {
						font-size: 10px;
						color: #666;
					}
					
					.roster {
						border: 1px solid #ddd;
						border-radius: 6px;
						overflow: hidden;
					}
					
					.roster-header {
						background: #1e3a5f;
						color: white;
						padding: 10px;
						font-weight: bold;
						font-size: 12px;
					}
					
					table {
						width: 100%;
						border-collapse: collapse;
					}
					
					th {
						background: #4a5d23;
						color: white;
						padding: 8px 10px;
						text-align: left;
						font-size: 10px;
					}
					
					td {
						padding: 8px 10px;
						border-bottom: 1px solid #eee;
					}
					
					tr:nth-child(even) {
						background: #f9f9f9;
					}
					
					tr.leader {
						background: #e8f5e9;
					}
					
					.rank-cell {
						font-weight: bold;
						color: #1e3a5f;
					}
					
					.role-badge {
						display: inline-block;
						padding: 2px 6px;
						border-radius: 3px;
						font-size: 9px;
						font-weight: bold;
					}
					
					.role-leader {
						background: #4caf50;
						color: white;
					}
					
					.role-acting {
						background: #ff9800;
						color: white;
					}
					
					.role-member {
						background: #e0e0e0;
						color: #666;
					}
					
					.license-badge {
						display: inline-block;
						background: #4a5d23;
						color: white;
						padding: 1px 4px;
						border-radius: 2px;
						font-size: 8px;
						margin-right: 2px;
					}
					
					.restriction {
						color: #c62828;
						font-weight: bold;
						font-size: 9px;
					}
					
					@media print {
						body { 
							margin: 0; 
							padding: 0;
							print-color-adjust: exact;
							-webkit-print-color-adjust: exact;
						}
					}
				</style>
			</head>
			<body>
				<div class="header">
					<h1>${squad.name}</h1>
					<div class="meta">${format(new Date(), 'dd MMM yyyy HH:mm')} • Part of ${
			organigram.name
		}</div>
				</div>
				
				<div class="stats">
					<div class="stat">
						<div class="stat-value">${allMembers.length}</div>
						<div class="stat-label">Total Personnel</div>
					</div>
					<div class="stat">
						<div class="stat-value">${squad.squadLeader ? '1' : '0'}</div>
						<div class="stat-label">Squad Leader</div>
					</div>
					<div class="stat">
						<div class="stat-value">${squad.members.length}</div>
						<div class="stat-label">Members</div>
					</div>
				</div>
				
				<div class="roster">
					<div class="roster-header">Squad Roster</div>
					<table>
						<thead>
							<tr>
								<th style="width: 8%">#</th>
								<th style="width: 10%">Rank</th>
								<th style="width: 22%">Name</th>
								<th style="width: 15%">Role</th>
								<th style="width: 18%">Function</th>
								<th style="width: 12%">Licenses</th>
								<th style="width: 15%">Restrictions</th>
							</tr>
						</thead>
						<tbody>
							${allMembers
								.map(
									(m, idx) => `
								<tr class="${m.role.includes('Leader') ? 'leader' : ''}">
									<td>${idx + 1}</td>
									<td class="rank-cell">${getRankAbbr(m.person.rank, t)}</td>
									<td><strong>${m.person.lastName}</strong> ${m.person.firstName}</td>
									<td>
										<span class="role-badge ${
											m.role.includes('Squad Leader')
												? 'role-leader'
												: m.role.includes('Acting')
												? 'role-acting'
												: 'role-member'
										}">
											${m.role}
										</span>
									</td>
									<td>${getFunctionAbbr(m.person.function, t)}</td>
									<td>${
										m.person.licenses
											.map(
												l =>
													`<span class="license-badge">${getLicenseAbbr(
														l,
														t
													)}</span>`
											)
											.join('') || '-'
									}</td>
									<td>
										${m.person.weaponRestriction ? '<span class="restriction">No Weapon</span>' : ''}
										${m.person.medicalExemption ? '<span class="restriction">Medical</span>' : ''}
										${!m.person.weaponRestriction && !m.person.medicalExemption ? '-' : ''}
									</td>
								</tr>
							`
								)
								.join('')}
						</tbody>
					</table>
				</div>
				
				<script>
					setTimeout(function() { window.print(); }, 300);
				<\/script>
			</body>
			</html>
		`;

		printWindow.document.write(printContent);
		printWindow.document.close();
	};

	// Print command squad only
	const handlePrintCommandSquad = () => {
		if (!organigram) return;

		const printWindow = window.open('', '_blank', 'width=800,height=600');
		if (!printWindow) return;

		const allMembers = [
			...(organigram.platoonLeader
				? [{ person: organigram.platoonLeader, role: 'Platoon Leader' }]
				: []),
			...organigram.helpers.map(h => ({ person: h, role: 'Helper' })),
		];

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Command Squad</title>
				<meta charset="utf-8">
				<style>
					@page {
						size: A4 portrait;
						margin: 12mm;
					}
					
					* { box-sizing: border-box; }
					
					body { 
						font-family: Arial, sans-serif; 
						margin: 0; 
						padding: 0;
						line-height: 1.4;
						color: #000;
						font-size: 11px;
					}
					
					.header { 
						text-align: center;
						border-bottom: 3px solid #1e3a5f; 
						padding-bottom: 12px; 
						margin-bottom: 20px;
					}
					
					.header h1 { 
						margin: 0 0 4px 0; 
						font-size: 24px;
						color: #1e3a5f;
					}
					
					.header .meta {
						font-size: 11px;
						color: #666;
					}
					
					.stats {
						display: flex;
						justify-content: center;
						gap: 20px;
						margin-bottom: 20px;
						padding: 10px;
						background: #f5f5f5;
						border-radius: 6px;
					}
					
					.stat {
						text-align: center;
					}
					
					.stat-value {
						font-size: 20px;
						font-weight: bold;
						color: #1e3a5f;
					}
					
					.stat-label {
						font-size: 10px;
						color: #666;
					}
					
					.roster {
						border: 1px solid #ddd;
						border-radius: 6px;
						overflow: hidden;
					}
					
					.roster-header {
						background: #1e3a5f;
						color: white;
						padding: 10px;
						font-weight: bold;
						font-size: 12px;
					}
					
					table {
						width: 100%;
						border-collapse: collapse;
					}
					
					th {
						background: #4a5d23;
						color: white;
						padding: 8px 10px;
						text-align: left;
						font-size: 10px;
					}
					
					td {
						padding: 8px 10px;
						border-bottom: 1px solid #eee;
					}
					
					tr:nth-child(even) {
						background: #f9f9f9;
					}
					
					tr.leader {
						background: #e3f2fd;
					}
					
					.rank-cell {
						font-weight: bold;
						color: #1e3a5f;
					}
					
					.role-badge {
						display: inline-block;
						padding: 2px 6px;
						border-radius: 3px;
						font-size: 9px;
						font-weight: bold;
					}
					
					.role-leader {
						background: #1e3a5f;
						color: white;
					}
					
					.role-helper {
						background: #4a5d23;
						color: white;
					}
					
					.license-badge {
						display: inline-block;
						background: #4a5d23;
						color: white;
						padding: 1px 4px;
						border-radius: 2px;
						font-size: 8px;
						margin-right: 2px;
					}
					
					.restriction {
						color: #c62828;
						font-weight: bold;
						font-size: 9px;
					}
					
					@media print {
						body { 
							margin: 0; 
							padding: 0;
							print-color-adjust: exact;
							-webkit-print-color-adjust: exact;
						}
					}
				</style>
			</head>
			<body>
				<div class="header">
					<h1>👑 Command Squad</h1>
					<div class="meta">${format(
						new Date(),
						'dd MMM yyyy HH:mm'
					)} • Platoon Organigram</div>
				</div>
				
				<div class="stats">
					<div class="stat">
						<div class="stat-value">${allMembers.length}</div>
						<div class="stat-label">Total Personnel</div>
					</div>
					<div class="stat">
						<div class="stat-value">${organigram.platoonLeader ? '1' : '0'}</div>
						<div class="stat-label">Platoon Leader</div>
					</div>
					<div class="stat">
						<div class="stat-value">${organigram.helpers.length}</div>
						<div class="stat-label">Helpers</div>
					</div>
				</div>
				
				<div class="roster">
					<div class="roster-header">Command Squad Roster</div>
					<table>
						<thead>
							<tr>
								<th style="width: 8%">#</th>
								<th style="width: 10%">Rank</th>
								<th style="width: 25%">Name</th>
								<th style="width: 15%">Role</th>
								<th style="width: 17%">Function</th>
								<th style="width: 12%">Licenses</th>
								<th style="width: 13%">Restrictions</th>
							</tr>
						</thead>
						<tbody>
							${allMembers
								.map((m, idx) => {
									const isLeader = m.role === 'Platoon Leader';
									const licenseBadges =
										m.person.licenses
											.map(
												l =>
													'<span class="license-badge">' +
													getLicenseAbbr(l, t) +
													'</span>'
											)
											.join('') || '-';
									const restrictions =
										[
											m.person.weaponRestriction
												? '<span class="restriction">' +
												  getRestrictionBadge('noWeapon', t) +
												  '</span>'
												: '',
											m.person.medicalExemption
												? '<span class="restriction">' +
												  getRestrictionBadge('medical', t) +
												  '</span>'
												: '',
										]
											.filter(Boolean)
											.join(' ') || '-';

									return (
										'<tr class="' +
										(isLeader ? 'leader' : '') +
										'">' +
										'<td>' +
										(idx + 1) +
										'</td>' +
										'<td class="rank-cell">' +
										getRankAbbr(m.person.rank, t) +
										'</td>' +
										'<td><strong>' +
										m.person.lastName +
										'</strong> ' +
										m.person.firstName +
										'</td>' +
										'<td><span class="role-badge ' +
										(isLeader ? 'role-leader' : 'role-helper') +
										'">' +
										m.role +
										'</span></td>' +
										'<td>' +
										getFunctionAbbr(m.person.function, t) +
										'</td>' +
										'<td>' +
										licenseBadges +
										'</td>' +
										'<td>' +
										restrictions +
										'</td>' +
										'</tr>'
									);
								})
								.join('')}
						</tbody>
					</table>
				</div>
				
				<script>
					setTimeout(function() { window.print(); }, 300);
				<\/script>
			</body>
			</html>
		`;

		printWindow.document.write(printContent);
		printWindow.document.close();
	};

	const PersonnelBadge = ({
		person,
		showDetails = false,
	}: {
		person: Personnel;
		showDetails?: boolean;
	}) => (
		<div className="personnel-badge">
			<div className="personnel-badge-main">
				<span className="personnel-rank">{getRankAbbr(person.rank, t)}</span>
				<span className="personnel-name">
					{person.lastName} {person.firstName}
				</span>
			</div>
			{showDetails && (
				<div className="personnel-badge-details">
					<span className="personnel-function">
						{getFunctionAbbr(person.function, t)}
					</span>
					{person.licenses.length > 0 && (
						<span className="personnel-licenses">
							{person.licenses.map(l => getLicenseAbbr(l, t)).join(', ')}
						</span>
					)}
					{person.weaponRestriction && (
						<span
							className="weapon-restriction-badge"
							title={t('personnel.weaponRestriction')}
						>
							<AlertTriangle size={12} /> {getRestrictionBadge('noWeapon', t)}
						</span>
					)}
					{person.medicalExemption && (
						<span className="med-badge" title={t('personnel.medicalExemption')}>
							{getRestrictionBadge('medical', t)}
						</span>
					)}
				</div>
			)}
		</div>
	);

	const PersonnelSelector = ({
		onSelect,
		onCancel,
		excludeIds = [],
	}: {
		onSelect: (p: Personnel) => void;
		onCancel: () => void;
		excludeIds?: string[];
	}) => {
		const filtered = availablePersonnel.filter(p => !excludeIds.includes(p.id));

		return (
			<div className="personnel-selector-overlay" onClick={onCancel}>
				<div className="personnel-selector" onClick={e => e.stopPropagation()}>
					<div className="personnel-selector-header">
						<h3>{t('organigram.selectPersonnel')}</h3>
						<button className="btn-icon" onClick={onCancel}>
							<X size={18} />
						</button>
					</div>
					<div className="personnel-selector-list">
						{filtered.length === 0 ? (
							<p className="no-personnel">{t('organigram.noAvailablePersonnel')}</p>
						) : (
							filtered.map(person => (
								<button
									key={person.id}
									className="personnel-option"
									onClick={() => onSelect(person)}
								>
									<div className="personnel-option-main">
										<span className="option-rank">
											{getRankAbbr(person.rank, t)}
										</span>
										<span className="option-name">
											{person.lastName} {person.firstName}
										</span>
									</div>
									<div className="personnel-option-details">
										<span className="option-function">
											{getFunctionAbbr(person.function, t)}
										</span>
										<span className="option-licenses">
											{person.licenses.map(l => getLicenseAbbr(l, t)).join(', ') ||
												t('personnel.noLicenses')}
										</span>
										{person.weaponRestriction && (
											<span
												className="weapon-restriction-indicator"
												title={t('personnel.weaponRestriction')}
											>
												<AlertTriangle size={12} />{' '}
												{getRestrictionBadge('noWeapon', t)}
											</span>
										)}
										{person.medicalExemption && (
											<span
												className="med-indicator"
												title={t('personnel.medicalExemption')}
											>
												{getRestrictionBadge('medical', t)}
											</span>
										)}
									</div>
								</button>
							))
						)}
					</div>
				</div>
			</div>
		);
	};

	if (loading) {
		return <div className="loading-state">{t('common.loading')}...</div>;
	}

	if (!organigram) {
		return <div className="error-state">{t('errors.loadFailed')}</div>;
	}

	return (
		<div className="organigram-container">
			<div
				className="page-header"
				style={isMobile ? { flexDirection: 'column', alignItems: 'flex-start' } : {}}
			>
				<div className="header-left">
					<Users size={isMobile ? 20 : 24} />
					<h1 style={isMobile ? { fontSize: '1.25rem' } : {}}>
						{t('organigram.title')}
					</h1>
				</div>
				<div
					className="header-stats"
					style={
						isMobile ? { width: '100%', flexWrap: 'wrap', fontSize: '0.8rem' } : {}
					}
				>
					{!isMobile && (
						<button
							className="btn btn-secondary"
							onClick={handlePrintAll}
							title={t('organigram.printOrganigram')}
							style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
						>
							<Printer size={14} />
							{t('organigram.printAll')}
						</button>
					)}
					<div
						className="stat-badge"
						style={isMobile ? { padding: '6px 10px', fontSize: '0.75rem' } : {}}
					>
						<Shield size={isMobile ? 12 : 14} />
						{organigram.squads.length} {t('organigram.groups')}
					</div>
					<div
						className="stat-badge"
						style={isMobile ? { padding: '6px 10px', fontSize: '0.75rem' } : {}}
					>
						<Users size={isMobile ? 12 : 14} />
						{organigram.squads.reduce(
							(acc, s) => acc + s.members.length + (s.squadLeader ? 1 : 0),
							0
						) +
							(organigram.platoonLeader ? 1 : 0) +
							organigram.helpers.length}{' '}
						{t('organigram.assigned')}
					</div>
					<div
						className="stat-badge available"
						style={isMobile ? { padding: '6px 10px', fontSize: '0.75rem' } : {}}
					>
						<User size={isMobile ? 12 : 14} />
						{availablePersonnel.length} {t('organigram.available')}
					</div>
				</div>
			</div>

			{/* Command Squad */}
			<div
				className="command-squad-card"
				style={isMobile ? { padding: '16px' } : {}}
			>
				<div className="command-squad-header">
					<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<Crown size={isMobile ? 16 : 20} />
						<h2 style={isMobile ? { fontSize: '1rem' } : {}}>
							{t('organigram.commandSquad')}
						</h2>
					</div>
					{!isMobile && (
						<button
							className="btn-icon-small"
							onClick={handlePrintCommandSquad}
							title={t('organigram.printOrganigram')}
						>
							<Printer size={14} />
						</button>
					)}
				</div>
				<div
					className="command-squad-content"
					style={isMobile ? { gridTemplateColumns: '1fr', gap: '12px' } : {}}
				>
					{/* Platoon Leader */}
					<div className="command-role">
						<div className="role-header">
							<span className="role-title">{t('organigram.platoonLeader')}</span>
						</div>
						{organigram.platoonLeader ? (
							<div className="role-person">
								<PersonnelBadge person={organigram.platoonLeader} showDetails />
								<button
									className="btn-icon-small danger"
									onClick={() => updateCommandSquad({ platoonLeaderId: '' })}
									title={t('common.remove')}
								>
									<X size={14} />
								</button>
							</div>
						) : (
							<button
								className="btn-assign"
								onClick={() => setSelectingFor({ type: 'platoonLeader' })}
							>
								<UserPlus size={14} />
								{t('organigram.assignSquadLeader')}
							</button>
						)}
					</div>

					{/* Helpers */}
					<div className="command-role helpers-section">
						<div className="role-header">
							<span className="role-title">{t('organigram.helpers')}</span>
							<button
								className="btn-add-helper"
								onClick={() => setSelectingFor({ type: 'helper' })}
							>
								<Plus size={14} />
								{t('organigram.addHelper')}
							</button>
						</div>
						{organigram.helpers.length > 0 ? (
							<div className="helpers-list">
								{organigram.helpers.map(helper => (
									<div key={helper.id} className="role-person">
										<PersonnelBadge person={helper} showDetails />
										<button
											className="btn-icon-small danger"
											onClick={() => removeHelper(helper.id)}
											title="Remove"
										>
											<X size={14} />
										</button>
									</div>
								))}
							</div>
						) : (
							<p className="no-helpers">No helpers assigned</p>
						)}
					</div>
				</div>
			</div>

			{/* Squads */}
			<div className="squads-section">
				<div
					className="squads-header"
					style={
						isMobile
							? { flexDirection: 'column', alignItems: 'stretch', gap: '12px' }
							: {}
					}
				>
					<h2 style={isMobile ? { fontSize: '1.1rem' } : {}}>
						{t('organigram.squads')}
					</h2>
					{!showAddSquad ? (
						<button
							className="btn-primary"
							onClick={() => setShowAddSquad(true)}
							style={isMobile ? { width: '100%', justifyContent: 'center' } : {}}
						>
							<Plus size={16} />
							{t('organigram.addSquad')}
						</button>
					) : (
						<div
							className="add-squad-form"
							style={isMobile ? { width: '100%' } : {}}
						>
							<input
								type="text"
								placeholder={t('organigram.squadNamePlaceholder')}
								value={newSquadName}
								onChange={e => setNewSquadName(e.target.value)}
								onKeyDown={e => e.key === 'Enter' && createSquad()}
								autoFocus
								style={isMobile ? { flex: 1 } : {}}
							/>
							<button className="btn-icon success" onClick={createSquad}>
								<Check size={16} />
							</button>
							<button
								className="btn-icon"
								onClick={() => {
									setShowAddSquad(false);
									setNewSquadName('');
								}}
							>
								<X size={16} />
							</button>
						</div>
					)}
				</div>

				<div className="squads-grid">
					{organigram.squads.map(squad => (
						<div key={squad.id} className="squad-card">
							<div className="squad-header" onClick={() => toggleSquad(squad.id)}>
								<div className="squad-title">
									{editingSquadId === squad.id ? (
										<input
											type="text"
											defaultValue={squad.name}
											onBlur={e => {
												updateSquad(squad.id, { name: e.target.value });
												setEditingSquadId(null);
											}}
											onKeyDown={e => {
												if (e.key === 'Enter') {
													updateSquad(squad.id, {
														name: (e.target as HTMLInputElement).value,
													});
													setEditingSquadId(null);
												}
											}}
											onClick={e => e.stopPropagation()}
											autoFocus
										/>
									) : (
										<h3
											onDoubleClick={e => {
												e.stopPropagation();
												setEditingSquadId(squad.id);
											}}
										>
											{squad.name}
										</h3>
									)}
									<span className="member-count">
										{squad.members.length + (squad.squadLeader ? 1 : 0)}{' '}
										{t('organigram.members').toLowerCase()}
									</span>
								</div>
								<div className="squad-actions">
									<button
										className="btn-icon-small"
										onClick={e => {
											e.stopPropagation();
											handlePrintSquad(squad);
										}}
										title="Print Squad"
									>
										<Printer size={14} />
									</button>
									<button
										className="btn-icon-small danger"
										onClick={e => {
											e.stopPropagation();
											deleteSquad(squad.id);
										}}
										title="Delete Squad"
									>
										<Trash2 size={14} />
									</button>
									{expandedSquads.has(squad.id) ? (
										<ChevronUp size={18} />
									) : (
										<ChevronDown size={18} />
									)}
								</div>
							</div>

							{expandedSquads.has(squad.id) && (
								<div className="squad-content">
									{/* Squad Leader */}
									<div className="squad-leader-section">
										<div className="role-header">
											<span className="role-title">
												<Star size={14} />
												{t('organigram.squadLeader')}
											</span>
											{squad.squadLeader && (
												<label className="acting-checkbox">
													<input
														type="checkbox"
														checked={squad.squadLeaderActing}
														onChange={e =>
															updateSquad(squad.id, {
																squadLeaderActing: e.target.checked,
															})
														}
													/>
													<span>{t('organigram.actingPltLdr')}</span>
												</label>
											)}
										</div>
										{squad.squadLeader ? (
											<div className="role-person">
												<PersonnelBadge person={squad.squadLeader} showDetails />
												<button
													className="btn-icon-small danger"
													onClick={() =>
														updateSquad(squad.id, { squadLeaderId: '' })
													}
													title="Remove"
												>
													<X size={14} />
												</button>
											</div>
										) : (
											<button
												className="btn-assign"
												onClick={() =>
													setSelectingFor({ type: 'squadLeader', squadId: squad.id })
												}
											>
												<UserPlus size={14} />
												{t('organigram.assignSquadLeader')}
											</button>
										)}
									</div>

									{/* Squad Members */}
									<div className="squad-members-section">
										<div className="members-header">
											<span>{t('organigram.members')}</span>
											<button
												className="btn-add-member"
												onClick={() =>
													setSelectingFor({ type: 'member', squadId: squad.id })
												}
											>
												<Plus size={14} />
												{t('organigram.add')}
											</button>
										</div>
										{squad.members.length === 0 ? (
											<p className="no-members">
												{t('organigram.noMembersAssigned')}
											</p>
										) : (
											<div className="members-list">
												{squad.members.map(
													member =>
														member.personnel && (
															<div key={member.id} className="member-row">
																<PersonnelBadge
																	person={member.personnel}
																	showDetails
																/>
																<div className="member-actions">
																	<label className="acting-checkbox small">
																		<input
																			type="checkbox"
																			checked={member.isActingSquadLeader}
																			onChange={e =>
																				updateMember(member.id, {
																					isActingSquadLeader: e.target.checked,
																				})
																			}
																		/>
																		<span>{t('organigram.actSqdLdr')}</span>
																	</label>
																	<button
																		className="btn-icon-small danger"
																		onClick={() => removeMember(member.id)}
																		title={t('common.remove')}
																	>
																		<X size={14} />
																	</button>
																</div>
															</div>
														)
												)}
											</div>
										)}
									</div>
								</div>
							)}
						</div>
					))}

					{organigram.squads.length === 0 && (
						<div className="no-squads">
							<Shield size={48} />
							<p>{t('organigram.noSquadsYet')}</p>
							<button className="btn-primary" onClick={() => setShowAddSquad(true)}>
								<Plus size={16} />
								{t('organigram.createFirstSquad')}
							</button>
						</div>
					)}
				</div>
			</div>

			{/* Personnel Selector Modal */}
			{selectingFor && (
				<PersonnelSelector
					onSelect={selectPerson}
					onCancel={() => setSelectingFor(null)}
				/>
			)}
		</div>
	);
}
