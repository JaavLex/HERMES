import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMemberVault } from '../contexts/MemberVaultContext';
import VaultEscrowPanel from '../components/VaultEscrowPanel';
import TotpPanel from '../components/TotpPanel';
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
 * - Passkey registration and listing (WebAuthn).
 * - Vault recovery escrow setup / removal (Shamir T-of-N shards).
 *
 * Both are optional but strongly recommended. The page exposes the
 * current state of each so the user knows whether they are protected.
 */
export default function SecuritySettings() {
	const { t } = useTranslation();
	const { user } = useAuth();
	const vault = useMemberVault();
	const [passkeys, setPasskeys] = useState<PasskeyRecord[]>([]);
	const [escrowEnrolled, setEscrowEnrolled] = useState<boolean | null>(null);
	const [registering, setRegistering] = useState(false);
	const [error, setError] = useState<string | null>(null);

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
		})();
	}, []);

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
						{registering
							? t('common.loading')
							: t('auth.registerPasskey')}
					</button>
				)}
			</section>

			<TotpPanel />

			<section className="security-section">
				<h2>{t('escrow.title')}</h2>
				<p className="cell-muted">
					{escrowEnrolled === true
						? t('security.escrowEnrolled')
						: escrowEnrolled === false
							? t('security.escrowNotEnrolled')
							: t('common.loading')}
				</p>
				{vault.state === 'unlocked' || vault.state === 'uninitialized' ? (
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
					<p className="cell-muted">{t('escrow.unlockFirst')}</p>
				)}
			</section>

			<p className="cell-muted" style={{ fontSize: 12 }}>
				{user?.email}
			</p>
		</div>
	);
}
