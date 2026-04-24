import type { TFunction } from 'i18next';

/** Returns the i18n abbreviation for a rank, falling back to the full lookup label. */
export function getRankAbbr(rank: string, t: TFunction, fullLabel: string): string {
	const abbr = t(`personnel.rankAbbreviations.${rank}`);
	if (abbr && !abbr.includes('personnel.rankAbbreviations.')) return abbr;
	return fullLabel || rank;
}

/** Returns the i18n abbreviation for a function, falling back to the full lookup label. */
export function getFunctionAbbr(func: string, t: TFunction, fullLabel: string): string {
	const abbr = t(`personnel.functionAbbreviations.${func}`);
	if (abbr && !abbr.includes('personnel.functionAbbreviations.')) return abbr;
	return fullLabel || func;
}

/** Returns the i18n restriction badge label. */
export function getRestrictionBadge(type: 'noWeapon' | 'medical', t: TFunction): string {
	return t(`personnel.restrictionBadges.${type}`);
}
