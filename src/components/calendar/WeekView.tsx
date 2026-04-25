import { isSameDay } from 'date-fns';
import { BookOpen } from 'lucide-react';
import { format } from 'date-fns';
import { getDateFnsLocale } from '../../i18n';
import type { CalendarEvent } from '../../types/calendar';
import {
	HOURS,
	getEventsWithColumns,
	getEventStyle,
} from './calendarHelpers';

interface WeekViewProps {
	weekDays: Date[];
	getEventsForDay: (day: Date) => CalendarEvent[];
	onEventClick: (event: CalendarEvent) => void;
	onJournalOpen: (date: Date) => void;
}

export default function WeekView({
	weekDays,
	getEventsForDay,
	onEventClick,
	onJournalOpen,
}: WeekViewProps) {
	return (
		<div className="cal-week-view">
			<div className="cal-week-header">
				<div className="cal-time-gutter"></div>
				{weekDays.map(day => (
					<div
						key={day.toISOString()}
						className={`cal-day-header ${isSameDay(day, new Date()) ? 'today' : ''}`}
					>
						<div className="cal-day-name">
							{format(day, 'EEE', { locale: getDateFnsLocale() })}
						</div>
						<div className="cal-day-num">{format(day, 'd')}</div>
						<button
							className="cal-journal-btn"
							onClick={() => onJournalOpen(day)}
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
				{weekDays.map(day => {
					const dayEventsWithCols = getEventsWithColumns(getEventsForDay(day));
					return (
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
								{dayEventsWithCols.map(({ event, column, totalColumns }) => {
									const style = getEventStyle(event, true, column, totalColumns);
									return (
										<div
											key={event.id}
											className={`cal-event ${!event.endTime ? 'no-end-time' : ''} ${
												event.isPriorityMission ? 'priority' : ''
											}`}
											style={style}
											onClick={() => onEventClick(event)}
											title={`${event.startTime}${
												event.endTime ? ` - ${event.endTime}` : ''
											}: ${event.title}`}
										>
											<div className="cal-event-content">
												<span className="cal-event-time">{event.startTime}</span>
												<span className="cal-event-title">{event.title}</span>
											</div>
										</div>
									);
								})}
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
