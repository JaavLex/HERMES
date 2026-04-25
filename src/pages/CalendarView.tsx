import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
	startOfWeek,
	endOfWeek,
	addDays,
	addWeeks,
	subWeeks,
} from 'date-fns';
import { useLookups } from '../contexts/LookupsContext';
import { useCalendarEvents } from '../hooks/calendar/useCalendarEvents';
import { useEventForm } from '../hooks/calendar/useEventForm';
import { useLinkedResources } from '../hooks/calendar/useLinkedResources';
import { useJournal } from '../hooks/calendar/useJournal';
import { useMediaQuery } from '../hooks/useMediaQuery';
import type { ViewMode, CalendarEvent } from '../types/calendar';
import type { Vehicle, Trailer } from '../types/transport';
import type { Personnel } from '../types/personnel';
import type { Squad, CommandSquad } from '../types/org';
import CalendarHeader from '../components/calendar/CalendarHeader';
import WeekView from '../components/calendar/WeekView';
import DayView from '../components/calendar/DayView';
import EventModal from '../components/calendar/EventModal';
import CalendarDetailModals from '../components/calendar/CalendarDetailModals';
import { printDayView, printWeekView } from '../components/calendar/calendarPrint';

export default function CalendarView() {
	const navigate = useNavigate();
	const { t } = useTranslation();
	const { getLabel } = useLookups();
	const isMobile = useMediaQuery('(max-width: 768px)');

	// Navigation state
	const [viewMode, setViewMode] = useState<ViewMode>('day');
	const [currentDate, setCurrentDate] = useState(new Date());

	// Detail modal state
	const [selectedPersonnel, setSelectedPersonnel] = useState<Personnel | null>(null);
	const [showPersonnelModal, setShowPersonnelModal] = useState(false);
	const [selectedSquad, setSelectedSquad] = useState<Squad | CommandSquad | null>(null);
	const [showSquadModal, setShowSquadModal] = useState(false);
	const [selectedOrder, setSelectedOrder] = useState<import('../types/logistics').LogisticalOrder | null>(null);
	const [showOrderModal, setShowOrderModal] = useState(false);
	const [selectedRoute, setSelectedRoute] = useState<import('../types/route').Route | null>(null);
	const [showRouteModal, setShowRouteModal] = useState(false);
	const [selectedConvoy, setSelectedConvoy] = useState<import('../types/convoy').ConvoyItinerary | null>(null);
	const [showConvoyModal, setShowConvoyModal] = useState(false);
	const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
	const [showVehicleModal, setShowVehicleModal] = useState(false);
	const [selectedTrailer, setSelectedTrailer] = useState<Trailer | null>(null);
	const [showTrailerModal, setShowTrailerModal] = useState(false);

	// Week boundaries
	const weekStart = useMemo(() => startOfWeek(currentDate, { weekStartsOn: 1 }), [currentDate]);
	const weekEnd = useMemo(() => endOfWeek(currentDate, { weekStartsOn: 1 }), [currentDate]);
	const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

	// Hooks
	const {
		vehicleBookings,
		trailerBookings,
		fetchBookingsForDate,
		saveEvent,
		removeEvent,
		getEventsForDay,
	} = useCalendarEvents({ currentDate, viewMode, weekStart, weekEnd });

	const resources = useLinkedResources();
	const journal = useJournal();

	const eventForm = useEventForm(currentDate);

	// Rank abbreviation helper
	const getRankAbbr = (rank: string): string => {
		const translated = t(`personnel.rankAbbreviations.${rank}`);
		return translated && !translated.includes('rankAbbreviations')
			? translated
			: getLabel('rank', rank);
	};

	// Lookup helpers
	const getPersonnelName = (id: string) => {
		const p = resources.personnel.find(x => x.id === id);
		return p ? `${getRankAbbr(p.rank)} ${p.lastName}` : '';
	};
	const getRouteName = (id: string) => resources.routes.find(r => r.id === id)?.name || 'Unknown Route';
	const getConvoyName = (id: string) => resources.convoys.find(c => c.id === id)?.name || 'Unknown Convoy';
	const getVehicleName = (id: string) => {
		const v = resources.vehicles.find(x => x.id === id);
		return v ? `${v.licensePlate} (${v.name})` : 'Unknown Vehicle';
	};
	const getTrailerName = (id: string) => {
		const tr = resources.trailers.find(x => x.id === id);
		return tr ? `${tr.licensePlate} (${tr.name})` : 'Unknown Trailer';
	};
	const getSquadName = (id: string) => {
		if (resources.commandSquad?.id === id) return resources.commandSquad.name;
		return resources.squads.find(s => s.id === id)?.name || 'Unknown Squad';
	};

	// Navigation
	const handleNavigate = (dir: 'prev' | 'next') => {
		if (viewMode === 'week') {
			setCurrentDate(dir === 'prev' ? subWeeks(currentDate, 1) : addWeeks(currentDate, 1));
		} else {
			setCurrentDate(dir === 'prev' ? addDays(currentDate, -1) : addDays(currentDate, 1));
		}
	};

	// Event CRUD
	const openEventModal = async (event?: CalendarEvent) => {
		if (event) {
			eventForm.openForEdit(event);
			try {
				const eventDate = event.date.slice(0, 10);
				await fetchBookingsForDate(eventDate);
			} catch {
				// non-fatal
			}
		} else {
			eventForm.openForCreate(currentDate);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const { formData, editingEvent, vehicleDriverAssignments, trailerDriverAssignments } = eventForm;

		if (formData.endTime && formData.startTime) {
			const toMins = (s: string) => parseInt(s.split(':')[0]) * 60 + parseInt(s.split(':')[1]);
			if (toMins(formData.endTime) <= toMins(formData.startTime)) {
				alert('End time must be after start time.');
				return;
			}
		}

		try {
			await saveEvent(
				{
					...formData,
					linkedOrderIds: JSON.stringify(formData.linkedOrderIds),
					linkedPersonnelIds: JSON.stringify(formData.linkedPersonnelIds),
					linkedSquadIds: JSON.stringify(formData.linkedSquadIds),
					linkedRouteIds: JSON.stringify(formData.linkedRouteIds),
					linkedConvoyIds: JSON.stringify(formData.linkedConvoyIds),
					linkedVehicleIds: JSON.stringify(formData.linkedVehicleIds),
					linkedTrailerIds: JSON.stringify(formData.linkedTrailerIds),
				},
				editingEvent,
				{
					vehicleIds: formData.linkedVehicleIds,
					trailerIds: formData.linkedTrailerIds,
					vehicleDriverAssignments,
					trailerDriverAssignments,
					date: formData.date,
					startTime: formData.startTime,
					endTime: formData.endTime,
					title: formData.title,
				}
			);
			eventForm.closeModal();
			alert(editingEvent ? 'Event updated!' : 'Event created!');
		} catch {
			alert('Error saving event');
		}
	};

	const handleDelete = async (eventId: string) => {
		if (!confirm(t('calendar.deleteEventConfirm'))) return;
		try {
			await removeEvent(eventId, vehicleBookings, trailerBookings);
		} catch {
			alert('Failed to delete event');
		}
	};

	// Detail modal openers
	const openPersonnelDetail = (personnelId: string) => {
		const p = resources.personnel.find(x => x.id === personnelId);
		if (p) { setSelectedPersonnel(p); setShowPersonnelModal(true); }
	};
	const openSquadDetail = (squadId: string) => {
		if (resources.commandSquad?.id === squadId) {
			setSelectedSquad(resources.commandSquad);
		} else {
			const sq = resources.squads.find(s => s.id === squadId);
			if (sq) setSelectedSquad(sq);
		}
		setShowSquadModal(true);
	};
	const openOrderDetail = (orderId: string) => {
		const o = resources.orders.find(x => x.id === orderId);
		if (o) { setSelectedOrder(o); setShowOrderModal(true); }
	};
	const openRouteDetail = (routeId: string) => {
		if (isMobile) { alert(t('calendar.mobileViewerDisabled')); return; }
		const r = resources.routes.find(x => x.id === routeId);
		if (r) { setSelectedRoute(r); setShowRouteModal(true); }
	};
	const openConvoyDetail = (convoyId: string) => {
		if (isMobile) { alert(t('calendar.mobileViewerDisabled')); return; }
		const c = resources.convoys.find(x => x.id === convoyId);
		if (c) { setSelectedConvoy(c); setShowConvoyModal(true); }
	};

	// Print helpers
	const printHelpers = { getPersonnelName, getSquadName, getVehicleName, getTrailerName, getRouteName, getConvoyName, t };
	const handlePrint = () => {
		if (viewMode === 'week') {
			printWeekView(weekStart, weekEnd, weekDays, getEventsForDay, printHelpers);
		} else {
			printDayView(currentDate, getEventsForDay(currentDate), printHelpers);
		}
	};

	const dayEvents = getEventsForDay(currentDate);

	return (
		<div className="page-container calendar-page">
			<CalendarHeader
				viewMode={viewMode}
				currentDate={currentDate}
				weekStart={weekStart}
				weekEnd={weekEnd}
				onNavigate={handleNavigate}
				onToday={() => setCurrentDate(new Date())}
				onNewEvent={() => openEventModal()}
				onPrint={handlePrint}
				onViewChange={setViewMode}
			/>

			<div className="cal-main">
				{viewMode === 'week' ? (
					<WeekView
						weekDays={weekDays}
						getEventsForDay={getEventsForDay}
						onEventClick={openEventModal}
						onJournalOpen={journal.openJournal}
					/>
				) : (
					<DayView
						currentDate={currentDate}
						events={dayEvents}
						commandSquad={resources.commandSquad}
						vehicles={resources.vehicles}
						trailers={resources.trailers}
						getPersonnelName={getPersonnelName}
						getRouteName={getRouteName}
						getConvoyName={getConvoyName}
						getVehicleName={getVehicleName}
						getTrailerName={getTrailerName}
						getSquadName={getSquadName}
						onEventClick={openEventModal}
						onEventDelete={handleDelete}
						onPersonnelClick={openPersonnelDetail}
						onSquadClick={openSquadDetail}
						onRouteClick={openRouteDetail}
						onConvoyClick={openConvoyDetail}
						onVehicleClick={v => { setSelectedVehicle(v); setShowVehicleModal(true); }}
						onTrailerClick={tr => { setSelectedTrailer(tr); setShowTrailerModal(true); }}
						onOrderClick={openOrderDetail}
						onJournalOpen={journal.openJournal}
					/>
				)}
			</div>

			{eventForm.showEventModal && (
				<EventModal
					isEditing={!!eventForm.editingEvent}
					editingEventId={eventForm.editingEvent?.id}
					formData={eventForm.formData}
					setFormData={eventForm.setFormData}
					personnel={resources.personnel}
					orders={resources.orders}
					routes={resources.routes}
					convoys={resources.convoys}
					vehicles={resources.vehicles}
					trailers={resources.trailers}
					squads={resources.squads}
					commandSquad={resources.commandSquad}
					vehicleBookings={vehicleBookings}
					trailerBookings={trailerBookings}
					vehicleDriverAssignments={eventForm.vehicleDriverAssignments}
					setVehicleDriverAssignments={eventForm.setVehicleDriverAssignments}
					trailerDriverAssignments={eventForm.trailerDriverAssignments}
					setTrailerDriverAssignments={eventForm.setTrailerDriverAssignments}
					getRankAbbr={getRankAbbr}
					onClose={eventForm.closeModal}
					onSubmit={handleSubmit}
				/>
			)}

			<CalendarDetailModals
				showPersonnelModal={showPersonnelModal}
				selectedPersonnel={selectedPersonnel}
				onClosePersonnel={() => setShowPersonnelModal(false)}
				getRankAbbr={getRankAbbr}
				showSquadModal={showSquadModal}
				selectedSquad={selectedSquad}
				onCloseSquad={() => setShowSquadModal(false)}
				showOrderModal={showOrderModal}
				selectedOrder={selectedOrder}
				onCloseOrder={() => setShowOrderModal(false)}
				onNavigateOrder={id => navigate(`/orders?highlight=${id}`)}
				showRouteModal={showRouteModal}
				selectedRoute={selectedRoute}
				onCloseRoute={() => setShowRouteModal(false)}
				showConvoyModal={showConvoyModal}
				selectedConvoy={selectedConvoy}
				onCloseConvoy={() => setShowConvoyModal(false)}
				showVehicleModal={showVehicleModal}
				selectedVehicle={selectedVehicle}
				onCloseVehicle={() => setShowVehicleModal(false)}
				onNavigateVehicle={id => navigate(`/transport?highlight=${id}`)}
				personnel={resources.personnel}
				showTrailerModal={showTrailerModal}
				selectedTrailer={selectedTrailer}
				onCloseTrailer={() => setShowTrailerModal(false)}
				onNavigateTrailer={id => navigate(`/transport?highlight=${id}`)}
				showJournalModal={journal.showJournalModal}
				journalDate={journal.journalModalDate}
				journalEntry={journal.journalEntry}
				journalLoading={journal.journalLoading}
				onCloseJournal={journal.closeJournal}
				onNavigateJournal={date => navigate(`/journal?date=${date}`)}
			/>
		</div>
	);
}
