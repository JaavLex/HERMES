import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Building2, Plus, UserPlus, Check, X } from 'lucide-react';

export default function PlatoonSwitcher() {
	const { currentPlatoon, platoons, switchPlatoon, joinPlatoon, createPlatoon } =
		useAuth();
	const [showMenu, setShowMenu] = useState(false);
	const [showJoinForm, setShowJoinForm] = useState(false);
	const [showCreateForm, setShowCreateForm] = useState(false);
	const [inviteCode, setInviteCode] = useState('');
	const [platoonName, setPlatoonName] = useState('');
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState('');

	const handleSwitchPlatoon = async (platoonId: string) => {
		if (platoonId === currentPlatoon?.id) {
			setShowMenu(false);
			return;
		}
		setLoading(true);
		setError('');
		try {
			await switchPlatoon(platoonId);
			setShowMenu(false);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to switch platoon');
		} finally {
			setLoading(false);
		}
	};

	const handleJoinPlatoon = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setError('');
		try {
			await joinPlatoon(inviteCode.toUpperCase());
			setInviteCode('');
			setShowJoinForm(false);
			setShowMenu(false);
			alert('Successfully joined platoon!');
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to join platoon');
		} finally {
			setLoading(false);
		}
	};

	const handleCreatePlatoon = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setError('');
		try {
			await createPlatoon(platoonName);
			setPlatoonName('');
			setShowCreateForm(false);
			setShowMenu(false);
			alert('Successfully created platoon!');
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Failed to create platoon');
		} finally {
			setLoading(false);
		}
	};

	if (!currentPlatoon) return null;

	return (
		<div style={{ position: 'relative' }}>
			<button
				onClick={() => setShowMenu(!showMenu)}
				style={{
					display: 'flex',
					alignItems: 'center',
					gap: '8px',
					padding: '8px 12px',
					background: 'rgba(255,255,255,0.1)',
					border: '1px solid rgba(255,255,255,0.2)',
					borderRadius: '6px',
					color: 'white',
					cursor: 'pointer',
					fontSize: '14px',
					width: '100%',
				}}
			>
				<Building2 size={16} />
				<span style={{ flex: 1, textAlign: 'left' }}>{currentPlatoon.name}</span>
				<span style={{ fontSize: '12px', opacity: 0.7 }}>▼</span>
			</button>

			{showMenu && (
				<>
					{/* Backdrop */}
					<div
						onClick={() => {
							setShowMenu(false);
							setShowJoinForm(false);
							setShowCreateForm(false);
							setError('');
						}}
						style={{
							position: 'fixed',
							top: 0,
							left: 0,
							right: 0,
							bottom: 0,
							zIndex: 999,
						}}
					/>

					{/* Menu */}
					<div
						style={{
							position: 'absolute',
							top: '100%',
							left: 0,
							right: 0,
							marginTop: '8px',
							background: '#2a3f2a',
							border: '1px solid rgba(255,255,255,0.2)',
							borderRadius: '8px',
							padding: '8px',
							zIndex: 1000,
							maxHeight: '400px',
							overflowY: 'auto',
						}}
					>
						{/* Platoon List */}
						<div style={{ marginBottom: '8px' }}>
							<div
								style={{
									fontSize: '11px',
									opacity: 0.7,
									textTransform: 'uppercase',
									marginBottom: '8px',
									padding: '0 8px',
								}}
							>
								Your Platoons
							</div>
							{platoons.map(platoon => (
								<button
									key={platoon.id}
									onClick={() => handleSwitchPlatoon(platoon.id)}
									disabled={loading}
									style={{
										width: '100%',
										padding: '10px 12px',
										background:
											platoon.id === currentPlatoon.id
												? 'rgba(74,95,74,0.5)'
												: 'transparent',
										border: 'none',
										borderRadius: '6px',
										color: 'white',
										cursor: loading ? 'not-allowed' : 'pointer',
										textAlign: 'left',
										marginBottom: '4px',
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
									}}
								>
									<Building2 size={14} />
									<span style={{ flex: 1 }}>{platoon.name}</span>
									{platoon.id === currentPlatoon.id && (
										<Check size={14} color="var(--success)" />
									)}
								</button>
							))}
						</div>

						{/* Divider */}
						<div
							style={{
								height: '1px',
								background: 'rgba(255,255,255,0.1)',
								margin: '8px 0',
							}}
						/>

						{/* Join Form */}
						{showJoinForm ? (
							<form onSubmit={handleJoinPlatoon} style={{ padding: '8px' }}>
								<div
									style={{
										marginBottom: '8px',
										fontSize: '13px',
										fontWeight: 'bold',
									}}
								>
									Join Platoon
								</div>
								<input
									type="text"
									value={inviteCode}
									onChange={e => setInviteCode(e.target.value.toUpperCase())}
									placeholder="INVITE CODE"
									maxLength={6}
									disabled={loading}
									style={{
										width: '100%',
										padding: '8px',
										background: 'rgba(0,0,0,0.3)',
										border: '1px solid rgba(255,255,255,0.2)',
										borderRadius: '4px',
										color: 'white',
										marginBottom: '8px',
										fontFamily: 'monospace',
										letterSpacing: '2px',
									}}
									autoFocus
								/>
								{error && (
									<div
										style={{
											color: 'var(--danger)',
											fontSize: '12px',
											marginBottom: '8px',
										}}
									>
										{error}
									</div>
								)}
								<div style={{ display: 'flex', gap: '8px' }}>
									<button
										type="submit"
										disabled={loading || !inviteCode}
										style={{
											flex: 1,
											padding: '8px',
											background: 'var(--success)',
											border: 'none',
											borderRadius: '4px',
											color: 'white',
											cursor: loading || !inviteCode ? 'not-allowed' : 'pointer',
											opacity: loading || !inviteCode ? 0.5 : 1,
										}}
									>
										{loading ? 'Joining...' : 'Join'}
									</button>
									<button
										type="button"
										onClick={() => {
											setShowJoinForm(false);
											setError('');
										}}
										disabled={loading}
										style={{
											padding: '8px',
											background: 'rgba(255,255,255,0.1)',
											border: 'none',
											borderRadius: '4px',
											color: 'white',
											cursor: 'pointer',
										}}
									>
										<X size={16} />
									</button>
								</div>
							</form>
						) : showCreateForm ? (
							<form onSubmit={handleCreatePlatoon} style={{ padding: '8px' }}>
								<div
									style={{
										marginBottom: '8px',
										fontSize: '13px',
										fontWeight: 'bold',
									}}
								>
									Create Platoon
								</div>
								<input
									type="text"
									value={platoonName}
									onChange={e => setPlatoonName(e.target.value)}
									placeholder="Platoon name"
									disabled={loading}
									style={{
										width: '100%',
										padding: '8px',
										background: 'rgba(0,0,0,0.3)',
										border: '1px solid rgba(255,255,255,0.2)',
										borderRadius: '4px',
										color: 'white',
										marginBottom: '8px',
									}}
									autoFocus
								/>
								{error && (
									<div
										style={{
											color: 'var(--danger)',
											fontSize: '12px',
											marginBottom: '8px',
										}}
									>
										{error}
									</div>
								)}
								<div style={{ display: 'flex', gap: '8px' }}>
									<button
										type="submit"
										disabled={loading || !platoonName}
										style={{
											flex: 1,
											padding: '8px',
											background: 'var(--success)',
											border: 'none',
											borderRadius: '4px',
											color: 'white',
											cursor: loading || !platoonName ? 'not-allowed' : 'pointer',
											opacity: loading || !platoonName ? 0.5 : 1,
										}}
									>
										{loading ? 'Creating...' : 'Create'}
									</button>
									<button
										type="button"
										onClick={() => {
											setShowCreateForm(false);
											setError('');
										}}
										disabled={loading}
										style={{
											padding: '8px',
											background: 'rgba(255,255,255,0.1)',
											border: 'none',
											borderRadius: '4px',
											color: 'white',
											cursor: 'pointer',
										}}
									>
										<X size={16} />
									</button>
								</div>
							</form>
						) : (
							<>
								{/* Join Button */}
								<button
									onClick={() => setShowJoinForm(true)}
									disabled={loading}
									style={{
										width: '100%',
										padding: '10px 12px',
										background: 'transparent',
										border: 'none',
										borderRadius: '6px',
										color: 'white',
										cursor: 'pointer',
										textAlign: 'left',
										marginBottom: '4px',
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
									}}
								>
									<UserPlus size={14} />
									<span>Join Another Platoon</span>
								</button>

								{/* Create Button */}
								<button
									onClick={() => setShowCreateForm(true)}
									disabled={loading}
									style={{
										width: '100%',
										padding: '10px 12px',
										background: 'transparent',
										border: 'none',
										borderRadius: '6px',
										color: 'white',
										cursor: 'pointer',
										textAlign: 'left',
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
									}}
								>
									<Plus size={14} />
									<span>Create New Platoon</span>
								</button>
							</>
						)}
					</div>
				</>
			)}
		</div>
	);
}
