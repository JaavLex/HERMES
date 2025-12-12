import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, Trash2, MessageCircle } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { getDateFnsLocale } from '../i18n';

interface ChatMessage {
	id: string;
	userId: string;
	userName: string;
	message: string;
	createdAt: string;
}

export default function PlatoonChat() {
	const { t } = useTranslation();
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [newMessage, setNewMessage] = useState('');
	const [loading, setLoading] = useState(true);
	const [sending, setSending] = useState(false);
	const [currentUserId, setCurrentUserId] = useState<string>('');
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const chatContainerRef = useRef<HTMLDivElement>(null);
	const isInitialMount = useRef(true);

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	};

	useEffect(() => {
		console.log('[PlatoonChat] Component mounted');
		fetchMessages();
		fetchCurrentUser();
		// Poll for new messages every 5 seconds
		const interval = setInterval(fetchMessages, 5000);
		return () => clearInterval(interval);
	}, []);

	useEffect(() => {
		// Don't auto-scroll on initial mount to prevent unwanted scrolling on mobile dashboard
		if (isInitialMount.current) {
			isInitialMount.current = false;
			return;
		}

		// Only auto-scroll to bottom if user is already near bottom of chat
		if (chatContainerRef.current) {
			const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
			const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;

			if (isNearBottom) {
				scrollToBottom();
			}
		}
	}, [messages]);

	const fetchCurrentUser = async () => {
		try {
			const response = await fetch('/api/auth/me', {
				credentials: 'include',
			});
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
			const response = await fetch('/api/chat', {
				credentials: 'include',
			});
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

		setSending(true);
		try {
			console.log('Sending message:', newMessage);
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				credentials: 'include',
				body: JSON.stringify({ message: newMessage }),
			});

			console.log('Response status:', response.status);

			if (response.ok) {
				const data = await response.json();
				console.log('Message sent successfully:', data);
				setMessages([...messages, data]);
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

		if (isToday(date)) {
			return format(date, 'HH:mm', { locale });
		} else if (isYesterday(date)) {
			return `${t('chat.yesterday')} ${format(date, 'HH:mm', { locale })}`;
		} else {
			return format(date, 'dd/MM HH:mm', { locale });
		}
	};

	const getRelativeTime = (dateString: string) => {
		const date = new Date(dateString);
		const now = new Date();
		const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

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

	return (
		<div className="chat-container">
			<div className="chat-header">
				<MessageCircle size={18} />
				<h3>{t('chat.title')}</h3>
				<span className="chat-count">{messages.length}</span>
			</div>

			<div className="chat-messages" ref={chatContainerRef}>
				{messages.length === 0 ? (
					<div className="chat-empty">
						<MessageCircle size={32} />
						<p>{t('chat.noMessages')}</p>
					</div>
				) : (
					messages.map(msg => (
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
								<p>{msg.message}</p>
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
				<div ref={messagesEndRef} />
			</div>

			<form className="chat-input-form" onSubmit={handleSendMessage}>
				<input
					type="text"
					className="chat-input"
					placeholder={t('chat.placeholder')}
					value={newMessage}
					onChange={e => {
						console.log('Input changed:', e.target.value);
						setNewMessage(e.target.value);
					}}
					disabled={sending}
					maxLength={500}
				/>
				<button
					type="submit"
					className="chat-send-btn"
					disabled={!newMessage.trim() || sending}
					title={t('chat.send')}
					onClick={() => console.log('Send button clicked, message:', newMessage)}
				>
					<Send size={18} />
				</button>
			</form>
		</div>
	);
}
