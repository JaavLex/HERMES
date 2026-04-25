import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import {
	AlertTriangle,
	User,
	Users,
	Route,
	Navigation,
	Truck,
	Car,
	ClipboardList,
	BookOpen,
} from 'lucide-react';
import { getDateFnsLocale } from '../../i18n';
import type { CalendarEvent } from '../../types/calendar';
import type { CommandSquad } from '../../types/org';
import type { Vehicle, Trailer } from '../../types/transport';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import {
	HOURS,
	getEventsWithColumns,
	getEventStyle,
	parseJsonArray,
} from './calendarHelpers';
import EventCard from './EventCard';

interface DayViewProps {
	currentDate: Date;
	events: CalendarEvent[];
	commandSquad: CommandSquad | null;
	vehicles: Vehicle[];
	trailers: Trailer[];
	getPersonnelName: (id: string) => string;
	getRouteName: (id: string) => string;
	getConvoyName: (id: string) => string;
	getVehicleName: (id: string) => string;
	getTrailerName: (id: string) => string;
	getSquadName: (id: string) => string;
	onEventClick: (event: CalendarEvent) => void;
	onEventDelete: (eventId: string) => void;
	onPersonnelClick: (id: string) => void;
	onSquadClick: (id: string) => void;
	onRouteClick: (id: string) => void;
	onConvoyClick: (id: string) => void;
	onVehicleClick: (vehicle: Vehicle) => void;
	onTrailerClick: (trailer: Trailer) => void;
	onOrderClick: (id: string) => void;
	onJournalOpen: (date: Date) => void;
}

export default function DayView({
	currentDate,
	events,
	commandSquad,
	vehicles,
	trailers,
	getPersonnelName,
	getRouteName,
	getConvoyName,
	getVehicleName,
	getTrailerName,
	getSquadName,
	onEventClick,
	onEventDelete,
	onPersonnelClick,
	onSquadClick,
	onRouteClick,
	onConvoyClick,
	onVehicleClick,
	onTrailerClick,
	onOrderClick,
	onJournalOpen,
}: DayViewProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const eventsWithColumns = getEventsWithColumns(events);

	return (
		<div className="cal-day-view">
			<div className="cal-day-header-bar">
				<div className="cal-day-title">
					<h2>{format(currentDate, 'EEEE', { locale: getDateFnsLocale() })}</h2>
					<span className="cal-day-full-date">
						{format(currentDate, 'MMMM d, yyyy', { locale: getDateFnsLocale() })}
					</span>
				</div>
				<div className="cal-day-header-actions no-print">
					<button className="btn btn-secondary" onClick={() => onJournalOpen(currentDate)}>
						<BookOpen size={16} />
						Open Journal
					</button>
				</div>
			</div>

			<div className="cal-day-content">
				{/* Timeline */}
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
							{eventsWithColumns.map(({ event, column, totalColumns }) => {
								const style = getEventStyle(event, false, column, totalColumns);
								const personName = event.linkedPersonnelId
									? getPersonnelName(event.linkedPersonnelId)
									: null;
								const linkedPersonnelIds = parseJsonArray(event.linkedPersonnelIds);
								const linkedSquadIds = parseJsonArray(event.linkedSquadIds);
								const linkedRouteIds = parseJsonArray(event.linkedRouteIds);
								const linkedConvoyIds = parseJsonArray(event.linkedConvoyIds);
								const linkedVehicleIds = parseJsonArray(event.linkedVehicleIds);
								const linkedTrailerIds = parseJsonArray(event.linkedTrailerIds);

								return (
									<div
										key={event.id}
										className={`cal-event-day ${!event.endTime ? 'no-end-time' : ''} ${
											event.isPriorityMission ? 'priority' : ''
										}`}
										style={style}
										onClick={() => onEventClick(event)}
									>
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

											<div className="cal-event-links-wrapper">
												{personName && (
													<div className="cal-event-person">
														<User size={12} /> {personName}
													</div>
												)}
												{linkedPersonnelIds.length > 0 && (
													<div className="cal-event-links-section">
														{linkedPersonnelIds.map(id => (
															<button
																key={id}
																className="cal-event-link personnel"
																onClick={e => { e.stopPropagation(); onPersonnelClick(id); }}
															>
																<User size={10} /> {getPersonnelName(id)}
															</button>
														))}
													</div>
												)}
												{linkedSquadIds.length > 0 && (
													<div className="cal-event-links-section">
														{linkedSquadIds.map(id => (
															<button
																key={id}
																className={`cal-event-link squad ${commandSquad?.id === id ? 'command' : ''}`}
																onClick={e => { e.stopPropagation(); onSquadClick(id); }}
															>
																<Users size={10} /> {getSquadName(id)}
															</button>
														))}
													</div>
												)}
												{linkedRouteIds.length > 0 && (
													<div className="cal-event-links-section">
														{linkedRouteIds.map(id => (
															<button
																key={id}
																className="cal-event-link route"
																onClick={e => { e.stopPropagation(); onRouteClick(id); }}
															>
																<Route size={10} /> {getRouteName(id)}
															</button>
														))}
													</div>
												)}
												{linkedConvoyIds.length > 0 && (
													<div className="cal-event-links-section">
														{linkedConvoyIds.map(id => (
															<button
																key={id}
																className="cal-event-link convoy"
																onClick={e => { e.stopPropagation(); onConvoyClick(id); }}
															>
																<Navigation size={10} /> {getConvoyName(id)}
															</button>
														))}
													</div>
												)}
												{linkedVehicleIds.length > 0 && (
													<div className="cal-event-links-section">
														{linkedVehicleIds.map(id => {
															const vehicle = vehicles.find(v => v.id === id);
															return (
																<button
																	key={id}
																	className="cal-event-link vehicle"
																	onClick={e => {
																		e.stopPropagation();
																		if (vehicle) onVehicleClick(vehicle);
																	}}
																>
																	<Truck size={10} /> {getVehicleName(id)}
																</button>
															);
														})}
													</div>
												)}
												{linkedTrailerIds.length > 0 && (
													<div className="cal-event-links-section">
														{linkedTrailerIds.map(id => {
															const trailer = trailers.find(tr => tr.id === id);
															return (
																<button
																	key={id}
																	className="cal-event-link trailer"
																	onClick={e => {
																		e.stopPropagation();
																		if (trailer) onTrailerClick(trailer);
																	}}
																>
																	<Car size={10} /> {getTrailerName(id)}
																</button>
															);
														})}
													</div>
												)}
												{event.linkedOrders && event.linkedOrders.length > 0 && (
													<div className="cal-event-links-section">
														{event.linkedOrders.map(order => (
															<button
																key={order.id}
																className={`cal-event-link order ${order.status.toLowerCase()}`}
																onClick={e => { e.stopPropagation(); onOrderClick(order.id); }}
															>
																<ClipboardList size={10} /> #{order.id.slice(-8).toUpperCase()}
															</button>
														))}
													</div>
												)}
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</div>
				</div>

				{/* Sidebar - hidden on mobile */}
				{!isMobile && (
					<div className="cal-events-sidebar">
						<h3>
							{t('calendar.events')} ({events.length})
						</h3>
						{events.length === 0 ? (
							<p className="cal-no-events">{t('calendar.noEventsScheduled')}</p>
						) : (
							<div className="cal-events-list">
								{events.map(event => (
									<EventCard
										key={event.id}
										event={event}
										commandSquad={commandSquad}
										vehicles={vehicles}
										trailers={trailers}
										getPersonnelName={getPersonnelName}
										getRouteName={getRouteName}
										getConvoyName={getConvoyName}
										getVehicleName={getVehicleName}
										getTrailerName={getTrailerName}
										getSquadName={getSquadName}
										onEdit={onEventClick}
										onDelete={onEventDelete}
										onPersonnelClick={onPersonnelClick}
										onSquadClick={onSquadClick}
										onRouteClick={onRouteClick}
										onConvoyClick={onConvoyClick}
										onVehicleClick={onVehicleClick}
										onTrailerClick={onTrailerClick}
										onOrderClick={onOrderClick}
									/>
								))}
							</div>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
