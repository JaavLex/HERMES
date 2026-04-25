import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Edit2, Trash2, Users } from 'lucide-react';
import type { Personnel, SquadAssignment } from '../../types/personnel';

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

interface PersonnelCardMobileProps {
	person: Personnel;
	squadAssignment: SquadAssignment | undefined;
	RANKS: Record<string, string>;
	FUNCTIONS: Record<string, string>;
	onEdit: (person: Personnel) => void;
	onDelete: (id: string) => void;
	onTogglePresence: (id: string, presence: boolean) => void;
	onToggleReadiness: (id: string, readiness: 'AVAILABLE' | 'BUSY') => void;
}

export default function PersonnelCardMobile({
	person,
	squadAssignment,
	RANKS,
	FUNCTIONS,
	onEdit,
	onDelete,
	onTogglePresence,
	onToggleReadiness,
}: PersonnelCardMobileProps) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const squadInfo = getSquadInfo(squadAssignment);

	return (
		<div className="panel" style={{ padding: '12px' }}>
			{/* Header row: Name and actions */}
			<div className="filter-row" style={{ alignItems: 'flex-start', marginBottom: '8px' }}>
				<div style={{ flex: 1 }}>
					<strong style={{ fontSize: '16px' }}>
						{person.lastName}, {person.firstName}
					</strong>
					<div className="cell-muted" style={{ fontSize: '13px' }}>
						{RANKS[person.rank] ?? person.rank} &bull; {FUNCTIONS[person.function] ?? person.function}
					</div>
					{person.notes && (
						<div className="cell-muted" style={{ fontSize: '12px', marginTop: '4px', fontStyle: 'italic' }}>
							{person.notes}
						</div>
					)}
				</div>
				<div className="filter-row" style={{ flexShrink: 0 }}>
					<button className="btn btn-ghost btn-icon btn-sm" onClick={() => onEdit(person)}>
						<Edit2 size={14} />
					</button>
					<button className="btn btn-danger btn-icon btn-sm" onClick={() => onDelete(person.id)}>
						<Trash2 size={14} />
					</button>
				</div>
			</div>

			{/* Status row */}
			<div className="filter-row" style={{ marginBottom: '8px', flexWrap: 'wrap' }}>
				<button
					className={`status-badge ${person.presence ? 'is-ok' : 'is-danger'}`}
					onClick={() => onTogglePresence(person.id, !person.presence)}
					style={{ border: 'none', cursor: 'pointer' }}
				>
					{person.presence ? t('common.present') : t('common.absent')}
				</button>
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
			</div>

			{/* Info row: Licenses and Squad */}
			<div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
				{(person.licenses ?? []).length > 0 && (
					<div className="filter-row" style={{ flexWrap: 'wrap' }}>
						<span className="cell-muted">{t('personnel.licenses')}:</span>
						{(person.licenses ?? []).map((license) => (
							<span key={license} className="chip" style={{ fontSize: '10px' }}>
								{license}
							</span>
						))}
					</div>
				)}
				<div className="filter-row">
					<span className="cell-muted">{t('organigram.squad')}:</span>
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
						<span className="cell-muted">{t('personnel.unassigned')}</span>
					)}
				</div>
			</div>
		</div>
	);
}
