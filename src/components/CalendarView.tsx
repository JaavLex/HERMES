import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	Calendar as CalendarIcon,
	ChevronLeft,
	ChevronRight,
	Plus,
	Edit2,
	Trash2,
	AlertTriangle,
	BookOpen,
	User,
	ClipboardList,
	X,
	ExternalLink,
} from 'lucide-react';
import {
	format,
	startOfWeek,
	endOfWeek,
	addDays,
	addWeeks,
	subWeeks,
	isSameDay,
	parseISO,
} from 'date-fns';

interface LogisticalOrder {
	id: string;
	orderDate: string;
	platoon: string;
	company: string;
	personInChargeName: string;
	personInChargeRank: string;
	status: string;
}

interface CalendarEvent {
	id: string;
	title: string;
	date: string;
	startTime: string;
	endTime?: string | null;
	isPriorityMission: boolean;
	linkedPersonnelId?: string | null;
	linkedOrderIds?: string | null;
	linkedOrders?: LogisticalOrder[];
	notes?: string | null;
	createdAt: string;
	updatedAt: string;
}

interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: string;
	function: string;
}

type ViewMode = 'week' | 'day';

const HOURS = Array.from({ length: 15 }, (_, i) => i + 6); // 06:00 to 20:00

export default function CalendarView() {
	const navigate = useNavigate();
	const [events, setEvents] = useState<CalendarEvent[]>([]);
	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [orders, setOrders] = useState<LogisticalOrder[]>([]);
	const [viewMode, setViewMode] = useState<ViewMode>('day'); // Default to day view
	const [currentDate, setCurrentDate] = useState(new Date());
	const [showEventModal, setShowEventModal] = useState(false);
	const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

	const [formData, setFormData] = useState({
		title: '',
		date: format(new Date(), 'yyyy-MM-dd'),
		startTime: '08:00',
		endTime: '',
		isPriorityMission: false,
		linkedPersonnelId: '',
		linkedOrderIds: [] as string[],
		notes: '',
	});

	// Calculate week boundaries
	const weekStart = useMemo(
		() => startOfWeek(currentDate, { weekStartsOn: 1 }),
		[currentDate]
	);
	const weekEnd = useMemo(
		() => endOfWeek(currentDate, { weekStartsOn: 1 }),
		[currentDate]
	);
	const weekDays = useMemo(
		() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
		[weekStart]
	);

	useEffect(() => {
		const fetchData = async () => {
			try {
				// Fetch events
				let url = '/api/calendar';
				if (viewMode === 'week') {
					url += `?startDate=${format(weekStart, 'yyyy-MM-dd')}&endDate=${format(
						weekEnd,
						'yyyy-MM-dd'
					)}`;
				} else {
					url += `?date=${format(currentDate, 'yyyy-MM-dd')}`;
				}

				const eventsRes = await fetch(url);
				if (eventsRes.ok) {
					const data = await eventsRes.json();
					setEvents(data);
				}

				// Fetch personnel
				const personnelRes = await fetch('/api/personnel');
				if (personnelRes.ok) {
					const data = await personnelRes.json();
					setPersonnel(data);
				}

				// Fetch orders (pending ones for linking)
				const ordersRes = await fetch('/api/orders');
				if (ordersRes.ok) {
					const data = await ordersRes.json();
					setOrders(data);
				}
			} catch (error) {
				console.error('Error fetching data:', error);
			}
		};

		fetchData();
	}, [currentDate, viewMode, weekStart, weekEnd]);

	const refetchEvents = async () => {
		try {
			let url = '/api/calendar';
			if (viewMode === 'week') {
				url += `?startDate=${format(weekStart, 'yyyy-MM-dd')}&endDate=${format(
					weekEnd,
					'yyyy-MM-dd'
				)}`;
			} else {
				url += `?date=${format(currentDate, 'yyyy-MM-dd')}`;
			}

			const response = await fetch(url);
			if (response.ok) {
				const data = await response.json();
				setEvents(data);
			}
		} catch (error) {
			console.error('Error fetching calendar events:', error);
		}
	};

	const handleNavigate = (direction: 'prev' | 'next') => {
		if (viewMode === 'week') {
			setCurrentDate(
				direction === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1)
			);
		} else {
			setCurrentDate(
				direction === 'prev' ? addDays(currentDate, -1) : addDays(currentDate, 1)
			);
		}
	};

	const goToToday = () => {
		setCurrentDate(new Date());
	};

	const openEventModal = (event?: CalendarEvent) => {
		if (event) {
			setEditingEvent(event);
			const orderIds = event.linkedOrderIds ? JSON.parse(event.linkedOrderIds) : [];
			setFormData({
				title: event.title,
				date: format(parseISO(event.date), 'yyyy-MM-dd'),
				startTime: event.startTime,
				endTime: event.endTime || '',
				isPriorityMission: event.isPriorityMission,
				linkedPersonnelId: event.linkedPersonnelId || '',
				linkedOrderIds: orderIds,
				notes: event.notes || '',
			});
		} else {
			setEditingEvent(null);
			setFormData({
				title: '',
				date: format(currentDate, 'yyyy-MM-dd'),
				startTime: '08:00',
				endTime: '',
				isPriorityMission: false,
				linkedPersonnelId: '',
				linkedOrderIds: [],
				notes: '',
			});
		}
		setShowEventModal(true);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		try {
			const method = editingEvent ? 'PUT' : 'POST';
			const url = editingEvent
				? `/api/calendar/${editingEvent.id}`
				: '/api/calendar';

			const response = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(formData),
			});

			if (response.ok) {
				setShowEventModal(false);
				refetchEvents();
				alert(editingEvent ? 'Event updated!' : 'Event created!');
			} else {
				alert('Failed to save event');
			}
		} catch (error) {
			console.error('Error saving event:', error);
			alert('Error saving event');
		}
	};

	const handleDelete = async (eventId: string) => {
		if (!confirm('Delete this event?')) return;

		try {
			const response = await fetch(`/api/calendar/${eventId}`, {
				method: 'DELETE',
			});

			if (response.ok) {
				refetchEvents();
			} else {
				alert('Failed to delete event');
			}
		} catch (error) {
			console.error('Error deleting event:', error);
		}
	};

	const getPersonnelName = (id: string) => {
		const person = personnel.find(p => p.id === id);
		return person ? `${person.rank} ${person.lastName}` : '';
	};

	const getEventsForDay = (day: Date) => {
		return events.filter(e => isSameDay(parseISO(e.date), day));
	};

	const timeToMinutes = (time: string): number => {
		const [hours, minutes] = time.split(':').map(Number);
		return hours * 60 + minutes;
	};

	const getEventStyle = (event: CalendarEvent, isWeekView: boolean) => {
		const startMinutes = timeToMinutes(event.startTime);
		const startHour = Math.floor(startMinutes / 60);
		const startOffset = startMinutes % 60;

		const pixelsPerHour = isWeekView ? 40 : 80;
		const baseTop = ((startHour - 6) * 60 + startOffset) * (pixelsPerHour / 60);

		if (!event.endTime) {
			return {
				top: `${baseTop}px`,
				height: '4px',
				backgroundColor: event.isPriorityMission ? '#e74c3c' : '#3498db',
			};
		}

		const endMinutes = timeToMinutes(event.endTime);
		const durationMinutes = endMinutes - startMinutes;
		const height = durationMinutes * (pixelsPerHour / 60);

		return {
			top: `${baseTop}px`,
			height: `${Math.max(height, 30)}px`,
			backgroundColor: event.isPriorityMission
				? 'rgba(231, 76, 60, 0.9)'
				: 'rgba(52, 152, 219, 0.9)',
		};
	};

	const openJournal = (date: Date) => {
		navigate(`/journal?date=${format(date, 'yyyy-MM-dd')}`);
	};

	const goToOrder = (orderId: string) => {
		navigate(`/orders?highlight=${orderId}`);
	};

	const toggleOrderSelection = (orderId: string) => {
		setFormData(prev => {
			const current = prev.linkedOrderIds;
			if (current.includes(orderId)) {
				return { ...prev, linkedOrderIds: current.filter(id => id !== orderId) };
			} else {
				return { ...prev, linkedOrderIds: [...current, orderId] };
			}
		});
	};

	const renderWeekView = () => (
		<div className="cal-week-view">
			<div className="cal-week-header">
				<div className="cal-time-gutter"></div>
				{weekDays.map(day => (
					<div
						key={day.toISOString()}
						className={`cal-day-header ${isSameDay(day, new Date()) ? 'today' : ''}`}
					>
						<div className="cal-day-name">{format(day, 'EEE')}</div>
						<div className="cal-day-num">{format(day, 'd')}</div>
						<button
							className="cal-journal-btn"
							onClick={() => openJournal(day)}
							title="Open journal"
						>
							<BookOpen size={12} />
						</button>
					</div>
				))}
			</div>
			<div className="cal-week-body">
				<div className="cal-time-gutter">
					{HOURS.map(hour => (
						<div key={hour} className="cal-time-label">
							{hour.toString().padStart(2, '0')}:00
						</div>
					))}
				</div>
				{weekDays.map(day => (
					<div
						key={day.toISOString()}
						className={`cal-day-col ${isSameDay(day, new Date()) ? 'today' : ''}`}
					>
						<div className="cal-time-slots">
							{HOURS.map(hour => (
								<div key={hour} className="cal-time-slot"></div>
							))}
						</div>
						<div className="cal-events-layer">
							{getEventsForDay(day).map(event => {
								const style = getEventStyle(event, true);
								const isMarker = !event.endTime;
								return (
									<div
										key={event.id}
										className={`cal-event ${isMarker ? 'marker' : ''} ${
											event.isPriorityMission ? 'priority' : ''
										}`}
										style={style}
										onClick={() => openEventModal(event)}
										title={`${event.startTime}${
											event.endTime ? ` - ${event.endTime}` : ''
										}: ${event.title}`}
									>
										{!isMarker && (
											<div className="cal-event-content">
												<span className="cal-event-time">{event.startTime}</span>
												<span className="cal-event-title">{event.title}</span>
											</div>
										)}
									</div>
								);
							})}
						</div>
					</div>
				))}
			</div>
		</div>
	);

	const renderDayView = () => {
		const dayEvents = getEventsForDay(currentDate);

		return (
			<div className="cal-day-view">
				<div className="cal-day-header-bar">
					<div className="cal-day-title">
						<h2>{format(currentDate, 'EEEE')}</h2>
						<span className="cal-day-full-date">
							{format(currentDate, 'MMMM d, yyyy')}
						</span>
					</div>
					<button className="btn-secondary" onClick={() => openJournal(currentDate)}>
						<BookOpen size={16} />
						Open Journal
					</button>
				</div>

				<div className="cal-day-content">
					{/* Timeline View */}
					<div className="cal-timeline">
						<div className="cal-time-gutter">
							{HOURS.map(hour => (
								<div key={hour} className="cal-time-label-day">
									{hour.toString().padStart(2, '0')}:00
								</div>
							))}
						</div>
						<div className="cal-timeline-events">
							<div className="cal-time-slots-day">
								{HOURS.map(hour => (
									<div key={hour} className="cal-time-slot-day"></div>
								))}
							</div>
							<div className="cal-events-layer-day">
								{dayEvents.map(event => {
									const style = getEventStyle(event, false);
									const isMarker = !event.endTime;
									const personName = event.linkedPersonnelId
										? getPersonnelName(event.linkedPersonnelId)
										: null;

									return (
										<div
											key={event.id}
											className={`cal-event-day ${isMarker ? 'marker' : ''} ${
												event.isPriorityMission ? 'priority' : ''
											}`}
											style={style}
											onClick={() => openEventModal(event)}
										>
											{!isMarker && (
												<div className="cal-event-content-day">
													<div className="cal-event-header">
														<span className="cal-event-time-day">
															{event.startTime}
															{event.endTime ? ` - ${event.endTime}` : ''}
														</span>
														{event.isPriorityMission && (
															<span className="cal-priority-badge">
																<AlertTriangle size={12} /> Priority
															</span>
														)}
													</div>
													<div className="cal-event-title-day">{event.title}</div>
													{personName && (
														<div className="cal-event-person">
															<User size={12} /> {personName}
														</div>
													)}
													{event.linkedOrders && event.linkedOrders.length > 0 && (
														<div className="cal-event-orders">
															{event.linkedOrders.map(order => (
																<button
																	key={order.id}
																	className={`cal-order-link ${
																		order.status === 'DELIVERED'
																			? 'delivered'
																			: 'pending'
																	}`}
																	onClick={e => {
																		e.stopPropagation();
																		goToOrder(order.id);
																	}}
																	title={`Go to order: ${order.platoon}`}
																>
																	<ClipboardList size={11} />
																	{order.platoon}
																	<ExternalLink size={10} />
																</button>
															))}
														</div>
													)}
												</div>
											)}
											{isMarker && (
												<div className="cal-marker-content">
													<span className="cal-marker-time">{event.startTime}</span>
													<span className="cal-marker-title">{event.title}</span>
													{personName && (
														<span className="cal-marker-person">({personName})</span>
													)}
												</div>
											)}
										</div>
									);
								})}
							</div>
						</div>
					</div>

					{/* Events List Sidebar */}
					<div className="cal-events-sidebar">
						<h3>Events ({dayEvents.length})</h3>
						{dayEvents.length === 0 ? (
							<p className="cal-no-events">No events scheduled</p>
						) : (
							<div className="cal-events-list">
								{dayEvents.map(event => {
									const personName = event.linkedPersonnelId
										? getPersonnelName(event.linkedPersonnelId)
										: null;
									return (
										<div
											key={event.id}
											className={`cal-event-card ${
												event.isPriorityMission ? 'priority' : ''
											}`}
										>
											<div className="cal-card-header">
												<span className="cal-card-time">
													{event.startTime}
													{event.endTime ? ` - ${event.endTime}` : ' ●'}
												</span>
												{event.isPriorityMission && (
													<AlertTriangle size={14} className="cal-priority-icon" />
												)}
											</div>
											<h4>{event.title}</h4>
											{personName && (
												<div className="cal-card-person">
													<User size={12} /> {personName}
												</div>
											)}
											{event.notes && (
												<p className="cal-card-notes">{event.notes}</p>
											)}
											{event.linkedOrders && event.linkedOrders.length > 0 && (
												<div className="cal-card-orders">
													<span className="cal-card-orders-label">
														Linked Orders:
													</span>
													{event.linkedOrders.map(order => (
														<button
															key={order.id}
															className={`cal-order-btn ${
																order.status === 'DELIVERED'
																	? 'delivered'
																	: 'pending'
															}`}
															onClick={() => goToOrder(order.id)}
														>
															<ClipboardList size={12} />
															{order.platoon} - {order.personInChargeName}
															<ExternalLink size={10} />
														</button>
													))}
												</div>
											)}
											<div className="cal-card-actions">
												<button onClick={() => openEventModal(event)} title="Edit">
													<Edit2 size={14} /> Edit
												</button>
												<button
													onClick={() => handleDelete(event.id)}
													className="delete"
													title="Delete"
												>
													<Trash2 size={14} />
												</button>
											</div>
										</div>
									);
								})}
							</div>
						)}
					</div>
				</div>
			</div>
		);
	};

	return (
		<div className="calendar-page">
			<div className="cal-header">
				<div className="cal-header-left">
					<CalendarIcon size={28} />
					<h1>Mission Calendar</h1>
				</div>
				<div className="cal-header-right">
					<div className="cal-view-toggle">
						<button
							className={viewMode === 'day' ? 'active' : ''}
							onClick={() => setViewMode('day')}
						>
							Day
						</button>
						<button
							className={viewMode === 'week' ? 'active' : ''}
							onClick={() => setViewMode('week')}
						>
							Week
						</button>
					</div>
					<button className="btn-primary" onClick={() => openEventModal()}>
						<Plus size={18} />
						New Event
					</button>
				</div>
			</div>

			<div className="cal-nav">
				<button onClick={() => handleNavigate('prev')} className="cal-nav-btn">
					<ChevronLeft size={24} />
				</button>
				<div className="cal-current-date">
					{viewMode === 'week'
						? `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`
						: format(currentDate, 'MMMM d, yyyy')}
				</div>
				<button onClick={() => handleNavigate('next')} className="cal-nav-btn">
					<ChevronRight size={24} />
				</button>
				<button onClick={goToToday} className="cal-today-btn">
					Today
				</button>
			</div>

			<div className="cal-main">
				{viewMode === 'week' ? renderWeekView() : renderDayView()}
			</div>

			{/* Event Modal */}
			{showEventModal && (
				<div className="modal-overlay" onClick={() => setShowEventModal(false)}>
					<div
						className="modal-content cal-modal"
						onClick={e => e.stopPropagation()}
					>
						<div className="modal-header">
							<h2>{editingEvent ? 'Edit Event' : 'New Event'}</h2>
							<button onClick={() => setShowEventModal(false)} className="close-btn">
								<X size={24} />
							</button>
						</div>
						<form onSubmit={handleSubmit}>
							<div className="cal-form-group">
								<label>Title *</label>
								<input
									type="text"
									value={formData.title}
									onChange={e => setFormData({ ...formData, title: e.target.value })}
									placeholder="Event title"
									required
								/>
							</div>

							<div className="cal-form-row">
								<div className="cal-form-group">
									<label>Date *</label>
									<input
										type="date"
										value={formData.date}
										onChange={e =>
											setFormData({ ...formData, date: e.target.value })
										}
										required
									/>
								</div>
								<div className="cal-form-group">
									<label>Start Time *</label>
									<input
										type="time"
										value={formData.startTime}
										onChange={e =>
											setFormData({ ...formData, startTime: e.target.value })
										}
										required
									/>
								</div>
								<div className="cal-form-group">
									<label>End Time</label>
									<input
										type="time"
										value={formData.endTime}
										onChange={e =>
											setFormData({ ...formData, endTime: e.target.value })
										}
									/>
									<small>Leave empty for a time marker</small>
								</div>
							</div>

							<div className="cal-form-group cal-checkbox">
								<label>
									<input
										type="checkbox"
										checked={formData.isPriorityMission}
										onChange={e =>
											setFormData({
												...formData,
												isPriorityMission: e.target.checked,
											})
										}
									/>
									<AlertTriangle size={16} />
									<span>Priority Mission</span>
								</label>
							</div>

							<div className="cal-form-group">
								<label>
									<User size={14} /> Assigned Personnel
								</label>
								<select
									value={formData.linkedPersonnelId}
									onChange={e =>
										setFormData({ ...formData, linkedPersonnelId: e.target.value })
									}
								>
									<option value="">-- None --</option>
									{personnel.map(p => (
										<option key={p.id} value={p.id}>
											{p.rank} {p.lastName} {p.firstName}
										</option>
									))}
								</select>
							</div>

							<div className="cal-form-group">
								<label>
									<ClipboardList size={14} /> Linked Orders (Deadlines)
								</label>
								<div className="cal-orders-select">
									{orders.length === 0 ? (
										<p className="cal-no-orders">No orders available</p>
									) : (
										orders.map(o => (
											<label
												key={o.id}
												className={`cal-order-option ${
													formData.linkedOrderIds.includes(o.id) ? 'selected' : ''
												}`}
											>
												<input
													type="checkbox"
													checked={formData.linkedOrderIds.includes(o.id)}
													onChange={() => toggleOrderSelection(o.id)}
												/>
												<span
													className={`cal-order-status ${o.status.toLowerCase()}`}
												>
													{o.status}
												</span>
												<span className="cal-order-info">
													{format(parseISO(o.orderDate), 'dd.MM')} - {o.platoon} (
													{o.personInChargeName})
												</span>
											</label>
										))
									)}
								</div>
							</div>

							<div className="cal-form-group">
								<label>Notes</label>
								<textarea
									value={formData.notes}
									onChange={e => setFormData({ ...formData, notes: e.target.value })}
									rows={3}
									placeholder="Additional notes..."
								/>
							</div>

							<div className="cal-form-actions">
								<button
									type="button"
									onClick={() => setShowEventModal(false)}
									className="btn-secondary"
								>
									Cancel
								</button>
								<button type="submit" className="btn-primary">
									{editingEvent ? 'Update Event' : 'Create Event'}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
