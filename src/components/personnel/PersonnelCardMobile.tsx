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
		<div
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
						{RANKS[person.rank] ?? person.rank} &bull; {FUNCTIONS[person.function] ?? person.function}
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
						onClick={() => onEdit(person)}
						style={{ padding: '6px 8px' }}
					>
						<Edit2 size={14} />
					</button>
					<button
						className="btn btn-small btn-danger"
						onClick={() => onDelete(person.id)}
						style={{ padding: '6px 8px' }}
					>
						<Trash2 size={14} />
					</button>
				</div>
			</div>

			{/* Status row */}
			<div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
				<button
					className={`status ${person.presence ? 'status-present' : 'status-absent'}`}
					onClick={() => onTogglePresence(person.id, !person.presence)}
					style={{ border: 'none', cursor: 'pointer' }}
				>
					{person.presence ? t('common.present') : t('common.absent')}
				</button>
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
					{person.readiness === 'AVAILABLE' ? t('personnel.available') : t('personnel.busy')}
				</button>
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
			</div>

			{/* Info row: Licenses and Squad */}
			<div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
				{(person.licenses ?? []).length > 0 && (
					<div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
						<span style={{ color: 'var(--drab-medium)' }}>{t('personnel.licenses')}:</span>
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
								}}
							>
								{license}
							</span>
						))}
					</div>
				)}
				<div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
					<span style={{ color: 'var(--drab-medium)' }}>{t('organigram.squad')}:</span>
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
}
