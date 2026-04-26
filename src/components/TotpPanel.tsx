import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Copy } from 'lucide-react';

interface TotpStatus {
	enabled: boolean;
	hasPending: boolean;
}

async function fetchStatus(): Promise<TotpStatus | null> {
	const r = await fetch('/api/auth/totp/status', { credentials: 'include' });
	if (!r.ok) return null;
	return r.json();
}

async function startSetup(): Promise<{ secret: string; otpauthUri: string }> {
	const r = await fetch('/api/auth/totp/setup', {
		method: 'POST',
		credentials: 'include',
	});
	if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Setup failed');
	return r.json();
}

async function enableTotp(code: string): Promise<{ recoveryCodes: string[] }> {
	const r = await fetch('/api/auth/totp/enable', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code }),
	});
	if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Verification failed');
	return r.json();
}

async function disableTotp(code: string): Promise<void> {
	const r = await fetch('/api/auth/totp/disable', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code }),
	});
	if (!r.ok) {
		const body = await r.json().catch(() => ({}));
		throw new Error(body.error || 'Disable failed');
	}
}

/**
 * Per-user TOTP enrollment widget. Shown on /security.
 *
 *   - Not yet enrolled: button starts setup, screen shows otpauth URI for
 *     the user to paste/scan into an authenticator. Code field accepts the
 *     first 6-digit code to confirm enrollment; on success the freshly
 *     generated recovery codes are shown ONCE.
 *   - Already enrolled: button to disable (requires a current code +
 *     prior sudo elevation server-side).
 */
export default function TotpPanel() {
	const { t } = useTranslation();
	const [status, setStatus] = useState<TotpStatus | null>(null);
	const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(
		null,
	);
	const [code, setCode] = useState('');
	const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		(async () => setStatus(await fetchStatus()))();
	}, []);

	const refresh = async () => setStatus(await fetchStatus());

	const handleStart = async () => {
		setError(null);
		setBusy(true);
		try {
			setSetup(await startSetup());
			setCode('');
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setBusy(false);
		}
	};

	const handleEnable = async () => {
		setError(null);
		setBusy(true);
		try {
			const { recoveryCodes: rc } = await enableTotp(code.trim());
			setRecoveryCodes(rc);
			setSetup(null);
			await refresh();
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setBusy(false);
		}
	};

	const handleDisable = async () => {
		setError(null);
		const c = window.prompt(t('auth.totpEnterCode') + ':') || '';
		if (!/^\d{6}$/.test(c)) {
			setError('Enter a 6-digit code');
			return;
		}
		setBusy(true);
		try {
			await disableTotp(c);
			setRecoveryCodes(null);
			await refresh();
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setBusy(false);
		}
	};

	return (
		<section className="security-section">
			<h2>
				<ShieldCheck size={16} style={{ verticalAlign: 'middle' }} /> TOTP
			</h2>
			<p className="cell-muted">
				{status?.enabled ? t('auth.totpEnabled') : t('auth.totpDisabled')}
			</p>
			{error && <div className="security-error">{error}</div>}

			{recoveryCodes && (
				<div className="escrow-panel">
					<p className="escrow-panel__warn">{t('auth.totpRecoveryWarn')}</p>
					<ol className="escrow-panel__shards">
						{recoveryCodes.map((c, i) => (
							<li key={c}>
								<span className="escrow-panel__shard-no">{i + 1}.</span>
								<code>{c}</code>
							</li>
						))}
					</ol>
					<button
						type="button"
						onClick={() => navigator.clipboard.writeText(recoveryCodes.join('\n')).catch(() => {})}
						className="escrow-panel__btn-secondary"
					>
						<Copy size={14} /> Copy
					</button>
				</div>
			)}

			{!status?.enabled && !setup && !recoveryCodes && (
				<button onClick={handleStart} disabled={busy} className="btn btn-primary btn-sm">
					{t('auth.totpEnable')}
				</button>
			)}

			{setup && (
				<div className="escrow-panel" style={{ marginTop: 12 }}>
					<p className="escrow-panel__lede">{t('auth.totpScanQr')}</p>
					<pre style={{ overflow: 'auto', fontSize: 12 }}>{setup.otpauthUri}</pre>
					<p className="cell-muted">
						Manual entry secret: <code>{setup.secret}</code>
					</p>
					<label className="hermes-auth__field">
						<span className="hermes-auth__label">{t('auth.totpEnterCode')}</span>
						<input
							value={code}
							onChange={e => setCode(e.target.value)}
							inputMode="numeric"
							autoComplete="one-time-code"
							className="hermes-auth__input"
						/>
					</label>
					<button onClick={handleEnable} disabled={busy} className="btn btn-primary btn-sm">
						{t('auth.verify')}
					</button>
				</div>
			)}

			{status?.enabled && !recoveryCodes && (
				<button onClick={handleDisable} disabled={busy} className="btn btn-secondary btn-sm">
					{t('auth.totpDisable')}
				</button>
			)}
		</section>
	);
}
