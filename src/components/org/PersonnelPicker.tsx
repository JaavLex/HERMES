import { useTranslation } from 'react-i18next';
import { AlertTriangle, X } from 'lucide-react';
import { useLookups } from '../../contexts/LookupsContext';
import { getRankAbbr, getFunctionAbbr, getRestrictionBadge } from './orgHelpers';
import type { Personnel } from '../../types/personnel';

interface Props {
	availablePersonnel: Personnel[];
	excludeIds?: string[];
	onSelect: (person: Personnel) => void;
	onCancel: () => void;
}

export default function PersonnelPicker({ availablePersonnel, excludeIds = [], onSelect, onCancel }: Props) {
	const { t } = useTranslation();
	const { getLabel } = useLookups();

	const rankAbbr = (rank: string) => getRankAbbr(rank, t, getLabel('rank', rank));
	const functionAbbr = (func: string) => getFunctionAbbr(func, t, getLabel('function', func));
	const licenseLabel = (license: string) => getLabel('license', license);

	const filtered = availablePersonnel.filter(p => !excludeIds.includes(p.id));

	return (
		<div className="personnel-selector-overlay" onClick={onCancel}>
			<div className="personnel-selector" onClick={e => e.stopPropagation()}>
				<div className="personnel-selector-header">
					<h3>{t('organigram.selectPersonnel')}</h3>
					<button className="btn-icon" onClick={onCancel}>
						<X size={18} />
					</button>
				</div>
				<div className="personnel-selector-list">
					{filtered.length === 0 ? (
						<p className="no-personnel">{t('organigram.noAvailablePersonnel')}</p>
					) : (
						filtered.map(person => (
							<button
								key={person.id}
								className="personnel-option"
								onClick={() => onSelect(person)}
							>
								<div className="personnel-option-main">
									<span className="option-rank">{rankAbbr(person.rank)}</span>
									<span className="option-name">
										{person.lastName} {person.firstName}
									</span>
								</div>
								<div className="personnel-option-details">
									<span className="option-function">{functionAbbr(person.function)}</span>
									<span className="option-licenses">
										{(person.licenses ?? []).map(l => licenseLabel(l)).join(', ') ||
											t('personnel.noLicenses')}
									</span>
									{person.weaponRestriction && (
										<span className="weapon-restriction-indicator" title={t('personnel.weaponRestriction')}>
											<AlertTriangle size={12} /> {getRestrictionBadge('noWeapon', t)}
										</span>
									)}
									{person.medicalExemption && (
										<span className="med-indicator" title={t('personnel.medicalExemption')}>
											{getRestrictionBadge('medical', t)}
										</span>
									)}
								</div>
							</button>
						))
					)}
				</div>
			</div>
		</div>
	);
}
