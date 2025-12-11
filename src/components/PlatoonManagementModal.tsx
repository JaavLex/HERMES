import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
	X,
	Users,
	Key,
	Copy,
	Check,
	RefreshCw,
	Shield,
	Trash2,
	Power,
} from 'lucide-react';
import { format } from 'date-fns';
import { getDateFnsLocale } from '../i18n';

interface Member {
	id: string;
	userId: string;
	email: string;
	firstName: string;
	lastName: string;
	isOwner: boolean;
	joinedAt: string;
}

interface Platoon {
	id: string;
	name: string;
	inviteCode: string;
	invitesEnabled: boolean;
}

interface PlatoonManagementModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export default function PlatoonManagementModal({
	isOpen,
	onClose,
}: PlatoonManagementModalProps) {
	const { t } = useTranslation();
	const [platoon, setPlatoon] = useState<Platoon | null>(null);
	const [members, setMembers] = useState<Member[]>([]);
	const [loading, setLoading] = useState(true);
	const [copied, setCopied] = useState(false);
	const [isOwner, setIsOwner] = useState(false);

	const fetchData = async () => {
		setLoading(true);
		try {
			const [platoonRes, membersRes, meRes] = await Promise.all([
				fetch('/api/platoon/current', { credentials: 'include' }),
				fetch('/api/platoon/members', { credentials: 'include' }),
				fetch('/api/auth/me', { credentials: 'include' }),
			]);

			if (platoonRes.ok) {
				const platoonData = await platoonRes.json();
				setPlatoon(platoonData);
			}

			let membersData: Member[] = [];
			if (membersRes.ok) {
				membersData = await membersRes.json();
				setMembers(membersData);
			}

			if (meRes.ok) {
				const userData = await meRes.json();
				console.log('Current user:', userData);
				console.log('Members data:', membersData);
				const membershipData = membersData.find(m => m.userId === userData.id);
				console.log('Found membership:', membershipData);
				console.log('Setting isOwner to:', membershipData?.isOwner || false);
				setIsOwner(membershipData?.isOwner || false);
			}
		} catch (error) {
			console.error('Error fetching platoon data:', error);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		if (isOpen) {
			fetchData();
		}
	}, [isOpen]);

	const handleCopyCode = async () => {
		if (!platoon) return;
		try {
			await navigator.clipboard.writeText(platoon.inviteCode);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch (error) {
			console.error('Error copying code:', error);
		}
	};

	const handleRegenerateCode = async () => {
		if (!confirm(t('platoon.regenerateConfirm'))) return;

		try {
			const response = await fetch('/api/platoon/invite-code', {
				method: 'PATCH',
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				setPlatoon(data);
				alert(t('common.success'));
			} else {
				const error = await response.json();
				alert(error.error || t('common.error'));
			}
		} catch (error) {
			console.error('Error regenerating code:', error);
			alert(t('common.error'));
		}
	};

	const handleToggleInvites = async () => {
		if (!platoon) return;

		const confirmMsg = platoon.invitesEnabled
			? t('platoon.disableConfirm')
			: t('platoon.enableConfirm');

		if (!confirm(confirmMsg)) return;

		try {
			const response = await fetch('/api/platoon/invites-toggle', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify({ enabled: !platoon.invitesEnabled }),
			});

			if (response.ok) {
				const data = await response.json();
				setPlatoon(data);
			} else {
				const error = await response.json();
				alert(error.error || t('common.error'));
			}
		} catch (error) {
			console.error('Error toggling invites:', error);
			alert(t('common.error'));
		}
	};

	const handleRemoveMember = async (member: Member) => {
		if (
			!confirm(
				t('platoon.removeConfirm', {
					name: `${member.firstName} ${member.lastName}`,
				})
			)
		) {
			return;
		}

		try {
			const response = await fetch(`/api/platoon/members/${member.userId}`, {
				method: 'DELETE',
				credentials: 'include',
			});

			if (response.ok) {
				setMembers(members.filter(m => m.id !== member.id));
			} else {
				const error = await response.json();
				alert(error.error || t('common.error'));
			}
		} catch (error) {
			console.error('Error removing member:', error);
			alert(t('common.error'));
		}
	};

	if (!isOpen) return null;

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div
				className="modal-content platoon-modal"
				onClick={e => e.stopPropagation()}
			>
				<div className="modal-header">
					<Users size={20} />
					<h2>{t('platoon.title')}</h2>
					<button className="close-btn" onClick={onClose}>
						<X size={20} />
					</button>
				</div>

				<div className="modal-body">
					{loading ? (
						<div className="loading-state">{t('common.loading')}</div>
					) : (
						<>
							{/* Invite Code Section */}
							{platoon && (
								<div className="platoon-section">
									<div className="platoon-section-header">
										<Key size={18} />
										<h3>{t('platoon.inviteCode')}</h3>
									</div>

									<div className="invite-code-box">
										<div className="invite-code-display">
											<span className="invite-code">{platoon.inviteCode}</span>
											<button
												className="icon-btn"
												onClick={handleCopyCode}
												title={t('platoon.copyCode')}
											>
												{copied ? <Check size={18} /> : <Copy size={18} />}
											</button>
										</div>
										<p className="invite-code-info">{t('platoon.inviteInfo')}</p>
									</div>

									{isOwner && (
										<div className="platoon-controls">
											<button
												className="btn btn-secondary"
												onClick={handleRegenerateCode}
											>
												<RefreshCw size={16} />
												{t('platoon.regenerateCode')}
											</button>

											<button
												className={`btn ${
													platoon.invitesEnabled ? 'btn-warning' : 'btn-success'
												}`}
												onClick={handleToggleInvites}
											>
												<Power size={16} />
												{platoon.invitesEnabled
													? t('platoon.disableInvites')
													: t('platoon.enableInvites')}
											</button>
										</div>
									)}

									<div
										className={`invite-status ${
											platoon.invitesEnabled ? 'enabled' : 'disabled'
										}`}
									>
										{platoon.invitesEnabled ? (
											<>
												<Check size={14} />
												{t('platoon.invitesEnabled')}
											</>
										) : (
											<>
												<X size={14} />
												{t('platoon.invitesDisabled')}
											</>
										)}
									</div>
								</div>
							)}

							{/* Members Section */}
							<div className="platoon-section">
								<div className="platoon-section-header">
									<Users size={18} />
									<h3>{t('platoon.members')}</h3>
									<span className="member-count">
										{t('platoon.memberCount', { count: members.length })}
									</span>
								</div>

								<div className="members-list">
									{members.map(member => (
										<div key={member.id} className="member-item">
											<div className="member-info">
												<div className="member-name">
													{member.firstName} {member.lastName}
													{member.isOwner && (
														<span className="owner-badge">
															<Shield size={12} />
															{t('platoon.owner')}
														</span>
													)}
												</div>
												<div className="member-details">
													<span className="member-email">{member.email}</span>
													<span className="member-joined">
														{t('platoon.joinedOn')}{' '}
														{format(new Date(member.joinedAt), 'PP', {
															locale: getDateFnsLocale(),
														})}
													</span>
												</div>
											</div>

											{isOwner && !member.isOwner && (
												<button
													className="btn-icon-danger"
													onClick={() => handleRemoveMember(member)}
													title={t('platoon.removeMember')}
												>
													<Trash2 size={16} />
												</button>
											)}
										</div>
									))}
								</div>

								{!isOwner && (
									<div className="info-message">
										<p>{t('platoon.onlyOwner')}</p>
									</div>
								)}
							</div>
						</>
					)}
				</div>
			</div>
		</div>
	);
}
