import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
	Plus,
	Edit2,
	Trash2,
	Users,
	RefreshCw,
	Printer,
	ChevronUp,
	ChevronDown,
	Filter,
} from 'lucide-react';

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
import { format } from 'date-fns';

interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: 'SOLDIER' | 'CORPORAL' | 'SERGEANT' | 'STAFF_SERGEANT' | 'LIEUTENANT';
	function: 'LOGISTICS_HANDLER' | 'HEAVY_VEHICLE_DRIVER';
	licenses: string[];
	weaponRestriction: boolean;
	presence: boolean;
	medicalExemption: boolean;
	readiness: 'AVAILABLE' | 'BUSY';
	notes?: string;
}

interface SquadAssignment {
	type: 'squad' | 'command' | 'none';
	squadId?: string;
	squadName?: string;
	isSquadLeader?: boolean;
	isActingSquadLeader?: boolean;
	isPlatoonLeader?: boolean;
	isHelper?: boolean;
}

type SortColumn =
	| 'name'
	| 'rank'
	| 'function'
	| 'licenses'
	| 'squad'
	| 'status'
	| 'readiness'
	| 'restrictions';
type SortDirection = 'asc' | 'desc';

// Rank order for sorting (higher = more senior)
const RANK_ORDER: Record<string, number> = {
	LIEUTENANT: 5,
	STAFF_SERGEANT: 4,
	SERGEANT: 3,
	CORPORAL: 2,
	SOLDIER: 1,
};

export default function PersonnelManager() {
	const navigate = useNavigate();
	const { t } = useTranslation();

	// Translated lookup objects
	const RANKS: Record<string, string> = {
		SOLDIER: t('personnel.ranks.soldier'),
		CORPORAL: t('personnel.ranks.corporal'),
		SERGEANT: t('personnel.ranks.sergeant'),
		STAFF_SERGEANT: t('personnel.ranks.staffSergeant'),
		LIEUTENANT: t('personnel.ranks.lieutenant'),
	};

	const FUNCTIONS: Record<string, string> = {
		LOGISTICS_HANDLER: t('personnel.functions.logisticsHandler'),
		HEAVY_VEHICLE_DRIVER: t('personnel.functions.heavyVehicleDriver'),
	};

	// License input state
	const [newLicense, setNewLicense] = useState('');

	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [squadAssignments, setSquadAssignments] = useState<
		Record<string, SquadAssignment>
	>({});
	const [isAddingPersonnel, setIsAddingPersonnel] = useState(false);
	const [editingPersonnel, setEditingPersonnel] = useState<Personnel | null>(null);
	const [filter, setFilter] = useState('all');
	const [updatingReadiness, setUpdatingReadiness] = useState(false);
	const [sortColumn, setSortColumn] = useState<SortColumn>('rank');
	const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
	const [showFilters, setShowFilters] = useState(false);
	const isMobile = useMediaQuery('(max-width: 768px)');

	const [formData, setFormData] = useState<Partial<Personnel>>({
		firstName: '',
		lastName: '',
		rank: 'SOLDIER',
		function: 'LOGISTICS_HANDLER',
		licenses: [],
		weaponRestriction: false,
		presence: true,
		medicalExemption: false,
		readiness: 'AVAILABLE',
		notes: '',
	});

	useEffect(() => {
		fetchPersonnel();
	}, []);

	// Fetch squad assignments when personnel changes
	useEffect(() => {
		const fetchSquadAssignments = async () => {
			const assignments: Record<string, SquadAssignment> = {};
			for (const person of personnel) {
				try {
					const response = await fetch(`/api/personnel/${person.id}/squad`);
					if (response.ok) {
						assignments[person.id] = await response.json();
					}
				} catch (error) {
					console.error(`Error fetching squad for ${person.id}:`, error);
				}
			}
			setSquadAssignments(assignments);
		};

		if (personnel.length > 0) {
			fetchSquadAssignments();
		}
	}, [personnel]);

	const updateAllReadiness = async () => {
		setUpdatingReadiness(true);
		try {
			const response = await fetch('/api/personnel/update-readiness', {
				method: 'POST',
			});
			if (response.ok) {
				await fetchPersonnel();
			}
		} catch (error) {
			console.error('Error updating readiness:', error);
		} finally {
			setUpdatingReadiness(false);
		}
	};

	const toggleReadiness = async (id: string, readiness: 'AVAILABLE' | 'BUSY') => {
		try {
			const response = await fetch(`/api/personnel/${id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ readiness }),
			});

			if (response.ok) {
				setPersonnel(prev => prev.map(p => (p.id === id ? { ...p, readiness } : p)));
			}
		} catch (error) {
			console.error('Error updating readiness:', error);
			setPersonnel(prev => prev.map(p => (p.id === id ? { ...p, readiness } : p)));
		}
	};

	const fetchPersonnel = async () => {
		try {
			const response = await fetch('/api/personnel');
			if (response.ok) {
				const data = await response.json();
				setPersonnel(data);
			} else {
				// Mock data
				setPersonnel([
					{
						id: '1',
						firstName: 'Hans',
						lastName: 'Müller',
						rank: 'SERGEANT',
						function: 'LOGISTICS_HANDLER',
						licenses: ['CAR', 'DURO'],
						weaponRestriction: false,
						presence: true,
						medicalExemption: false,
					},
					{
						id: '2',
						firstName: 'Anna',
						lastName: 'Schmidt',
						rank: 'CORPORAL',
						function: 'HEAVY_VEHICLE_DRIVER',
						licenses: ['CAR', 'DURO', 'TRUCK'],
						weaponRestriction: false,
						presence: true,
						medicalExemption: false,
					},
					{
						id: '3',
						firstName: 'Peter',
						lastName: 'Weber',
						rank: 'SOLDIER',
						function: 'LOGISTICS_HANDLER',
						licenses: ['CAR'],
						weaponRestriction: true,
						presence: false,
						medicalExemption: true,
						notes: 'Medical leave until Friday',
					},
				]);
			}
		} catch (error) {
			console.error('Error fetching personnel:', error);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		try {
			const method = editingPersonnel ? 'PUT' : 'POST';
			const url = editingPersonnel
				? `/api/personnel/${editingPersonnel.id}`
				: '/api/personnel';

			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(formData),
			});

			if (response.ok) {
				const newPersonnel = await response.json();
				if (editingPersonnel) {
					setPersonnel(prev =>
						prev.map(p => (p.id === editingPersonnel.id ? newPersonnel : p))
					);
				} else {
					setPersonnel(prev => [...prev, newPersonnel]);
				}
			} else {
				// Mock for development
				const newPersonnel = {
					id: Date.now().toString(),
					...formData,
				} as Personnel;

				if (editingPersonnel) {
					setPersonnel(prev =>
						prev.map(p =>
							p.id === editingPersonnel.id ? { ...editingPersonnel, ...formData } : p
						)
					);
				} else {
					setPersonnel(prev => [...prev, newPersonnel]);
				}
			}

			resetForm();
		} catch (error) {
			console.error('Error saving personnel:', error);
		}
	};

	const resetForm = () => {
		setFormData({
			firstName: '',
			lastName: '',
			rank: 'SOLDIER',
			function: 'LOGISTICS_HANDLER',
			licenses: [],
			weaponRestriction: false,
			presence: true,
			medicalExemption: false,
			readiness: 'AVAILABLE',
			notes: '',
		});
		setIsAddingPersonnel(false);
		setEditingPersonnel(null);
	};

	const handleEdit = (person: Personnel) => {
		setEditingPersonnel(person);
		setFormData(person);
		setIsAddingPersonnel(true);
	};

	const handleDelete = async (id: string) => {
		if (!confirm(t('personnel.deletePersonConfirm'))) return;

		try {
			const response = await fetch(`/api/personnel/${id}`, { method: 'DELETE' });
			if (response.ok) {
				setPersonnel(prev => prev.filter(p => p.id !== id));
			}
		} catch (error) {
			console.error('Error deleting personnel:', error);
		}
	};

	const togglePresence = async (id: string, presence: boolean) => {
		try {
			const response = await fetch(`/api/personnel/${id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ presence }),
			});

			if (response.ok) {
				setPersonnel(prev => prev.map(p => (p.id === id ? { ...p, presence } : p)));
			}
		} catch (error) {
			console.error('Error updating presence:', error);
			// Mock update for development
			setPersonnel(prev => prev.map(p => (p.id === id ? { ...p, presence } : p)));
		}
	};

	const filteredPersonnel = personnel.filter(person => {
		switch (filter) {
			case 'present':
				return person.presence;
			case 'absent':
				return !person.presence;
			case 'available':
				return person.readiness === 'AVAILABLE';
			case 'busy':
				return person.readiness === 'BUSY';
			case 'medical':
				return person.medicalExemption;
			case 'weapon_restriction':
				return person.weaponRestriction;
			default:
				return true;
		}
	});

	// Sort personnel
	const sortedPersonnel = [...filteredPersonnel].sort((a, b) => {
		let comparison = 0;

		switch (sortColumn) {
			case 'name':
				comparison = `${a.lastName} ${a.firstName}`.localeCompare(
					`${b.lastName} ${b.firstName}`
				);
				break;
			case 'rank':
				comparison = RANK_ORDER[a.rank] - RANK_ORDER[b.rank];
				break;
			case 'function':
				comparison = FUNCTIONS[a.function].localeCompare(FUNCTIONS[b.function]);
				break;
			case 'licenses':
				comparison = a.licenses.length - b.licenses.length;
				break;
			case 'squad':
				const squadA = squadAssignments[a.id]?.squadName || '';
				const squadB = squadAssignments[b.id]?.squadName || '';
				comparison = squadA.localeCompare(squadB);
				break;
			case 'status':
				comparison = (a.presence ? 1 : 0) - (b.presence ? 1 : 0);
				break;
			case 'readiness':
				comparison = a.readiness.localeCompare(b.readiness);
				break;
			case 'restrictions':
				const restrictionsA =
					(a.weaponRestriction ? 1 : 0) + (a.medicalExemption ? 1 : 0);
				const restrictionsB =
					(b.weaponRestriction ? 1 : 0) + (b.medicalExemption ? 1 : 0);
				comparison = restrictionsA - restrictionsB;
				break;
		}

		return sortDirection === 'asc' ? comparison : -comparison;
	});

	const handleSort = (column: SortColumn) => {
		if (sortColumn === column) {
			setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
		} else {
			setSortColumn(column);
			setSortDirection(column === 'rank' ? 'desc' : 'asc');
		}
	};

	const SortIcon = ({ column }: { column: SortColumn }) => {
		if (sortColumn !== column) return null;
		return sortDirection === 'asc' ? (
			<ChevronUp size={14} />
		) : (
			<ChevronDown size={14} />
		);
	};

	const handlePrint = () => {
		const printWindow = window.open('', '_blank', 'width=1200,height=800');
		if (!printWindow) return;

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Personnel Roster</title>
				<meta charset="utf-8">
				<style>
					@page {
						size: A4 landscape;
						margin: 10mm;
					}
					
					* {
						box-sizing: border-box;
					}
					
					body { 
						font-family: Arial, sans-serif; 
						margin: 0; 
						padding: 0;
						line-height: 1.3;
						color: #000;
						font-size: 10px;
					}
					
					.header { 
						display: flex;
						justify-content: space-between;
						align-items: center;
						border-bottom: 2px solid #000; 
						padding-bottom: 8px; 
						margin-bottom: 12px;
					}
					
					.header h1 { 
						margin: 0; 
						font-size: 18px;
						font-weight: bold;
					}
					
					.header .meta {
						text-align: right;
						font-size: 9px;
						color: #444;
					}
					
					.summary {
						display: flex;
						gap: 20px;
						margin-bottom: 12px;
						padding: 8px;
						background: #f5f5f5;
						border: 1px solid #ccc;
						font-size: 9px;
					}
					
					.summary-item {
						display: flex;
						gap: 4px;
					}
					
					.summary-item strong {
						color: #333;
					}
					
					table {
						width: 100%;
						border-collapse: collapse;
						font-size: 9px;
					}
					
					th, td {
						border: 1px solid #333;
						padding: 5px 6px;
						text-align: left;
					}
					
					th {
						background: #1e3a5f;
						color: white;
						font-weight: bold;
						font-size: 9px;
					}
					
					tr:nth-child(even) {
						background: #f9f9f9;
					}
					
					.badge {
						display: inline-block;
						padding: 1px 4px;
						border-radius: 3px;
						font-size: 8px;
						margin-right: 2px;
					}
					
					.badge-license {
						background: #4a5d23;
						color: white;
					}
					
					.badge-present {
						background: #166534;
						color: white;
					}
					
					.badge-absent {
						background: #991b1b;
						color: white;
					}
					
					.badge-available {
						background: #166534;
						color: white;
					}
					
					.badge-busy {
						background: #92400e;
						color: white;
					}
					
					.badge-restriction {
						background: #991b1b;
						color: white;
					}
					
					.notes {
						font-size: 8px;
						color: #666;
						font-style: italic;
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
					<h1>${t('personnel.roster')}</h1>
					<div class="meta">
						<div>HERMES</div>
						<div>${format(new Date(), 'dd MMM yyyy HH:mm')}</div>
					</div>
				</div>
				
				<div class="summary">
					<div class="summary-item"><strong>${t('personnel.total')}:</strong> ${
			sortedPersonnel.length
		}</div>
					<div class="summary-item"><strong>${t('personnel.presentLabel')}:</strong> ${
			sortedPersonnel.filter(p => p.presence).length
		}</div>
					<div class="summary-item"><strong>${t('personnel.absentLabel')}:</strong> ${
			sortedPersonnel.filter(p => !p.presence).length
		}</div>
					<div class="summary-item"><strong>${t('personnel.availableLabel')}:</strong> ${
			sortedPersonnel.filter(p => p.readiness === 'AVAILABLE').length
		}</div>
					<div class="summary-item"><strong>${t('personnel.busyLabel')}:</strong> ${
			sortedPersonnel.filter(p => p.readiness === 'BUSY').length
		}</div>
					<div class="summary-item"><strong>${t('personnel.medical')}:</strong> ${
			sortedPersonnel.filter(p => p.medicalExemption).length
		}</div>
					<div class="summary-item"><strong>${t('personnel.weaponRestriction')}:</strong> ${
			sortedPersonnel.filter(p => p.weaponRestriction).length
		}</div>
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
					<tbody>
						${sortedPersonnel
							.map((person, index) => {
								const squadInfo = squadAssignments[person.id];
								const squadLabel = squadInfo?.squadName
									? `${squadInfo.squadName}${
											squadInfo.isPlatoonLeader
												? ` (${t('personnel.platoonLeader')})`
												: squadInfo.isHelper
												? ` (${t('personnel.helper')})`
												: squadInfo.isSquadLeader
												? ` (${t('personnel.squadLeader')})`
												: squadInfo.isActingSquadLeader
												? ` (${t('personnel.actingSquadLeader')})`
												: ''
									  }`
									: '-';

								return `
								<tr>
									<td>${index + 1}</td>
									<td>
										<strong>${person.lastName}, ${person.firstName}</strong>
										${person.notes ? `<div class="notes">${person.notes}</div>` : ''}
									</td>
									<td>${RANKS[person.rank]}</td>
									<td>${FUNCTIONS[person.function]}</td>
									<td>${
										person.licenses
											.map(
												l =>
													`<span class="badge badge-license">${l}</span>`
											)
											.join('') || '-'
									}</td>
									<td>${squadLabel}</td>
									<td><span class="badge ${person.presence ? 'badge-present' : 'badge-absent'}">${
									person.presence
										? t('personnel.presentLabel')
										: t('personnel.absentLabel')
								}</span></td>
									<td><span class="badge ${
										person.readiness === 'AVAILABLE'
											? 'badge-available'
											: 'badge-busy'
									}">${
									person.readiness === 'AVAILABLE'
										? t('personnel.availableLabel')
										: t('personnel.busyLabel')
								}</span></td>
									<td>
										${
											person.weaponRestriction
												? `<span class="badge badge-restriction">${t(
														'personnel.weapon'
												  )}</span>`
												: ''
										}
										${
											person.medicalExemption
												? `<span class="badge badge-restriction">${t(
														'personnel.medical'
												  )}</span>`
												: ''
										}
										${!person.weaponRestriction && !person.medicalExemption ? '-' : ''}
									</td>
								</tr>
							`;
							})
							.join('')}
					</tbody>
				</table>
				
				<script>
					setTimeout(function() {
						window.print();
					}, 300);
				<\/script>
			</body>
			</html>
		`;

		printWindow.document.write(printContent);
		printWindow.document.close();
	};

	const handleAddLicense = () => {
		const trimmed = newLicense.trim().toUpperCase();
		if (trimmed && !(formData.licenses || []).includes(trimmed)) {
			setFormData(prev => ({
				...prev,
				licenses: [...(prev.licenses || []), trimmed],
			}));
			setNewLicense('');
		}
	};

	const handleRemoveLicense = (license: string) => {
		setFormData(prev => ({
			...prev,
			licenses: (prev.licenses || []).filter(l => l !== license),
		}));
	};

	const getSquadLabel = (assignment: SquadAssignment | undefined) => {
		if (!assignment || assignment.type === 'none') return null;

		let role = '';
		if (assignment.isPlatoonLeader) role = 'Plt Ldr';
		else if (assignment.isHelper) role = 'Helper';
		else if (assignment.isSquadLeader) role = 'Sqd Ldr';
		else if (assignment.isActingSquadLeader) role = 'Act. Sqd Ldr';

		return {
			name: assignment.squadName,
			role,
			squadId: assignment.squadId,
		};
	};

	return (
		<div>
			<div className="page-header">
				<h1>{t('personnel.title')}</h1>
				<p>{t('personnel.subtitle')}</p>
			</div>

			{/* Mobile Controls */}
			{isMobile ? (
				<div style={{ marginBottom: '16px' }}>
					{/* Top row: Add button */}
					<button
						className="btn btn-primary"
						onClick={() => setIsAddingPersonnel(true)}
						style={{ width: '100%', justifyContent: 'center', marginBottom: '8px' }}
					>
						<Plus size={16} />
						{t('personnel.addPerson')}
					</button>

					{/* Second row: Filter toggle and actions */}
					<div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
						<button
							className={`btn ${showFilters ? 'btn-warning' : 'btn-secondary'}`}
							onClick={() => setShowFilters(!showFilters)}
							style={{ flex: 1, justifyContent: 'center' }}
						>
							<Filter size={16} />
							{t('common.filters')}
						</button>
						<button
							className="btn btn-secondary"
							onClick={handlePrint}
							style={{ flex: 1, justifyContent: 'center' }}
						>
							<Printer size={16} />
							{t('common.print')}
						</button>
						<button
							className="btn btn-secondary"
							onClick={updateAllReadiness}
							disabled={updatingReadiness}
							style={{ flex: 1, justifyContent: 'center' }}
						>
							<RefreshCw size={16} className={updatingReadiness ? 'spinning' : ''} />
						</button>
					</div>

					{/* Collapsible filter section */}
					{showFilters && (
						<div
							style={{
								padding: '12px',
								backgroundColor: '#f9fafb',
								borderRadius: '8px',
								border: '1px solid #e5e7eb',
								marginBottom: '8px',
							}}
						>
							<select
								value={filter}
								onChange={e => setFilter(e.target.value)}
								className="form-select"
								style={{ width: '100%', marginBottom: '8px' }}
							>
								<option value="all">
									{t('common.all')} {t('personnel.roster')}
								</option>
								<option value="present">{t('personnel.present')}</option>
								<option value="absent">{t('personnel.absent')}</option>
								<option value="available">{t('common.available')}</option>
								<option value="busy">{t('personnel.busy')}</option>
								<option value="medical">
									{t('personnel.restrictions.medical')}
								</option>
								<option value="weapon_restriction">
									{t('personnel.restrictions.noWeapon')}
								</option>
							</select>
							<div
								style={{
									fontSize: '13px',
									color: 'var(--text-dark)',
									textAlign: 'center',
								}}
							>
								{t('common.showing')} {filteredPersonnel.length} {t('common.of')}{' '}
								{personnel.length}
							</div>
						</div>
					)}

					{/* Summary stats */}
					<div
						style={{
							display: 'grid',
							gridTemplateColumns: 'repeat(3, 1fr)',
							gap: '4px',
							fontSize: '11px',
							textAlign: 'center',
						}}
					>
						<div
							style={{
								padding: '6px',
								backgroundColor: '#dcfce7',
								borderRadius: '4px',
							}}
						>
							<strong>{sortedPersonnel.filter(p => p.presence).length}</strong>{' '}
							{t('personnel.presentLabel')}
						</div>
						<div
							style={{
								padding: '6px',
								backgroundColor: '#fef3c7',
								borderRadius: '4px',
							}}
						>
							<strong>
								{sortedPersonnel.filter(p => p.readiness === 'AVAILABLE').length}
							</strong>{' '}
							{t('personnel.availableLabel')}
						</div>
						<div
							style={{
								padding: '6px',
								backgroundColor: '#fee2e2',
								borderRadius: '4px',
							}}
						>
							<strong>{sortedPersonnel.filter(p => !p.presence).length}</strong>{' '}
							{t('personnel.absentLabel')}
						</div>
					</div>
				</div>
			) : (
				/* Desktop Controls */
				<div className="flex flex-between items-center mb-3">
					<div className="flex items-center gap-3">
						<select
							value={filter}
							onChange={e => setFilter(e.target.value)}
							className="form-select"
							style={{ width: '180px' }}
						>
							<option value="all">
								{t('common.all')} {t('personnel.roster')}
							</option>
							<option value="present">{t('personnel.present')}</option>
							<option value="absent">{t('personnel.absent')}</option>
							<option value="available">{t('common.available')}</option>
							<option value="busy">{t('personnel.busy')}</option>
							<option value="medical">{t('personnel.restrictions.medical')}</option>
							<option value="weapon_restriction">
								{t('personnel.restrictions.noWeapon')}
							</option>
						</select>
						<span
							style={{ fontSize: '14px', color: 'var(--text-dark)', opacity: 0.7 }}
						>
							{t('common.showing')} {filteredPersonnel.length} {t('common.of')}{' '}
							{personnel.length}
						</span>
					</div>
					<div className="flex items-center gap-2">
						<button
							className="btn btn-secondary"
							onClick={handlePrint}
							title={t('personnel.printRoster')}
						>
							<Printer size={16} />
							{t('common.print')}
						</button>
						<button
							className="btn btn-secondary"
							onClick={updateAllReadiness}
							disabled={updatingReadiness}
							title={t('personnel.syncReadiness')}
						>
							<RefreshCw size={16} className={updatingReadiness ? 'spinning' : ''} />
							{t('personnel.syncReadiness')}
						</button>
						<button
							className="btn btn-primary"
							onClick={() => setIsAddingPersonnel(true)}
						>
							<Plus size={16} />
							{t('personnel.addPerson')}
						</button>
					</div>
				</div>
			)}

			{isAddingPersonnel && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">
							{editingPersonnel
								? t('personnel.editPerson')
								: t('personnel.addPerson')}
						</h2>
					</div>
					<form onSubmit={handleSubmit}>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('personnel.firstName')}</label>
								<input
									type="text"
									className="form-input"
									value={formData.firstName || ''}
									onChange={e =>
										setFormData(prev => ({ ...prev, firstName: e.target.value }))
									}
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('personnel.lastName')}</label>
								<input
									type="text"
									className="form-input"
									value={formData.lastName || ''}
									onChange={e =>
										setFormData(prev => ({ ...prev, lastName: e.target.value }))
									}
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('personnel.rank')}</label>
								<select
									className="form-select"
									value={formData.rank || 'SOLDIER'}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											rank: e.target.value as Personnel['rank'],
										}))
									}
								>
									{Object.entries(RANKS).map(([key, label]) => (
										<option key={key} value={key}>
											{label}
										</option>
									))}
								</select>
							</div>
							<div className="form-group">
								<label className="form-label">{t('personnel.function')}</label>
								<select
									className="form-select"
									value={formData.function || 'LOGISTICS_HANDLER'}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											function: e.target.value as Personnel['function'],
										}))
									}
								>
									{Object.entries(FUNCTIONS).map(([key, label]) => (
										<option key={key} value={key}>
											{label}
										</option>
									))}
								</select>
							</div>
						</div>

						<div className="form-group">
							<label className="form-label">{t('personnel.licenses')}</label>
							<div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
								<input
									type="text"
									className="form-input"
									value={newLicense}
									onChange={e => setNewLicense(e.target.value)}
									onKeyDown={e => {
										if (e.key === 'Enter') {
											e.preventDefault();
											handleAddLicense();
										}
									}}
									placeholder={t('personnel.addLicensePlaceholder')}
									style={{ flex: 1 }}
								/>
								<button
									type="button"
									className="btn btn-secondary"
									onClick={handleAddLicense}
									style={{ padding: '8px 12px' }}
								>
									<Plus size={16} />
								</button>
							</div>
							{(formData.licenses || []).length > 0 && (
								<div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
									{(formData.licenses || []).map(license => (
										<span
											key={license}
											style={{
												background: '#556b2f',
												color: 'white',
												padding: '4px 8px',
												borderRadius: '4px',
												fontSize: '12px',
												display: 'flex',
												alignItems: 'center',
												gap: '6px',
											}}
										>
											{license}
											<button
												type="button"
												onClick={() => handleRemoveLicense(license)}
												style={{
													background: 'none',
													border: 'none',
													color: 'white',
													cursor: 'pointer',
													padding: 0,
													fontSize: '14px',
													lineHeight: 1,
												}}
											>
												×
											</button>
										</span>
									))}
								</div>
							)}
						</div>

						<div
							style={{
								display: 'grid',
								gridTemplateColumns: '1fr 1fr 1fr',
								gap: '16px',
							}}
						>
							<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
								<input
									type="checkbox"
									className="form-checkbox"
									checked={formData.weaponRestriction || false}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											weaponRestriction: e.target.checked,
										}))
									}
								/>
								{t('personnel.restrictions.noWeapon')}
							</label>
							<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
								<input
									type="checkbox"
									className="form-checkbox"
									checked={formData.presence ?? true}
									onChange={e =>
										setFormData(prev => ({ ...prev, presence: e.target.checked }))
									}
								/>
								{t('dashboard.present')}
							</label>
							<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
								<input
									type="checkbox"
									className="form-checkbox"
									checked={formData.medicalExemption || false}
									onChange={e =>
										setFormData(prev => ({
											...prev,
											medicalExemption: e.target.checked,
										}))
									}
								/>
								{t('personnel.restrictions.medical')}
							</label>
						</div>

						<div className="form-group">
							<label className="form-label">{t('common.notes')}</label>
							<textarea
								className="form-textarea"
								value={formData.notes || ''}
								onChange={e =>
									setFormData(prev => ({ ...prev, notes: e.target.value }))
								}
								placeholder={t('personnel.notesPlaceholder')}
							/>
						</div>

						<div
							style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
						>
							<button
								type="button"
								className="btn btn-secondary"
								onClick={resetForm}
							>
								{t('common.cancel')}
							</button>
							<button type="submit" className="btn btn-primary">
								{editingPersonnel ? t('common.update') : t('common.add')}
							</button>
						</div>
					</form>
				</div>
			)}

			<div className="card">
				<div className="card-header">
					<h2 className="card-title">{t('personnel.roster')}</h2>
				</div>

				{/* Mobile card view */}
				{isMobile ? (
					<div
						style={{
							display: 'flex',
							flexDirection: 'column',
							gap: '12px',
							padding: '12px',
						}}
					>
						{sortedPersonnel.map(person => {
							const squadInfo = getSquadLabel(squadAssignments[person.id]);
							return (
								<div
									key={person.id}
									style={{
										background: 'var(--cream)',
										border: '1px solid var(--drab-light)',
										borderRadius: '8px',
										padding: '12px',
									}}
								>
									{/* Header row: Name and actions */}
									<div
										style={{
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'flex-start',
											marginBottom: '8px',
										}}
									>
										<div>
											<strong style={{ fontSize: '16px' }}>
												{person.lastName}, {person.firstName}
											</strong>
											<div style={{ fontSize: '13px', color: 'var(--drab-medium)' }}>
												{RANKS[person.rank]} • {FUNCTIONS[person.function]}
											</div>
											{person.notes && (
												<div
													style={{
														fontSize: '12px',
														color: 'var(--drab-medium)',
														marginTop: '4px',
														fontStyle: 'italic',
													}}
												>
													{person.notes}
												</div>
											)}
										</div>
										<div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
											<button
												className="btn btn-small btn-secondary"
												onClick={() => handleEdit(person)}
												style={{ padding: '6px 8px' }}
											>
												<Edit2 size={14} />
											</button>
											<button
												className="btn btn-small btn-danger"
												onClick={() => handleDelete(person.id)}
												style={{ padding: '6px 8px' }}
											>
												<Trash2 size={14} />
											</button>
										</div>
									</div>

									{/* Status row */}
									<div
										style={{
											display: 'flex',
											gap: '8px',
											marginBottom: '8px',
											flexWrap: 'wrap',
										}}
									>
										<button
											className={`status ${
												person.presence ? 'status-present' : 'status-absent'
											}`}
											onClick={() => togglePresence(person.id, !person.presence)}
											style={{ border: 'none', cursor: 'pointer' }}
										>
											{person.presence ? t('common.present') : t('common.absent')}
										</button>
										<button
											className={`status ${
												person.readiness === 'AVAILABLE'
													? 'status-available'
													: 'status-busy'
											}`}
											onClick={() =>
												toggleReadiness(
													person.id,
													person.readiness === 'AVAILABLE' ? 'BUSY' : 'AVAILABLE'
												)
											}
											style={{ border: 'none', cursor: 'pointer' }}
										>
											{person.readiness === 'AVAILABLE'
												? t('personnel.available')
												: t('personnel.busy')}
										</button>
										{person.weaponRestriction && (
											<span
												className="status status-repair"
												style={{ fontSize: '10px' }}
											>
												{t('personnel.restrictions.weapon')}
											</span>
										)}
										{person.medicalExemption && (
											<span
												className="status status-repair"
												style={{ fontSize: '10px' }}
											>
												{t('personnel.restrictions.medical')}
											</span>
										)}
									</div>

									{/* Info row: Licenses and Squad */}
									<div
										style={{
											display: 'flex',
											flexDirection: 'column',
											gap: '6px',
											fontSize: '12px',
										}}
									>
										{person.licenses.length > 0 && (
											<div
												style={{
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
													flexWrap: 'wrap',
												}}
											>
												<span style={{ color: 'var(--drab-medium)' }}>
													{t('personnel.licenses')}:
												</span>
												{person.licenses.map(license => (
													<span
														key={license}
														style={{
															display: 'inline-block',
															background: 'var(--olive-light)',
															color: 'white',
															padding: '2px 6px',
															borderRadius: '4px',
															fontSize: '10px',
														}}
													>
														{license}
													</span>
												))}
											</div>
										)}
										<div
											style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
										>
											<span style={{ color: 'var(--drab-medium)' }}>
												{t('organigram.squad')}:
											</span>
											{squadInfo ? (
												<button
													className="squad-link-btn"
													onClick={() => navigate('/organigram')}
													title={t('organigram.goToOrganigram')}
													style={{ fontSize: '12px' }}
												>
													<Users size={12} />
													<span>{squadInfo.name}</span>
													{squadInfo.role && <small>({squadInfo.role})</small>}
												</button>
											) : (
												<span style={{ color: 'var(--text-dark)', opacity: 0.5 }}>
													{t('personnel.unassigned')}
												</span>
											)}
										</div>
									</div>
								</div>
							);
						})}
					</div>
				) : (
					/* Desktop table view */
					<table className="table">
						<thead>
							<tr>
								<th
									onClick={() => handleSort('name')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('common.name')} <SortIcon column="name" />
									</div>
								</th>
								<th
									onClick={() => handleSort('rank')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('personnel.rank')} <SortIcon column="rank" />
									</div>
								</th>
								<th
									onClick={() => handleSort('function')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('personnel.function')} <SortIcon column="function" />
									</div>
								</th>
								<th
									onClick={() => handleSort('licenses')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('personnel.licenses')} <SortIcon column="licenses" />
									</div>
								</th>
								<th
									onClick={() => handleSort('squad')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('organigram.squad')} <SortIcon column="squad" />
									</div>
								</th>
								<th
									onClick={() => handleSort('status')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('common.status')} <SortIcon column="status" />
									</div>
								</th>
								<th
									onClick={() => handleSort('readiness')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('personnel.readiness')} <SortIcon column="readiness" />
									</div>
								</th>
								<th
									onClick={() => handleSort('restrictions')}
									style={{ cursor: 'pointer', userSelect: 'none' }}
								>
									<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
										{t('personnel.restrictions.title')}{' '}
										<SortIcon column="restrictions" />
									</div>
								</th>
								<th>{t('common.actions')}</th>
							</tr>
						</thead>
						<tbody>
							{sortedPersonnel.map(person => {
								const squadInfo = getSquadLabel(squadAssignments[person.id]);
								return (
									<tr key={person.id}>
										<td>
											<strong>
												{person.lastName}, {person.firstName}
											</strong>
											{person.notes && (
												<div
													style={{
														fontSize: '12px',
														color: 'var(--drab-medium)',
														marginTop: '2px',
													}}
												>
													{person.notes}
												</div>
											)}
										</td>
										<td>{RANKS[person.rank]}</td>
										<td>{FUNCTIONS[person.function]}</td>
										<td>
											{person.licenses.map(license => (
												<span
													key={license}
													style={{
														display: 'inline-block',
														background: 'var(--olive-light)',
														color: 'white',
														padding: '2px 6px',
														borderRadius: '4px',
														fontSize: '10px',
														marginRight: '4px',
														marginBottom: '2px',
													}}
												>
													{license}
												</span>
											))}
										</td>
										<td>
											{squadInfo ? (
												<button
													className="squad-link-btn"
													onClick={() => navigate('/organigram')}
													title={t('organigram.goToOrganigram')}
												>
													<Users size={12} />
													<span>{squadInfo.name}</span>
													{squadInfo.role && <small>({squadInfo.role})</small>}
												</button>
											) : (
												<span
													style={{
														fontSize: '12px',
														color: 'var(--text-dark)',
														opacity: 0.5,
													}}
												>
													{t('personnel.unassigned')}
												</span>
											)}
										</td>
										<td>
											<button
												className={`status ${
													person.presence ? 'status-present' : 'status-absent'
												}`}
												onClick={() => togglePresence(person.id, !person.presence)}
												style={{ border: 'none', cursor: 'pointer' }}
											>
												{person.presence ? t('common.present') : t('common.absent')}
											</button>
										</td>
										<td>
											<button
												className={`status ${
													person.readiness === 'AVAILABLE'
														? 'status-available'
														: 'status-busy'
												}`}
												onClick={() =>
													toggleReadiness(
														person.id,
														person.readiness === 'AVAILABLE' ? 'BUSY' : 'AVAILABLE'
													)
												}
												style={{ border: 'none', cursor: 'pointer' }}
											>
												{person.readiness === 'AVAILABLE'
													? t('personnel.available')
													: t('personnel.busy')}
											</button>
										</td>
										<td>
											<div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
												{person.weaponRestriction && (
													<span
														className="status status-repair"
														style={{ fontSize: '10px' }}
													>
														{t('personnel.restrictions.weapon')}
													</span>
												)}
												{person.medicalExemption && (
													<span
														className="status status-repair"
														style={{ fontSize: '10px' }}
													>
														{t('personnel.restrictions.medical')}
													</span>
												)}
												{!person.weaponRestriction && !person.medicalExemption && (
													<span
														style={{
															fontSize: '12px',
															color: 'var(--text-dark)',
															opacity: 0.5,
														}}
													>
														{t('common.none')}
													</span>
												)}
											</div>
										</td>
										<td>
											<div style={{ display: 'flex', gap: '8px' }}>
												<button
													className="btn btn-small btn-secondary"
													onClick={() => handleEdit(person)}
												>
													<Edit2 size={12} />
												</button>
												<button
													className="btn btn-small btn-danger"
													onClick={() => handleDelete(person.id)}
												>
													<Trash2 size={12} />
												</button>
											</div>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				)}
			</div>
		</div>
	);
}
