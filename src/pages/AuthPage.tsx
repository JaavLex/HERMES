import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import LanguageSelector from '../components/LanguageSelector';
import logoSrc from '../assets/logo.svg';
import { APP_VERSION } from '../version';
import { loginWithPasskey, isPasskeySupported } from '../utils/passkey';

type Stage =
	| { kind: 'password' }
	| { kind: 'totp'; totpToken: string; password: string };

export function AuthPage() {
	const { t } = useTranslation();
	const { login, loginCompleteTotp } = useAuth();
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(false);
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [stage, setStage] = useState<Stage>({ kind: 'password' });
	const [code, setCode] = useState('');
	const [useRecovery, setUseRecovery] = useState(false);

	const handleLogin = async (e: React.FormEvent) => {
		e.preventDefault();
		setError('');
		setLoading(true);
		try {
			const step = await login(email, password);
			if (step?.requiresTotp) {
				setStage({ kind: 'totp', totpToken: step.totpToken, password });
				setCode('');
				setUseRecovery(false);
			}
		} catch (err: unknown) {
			setError((err as Error).message);
		} finally {
			setLoading(false);
		}
	};

	const handleTotpSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (stage.kind !== 'totp') return;
		setError('');
		setLoading(true);
		try {
			const trimmed = code.trim();
			await loginCompleteTotp(stage.totpToken, stage.password, {
				code: useRecovery ? undefined : trimmed,
				recoveryCode: useRecovery ? trimmed : undefined,
			});
		} catch (err) {
			setError((err as Error).message);
		} finally {
			setLoading(false);
		}
	};

	const handlePasskeyLogin = async () => {
		setError('');
		if (!email) {
			setError(t('auth.emailRequiredForPasskey'));
			return;
		}
		setLoading(true);
		try {
			await loginWithPasskey(email);
			window.location.reload();
		} catch (err) {
			setError((err as Error).message || 'Passkey login failed');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="hermes-auth">
			<header className="hermes-auth__masthead">
				<div className="hermes-auth__brand">
					<img src={logoSrc} alt="" className="hermes-auth__logo" aria-hidden />
					<span className="hermes-auth__wordmark">{t('app.name')}</span>
				</div>
				<div className="hermes-auth__masthead-right">
					<LanguageSelector />
				</div>
			</header>

			<main className="hermes-auth__main">
				<section className="hermes-auth__intro">
					<p className="hermes-auth__eyebrow">{t('app.tagline')}</p>
					<h1 className="hermes-auth__title">{t('app.motto')}</h1>
					<p className="hermes-auth__lede">{t('auth.intro')}</p>
				</section>

				<section className="hermes-auth__panel">
					<h2 className="hermes-auth__panel-title">{t('auth.login')}</h2>

					{error && (
						<div className="hermes-auth__error" role="alert">
							{error}
						</div>
					)}

					{stage.kind === 'password' ? (
						<form className="hermes-auth__form" onSubmit={handleLogin}>
							<label className="hermes-auth__field">
								<span className="hermes-auth__label">{t('auth.email')}</span>
								<input
									type="email"
									value={email}
									onChange={e => setEmail(e.target.value)}
									required
									autoComplete="email"
									className="hermes-auth__input"
								/>
							</label>

							<label className="hermes-auth__field">
								<span className="hermes-auth__label">{t('auth.password')}</span>
								<input
									type="password"
									value={password}
									onChange={e => setPassword(e.target.value)}
									required
									autoComplete="current-password"
									className="hermes-auth__input"
								/>
							</label>

							<button
								type="submit"
								disabled={loading}
								className="hermes-auth__submit"
							>
								{loading ? t('auth.loggingIn') : t('auth.loginButton')}
							</button>

							{isPasskeySupported() && (
								<button
									type="button"
									onClick={handlePasskeyLogin}
									disabled={loading}
									className="hermes-auth__submit hermes-auth__submit--secondary"
								>
									{t('auth.loginWithPasskey')}
								</button>
							)}
						</form>
					) : (
						<form className="hermes-auth__form" onSubmit={handleTotpSubmit}>
							<p className="hermes-auth__lede" style={{ marginBottom: 16 }}>
								{useRecovery
									? t('auth.totpRecoveryHint')
									: t('auth.totpHint')}
							</p>
							<label className="hermes-auth__field">
								<span className="hermes-auth__label">
									{useRecovery ? t('auth.totpRecoveryCode') : t('auth.totpCode')}
								</span>
								<input
									type="text"
									inputMode={useRecovery ? 'text' : 'numeric'}
									autoFocus
									autoComplete="one-time-code"
									value={code}
									onChange={e => setCode(e.target.value)}
									required
									className="hermes-auth__input"
								/>
							</label>
							<button
								type="submit"
								disabled={loading}
								className="hermes-auth__submit"
							>
								{loading ? t('auth.loggingIn') : t('auth.verify')}
							</button>
							<button
								type="button"
								onClick={() => {
									setUseRecovery(v => !v);
									setCode('');
								}}
								className="hermes-auth__submit hermes-auth__submit--secondary"
							>
								{useRecovery
									? t('auth.useTotpInstead')
									: t('auth.useRecoveryInstead')}
							</button>
							<button
								type="button"
								onClick={() => {
									setStage({ kind: 'password' });
									setCode('');
									setError('');
								}}
								className="hermes-auth__cancel"
							>
								{t('common.cancel')}
							</button>
						</form>
					)}

					<div className="hermes-auth__recover">
						<a href="/recover-vault">{t('recover.lostPassword')}</a>
					</div>
				</section>
			</main>

			<footer className="hermes-auth__foot">
				<span>
					{t('app.name')} · {APP_VERSION}
				</span>
				<span>{t('app.motto')}</span>
			</footer>
		</div>
	);
}
