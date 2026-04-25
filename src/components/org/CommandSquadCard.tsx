import { useTranslation } from 'react-i18next';
import { Crown, Printer, UserPlus, Plus, X } from 'lucide-react';
import PersonnelBadge from './PersonnelBadge';
import type { CommandSquad } from '../../types/org';

interface Props {
	organigram: CommandSquad;
	isMobile: boolean;
	onAssignPlatoonLeader: () => void;
	onRemovePlatoonLeader: () => void;
	onAddHelper: () => void;
	onRemoveHelper: (helperId: string) => void;
	onPrint: () => void;
}

export default function CommandSquadCard({
	organigram,
	isMobile,
	onAssignPlatoonLeader,
	onRemovePlatoonLeader,
	onAddHelper,
	onRemoveHelper,
	onPrint,
}: Props) {
	const { t } = useTranslation();

	return (
		<div className="command-squad-card" style={isMobile ? { padding: '16px' } : {}}>
			<div className="command-squad-header">
				<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
					<Crown size={isMobile ? 16 : 20} />
					<h2 style={isMobile ? { fontSize: '1rem' } : {}}>{t('organigram.commandSquad')}</h2>
				</div>
				{!isMobile && (
					<button
						className="btn-icon-small"
						onClick={onPrint}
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
								onClick={onRemovePlatoonLeader}
								title={t('common.remove')}
							>
								<X size={14} />
							</button>
						</div>
					) : (
						<button className="btn-assign" onClick={onAssignPlatoonLeader}>
							<UserPlus size={14} />
							{t('organigram.assignSquadLeader')}
						</button>
					)}
				</div>

				{/* Helpers */}
				<div className="command-role helpers-section">
					<div className="role-header">
						<span className="role-title">{t('organigram.helpers')}</span>
						<button className="btn-add-helper" onClick={onAddHelper}>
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
										onClick={() => onRemoveHelper(helper.id)}
										title={t('common.remove')}
									>
										<X size={14} />
									</button>
								</div>
							))}
						</div>
					) : (
						<p className="no-helpers">{t('organigram.noHelpersAssigned', 'No helpers assigned')}</p>
					)}
				</div>
			</div>
		</div>
	);
}
