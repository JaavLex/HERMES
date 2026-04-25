import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import { useLookups } from '../../contexts/LookupsContext';
import { getRankAbbr, getFunctionAbbr, getRestrictionBadge } from './orgHelpers';
import type { Personnel } from '../../types/personnel';

interface Props {
	person: Personnel;
	showDetails?: boolean;
}

export default function PersonnelBadge({ person, showDetails = false }: Props) {
	const { t } = useTranslation();
	const { getLabel } = useLookups();

	const rankAbbr = (rank: string) => getRankAbbr(rank, t, getLabel('rank', rank));
	const functionAbbr = (func: string) => getFunctionAbbr(func, t, getLabel('function', func));
	const licenseLabel = (license: string) => getLabel('license', license);

	return (
		<div className="personnel-badge">
			<div className="personnel-badge-main">
				<span className="personnel-rank">{rankAbbr(person.rank)}</span>
				<span className="personnel-name">
					{person.lastName} {person.firstName}
				</span>
			</div>
			{showDetails && (
				<div className="personnel-badge-details">
					<span className="personnel-function">{functionAbbr(person.function)}</span>
					{(person.licenses ?? []).length > 0 && (
						<span className="personnel-licenses">
							{(person.licenses ?? []).map(l => licenseLabel(l)).join(', ')}
						</span>
					)}
					{person.weaponRestriction && (
						<span className="weapon-restriction-badge" title={t('personnel.weaponRestriction')}>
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
}
