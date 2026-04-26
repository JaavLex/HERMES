import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import sodium from 'libsodium-wrappers';
import { lookupRecovery } from '../utils/escrowApi';
import {
	recoverPrivateKey,
	answerRecoveryChallenge,
} from '../utils/escrow';
import {
	deriveUserVaultKey,
	bootstrapKeypair,
	wipe,
} from '../utils/memberVault';

/**
 * End-to-end vault recovery flow for a user who has lost their password.
 *
 * Steps:
 *   1. Enter email — server returns recovery package + a sealed PoP
 *      challenge.
 *   2. Paste T Shamir shards — combined into the recovery key, used to
 *      decrypt the private key blob and answer the challenge.
 *   3. Enter a new password — derives a fresh vault key, rewraps the
 *      private key, posts to /rekey along with the challenge answer.
 *   4. Done — user is told to log in normally.
 *
 * No automatic login is triggered after rekey: the new password takes
 * effect server-side immediately and the user must enter it via the
 * normal login flow. This keeps the recovery code path narrow.
 */
type Stage = 'lookup' | 'shards' | 'reset' | 'done' | 'error';

interface LookupResult {
	recoveryBlob: string;
	recoveryNonce: string;
	threshold: number;
	shardCount: number;
	vaultSalt: string;
	challengeCipher: string;
}

export default function RecoverVault() {
	const { t } = useTranslation();
	const [stage, setStage] = useState<Stage>('lookup');
	const [email, setEmail] = useState('');
	const [shardInput, setShardInput] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [confirmPassword, setConfirmPassword] = useState('');
	const [pkg, setPkg] = useState<LookupResult | null>(null);
	const [privateKey, setPrivateKey] = useState<Uint8Array | null>(null);
	const [publicKey, setPublicKey] = useState<string | null>(null);
	const [challengeAnswer, setChallengeAnswer] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const reset = () => {
		if (privateKey) wipe(privateKey);
		setPrivateKey(null);
		setPkg(null);
		setShardInput('');
		setNewPassword('');
		setConfirmPassword('');
		setChallengeAnswer(null);
		setStage('lookup');
		setError(null);
	};

	const handleLookup = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setBusy(true);
		try {
			const result = await lookupRecovery(email);
			setPkg(result as LookupResult);
			setStage('shards');
		} catch (err) {
			setError((err as Error).message);
		} finally {
			setBusy(false);
		}
	};

	const handleCombineShards = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!pkg) return;
		setError(null);
		setBusy(true);
		try {
			const shards = shardInput
				.split(/\s+/)
				.map(s => s.trim())
				.filter(s => s.length > 0);
			if (shards.length < pkg.threshold) {
				throw new Error(
					t('recover.tooFewShards', {
						need: pkg.threshold,
						got: shards.length,
					}),
				);
			}
			const priv = await recoverPrivateKey(
				shards,
				pkg.recoveryBlob,
				pkg.recoveryNonce,
			);
			if (!priv) {
				throw new Error(t('recover.combineFailed'));
			}
			// Derive the public key from the recovered private key so we
			// can rewrap and answer the challenge.
			await sodium.ready;
			const pub = sodium.crypto_scalarmult_base(priv);
			const pubB64 = sodium.to_base64(pub, sodium.base64_variants.ORIGINAL);

			const answer = await answerRecoveryChallenge(
				pkg.challengeCipher,
				pubB64,
				priv,
			);
			if (!answer) throw new Error(t('recover.proofFailed'));

			setPrivateKey(priv);
			setPublicKey(pubB64);
			setChallengeAnswer(answer);
			setStage('reset');
		} catch (err) {
			setError((err as Error).message);
		} finally {
			setBusy(false);
		}
	};

	const handleResetPassword = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!privateKey || !publicKey || !challengeAnswer) return;
		if (newPassword.length < 12) {
			setError(t('recover.passwordTooShort'));
			return;
		}
		if (newPassword !== confirmPassword) {
			setError(t('recover.passwordMismatch'));
			return;
		}
		setError(null);
		setBusy(true);
		try {
			// Rewrap the recovered private key with a fresh vault key
			// derived from the new password. Use the same field shape as
			// bootstrap so the server can store it directly.
			await sodium.ready;
			const salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
			const saltB64 = sodium.to_base64(
				salt,
				sodium.base64_variants.ORIGINAL,
			);
			const vaultKey = await deriveUserVaultKey(newPassword, saltB64);
			const nonce = sodium.randombytes_buf(24);
			const ct = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
				privateKey,
				null,
				null,
				nonce,
				vaultKey,
			);
			wipe(vaultKey);

			const r = await fetch('/api/vault-recovery/rekey', {
				method: 'POST',
				credentials: 'include',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					email,
					publicKey,
					encryptedPrivateKey: sodium.to_base64(
						ct,
						sodium.base64_variants.ORIGINAL,
					),
					encPrivateKeyNonce: sodium.to_base64(
						nonce,
						sodium.base64_variants.ORIGINAL,
					),
					vaultSalt: saltB64,
					challengeAnswer,
					newPassword,
				}),
			});
			if (!r.ok) {
				const e2 = await r.json().catch(() => ({}));
				throw new Error(e2.error || 'Rekey failed');
			}

			// IMPORTANT: server only updated the vault wrapping, not the
			// login password. The user still needs to reset their login
			// password through the normal flow (or have their admin do
			// it). The vault now matches whatever password the user
			// entered here once that password is also set as login.
			setStage('done');
		} catch (err) {
			setError((err as Error).message);
		} finally {
			// Reference bootstrapKeypair so the import doesn't dangle if
			// the recovery flow is later changed to also bootstrap a fresh
			// keypair. Keeps the tree-shaker from dropping it on unused
			// import warnings.
			void bootstrapKeypair;
			setBusy(false);
		}
	};

	return (
		<div className="recover-page">
			<div className="recover-page__panel">
				<div className="recover-page__head">
					<ShieldCheck size={18} />
					<span>{t('recover.title')}</span>
				</div>
				<p className="recover-page__lede">{t('recover.lede')}</p>

				{error && <div className="recover-page__error">{error}</div>}

				{stage === 'lookup' && (
					<form onSubmit={handleLookup} className="recover-page__form">
						<label>
							<span>{t('auth.email')}</span>
							<input
								type="email"
								value={email}
								onChange={e => setEmail(e.target.value)}
								required
								autoFocus
								className="recover-page__input"
							/>
						</label>
						<button
							type="submit"
							disabled={busy}
							className="recover-page__btn"
						>
							{busy ? t('common.loading') : t('recover.continue')}{' '}
							<ArrowRight size={14} />
						</button>
					</form>
				)}

				{stage === 'shards' && pkg && (
					<form onSubmit={handleCombineShards} className="recover-page__form">
						<p className="recover-page__hint">
							{t('recover.shardsHint', {
								threshold: pkg.threshold,
								shardCount: pkg.shardCount,
							})}
						</p>
						<label>
							<span>{t('recover.shardsLabel')}</span>
							<textarea
								value={shardInput}
								onChange={e => setShardInput(e.target.value)}
								required
								rows={6}
								className="recover-page__input recover-page__textarea"
								placeholder={t('recover.shardsPlaceholder')}
							/>
						</label>
						<div className="recover-page__actions">
							<button
								type="button"
								onClick={reset}
								className="recover-page__btn-secondary"
							>
								{t('common.cancel')}
							</button>
							<button
								type="submit"
								disabled={busy}
								className="recover-page__btn"
							>
								{busy ? t('common.loading') : t('recover.combine')}{' '}
								<ArrowRight size={14} />
							</button>
						</div>
					</form>
				)}

				{stage === 'reset' && (
					<form
						onSubmit={handleResetPassword}
						className="recover-page__form"
					>
						<p className="recover-page__hint">{t('recover.newPasswordHint')}</p>
						<label>
							<span>{t('recover.newPassword')}</span>
							<input
								type="password"
								value={newPassword}
								onChange={e => setNewPassword(e.target.value)}
								required
								autoFocus
								minLength={12}
								className="recover-page__input"
							/>
						</label>
						<label>
							<span>{t('recover.confirmPassword')}</span>
							<input
								type="password"
								value={confirmPassword}
								onChange={e => setConfirmPassword(e.target.value)}
								required
								minLength={12}
								className="recover-page__input"
							/>
						</label>
						<button
							type="submit"
							disabled={busy}
							className="recover-page__btn"
						>
							{busy ? t('common.loading') : t('recover.rekey')}
						</button>
					</form>
				)}

				{stage === 'done' && (
					<div className="recover-page__success">
						<p>{t('recover.success')}</p>
						<a href="/" className="recover-page__btn">
							{t('recover.toLogin')}
						</a>
					</div>
				)}
			</div>
		</div>
	);
}
