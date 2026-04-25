import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Edit2, Trash2, Users, ChevronUp, ChevronDown } from 'lucide-react';
import type { Personnel, SquadAssignment, PersonnelSortColumn } from '../../types/personnel';

interface SquadInfo {
	name: string | undefined;
	role: string;
	squadId: string | undefined;
}

function getSquadInfo(assignment: SquadAssignment | undefined): SquadInfo | null {
	if (!assignment || assignment.type === 'none') return null;
	let role = '';
	if (assignment.isPlatoonLeader) role = 'Plt Ldr';
	else if (assignment.isHelper) role = 'Helper';
	else if (assignment.isSquadLeader) role = 'Sqd Ldr';
	else if (assignment.isActingSquadLeader) role = 'Act. Sqd Ldr';
	return { name: assignment.squadName, role, squadId: assignment.squadId };
}

interface PersonnelTableProps {
	sortedPersonnel: Personnel[];
	squadAssignments: Record<string, SquadAssignment>;
	RANKS: Record<string, string>;
	FUNCTIONS: Record<string, string>;
	sortColumn: PersonnelSortColumn;
	sortDirection: 'asc' | 'desc';
	onSort: (column: PersonnelSortColumn) => void;
	onEdit: (person: Personnel) => void;
	onDelete: (id: string) => void;
	onTogglePresence: (id: string, presence: boolean) => void;
	onToggleReadiness: (id: string, readiness: 'AVAILABLE' | 'BUSY') => void;
}

function SortIcon({
	column,
	sortColumn,
	sortDirection,
}: {
	column: PersonnelSortColumn;
	sortColumn: PersonnelSortColumn;
	sortDirection: 'asc' | 'desc';
}) {
	if (sortColumn !== column) return null;
	return sortDirection === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
}

export default function PersonnelTable({
	sortedPersonnel,
	squadAssignments,
	RANKS,
	FUNCTIONS,
	sortColumn,
	sortDirection,
	onSort,
	onEdit,
	onDelete,
	onTogglePresence,
	onToggleReadiness,
}: PersonnelTableProps) {
	const { t } = useTranslation();
	const navigate = useNavigate();

	const sortableHeader = (label: string, column: PersonnelSortColumn) => (
		<th onClick={() => onSort(column)} style={{ cursor: 'pointer', userSelect: 'none' }}>
			<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
				{label}{' '}
				<SortIcon column={column} sortColumn={sortColumn} sortDirection={sortDirection} />
			</div>
		</th>
	);

	return (
		<table className="data-table">
			<thead>
				<tr>
					{sortableHeader(t('common.name'), 'name')}
					{sortableHeader(t('personnel.rank'), 'rank')}
					{sortableHeader(t('personnel.function'), 'function')}
					{sortableHeader(t('personnel.licenses'), 'licenses')}
					{sortableHeader(t('organigram.squad'), 'squad')}
					{sortableHeader(t('common.status'), 'status')}
					{sortableHeader(t('personnel.readiness'), 'readiness')}
					{sortableHeader(t('personnel.restrictions.title'), 'restrictions')}
					<th>{t('common.actions')}</th>
				</tr>
			</thead>
			<tbody>
				{sortedPersonnel.map((person) => {
					const squadInfo = getSquadInfo(squadAssignments[person.id]);
					return (
						<tr key={person.id}>
							<td>
								<strong>{person.lastName}, {person.firstName}</strong>
								{person.notes && (
									<div className="cell-muted" style={{ fontSize: '12px', marginTop: '2px' }}>
										{person.notes}
									</div>
								)}
							</td>
							<td className="cell-id">{RANKS[person.rank] ?? person.rank}</td>
							<td className="cell-muted">{FUNCTIONS[person.function] ?? person.function}</td>
							<td>
								{(person.licenses ?? []).map((license) => (
									<span key={license} className="chip" style={{ marginRight: '4px', marginBottom: '2px', fontSize: '10px' }}>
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
									<span className="cell-muted">{t('personnel.unassigned')}</span>
								)}
							</td>
							<td>
								<button
									className={`status-badge ${person.presence ? 'is-ok' : 'is-danger'}`}
									onClick={() => onTogglePresence(person.id, !person.presence)}
									style={{ border: 'none', cursor: 'pointer' }}
								>
									{person.presence ? t('common.present') : t('common.absent')}
								</button>
							</td>
							<td>
								<button
									className={`status-badge ${person.readiness === 'AVAILABLE' ? 'is-ok' : 'is-warn'}`}
									onClick={() =>
										onToggleReadiness(
											person.id,
											person.readiness === 'AVAILABLE' ? 'BUSY' : 'AVAILABLE'
										)
									}
									style={{ border: 'none', cursor: 'pointer' }}
								>
									{person.readiness === 'AVAILABLE' ? t('personnel.available') : t('personnel.busy')}
								</button>
							</td>
							<td>
								<div className="filter-row">
									{person.weaponRestriction && (
										<span className="status-badge is-warn" style={{ fontSize: '10px' }}>
											{t('personnel.restrictions.weapon')}
										</span>
									)}
									{person.medicalExemption && (
										<span className="status-badge is-info" style={{ fontSize: '10px' }}>
											{t('personnel.restrictions.medical')}
										</span>
									)}
									{!person.weaponRestriction && !person.medicalExemption && (
										<span className="cell-muted">{t('common.none')}</span>
									)}
								</div>
							</td>
							<td>
								<div className="filter-row">
									<button className="btn btn-ghost btn-icon btn-sm" onClick={() => onEdit(person)}>
										<Edit2 size={12} />
									</button>
									<button className="btn btn-danger btn-icon btn-sm" onClick={() => onDelete(person.id)}>
										<Trash2 size={12} />
									</button>
								</div>
							</td>
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}
