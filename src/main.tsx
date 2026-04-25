import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import 'leaflet/dist/leaflet.css';
import './leaflet-override.css';
import './i18n';
import App from './App.tsx';

// Initialise theme before first paint to avoid flash
const savedTheme = localStorage.getItem('hermes-theme') ?? 'light';
document.documentElement.dataset.theme = savedTheme;

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<App />
	</StrictMode>
);
