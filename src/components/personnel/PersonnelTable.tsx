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
		<table className="table">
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
							<td>{RANKS[person.rank] ?? person.rank}</td>
							<td>{FUNCTIONS[person.function] ?? person.function}</td>
							<td>
								{(person.licenses ?? []).map((license) => (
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
									className={`status ${person.presence ? 'status-present' : 'status-absent'}`}
									onClick={() => onTogglePresence(person.id, !person.presence)}
									style={{ border: 'none', cursor: 'pointer' }}
								>
									{person.presence ? t('common.present') : t('common.absent')}
								</button>
							</td>
							<td>
								<button
									className={`status ${person.readiness === 'AVAILABLE' ? 'status-available' : 'status-busy'}`}
									onClick={() =>
										onToggleReadiness(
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
										<span className="status status-repair" style={{ fontSize: '10px' }}>
											{t('personnel.restrictions.weapon')}
										</span>
									)}
									{person.medicalExemption && (
										<span className="status status-repair" style={{ fontSize: '10px' }}>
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
										onClick={() => onEdit(person)}
									>
										<Edit2 size={12} />
									</button>
									<button
										className="btn btn-small btn-danger"
										onClick={() => onDelete(person.id)}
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
	);
}
