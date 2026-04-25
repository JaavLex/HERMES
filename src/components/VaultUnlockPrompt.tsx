import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { useVault } from '../contexts/VaultContext';

/**
 * Modal-style passphrase prompt. Renders when a feature requires the
 * vault key but the vault is locked. Triggered explicitly by the
 * consuming component (e.g., the chat panel) — never globally, so users
 * who don't need E2EE today aren't bothered.
 *
 * The passphrase value is held only in component-local state and cleared
 * on unmount.
 */
export default function VaultUnlockPrompt({
	onCancel,
}: {
	onCancel?: () => void;
}) {
	const { t } = useTranslation();
	const { unlock, state, error } = useVault();
	const [passphrase, setPassphrase] = useState('');
	const isUnlocking = state === 'unlocking';

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		const ok = await unlock(passphrase);
		if (ok) setPassphrase('');
	};

	return (
		<div className="vault-prompt" role="dialog" aria-modal="true">
			<div className="vault-prompt__panel">
				<div className="vault-prompt__head">
					<Lock size={16} />
					<span>{t('vault.title')}</span>
				</div>
				<p className="vault-prompt__lede">{t('vault.lede')}</p>

				{error && <div className="vault-prompt__error">{error}</div>}

				<form onSubmit={submit} className="vault-prompt__form">
					<label className="vault-prompt__label">
						<span>{t('vault.passphrase')}</span>
						<input
							type="password"
							value={passphrase}
							onChange={e => setPassphrase(e.target.value)}
							autoFocus
							autoComplete="off"
							className="vault-prompt__input"
							disabled={isUnlocking}
							minLength={8}
							required
						/>
					</label>
					<div className="vault-prompt__actions">
						{onCancel && (
							<button
								type="button"
								onClick={onCancel}
								className="vault-prompt__btn-secondary"
								disabled={isUnlocking}
							>
								{t('common.cancel')}
							</button>
						)}
						<button
							type="submit"
							className="vault-prompt__btn-primary"
							disabled={isUnlocking || passphrase.length < 8}
						>
							{isUnlocking ? t('vault.unlocking') : t('vault.unlock')}
						</button>
					</div>
				</form>
				<p className="vault-prompt__hint">{t('vault.hint')}</p>
			</div>
		</div>
	);
}
