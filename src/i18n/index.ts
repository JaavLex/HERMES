import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { enGB, de, fr, it } from 'date-fns/locale';
import type { Locale } from 'date-fns/locale';

import en from './locales/en.json';
import deJson from './locales/de.json';
import frJson from './locales/fr.json';
import itJson from './locales/it.json';

export const languages = [
	{ code: 'en', name: 'English', flag: '🇬🇧' },
	{ code: 'de', name: 'Deutsch', flag: '🇩🇪' },
	{ code: 'fr', name: 'Français', flag: '🇫🇷' },
	{ code: 'it', name: 'Italiano', flag: '🇮🇹' },
] as const;

export type LanguageCode = (typeof languages)[number]['code'];

// Map i18n language codes to locale codes for date formatting
export const localeMap: Record<LanguageCode, string> = {
	en: 'en-GB',
	de: 'de-CH',
	fr: 'fr-CH',
	it: 'it-CH',
};

// Map i18n language codes to date-fns locales
const dateFnsLocaleMap: Record<LanguageCode, Locale> = {
	en: enGB,
	de: de,
	fr: fr,
	it: it,
};

// Get the current locale for date formatting
export const getCurrentLocale = (): string => {
	const lang = i18n.language as LanguageCode;
	return localeMap[lang] || 'de-CH';
};

// Get the current date-fns locale for format() calls
export const getDateFnsLocale = (): Locale => {
	const lang = i18n.language as LanguageCode;
	return dateFnsLocaleMap[lang] || de;
};

i18n
	.use(LanguageDetector)
	.use(initReactI18next)
	.init({
		resources: {
			en: { translation: en },
			de: { translation: deJson },
			fr: { translation: frJson },
			it: { translation: itJson },
		},
		fallbackLng: 'en',
		interpolation: {
			escapeValue: false,
		},
		detection: {
			order: ['localStorage', 'navigator'],
			caches: ['localStorage'],
		},
	});

export default i18n;
