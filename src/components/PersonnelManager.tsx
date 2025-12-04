import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	Plus,
	Edit2,
	Trash2,
	Users,
	RefreshCw,
	Printer,
	ChevronUp,
	ChevronDown,
} from 'lucide-react';
import { format } from 'date-fns';

interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: 'SOLDIER' | 'CORPORAL' | 'SERGEANT' | 'STAFF_SERGEANT' | 'LIEUTENANT';
	function: 'LOGISTICS_HANDLER' | 'HEAVY_VEHICLE_DRIVER';
	licenses: ('CAR' | 'DURO' | 'TRUCK')[];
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

const RANKS = {
	SOLDIER: 'Soldier',
	CORPORAL: 'Corporal',
	SERGEANT: 'Sergeant',
	STAFF_SERGEANT: 'Staff Sergeant',
	LIEUTENANT: 'Lieutenant',
};

// Rank order for sorting (higher = more senior)
const RANK_ORDER: Record<string, number> = {
	LIEUTENANT: 5,
	STAFF_SERGEANT: 4,
	SERGEANT: 3,
	CORPORAL: 2,
	SOLDIER: 1,
};

const FUNCTIONS = {
	LOGISTICS_HANDLER: 'Logistics Handler',
	HEAVY_VEHICLE_DRIVER: 'Heavy Vehicle Driver',
};

const LICENSES = {
	CAR: 'Car',
	DURO: 'Duro',
	TRUCK: 'Truck',
};

export default function PersonnelManager() {
	const navigate = useNavigate();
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
		if (!confirm('Are you sure you want to delete this person?')) return;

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
					<h1>👥 Personnel Roster</h1>
					<div class="meta">
						<div>Swiss Army Logistics</div>
						<div>${format(new Date(), 'dd MMM yyyy HH:mm')}</div>
					</div>
				</div>
				
				<div class="summary">
					<div class="summary-item"><strong>Total:</strong> ${sortedPersonnel.length}</div>
					<div class="summary-item"><strong>Present:</strong> ${
						sortedPersonnel.filter(p => p.presence).length
					}</div>
					<div class="summary-item"><strong>Absent:</strong> ${
						sortedPersonnel.filter(p => !p.presence).length
					}</div>
					<div class="summary-item"><strong>Available:</strong> ${
						sortedPersonnel.filter(p => p.readiness === 'AVAILABLE').length
					}</div>
					<div class="summary-item"><strong>Busy:</strong> ${
						sortedPersonnel.filter(p => p.readiness === 'BUSY').length
					}</div>
					<div class="summary-item"><strong>Medical:</strong> ${
						sortedPersonnel.filter(p => p.medicalExemption).length
					}</div>
					<div class="summary-item"><strong>Weapon Restriction:</strong> ${
						sortedPersonnel.filter(p => p.weaponRestriction).length
					}</div>
				</div>
				
				<table>
					<thead>
						<tr>
							<th style="width: 5%">#</th>
							<th style="width: 15%">Name</th>
							<th style="width: 12%">Rank</th>
							<th style="width: 14%">Function</th>
							<th style="width: 10%">Licenses</th>
							<th style="width: 14%">Squad</th>
							<th style="width: 8%">Status</th>
							<th style="width: 8%">Readiness</th>
							<th style="width: 10%">Restrictions</th>
						</tr>
					</thead>
					<tbody>
						${sortedPersonnel
							.map((person, index) => {
								const squadInfo = squadAssignments[person.id];
								const squadLabel = squadInfo?.squadName
									? `${squadInfo.squadName}${
											squadInfo.isPlatoonLeader
												? ' (Plt Ldr)'
												: squadInfo.isHelper
												? ' (Helper)'
												: squadInfo.isSquadLeader
												? ' (Sqd Ldr)'
												: squadInfo.isActingSquadLeader
												? ' (Act. Sqd Ldr)'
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
													`<span class="badge badge-license">${LICENSES[l]}</span>`
											)
											.join('') || '-'
									}</td>
									<td>${squadLabel}</td>
									<td><span class="badge ${person.presence ? 'badge-present' : 'badge-absent'}">${
									person.presence ? 'Present' : 'Absent'
								}</span></td>
									<td><span class="badge ${
										person.readiness === 'AVAILABLE'
											? 'badge-available'
											: 'badge-busy'
									}">${
									person.readiness === 'AVAILABLE' ? 'Available' : 'Busy'
								}</span></td>
									<td>
										${
											person.weaponRestriction
												? '<span class="badge badge-restriction">Weapon</span>'
												: ''
										}
										${
											person.medicalExemption
												? '<span class="badge badge-restriction">Medical</span>'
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

	const handleLicenseChange = (license: keyof typeof LICENSES, checked: boolean) => {
		setFormData(prev => ({
			...prev,
			licenses: checked
				? [...(prev.licenses || []), license]
				: (prev.licenses || []).filter(l => l !== license),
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
				<h1>Personnel Management</h1>
				<p>Manage soldier roster, readiness, and qualifications</p>
			</div>

			<div className="flex flex-between items-center mb-3">
				<div className="flex items-center gap-3">
					<select
						value={filter}
						onChange={e => setFilter(e.target.value)}
						className="form-select"
						style={{ width: '180px' }}
					>
						<option value="all">All Personnel</option>
						<option value="present">Present Only</option>
						<option value="absent">Absent Only</option>
						<option value="available">Available Only</option>
						<option value="busy">Busy Only</option>
						<option value="medical">Medical Exemption</option>
						<option value="weapon_restriction">Weapon Restrictions</option>
					</select>
					<span
						style={{ fontSize: '14px', color: 'var(--text-dark)', opacity: 0.7 }}
					>
						Showing {filteredPersonnel.length} of {personnel.length} personnel
					</span>
				</div>
				<div className="flex items-center gap-2">
					<button
						className="btn btn-secondary"
						onClick={handlePrint}
						title="Print personnel roster"
					>
						<Printer size={16} />
						Print
					</button>
					<button
						className="btn btn-secondary"
						onClick={updateAllReadiness}
						disabled={updatingReadiness}
						title="Sync readiness status based on current calendar events"
					>
						<RefreshCw size={16} className={updatingReadiness ? 'spinning' : ''} />
						Sync Readiness
					</button>
					<button
						className="btn btn-primary"
						onClick={() => setIsAddingPersonnel(true)}
					>
						<Plus size={16} />
						Add Personnel
					</button>
				</div>
			</div>

			{isAddingPersonnel && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">
							{editingPersonnel ? 'Edit Personnel' : 'Add New Personnel'}
						</h2>
					</div>
					<form onSubmit={handleSubmit}>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: '1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">First Name</label>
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
								<label className="form-label">Last Name</label>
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
								<label className="form-label">Rank</label>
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
								<label className="form-label">Function</label>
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
							<label className="form-label">Licenses</label>
							<div style={{ display: 'flex', gap: '16px' }}>
								{Object.entries(LICENSES).map(([key, label]) => (
									<label
										key={key}
										style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
									>
										<input
											type="checkbox"
											className="form-checkbox"
											checked={(formData.licenses || []).includes(
												key as keyof typeof LICENSES
											)}
											onChange={e =>
												handleLicenseChange(
													key as keyof typeof LICENSES,
													e.target.checked
												)
											}
										/>
										{label}
									</label>
								))}
							</div>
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
								Weapon Restriction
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
								Present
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
								Medical Exemption
							</label>
						</div>

						<div className="form-group">
							<label className="form-label">Notes</label>
							<textarea
								className="form-textarea"
								value={formData.notes || ''}
								onChange={e =>
									setFormData(prev => ({ ...prev, notes: e.target.value }))
								}
								placeholder="Additional notes or comments..."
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
								Cancel
							</button>
							<button type="submit" className="btn btn-primary">
								{editingPersonnel ? 'Update' : 'Add'} Personnel
							</button>
						</div>
					</form>
				</div>
			)}

			<div className="card">
				<div className="card-header">
					<h2 className="card-title">Personnel Roster</h2>
				</div>
				<table className="table">
					<thead>
						<tr>
							<th
								onClick={() => handleSort('name')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Name <SortIcon column="name" />
								</div>
							</th>
							<th
								onClick={() => handleSort('rank')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Rank <SortIcon column="rank" />
								</div>
							</th>
							<th
								onClick={() => handleSort('function')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Function <SortIcon column="function" />
								</div>
							</th>
							<th
								onClick={() => handleSort('licenses')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Licenses <SortIcon column="licenses" />
								</div>
							</th>
							<th
								onClick={() => handleSort('squad')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Squad <SortIcon column="squad" />
								</div>
							</th>
							<th
								onClick={() => handleSort('status')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Status <SortIcon column="status" />
								</div>
							</th>
							<th
								onClick={() => handleSort('readiness')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Readiness <SortIcon column="readiness" />
								</div>
							</th>
							<th
								onClick={() => handleSort('restrictions')}
								style={{ cursor: 'pointer', userSelect: 'none' }}
							>
								<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									Restrictions <SortIcon column="restrictions" />
								</div>
							</th>
							<th>Actions</th>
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
												{LICENSES[license]}
											</span>
										))}
									</td>
									<td>
										{squadInfo ? (
											<button
												className="squad-link-btn"
												onClick={() => navigate('/organigram')}
												title="Go to Organigram"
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
												Unassigned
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
											{person.presence ? 'Present' : 'Absent'}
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
											{person.readiness === 'AVAILABLE' ? 'Available' : 'Busy'}
										</button>
									</td>
									<td>
										<div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
											{person.weaponRestriction && (
												<span
													className="status status-repair"
													style={{ fontSize: '10px' }}
												>
													Weapon
												</span>
											)}
											{person.medicalExemption && (
												<span
													className="status status-repair"
													style={{ fontSize: '10px' }}
												>
													Medical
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
													None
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
			</div>
		</div>
	);
}
