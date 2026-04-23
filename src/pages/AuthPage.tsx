import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import LanguageSelector from '../components/LanguageSelector';
import logoSrc from '../assets/logo.svg';

export function AuthPage() {
	const { t } = useTranslation();
	const { login } = useAuth();
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(false);

	// Form fields
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');

	const handleLogin = async (e: React.FormEvent) => {
		e.preventDefault();
		setError('');
		setLoading(true);

		try {
			await login(email, password);
		} catch (err: unknown) {
			setError((err as Error).message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div
			style={{
				background: 'linear-gradient(135deg, #4a5f4a 0%, #6b7c5e 100%)',
				width: '100%',
				padding: '40px 20px',
				minHeight: '100vh',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			<div style={{ maxWidth: '500px', width: '100%' }}>
				{/* Language Selector */}
				<div
					style={{
						display: 'flex',
						justifyContent: 'flex-end',
						marginBottom: '16px',
					}}
				>
					<LanguageSelector />
				</div>

				{/* HERMES Header */}
				<div style={{ textAlign: 'center', marginBottom: '30px' }}>
					<img
						src={logoSrc}
						alt="HERMES Logo"
						style={{
							width: '80px',
							height: '80px',
							marginBottom: '16px',
						}}
					/>
					<h1
						style={{
							fontSize: '48px',
							fontWeight: 'bold',
							color: 'var(--military-olive)',
							marginBottom: '8px',
							letterSpacing: '4px',
						}}
					>
						{t('app.name')}
					</h1>
					<p style={{ color: 'rgba(255, 255, 255, 0.8)', fontStyle: 'italic' }}>
						{t('app.motto')}
					</p>
				</div>

				{error && (
					<div
						style={{
							padding: '12px',
							background: 'rgba(255, 0, 0, 0.1)',
							border: '1px solid var(--danger)',
							borderRadius: '8px',
							color: 'var(--danger)',
							marginBottom: '20px',
							fontSize: '14px',
						}}
					>
						{error}
					</div>
				)}

				{/* Login Form */}
				<form onSubmit={handleLogin}>
					<div style={{ marginBottom: '16px' }}>
						<label
							style={{
								display: 'block',
								marginBottom: '6px',
								fontWeight: '500',
								color: 'white',
							}}
						>
							{t('auth.email')}
						</label>
						<input
							type="email"
							value={email}
							onChange={e => setEmail(e.target.value)}
							required
							style={{
								width: '100%',
								padding: '12px',
								border: '1px solid var(--border-color)',
								borderRadius: '8px',
								fontSize: '14px',
							}}
						/>
					</div>

					<div style={{ marginBottom: '24px' }}>
						<label
							style={{
								display: 'block',
								marginBottom: '6px',
								fontWeight: '500',
								color: 'white',
							}}
						>
							{t('auth.password')}
						</label>
						<input
							type="password"
							value={password}
							onChange={e => setPassword(e.target.value)}
							required
							style={{
								width: '100%',
								padding: '12px',
								border: '1px solid var(--border-color)',
								borderRadius: '8px',
								fontSize: '14px',
							}}
						/>
					</div>

					<button
						type="submit"
						disabled={loading}
						className="btn btn-primary"
						style={{ width: '100%', padding: '14px', fontSize: '16px' }}
					>
						{loading ? t('auth.loggingIn') : t('auth.loginButton')}
					</button>
				</form>
			</div>
		</div>
	);
}
