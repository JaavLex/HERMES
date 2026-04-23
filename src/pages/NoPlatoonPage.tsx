import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, Plus, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import LanguageSelector from '../components/LanguageSelector';
import logoSrc from '../assets/logo.svg';

export default function NoPlatoonPage() {
	const { t } = useTranslation();
	const { user, createPlatoon, joinPlatoon, logout } = useAuth();
	const [mode, setMode] = useState<'select' | 'create' | 'join'>('select');
	const [platoonName, setPlatoonName] = useState('');
	const [inviteCode, setInviteCode] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleCreate = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!platoonName.trim()) return;

		setLoading(true);
		setError('');
		try {
			await createPlatoon(platoonName);
			window.location.reload(); // Reload to get new platoon data
		} catch (err) {
			setError(err instanceof Error ? err.message : 'An error occurred');
		} finally {
			setLoading(false);
		}
	};

	const handleJoin = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!inviteCode.trim()) return;

		setLoading(true);
		setError('');
		try {
			await joinPlatoon(inviteCode);
			window.location.reload(); // Reload to get new platoon data
		} catch (err) {
			setError(err instanceof Error ? err.message : 'An error occurred');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="no-platoon-container">
			<div className="no-platoon-content">
				{/* User Info and Language Selector */}
				<div
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						marginBottom: '16px',
					}}
				>
					<div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
						<div style={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '14px' }}>
							<div style={{ fontSize: '11px', opacity: 0.7, marginBottom: '2px' }}>
								{t('auth.loggedInAs')}
							</div>
							<div style={{ fontWeight: 'bold' }}>
								{user?.firstName} {user?.lastName}
							</div>
						</div>
						<button
							onClick={logout}
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: '6px',
								padding: '8px 12px',
								background: 'rgba(255, 0, 0, 0.15)',
								border: '1px solid rgba(255, 0, 0, 0.3)',
								borderRadius: '6px',
								color: '#ff6b6b',
								cursor: 'pointer',
								fontSize: '13px',
								fontWeight: '500',
							}}
						>
							<LogOut size={14} />
							{t('auth.logout')}
						</button>
					</div>
					<LanguageSelector />
				</div>

				{/* Logo and Title */}
				<div className="no-platoon-header">
					<img src={logoSrc} alt="HERMES Logo" className="app-logo-large" />
					<h1>{t('noPlatoon.title')}</h1>
					<p className="subtitle">{t('noPlatoon.subtitle')}</p>
					<p className="description">{t('noPlatoon.description')}</p>
				</div>

				{/* Selection or Form */}
				{mode === 'select' && (
					<div className="no-platoon-actions">
						<button
							className="btn btn-primary btn-large"
							onClick={() => setMode('create')}
						>
							<Plus size={20} />
							{t('noPlatoon.createButton')}
						</button>
						<button
							className="btn btn-secondary btn-large"
							onClick={() => setMode('join')}
						>
							<LogIn size={20} />
							{t('noPlatoon.joinButton')}
						</button>
					</div>
				)}

				{mode === 'create' && (
					<div className="no-platoon-form">
						<h2>
							<Users size={20} />
							{t('noPlatoon.createTitle')}
						</h2>
						<form onSubmit={handleCreate}>
							<div className="form-group">
								<label>{t('noPlatoon.platoonNameLabel')}</label>
								<input
									type="text"
									value={platoonName}
									onChange={e => setPlatoonName(e.target.value)}
									placeholder={t('noPlatoon.platoonNamePlaceholder')}
									disabled={loading}
									required
								/>
							</div>
							{error && <div className="error-message">{error}</div>}
							<div className="form-actions">
								<button
									type="button"
									className="btn btn-secondary"
									onClick={() => {
										setMode('select');
										setError('');
									}}
									disabled={loading}
								>
									{t('common.cancel')}
								</button>
								<button type="submit" className="btn btn-primary" disabled={loading}>
									{loading ? t('noPlatoon.creating') : t('common.save')}
								</button>
							</div>
						</form>
					</div>
				)}

				{mode === 'join' && (
					<div className="no-platoon-form">
						<h2>
							<LogIn size={20} />
							{t('noPlatoon.joinTitle')}
						</h2>
						<form onSubmit={handleJoin}>
							<div className="form-group">
								<label>{t('noPlatoon.inviteCodeLabel')}</label>
								<input
									type="text"
									value={inviteCode}
									onChange={e => setInviteCode(e.target.value.toUpperCase())}
									placeholder={t('noPlatoon.inviteCodePlaceholder')}
									maxLength={6}
									disabled={loading}
									required
								/>
							</div>
							{error && <div className="error-message">{error}</div>}
							<div className="form-actions">
								<button
									type="button"
									className="btn btn-secondary"
									onClick={() => {
										setMode('select');
										setError('');
									}}
									disabled={loading}
								>
									{t('common.cancel')}
								</button>
								<button type="submit" className="btn btn-primary" disabled={loading}>
									{loading ? t('noPlatoon.joining') : t('common.save')}
								</button>
							</div>
						</form>
					</div>
				)}
			</div>
		</div>
	);
}
