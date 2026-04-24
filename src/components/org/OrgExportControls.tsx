import { useTranslation } from 'react-i18next';
import { Users, Shield, User, Printer } from 'lucide-react';
import type { CommandSquad } from '../../types/org';
import type { Personnel } from '../../types/personnel';

interface Props {
	organigram: CommandSquad;
	availablePersonnel: Personnel[];
	isMobile: boolean;
	onPrintAll: () => void;
}

export default function OrgExportControls({
	organigram,
	availablePersonnel,
	isMobile,
	onPrintAll,
}: Props) {
	const { t } = useTranslation();

	const assignedCount =
		organigram.squads.reduce(
			(acc, s) => acc + s.members.length + (s.squadLeader ? 1 : 0),
			0
		) +
		(organigram.platoonLeader ? 1 : 0) +
		organigram.helpers.length;

	return (
		<div
			className="header-stats"
			style={isMobile ? { width: '100%', flexWrap: 'wrap', fontSize: '0.8rem' } : {}}
		>
			{!isMobile && (
				<button
					className="btn btn-secondary"
					onClick={onPrintAll}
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
				{assignedCount} {t('organigram.assigned')}
			</div>
			<div
				className="stat-badge available"
				style={isMobile ? { padding: '6px 10px', fontSize: '0.75rem' } : {}}
			>
				<User size={isMobile ? 12 : 14} />
				{availablePersonnel.length} {t('organigram.available')}
			</div>
		</div>
	);
}
