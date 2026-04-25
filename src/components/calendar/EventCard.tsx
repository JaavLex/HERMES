import { useTranslation } from 'react-i18next';
import {
	AlertTriangle,
	User,
	Users,
	Route,
	Navigation,
	Truck,
	Car,
	ClipboardList,
	Edit2,
	Trash2,
} from 'lucide-react';
import type { CalendarEvent } from '../../types/calendar';
import type { CommandSquad } from '../../types/org';
import type { Vehicle, Trailer } from '../../types/transport';
import {
	EVENT_TYPE_CONFIG,
	EVENT_TYPE_KEYS,
	PRIORITY_COLOR,
	parseJsonArray,
} from './calendarHelpers';

interface EventCardProps {
	event: CalendarEvent;
	commandSquad: CommandSquad | null;
	vehicles: Vehicle[];
	trailers: Trailer[];
	getPersonnelName: (id: string) => string;
	getRouteName: (id: string) => string;
	getConvoyName: (id: string) => string;
	getVehicleName: (id: string) => string;
	getTrailerName: (id: string) => string;
	getSquadName: (id: string) => string;
	onEdit: (event: CalendarEvent) => void;
	onDelete: (eventId: string) => void;
	onPersonnelClick: (id: string) => void;
	onSquadClick: (id: string) => void;
	onRouteClick: (id: string) => void;
	onConvoyClick: (id: string) => void;
	onVehicleClick: (vehicle: Vehicle) => void;
	onTrailerClick: (trailer: Trailer) => void;
	onOrderClick: (id: string) => void;
}

export default function EventCard({
	event,
	commandSquad,
	vehicles,
	trailers,
	getPersonnelName,
	getRouteName,
	getConvoyName,
	getVehicleName,
	getTrailerName,
	getSquadName,
	onEdit,
	onDelete,
	onPersonnelClick,
	onSquadClick,
	onRouteClick,
	onConvoyClick,
	onVehicleClick,
	onTrailerClick,
	onOrderClick,
}: EventCardProps) {
	const { t } = useTranslation();
	const typeConfig = EVENT_TYPE_CONFIG[event.eventType];
	const TypeIcon = typeConfig?.icon;
	const eventColor = event.isPriorityMission
		? PRIORITY_COLOR
		: typeConfig?.color || '#3498db';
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
		<details
			className={`cal-event-card-dropdown ${event.isPriorityMission ? 'priority' : ''}`}
			style={{ borderLeftColor: eventColor }}
		>
			<summary className="cal-event-summary">
				<div className="cal-summary-left">
					<span className="cal-card-time">
						{event.startTime}
						{event.endTime ? ` - ${event.endTime}` : ''}
					</span>
					<span className="cal-summary-title">{event.title}</span>
					{TypeIcon && (
						<span className="cal-summary-type" style={{ color: eventColor }}>
							<TypeIcon size={12} />
						</span>
					)}
				</div>
				<div className="cal-summary-right">
					{event.isPriorityMission && (
						<AlertTriangle size={14} className="cal-priority-icon" />
					)}
				</div>
			</summary>

			<div className="cal-event-content">
				{TypeIcon && (
					<div className="cal-card-type" style={{ color: eventColor }}>
						<TypeIcon size={12} />{' '}
						{t(`calendar.eventTypes.${EVENT_TYPE_KEYS[event.eventType]}`)}
					</div>
				)}

				{personName && (
					<div className="cal-card-person">
						<User size={12} /> {personName}
					</div>
				)}

				{linkedPersonnelIds.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<User size={12} /> {t('calendar.personnelLabel')}:
						</span>
						<div className="cal-card-links">
							{linkedPersonnelIds.map(id => (
								<button
									key={id}
									className="cal-link-btn personnel"
									onClick={() => onPersonnelClick(id)}
								>
									{getPersonnelName(id)}
								</button>
							))}
						</div>
					</div>
				)}

				{linkedSquadIds.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<Users size={12} /> {t('calendar.groupsLabel')}:
						</span>
						<div className="cal-card-links">
							{linkedSquadIds.map(id => (
								<button
									key={id}
									className={`cal-link-btn squad ${commandSquad?.id === id ? 'command' : ''}`}
									onClick={() => onSquadClick(id)}
								>
									{commandSquad?.id === id && <span className="cmd-badge">CMD</span>}
									{getSquadName(id)}
								</button>
							))}
						</div>
					</div>
				)}

				{linkedRouteIds.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<Route size={12} /> {t('calendar.routesLabel')}:
						</span>
						<div className="cal-card-links">
							{linkedRouteIds.map(id => (
								<button key={id} className="cal-link-btn route" onClick={() => onRouteClick(id)}>
									{getRouteName(id)}
								</button>
							))}
						</div>
					</div>
				)}

				{linkedConvoyIds.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<Navigation size={12} /> {t('calendar.convoysLabel')}:
						</span>
						<div className="cal-card-links">
							{linkedConvoyIds.map(id => (
								<button key={id} className="cal-link-btn convoy" onClick={() => onConvoyClick(id)}>
									{getConvoyName(id)}
								</button>
							))}
						</div>
					</div>
				)}

				{linkedVehicleIds.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<Truck size={12} /> {t('calendar.vehiclesLabel')}:
						</span>
						<div className="cal-card-links">
							{linkedVehicleIds.map(id => {
								const vehicle = vehicles.find(v => v.id === id);
								return (
									<button
										key={id}
										className="cal-link-btn vehicle"
										onClick={() => vehicle && onVehicleClick(vehicle)}
									>
										{getVehicleName(id)}
									</button>
								);
							})}
						</div>
					</div>
				)}

				{linkedTrailerIds.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<Car size={12} /> {t('calendar.trailersLabel')}:
						</span>
						<div className="cal-card-links">
							{linkedTrailerIds.map(id => {
								const trailer = trailers.find(tr => tr.id === id);
								return (
									<button
										key={id}
										className="cal-link-btn trailer"
										onClick={() => trailer && onTrailerClick(trailer)}
									>
										{getTrailerName(id)}
									</button>
								);
							})}
						</div>
					</div>
				)}

				{event.notes && <p className="cal-card-notes">{event.notes}</p>}

				{event.linkedOrders && event.linkedOrders.length > 0 && (
					<div className="cal-card-section-inline">
						<span className="cal-section-label">
							<ClipboardList size={12} /> {t('calendar.ordersLabel')}:
						</span>
						<div className="cal-card-links">
							{event.linkedOrders.map(order => (
								<button
									key={order.id}
									className={`cal-link-btn order ${order.status.toLowerCase()}`}
									onClick={() => onOrderClick(order.id)}
								>
									#{order.id.slice(-8).toUpperCase()}
								</button>
							))}
						</div>
					</div>
				)}

				<div className="cal-card-actions">
					<button onClick={() => onEdit(event)} title="Edit">
						<Edit2 size={14} /> {t('common.edit')}
					</button>
					<button onClick={() => onDelete(event.id)} className="delete" title="Delete">
						<Trash2 size={14} />
					</button>
				</div>
			</div>
		</details>
	);
}
