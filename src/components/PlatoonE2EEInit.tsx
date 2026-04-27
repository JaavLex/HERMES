import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock, Shield, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMemberVault } from '../contexts/MemberVaultContext';
import {
	generatePlatoonMasterKey,
	wrapForMember,
	wipe,
} from '../utils/memberVault';

interface Member {
	userId: string;
	email: string;
	firstName: string;
	lastName: string;
	publicKey: string | null;
	isOwner: boolean;
}

/**
 * Owner-only control to initialize the per-member-wrapped vault for the
 * current platoon. Generates a fresh platoon master key client-side,
 * wraps it for every current member's X25519 public key (skipping members
 * who haven't bootstrapped a keypair yet), and uploads the shares.
 *
 * Membership changes (add/remove) currently require re-running this
 * action. Automated wrap-on-join and rotate-on-revoke are deferred.
 */
export default function PlatoonE2EEInit() {
	const { t } = useTranslation();
	const { currentPlatoon, user } = useAuth();
	const vault = useMemberVault();
	const [members, setMembers] = useState<Member[]>([]);
	const [version, setVersion] = useState<number>(0);
	const [missing, setMissing] = useState<Member[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState(false);

	useEffect(() => {
		if (!currentPlatoon?.id) return;
		(async () => {
			setLoading(true);
			try {
				const [mResp, vResp, msResp] = await Promise.all([
					fetch(`/api/vault/platoons/${currentPlatoon.id}/members`, {
						credentials: 'include',
					}),
					fetch(`/api/vault/platoons/${currentPlatoon.id}/version`, {
						credentials: 'include',
					}),
					fetch(
						`/api/vault/platoons/${currentPlatoon.id}/missing-shares`,
						{ credentials: 'include' },
					),
				]);
				if (mResp.ok) setMembers(await mResp.json());
				if (vResp.ok) setVersion((await vResp.json()).currentKeyVersion);
				if (msResp.ok) {
					const data = await msResp.json();
					setMissing(
						(data.missing as Member[]).map(m => ({ ...m, isOwner: false })),
					);
				}
			} finally {
				setLoading(false);
			}
		})();
	}, [currentPlatoon?.id, success]);

	// Wrap the existing master key for members who joined after the
	// platoon was initialized. Does NOT rotate the key — existing rows
	// stay decryptable for everyone who already has a share.
	const handleAddMissingShares = async () => {
		if (!currentPlatoon?.id) return;
		if (!vault.platoonKey) {
			setError(t('e2eeInit.unlockFirst'));
			return;
		}
		setBusy(true);
		setError(null);
		setSuccess(false);
		try {
			const shares = await Promise.all(
				missing.map(async m => ({
					userId: m.userId,
					wrappedKey: await wrapForMember(
						vault.platoonKey as Uint8Array,
						m.publicKey as string,
					),
				})),
			);
			const r = await fetch(
				`/api/vault/platoons/${currentPlatoon.id}/shares`,
				{
					method: 'POST',
					credentials: 'include',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						keyVersion: vault.keyVersion,
						shares,
					}),
				},
			);
			if (!r.ok) {
				const e = await r.json().catch(() => ({}));
				throw new Error(e.error || 'Failed to add shares');
			}
			setSuccess(true);
		} catch (e) {
			setError((e as Error).message);
		} finally {
			setBusy(false);
		}
	};

	const handleInitialize = async () => {
		if (!currentPlatoon?.id) return;
		setBusy(true);
		setError(null);
		setSuccess(false);
		const masterKey = await generatePlatoonMasterKey();
		try {
			const eligible = members.filter(m => !!m.publicKey);
			const skipped = members.filter(m => !m.publicKey);

			const shares = await Promise.all(
				eligible.map(async m => ({
					userId: m.userId,
					wrappedKey: await wrapForMember(masterKey, m.publicKey as string),
				})),
			);

			const r = await fetch(
				`/api/vault/platoons/${currentPlatoon.id}/initialize`,
				{
					method: 'POST',
					credentials: 'include',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ shares }),
				},
			);
			if (!r.ok) {
				const e = await r.json().catch(() => ({}));
				throw new Error(e.error || 'Initialization failed');
			}

			await vault.refresh();
			setSuccess(true);
			setVersion(v => v + 1);
			if (skipped.length) {
				setError(
					t('e2eeInit.skippedMembers', {
						count: skipped.length,
						names: skipped
							.map(m => `${m.firstName} ${m.lastName}`)
							.join(', '),
					}),
				);
			}
		} catch (e) {
			setError((e as Error).message);
		} finally {
			wipe(masterKey);
			setBusy(false);
		}
	};

	if (loading) return null;

	const ownerSelf = members.find(m => m.isOwner && m.email === user?.email);
	const isOwner = !!ownerSelf;
	const eligibleCount = members.filter(m => !!m.publicKey).length;
	const skippedCount = members.length - eligibleCount;

	return (
		<div className="e2ee-init">
			<div className="e2ee-init__head">
				<Shield size={16} />
				<span>{t('e2eeInit.title')}</span>
			</div>
			<p className="e2ee-init__lede">
				{version === 0
					? t('e2eeInit.notInitialized')
					: t('e2eeInit.initialized', { version })}
			</p>

			<ul className="e2ee-init__members">
				{members.map(m => (
					<li key={m.userId}>
						<span>
							{m.firstName} {m.lastName} <span className="muted">{m.email}</span>
						</span>
						<span className="e2ee-init__status">
							{m.publicKey ? (
								<span className="ok">key registered</span>
							) : (
								<span className="warn">
									<Lock size={11} /> no keypair yet
								</span>
							)}
						</span>
					</li>
				))}
			</ul>

			{error && <div className="e2ee-init__error">{error}</div>}
			{success && <div className="e2ee-init__success">{t('e2eeInit.success')}</div>}

			{isOwner ? (
				<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
					<button
						onClick={handleInitialize}
						disabled={busy || eligibleCount === 0}
						className="e2ee-init__btn"
					>
						{busy
							? t('e2eeInit.inProgress')
							: version === 0
								? t('e2eeInit.actionInitialize')
								: t('e2eeInit.actionRotate')}
					</button>
					{version > 0 && missing.length > 0 && vault.platoonKey && (
						<button
							onClick={handleAddMissingShares}
							disabled={busy}
							className="e2ee-init__btn e2ee-init__btn--secondary"
						>
							<UserPlus size={14} />{' '}
							{t('e2eeInit.actionAddMissing', { count: missing.length })}
						</button>
					)}
				</div>
			) : (
				<p className="e2ee-init__hint">{t('e2eeInit.ownerOnly')}</p>
			)}
			{skippedCount > 0 && (
				<p className="e2ee-init__hint">
					{t('e2eeInit.skippedHint', { count: skippedCount })}
				</p>
			)}
		</div>
	);
}

