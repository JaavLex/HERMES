import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, Trash2, MessageCircle, Lock, LockOpen } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { getDateFnsLocale } from '../i18n';
import { useMemberVault } from '../contexts/MemberVaultContext';
import { useAuth } from '../contexts/AuthContext';
import {
	encryptWithPlatoonKey,
	decryptWithPlatoonKey,
} from '../utils/memberVault';
import PlatoonE2EEInit from './PlatoonE2EEInit';

interface ChatMessage {
	id: string;
	userId: string;
	userName: string;
	message: string;
	encVersion?: number;
	encNonce?: string | null;
	createdAt: string;
}

interface RenderedMessage extends ChatMessage {
	plaintext: string | null;
}

export default function PlatoonChat() {
	const { t } = useTranslation();
	const vault = useMemberVault();
	const { currentPlatoon } = useAuth();
	const isOwner = !!currentPlatoon?.isOwner;
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [rendered, setRendered] = useState<RenderedMessage[]>([]);
	const [newMessage, setNewMessage] = useState('');
	const [loading, setLoading] = useState(true);
	const [sending, setSending] = useState(false);
	const [currentUserId, setCurrentUserId] = useState<string>('');
	const chatContainerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		fetchMessages();
		fetchCurrentUser();
		const interval = setInterval(fetchMessages, 5000);
		return () => clearInterval(interval);
	}, []);

	// Re-render decryptions whenever messages change or the vault key flips.
	useEffect(() => {
		let cancelled = false;
		(async () => {
			const out: RenderedMessage[] = [];
			for (const m of messages) {
				const v = m.encVersion ?? 0;
				let pt: string | null;
				if (v === 0) {
					pt = m.message;
				} else if (v === 2) {
					pt = await decryptWithPlatoonKey(
						m.message,
						m.encNonce ?? '',
						vault.platoonKey,
					);
				} else {
					// v=1 (passphrase vault) is no longer supported in this client.
					// Render as locked to flag it for migration.
					pt = null;
				}
				out.push({ ...m, plaintext: pt });
			}
			if (!cancelled) setRendered(out);
		})();
		return () => {
			cancelled = true;
		};
	}, [messages, vault.platoonKey]);

	const fetchCurrentUser = async () => {
		try {
			const response = await fetch('/api/auth/me', { credentials: 'include' });
			if (response.ok) {
				const user = await response.json();
				setCurrentUserId(user.id);
			}
		} catch (error) {
			console.error('Error fetching current user:', error);
		}
	};

	const fetchMessages = async () => {
		try {
			const response = await fetch('/api/chat', { credentials: 'include' });
			if (response.ok) {
				const data = await response.json();
				setMessages(data);
			}
		} catch (error) {
			console.error('Error fetching messages:', error);
		} finally {
			setLoading(false);
		}
	};

	const handleSendMessage = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!newMessage.trim() || sending) return;

		// Only send ciphertext when the vault is unlocked for the active
		// platoon. If the platoon hasn't been initialized yet, the user
		// must have it set up by the owner first; we surface that state.
		if (vault.state !== 'unlocked' || !vault.platoonKey) {
			alert(t('vault.locked'));
			return;
		}

		setSending(true);
		try {
			const enc = await encryptWithPlatoonKey(
				newMessage.trim(),
				vault.platoonKey,
				vault.keyVersion,
			);
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				credentials: 'include',
				body: JSON.stringify({
					message: enc.message,
					encVersion: enc.encVersion,
					encNonce: enc.encNonce,
					keyVersion: enc.keyVersion,
				}),
			});

			if (response.ok) {
				const data: ChatMessage = await response.json();
				setMessages(m => [...m, data]);
				setNewMessage('');
			} else {
				const errorData = await response
					.json()
					.catch(() => ({ error: 'Unknown error' }));
				console.error('Error response:', errorData);
				alert(`Failed to send message: ${errorData.error || 'Unknown error'}`);
			}
		} catch (error) {
			console.error('Error sending message:', error);
			alert('Failed to send message. Please check your connection.');
		} finally {
			setSending(false);
		}
	};

	const handleDeleteMessage = async (messageId: string) => {
		if (!confirm(t('chat.deleteConfirm'))) return;
		try {
			const response = await fetch(`/api/chat/${messageId}`, {
				method: 'DELETE',
				credentials: 'include',
			});
			if (response.ok) {
				setMessages(messages.filter(m => m.id !== messageId));
			}
		} catch (error) {
			console.error('Error deleting message:', error);
		}
	};

	const formatMessageTime = (dateString: string) => {
		const date = new Date(dateString);
		const locale = getDateFnsLocale();
		if (isToday(date)) return format(date, 'HH:mm', { locale });
		if (isYesterday(date))
			return `${t('chat.yesterday')} ${format(date, 'HH:mm', { locale })}`;
		return format(date, 'dd/MM HH:mm', { locale });
	};

	const getRelativeTime = (dateString: string) => {
		const date = new Date(dateString);
		const now = new Date();
		const diffMinutes = Math.floor(
			(now.getTime() - date.getTime()) / (1000 * 60),
		);
		if (diffMinutes < 1) return t('chat.justNow');
		if (diffMinutes < 60) return t('chat.minutesAgo', { count: diffMinutes });
		const diffHours = Math.floor(diffMinutes / 60);
		if (diffHours < 24) return t('chat.hoursAgo', { count: diffHours });
		const diffDays = Math.floor(diffHours / 24);
		return t('chat.daysAgo', { count: diffDays });
	};

	if (loading) {
		return (
			<div className="chat-container">
				<div className="chat-header">
					<MessageCircle size={18} />
					<h3>{t('chat.title')}</h3>
				</div>
				<div className="chat-loading">{t('common.loading')}</div>
			</div>
		);
	}

	const isUnlocked = vault.state === 'unlocked';
	const hasEncrypted = messages.some(m => (m.encVersion ?? 0) >= 1);

	return (
		<div className="chat-container">
			<div className="chat-header">
				<MessageCircle size={18} />
				<h3>{t('chat.title')}</h3>
				<span className="chat-count">{messages.length}</span>
			</div>

			{vault.state === 'uninitialized' && isOwner && (
				<div style={{ padding: '12px' }}>
					<PlatoonE2EEInit />
				</div>
			)}

			{(hasEncrypted || isUnlocked) && (
				<div
					className={`chat-vault-bar ${isUnlocked ? 'is-unlocked' : 'is-locked'}`}
				>
					{isUnlocked ? <LockOpen size={12} /> : <Lock size={12} />}
					<span>
						{isUnlocked
							? `${t('vault.unlocked')} (v${vault.keyVersion})`
							: t('vault.locked')}
					</span>
					{isUnlocked && (
						<button onClick={() => vault.lock()}>{t('vault.lock')}</button>
					)}
				</div>
			)}

			<div className="chat-messages" ref={chatContainerRef}>
				{rendered.length === 0 ? (
					<div className="chat-empty">
						<MessageCircle size={32} />
						<p>{t('chat.noMessages')}</p>
					</div>
				) : (
					rendered.map(msg => (
						<div
							key={msg.id}
							className={`chat-message ${msg.userId === currentUserId ? 'own' : ''}`}
						>
							<div className="chat-message-header">
								<span className="chat-message-author">{msg.userName}</span>
								<span
									className="chat-message-time"
									title={formatMessageTime(msg.createdAt)}
								>
									{getRelativeTime(msg.createdAt)}
								</span>
							</div>
							<div className="chat-message-body">
								{msg.plaintext === null ? (
									<p className="chat-msg__locked">
										<Lock size={12} /> {t('vault.messageLocked')}
									</p>
								) : (
									<p>{msg.plaintext}</p>
								)}
								{msg.userId === currentUserId && (
									<button
										className="chat-message-delete"
										onClick={() => handleDeleteMessage(msg.id)}
										title={t('common.delete')}
									>
										<Trash2 size={14} />
									</button>
								)}
							</div>
						</div>
					))
				)}
			</div>

			<form className="chat-input-form" onSubmit={handleSendMessage}>
				<input
					type="text"
					className="chat-input"
					placeholder={
						isUnlocked
							? t('chat.placeholder')
							: t('vault.openPrompt')
					}
					value={newMessage}
					onChange={e => setNewMessage(e.target.value)}
					disabled={sending}
					maxLength={500}
				/>
				<button
					type="submit"
					className="chat-send-btn"
					disabled={!newMessage.trim() || sending}
					title={t('chat.send')}
				>
					<Send size={18} />
				</button>
			</form>

		</div>
	);
}
