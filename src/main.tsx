import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import DOMPurify from 'dompurify';
import './index.css';
import 'leaflet/dist/leaflet.css';
import './leaflet-override.css';
import './i18n';
import './utils/csrfFetch';
import App from './App.tsx';

/**
 * Trusted Types policy registration.
 *
 * The server's CSP sets `require-trusted-types-for 'script'` in production.
 * That blocks any direct string-to-DOM assignment (innerHTML, outerHTML,
 * Document.write, setTimeout(string, …), etc.) unless the value comes from
 * a registered policy.
 *
 * Strategy:
 *   - The 'default' policy is invoked whenever a sink receives a plain
 *     string. We pipe it through DOMPurify so that even if a future code
 *     path slips an attacker-controlled string into innerHTML, the script
 *     tags / on* handlers / javascript: URLs are stripped.
 *   - A 'react' named policy is provided because some React internals
 *     produce trusted HTML (e.g. dangerouslySetInnerHTML); we sanitize the
 *     same way so we don't have to special-case React's call sites.
 *   - Trying to create a script via createScript / createScriptURL throws.
 *     We never need that in this app, and a thrown error is the correct
 *     tripwire if something tries to.
 */
declare global {
	interface Window {
		trustedTypes?: {
			createPolicy: (
				name: string,
				rules: Record<string, (s: string) => string>,
			) => unknown;
		};
	}
}

const sanitizeHTML = (input: string): string =>
	DOMPurify.sanitize(input, {
		// SVG is needed for NATO symbol popups in the map.
		USE_PROFILES: { html: true, svg: true, svgFilters: true },
		ALLOWED_URI_REGEXP: /^(?:https?|mailto|tel|blob|data:image\/):/i,
	});

if (typeof window !== 'undefined' && window.trustedTypes?.createPolicy) {
	const refuseScript = (kind: string) => (_s: string): string => {
		throw new Error(
			`Trusted Types: refused ${kind} — HERMES does not load dynamic scripts.`,
		);
	};
	try {
		window.trustedTypes.createPolicy('default', {
			createHTML: sanitizeHTML,
			createScript: refuseScript('createScript'),
			createScriptURL: refuseScript('createScriptURL'),
		});
	} catch {
		// Default policy already registered (HMR re-execution); ignore.
	}
	try {
		window.trustedTypes.createPolicy('react', {
			createHTML: sanitizeHTML,
			createScript: refuseScript('createScript'),
			createScriptURL: refuseScript('createScriptURL'),
		});
	} catch {
		/* already registered — ignore */
	}
}

// Initialise theme before first paint to avoid flash
const savedTheme = localStorage.getItem('hermes-theme') ?? 'light';
document.documentElement.dataset.theme = savedTheme;

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>
);
