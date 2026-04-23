import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import LanguageSelector from '../components/LanguageSelector';
import logoSrc from '../assets/logo.svg';

export function AuthPage() {
	const { t } = useTranslation();
	const { login, register } = useAuth();
	const [mode, setMode] = useState<'login' | 'register'>('login');
	const [registerMode, setRegisterMode] = useState<'create' | 'join'>('create');
	const [error, setError] = useState('');
	const [loading, setLoading] = useState(false);

	// Form fields
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [firstName, setFirstName] = useState('');
	const [lastName, setLastName] = useState('');
	const [platoonName, setPlatoonName] = useState('');
	const [inviteCode, setInviteCode] = useState('');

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

	const handleRegister = async (e: React.FormEvent) => {
		e.preventDefault();
		setError('');
		setLoading(true);

		try {
			await register({
				email,
				password,
				firstName,
				lastName,
				mode: registerMode,
				...(registerMode === 'create'
					? { platoonName }
					: { inviteCode: inviteCode.toUpperCase() }),
			});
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

				{/* Tab switcher */}
				<div
					style={{
						display: 'flex',
						marginBottom: '24px',
						borderBottom: '2px solid rgba(255, 255, 255, 0.2)',
					}}
				>
					<button
						onClick={() => setMode('login')}
						style={{
							flex: 1,
							padding: '12px',
							background: 'none',
							border: 'none',
							borderBottom: mode === 'login' ? '3px solid white' : 'none',
							color: mode === 'login' ? 'white' : 'rgba(255, 255, 255, 0.6)',
							fontWeight: mode === 'login' ? 'bold' : 'normal',
							cursor: 'pointer',
							transition: 'all 0.2s',
						}}
					>
						{t('auth.login')}
					</button>
					<button
						onClick={() => setMode('register')}
						style={{
							flex: 1,
							padding: '12px',
							background: 'none',
							border: 'none',
							borderBottom: mode === 'register' ? '3px solid white' : 'none',
							color: mode === 'register' ? 'white' : 'rgba(255, 255, 255, 0.6)',
							fontWeight: mode === 'register' ? 'bold' : 'normal',
							cursor: 'pointer',
							transition: 'all 0.2s',
						}}
					>
						{t('auth.register')}
					</button>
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
				{mode === 'login' && (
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
				)}

				{/* {t('auth.register')} Form */}
				{mode === 'register' && (
					<form onSubmit={handleRegister}>
						<div style={{ marginBottom: '16px' }}>
							<label
								style={{
									display: 'block',
									marginBottom: '6px',
									fontWeight: '500',
									color: 'white',
								}}
							>
								{t('auth.firstName')}
							</label>
							<input
								type="text"
								value={firstName}
								onChange={e => setFirstName(e.target.value)}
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

						<div style={{ marginBottom: '16px' }}>
							<label
								style={{
									display: 'block',
									marginBottom: '6px',
									fontWeight: '500',
									color: 'white',
								}}
							>
								{t('auth.lastName')}
							</label>
							<input
								type="text"
								value={lastName}
								onChange={e => setLastName(e.target.value)}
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

						<div style={{ marginBottom: '16px' }}>
							<label
								style={{
									display: 'block',
									marginBottom: '6px',
									fontWeight: '500',
									color: 'white',
								}}
							>
								Email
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

						<div style={{ marginBottom: '20px' }}>
							<label
								style={{
									display: 'block',
									marginBottom: '6px',
									fontWeight: '500',
									color: 'white',
								}}
							>
								Password
							</label>
							<input
								type="password"
								value={password}
								onChange={e => setPassword(e.target.value)}
								required
								minLength={6}
								style={{
									width: '100%',
									padding: '12px',
									border: '1px solid var(--border-color)',
									borderRadius: '8px',
									fontSize: '14px',
								}}
							/>
							<small style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '12px' }}>
								Minimum 6 characters
							</small>
						</div>

						{/* Create or {t('auth.joinPlatoon')} */}
						<div
							style={{
								marginBottom: '20px',
								padding: '16px',
								background: 'var(--background-secondary)',
								borderRadius: '8px',
							}}
						>
							<div style={{ marginBottom: '12px', display: 'flex', gap: '12px' }}>
								<button
									type="button"
									onClick={() => setRegisterMode('create')}
									className={
										registerMode === 'create'
											? 'register-mode-active'
											: 'register-mode-inactive'
									}
									style={{
										flex: 1,
										padding: '12px',
										background: registerMode === 'create' ? '#4a5f4a' : 'white',
										color: registerMode === 'create' ? '#ffffff' : '#4a5f4a',
										border: '2px solid #4a5f4a',
										borderRadius: '6px',
										cursor: 'pointer',
										fontWeight: '600',
										fontSize: '14px',
										transition: 'all 0.2s ease',
									}}
								>
									{t('auth.createPlatoon')}
								</button>
								<button
									type="button"
									onClick={() => setRegisterMode('join')}
									className={
										registerMode === 'join'
											? 'register-mode-active'
											: 'register-mode-inactive'
									}
									style={{
										flex: 1,
										padding: '12px',
										background: registerMode === 'join' ? '#4a5f4a' : 'white',
										color: registerMode === 'join' ? '#ffffff' : '#4a5f4a',
										border: '2px solid #4a5f4a',
										borderRadius: '6px',
										cursor: 'pointer',
										fontWeight: '600',
										fontSize: '14px',
										transition: 'all 0.2s ease',
									}}
								>
									{t('auth.joinPlatoon')}
								</button>
							</div>{' '}
							{registerMode === 'create' ? (
								<div>
									<label
										style={{
											display: 'block',
											marginBottom: '6px',
											fontWeight: '500',
											color: 'white',
										}}
									>
										{t('auth.platoonName')}
									</label>
									<input
										type="text"
										value={platoonName}
										onChange={e => setPlatoonName(e.target.value)}
										required
										placeholder="e.g., Log Platoon 1"
										style={{
											width: '100%',
											padding: '12px',
											border: '1px solid var(--border-color)',
											borderRadius: '8px',
											fontSize: '14px',
										}}
									/>
								</div>
							) : (
								<div>
									<label
										style={{
											display: 'block',
											marginBottom: '6px',
											fontWeight: '500',
											color: 'white',
										}}
									>
										{t('auth.inviteCode')}
									</label>
									<input
										type="text"
										value={inviteCode}
										onChange={e => setInviteCode(e.target.value.toUpperCase())}
										required
										placeholder="ABC123"
										maxLength={6}
										style={{
											width: '100%',
											padding: '12px',
											border: '1px solid var(--border-color)',
											borderRadius: '8px',
											fontSize: '14px',
											textTransform: 'uppercase',
											letterSpacing: '2px',
											fontWeight: 'bold',
											textAlign: 'center',
										}}
									/>
									<small
										style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '12px' }}
									>
										Enter the 6-character code from your platoon commander
									</small>
								</div>
							)}
						</div>

						<button
							type="submit"
							disabled={loading}
							className="btn btn-primary"
							style={{ width: '100%', padding: '14px', fontSize: '16px' }}
						>
							{loading
								? t('auth.registering')
								: registerMode === 'create'
								? t('auth.createPlatoon')
								: t('auth.joinPlatoon')}
						</button>
					</form>
				)}
			</div>
		</div>
	);
}
