import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Check, Circle, Lock, Unlock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMemberVault } from '../contexts/MemberVaultContext';
import VaultEscrowPanel from '../components/VaultEscrowPanel';
import TotpPanel from '../components/TotpPanel';
import PlatoonE2EEInit from '../components/PlatoonE2EEInit';
import {
	registerPasskey,
	listPasskeys,
	deletePasskey,
	isPasskeySupported,
	type PasskeyRecord,
} from '../utils/passkey';
import { clearEscrow } from '../utils/escrowApi';

/**
 * Per-user security settings page.
 *
 * Single guided surface for everything an operator must set up to reach
 * full Phase-2 posture: passkey, TOTP, vault unlock, platoon E2EE
 * bootstrap, recovery escrow. The ordered checklist at the top reflects
 * the dependency order — escrow needs an unlocked vault, E2EE init needs
 * vault keys to wrap for members, etc.
 */
export default function SecuritySettings() {
	const { t } = useTranslation();
	const { user, currentPlatoon } = useAuth();
	const vault = useMemberVault();
	const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
	const [escrowEnrolled, setEscrowEnrolled] = useState<boolean | null>(null);
	const [totpEnabled, setTotpEnabled] = useState<boolean | null>(null);
	const [platoonKeyVersion, setPlatoonKeyVersion] = useState<number | null>(
		null,
	);
	const [registering, setRegistering] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const [passphrase, setPassphrase] = useState('');
	const [unlockError, setUnlockError] = useState<string | null>(null);

	useEffect(() => {
		(async () => {
			try {
				setPasskeys(await listPasskeys());
			} catch {
				/* not fatal */
			}
			try {
				const r = await fetch('/api/vault/me', { credentials: 'include' });
				if (r.ok) {
					const data = await r.json();
					setEscrowEnrolled(!!data.recoveryBlob);
				}
			} catch {
				/* not fatal */
			}
			try {
				const r = await fetch('/api/auth/totp/status', {
					credentials: 'include',
				});
				if (r.ok) {
					const data = await r.json();
					setTotpEnabled(!!data.enabled);
				}
			} catch {
				/* not fatal */
			}
		})();
	}, []);

	useEffect(() => {
		if (!currentPlatoon?.id) {
			setPlatoonKeyVersion(null);
			return;
		}
		(async () => {
			try {
				const r = await fetch(
					`/api/vault/platoons/${currentPlatoon.id}/version`,
					{ credentials: 'include' },
				);
				if (r.ok) {
					const data = await r.json();
					setPlatoonKeyVersion(data.currentKeyVersion ?? 0);
				}
			} catch {
				/* not fatal */
			}
		})();
	}, [currentPlatoon?.id, vault.keyVersion]);

	const handleRegisterPasskey = async () => {
		setError(null);
		setRegistering(true);
		try {
			await registerPasskey('Passkey');
			setPasskeys(await listPasskeys());
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setRegistering(false);
		}
	};

	const handleDeletePasskey = async (id: string) => {
		if (!confirm(t('auth.deletePasskey') + '?')) return;
		await deletePasskey(id);
		setPasskeys(await listPasskeys());
	};

	const handleClearEscrow = async () => {
		if (!confirm(t('escrow.title') + ' — ' + t('common.delete') + '?')) return;
		await clearEscrow();
		setEscrowEnrolled(false);
	};

	const handleUnlock = async (e: React.FormEvent) => {
		e.preventDefault();
		setUnlockError(null);
		const ok = await vault.unlockWithPassword(passphrase);
		if (ok) {
			setPassphrase('');
		} else {
			setUnlockError(vault.error || t('security.vault.unlockFailed'));
		}
	};

	const isVaultReady =
		vault.state === 'unlocked' || vault.state === 'uninitialized';
	const isE2EEInit = (platoonKeyVersion ?? 0) > 0;
	const hasPasskey = passkeys.length > 0;

	const checklist: { key: string; label: string; done: boolean; anchor: string }[] = [
		{
			key: 'passkey',
			label: t('security.checklist.passkey'),
			done: hasPasskey,
			anchor: 'sec-passkey',
		},
		{
			key: 'totp',
			label: t('security.checklist.totp'),
			done: !!totpEnabled,
			anchor: 'sec-totp',
		},
		{
			key: 'vault',
			label: t('security.checklist.vault'),
			done: isVaultReady,
			anchor: 'sec-vault',
		},
		{
			key: 'e2ee',
			label: t('security.checklist.e2ee'),
			done: isE2EEInit,
			anchor: 'sec-e2ee',
		},
		{
			key: 'escrow',
			label: t('security.checklist.escrow'),
			done: escrowEnrolled === true,
			anchor: 'sec-escrow',
		},
	];

	const completedCount = checklist.filter(s => s.done).length;

	return (
		<div className="page-container">
			<div className="page-header">
				<div>
					<h1>
						<ShieldCheck size={20} style={{ verticalAlign: 'middle' }} />{' '}
						{t('security.title')}
					</h1>
					<p className="cell-muted">{t('security.subtitle')}</p>
				</div>
			</div>

			<section className="security-section">
				<h2>
					{t('security.checklist.title')}{' '}
					<span className="cell-muted" style={{ fontWeight: 400, fontSize: 12 }}>
						{completedCount}/{checklist.length}
					</span>
				</h2>
				<ol className="security-checklist">
					{checklist.map((step, i) => (
						<li
							key={step.key}
							className={
								step.done
									? 'security-checklist__item security-checklist__item--done'
									: 'security-checklist__item'
							}
						>
							<span className="security-checklist__icon" aria-hidden>
								{step.done ? <Check size={14} /> : <Circle size={14} />}
							</span>
							<span className="security-checklist__num">{i + 1}.</span>
							<a
								href={'#' + step.anchor}
								className="security-checklist__label"
								onClick={e => {
									e.preventDefault();
									document
										.getElementById(step.anchor)
										?.scrollIntoView({ behavior: 'smooth', block: 'start' });
								}}
							>
								{step.label}
							</a>
						</li>
					))}
				</ol>
			</section>

			<section id="sec-passkey" className="security-section">
				<h2>{t('auth.passkeys')}</h2>
				<p className="cell-muted">{t('security.passkeysLede')}</p>
				{error && <div className="security-error">{error}</div>}
				{passkeys.length === 0 ? (
					<p>{t('auth.noPasskeys')}</p>
				) : (
					<ul className="security-list">
						{passkeys.map(pk => (
							<li key={pk.id}>
								<span>
									{pk.name ?? 'Passkey'}{' '}
									<span className="muted">
										· {t('auth.passkeyLastUsed')}{' '}
										{new Date(pk.lastUsedAt).toLocaleString()}
									</span>
								</span>
								<button
									onClick={() => handleDeletePasskey(pk.id)}
									className="btn btn-secondary btn-sm"
								>
									{t('auth.deletePasskey')}
								</button>
							</li>
						))}
					</ul>
				)}
				{isPasskeySupported() && (
					<button
						onClick={handleRegisterPasskey}
						disabled={registering}
						className="btn btn-primary btn-sm"
					>
						{registering ? t('common.loading') : t('auth.registerPasskey')}
					</button>
				)}
			</section>

			<section id="sec-totp">
				<TotpPanel />
			</section>

			<section id="sec-vault" className="security-section">
				<h2>
					{vault.state === 'unlocked' ? (
						<Unlock size={14} style={{ verticalAlign: 'middle' }} />
					) : (
						<Lock size={14} style={{ verticalAlign: 'middle' }} />
					)}{' '}
					{t('security.vault.title')}
				</h2>
				{vault.state === 'unlocked' && (
					<p className="cell-muted">{t('security.vault.unlocked')}</p>
				)}
				{vault.state === 'uninitialized' && (
					<p className="cell-muted">{t('security.vault.uninitialized')}</p>
				)}
				{vault.state === 'unlocking' && (
					<p className="cell-muted">{t('vault.unlocking')}</p>
				)}
				{vault.state === 'locked' && (
					<form onSubmit={handleUnlock} className="security-vault-form">
						<p className="cell-muted">{t('security.vault.lockedHint')}</p>
						{unlockError && (
							<div className="security-error">{unlockError}</div>
						)}
						<label className="security-vault-form__label">
							<span>{t('vault.passphrase')}</span>
							<input
								type="password"
								value={passphrase}
								onChange={e => setPassphrase(e.target.value)}
								autoComplete="current-password"
								minLength={8}
								required
								className="security-vault-form__input"
							/>
						</label>
						<button
							type="submit"
							className="btn btn-primary btn-sm"
							disabled={passphrase.length < 8}
						>
							{t('vault.unlock')}
						</button>
					</form>
				)}
			</section>

			{currentPlatoon && isVaultReady && (
				<section id="sec-e2ee" className="security-section">
					<PlatoonE2EEInit />
				</section>
			)}
			{currentPlatoon && !isVaultReady && (
				<section id="sec-e2ee" className="security-section">
					<h2>{t('e2eeInit.title')}</h2>
					<p className="cell-muted">{t('security.vault.lockedHint')}</p>
				</section>
			)}

			<section id="sec-escrow" className="security-section">
				<h2>{t('escrow.title')}</h2>
				<p className="cell-muted">
					{escrowEnrolled === true
						? t('security.escrowEnrolled')
						: escrowEnrolled === false
							? t('security.escrowNotEnrolled')
							: t('common.loading')}
				</p>
				{isVaultReady ? (
					<>
						{escrowEnrolled === false && <VaultEscrowPanel />}
						{escrowEnrolled === true && (
							<button
								onClick={handleClearEscrow}
								className="btn btn-secondary btn-sm"
							>
								{t('common.delete')}
							</button>
						)}
					</>
				) : (
					<p className="cell-muted">{t('security.vault.lockedHint')}</p>
				)}
			</section>

			<p className="cell-muted" style={{ fontSize: 12 }}>
				{user?.email}
			</p>
		</div>
	);
}
