import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

/**
 * Diagonal repeating watermark overlay rendered behind the page content.
 *
 * Purpose: deter screenshot leaks. Every screen capture carries the
 * leaker's identifier (email + platoon + UTC timestamp), making the source
 * of any leaked image or PDF identifiable.
 *
 * Visual: low-opacity, repeating diagonal pattern. Tuned so it is visible
 * but doesn't impair readability of underlying UI.
 */
export default function Watermark() {
	const { user, currentPlatoon } = useAuth();
	const [stamp, setStamp] = useState(() => formatStamp());

	useEffect(() => {
		const id = setInterval(() => setStamp(formatStamp()), 60_000);
		return () => clearInterval(id);
	}, []);

	if (!user) return null;

	const label = `${user.email} · ${currentPlatoon?.name ?? '—'} · ${stamp}`;

	return (
		<div className="hms-watermark" aria-hidden>
			<div className="hms-watermark__inner">
				{Array.from({ length: 80 }).map((_, i) => (
					<span key={i} className="hms-watermark__cell">
						{label}
					</span>
				))}
			</div>
		</div>
	);
}

function formatStamp(): string {
	const d = new Date();
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
		d.getUTCDate(),
	)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}z`;
}
