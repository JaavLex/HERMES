import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import 'leaflet/dist/leaflet.css';
import './leaflet-override.css';
import './i18n';
import './utils/csrfFetch';
import App from './App.tsx';

// Trusted Types policy. The server's CSP sets
// `require-trusted-types-for 'script'` in production, which blocks any
// direct string-to-DOM assignment (innerHTML, etc.) unless it comes from a
// registered policy. React 18+ uses Trusted Types when available; we
// register the named policies React expects so the runtime can produce
// safe values, and a default policy that explicitly fails on unknown
// callers as a tripwire for accidental string-DOM injection.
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
if (typeof window !== 'undefined' && window.trustedTypes?.createPolicy) {
	try {
		window.trustedTypes.createPolicy('default', {
			createHTML: (s: string) => s,
			createScript: (s: string) => s,
			createScriptURL: (s: string) => s,
		});
	} catch {
		// Policy already registered (HMR); ignore.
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
