import { useTranslation } from 'react-i18next';
import {
	ChevronDown,
	ChevronUp,
	Star,
	UserPlus,
	Plus,
	Printer,
	Trash2,
	X,
} from 'lucide-react';
import PersonnelBadge from './PersonnelBadge';
import type { Squad, SquadUpdate } from '../../types/org';

interface Props {
	squad: Squad;
	expanded: boolean;
	editingName: boolean;
	onToggle: () => void;
	onStartEditName: () => void;
	onCommitName: (name: string) => void;
	onCancelEditName: () => void;
	onUpdate: (updates: SquadUpdate) => void;
	onDelete: () => void;
	onPrint: () => void;
	onAssignSquadLeader: () => void;
	onRemoveSquadLeader: () => void;
	onAddMember: () => void;
	onUpdateMember: (memberId: string, updates: { isActingSquadLeader: boolean }) => void;
	onRemoveMember: (memberId: string) => void;
}

export default function SquadCard({
	squad,
	expanded,
	editingName,
	onToggle,
	onStartEditName,
	onCommitName,
	onCancelEditName,
	onUpdate,
	onDelete,
	onPrint,
	onAssignSquadLeader,
	onRemoveSquadLeader,
	onAddMember,
	onUpdateMember,
	onRemoveMember,
}: Props) {
	const { t } = useTranslation();

	return (
		<div className="squad-card">
			{/* Header — click to expand/collapse */}
			<div className="squad-header" onClick={onToggle}>
				<div className="squad-title">
					{editingName ? (
						<input
							type="text"
							defaultValue={squad.name}
							onBlur={e => onCommitName(e.target.value)}
							onKeyDown={e => {
								if (e.key === 'Enter') onCommitName((e.target as HTMLInputElement).value);
								if (e.key === 'Escape') onCancelEditName();
							}}
							onClick={e => e.stopPropagation()}
							autoFocus
						/>
					) : (
						<h3
							onDoubleClick={e => {
								e.stopPropagation();
								onStartEditName();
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
						onClick={e => { e.stopPropagation(); onPrint(); }}
						title={t('organigram.printSquad', 'Print Squad')}
					>
						<Printer size={14} />
					</button>
					<button
						className="btn-icon-small danger"
						onClick={e => { e.stopPropagation(); onDelete(); }}
						title={t('common.delete', 'Delete')}
					>
						<Trash2 size={14} />
					</button>
					{expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
				</div>
			</div>

			{expanded && (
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
										onChange={e => onUpdate({ squadLeaderActing: e.target.checked })}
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
									onClick={onRemoveSquadLeader}
									title={t('common.remove')}
								>
									<X size={14} />
								</button>
							</div>
						) : (
							<button className="btn-assign" onClick={onAssignSquadLeader}>
								<UserPlus size={14} />
								{t('organigram.assignSquadLeader')}
							</button>
						)}
					</div>

					{/* Squad Members */}
					<div className="squad-members-section">
						<div className="members-header">
							<span>{t('organigram.members')}</span>
							<button className="btn-add-member" onClick={onAddMember}>
								<Plus size={14} />
								{t('organigram.add')}
							</button>
						</div>
						{squad.members.length === 0 ? (
							<p className="no-members">{t('organigram.noMembersAssigned')}</p>
						) : (
							<div className="members-list">
								{squad.members.map(
									member =>
										member.personnel && (
											<div key={member.id} className="member-row">
												<PersonnelBadge person={member.personnel} showDetails />
												<div className="member-actions">
													<label className="acting-checkbox small">
														<input
															type="checkbox"
															checked={member.isActingSquadLeader}
															onChange={e =>
																onUpdateMember(member.id, {
																	isActingSquadLeader: e.target.checked,
																})
															}
														/>
														<span>{t('organigram.actSqdLdr')}</span>
													</label>
													<button
														className="btn-icon-small danger"
														onClick={() => onRemoveMember(member.id)}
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
	);
}
