import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getDateFnsLocale } from '../i18n';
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
	Truck,
	Package,
	GraduationCap,
	Dumbbell,
	Route,
	Navigation,
	Users,
	Car,
	Fuel,
	Wrench,
	AlertCircle,
	Printer,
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
import RouteViewerModal from './RouteViewerModal';
import ConvoyViewerModal from './ConvoyViewerModal';

interface JournalEntry {
	id: string;
	date: string;
	notes?: string;
	retrospectivePersonnel?: string;
	retrospectiveInstruction?: string;
	retrospectiveLogistics?: string;
	retrospectiveConduct?: string;
	perspectivePersonnel?: string;
	perspectiveInstruction?: string;
	perspectiveLogistics?: string;
	perspectiveConduct?: string;
	createdAt: string;
	updatedAt: string;
}

interface OrderItem {
	supplyId?: string;
	trailerId?: string;
	name: string;
	natoClass: string;
	quantity: number;
	returned: number;
	unit: string;
	sourceName?: string;
}

interface LogisticalOrder {
	id: string;
	orderDate: string;
	platoon: string;
	company: string;
	personInChargeName: string;
	personInChargeRank: string;
	status: string;
	notes?: string;
	orderItems?: string | OrderItem[];
}

type AssignmentMode = 'PERSONNEL' | 'GROUPS';

interface CalendarEvent {
	id: string;
	title: string;
	date: string;
	startTime: string;
	endTime?: string | null;
	eventType: EventType;
	isPriorityMission: boolean;
	linkedPersonnelId?: string | null;
	linkedOrderIds?: string | null;
	linkedOrders?: LogisticalOrder[];
	notes?: string | null;
	// New multi-assignment fields
	assignmentMode?: AssignmentMode;
	linkedPersonnelIds?: string | null;
	linkedSquadIds?: string | null;
	linkedRouteIds?: string | null;
	linkedConvoyIds?: string | null;
	linkedVehicleIds?: string | null;
	linkedTrailerIds?: string | null;
	createdAt: string;
	updatedAt: string;
}

type EventType =
	| 'INSTRUCTION'
	| 'SUPPLY_MISSION'
	| 'TRANSPORT'
	| 'EXERCISE'
	| 'MEETING'
	| 'OTHER';

const EVENT_TYPE_CONFIG: Record<
	EventType,
	{ label: string; color: string; icon: typeof GraduationCap }
> = {
	INSTRUCTION: { label: 'Instruction', color: '#3498db', icon: GraduationCap },
	SUPPLY_MISSION: { label: 'Supply Mission', color: '#27ae60', icon: Package },
	TRANSPORT: { label: 'Transport', color: '#9b59b6', icon: Truck },
	EXERCISE: { label: 'Exercise', color: '#f39c12', icon: Dumbbell },
	MEETING: { label: 'Meeting', color: '#1abc9c', icon: User },
	OTHER: { label: 'Other', color: '#7f8c8d', icon: ClipboardList },
};

const PRIORITY_COLOR = '#e74c3c';

const RANKS: Record<string, string> = {
	SOLDIER: 'Sdt',
	CORPORAL: 'Cpl',
	SERGEANT: 'Sgt',
	STAFF_SERGEANT: 'SSgt',
	LIEUTENANT: 'Lt',
};

// Translation-aware getters (fallback to hardcoded values)
const getRankAbbr = (rank: string, t: (key: string) => string): string => {
	const translated = t(`personnel.rankAbbreviations.${rank}`);
	return translated && !translated.includes('rankAbbreviations')
		? translated
		: RANKS[rank] || rank;
};

const EVENT_TYPE_KEYS: Record<EventType, string> = {
	INSTRUCTION: 'instruction',
	SUPPLY_MISSION: 'supplyMission',
	TRANSPORT: 'transport',
	EXERCISE: 'exercise',
	MEETING: 'meeting',
	OTHER: 'other',
};

// Mobile detection hook
const useMediaQuery = (query: string) => {
	const [matches, setMatches] = useState(false);
	useEffect(() => {
		const media = window.matchMedia(query);
		if (media.matches !== matches) setMatches(media.matches);
		const listener = () => setMatches(media.matches);
		media.addEventListener('change', listener);
		return () => media.removeEventListener('change', listener);
	}, [matches, query]);
	return matches;
};

interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: string;
	function: string;
	licenses?: string | string[];
	weaponRestriction?: boolean;
	presence?: boolean;
	medicalExemption?: boolean;
	notes?: string | null;
}

interface MapPoint {
	id: string;
	name: string;
	type: string;
	lat: number;
	lng: number;
}

interface AvoidArea {
	id: string;
	name: string;
	bounds: [[number, number], [number, number]];
	reason: string;
}

interface MustGoPoint {
	id: string;
	name: string;
	lat: number;
	lng: number;
	priority: number;
}

interface DbRoute {
	id: string;
	name: string;
	type: string;
	geometry?: {
		type: string;
		coordinates: [number, number][];
	};
	fromPoint?: MapPoint;
	toPoint?: MapPoint;
	avoidAreas?: AvoidArea[];
	mustGoPoints?: MustGoPoint[];
}

interface ConvoyPath {
	name: 'ALPHA' | 'BRAVO' | 'CHARLIE';
	color: string;
	coordinates: [number, number][];
	description: string;
}

interface PhaseLine {
	name: string;
	coordinates: { lat: number; lng: number }[];
	distanceFromStart: number;
	checkpoints: { path: string; lat: number; lng: number }[];
}

interface RallyPoint {
	name: string;
	lat: number;
	lng: number;
	description: string;
	distanceFromStart: number;
}

interface ConvoyItinerary {
	id: string;
	name: string;
	pen: { lat: number; lng: number; name: string };
	pec: { lat: number; lng: number; name: string };
	paths: ConvoyPath[];
	phaseLines?: PhaseLine[];
	rallyPoints?: RallyPoint[];
	avoidAreas?: AvoidArea[];
	totalDistance: number;
	createdAt?: Date | string;
}

interface Squad {
	id: string;
	name: string;
	squadLeaderId?: string | null;
	squadLeader?: Personnel;
	members?: Array<{ id: string; personnelId: string; personnel?: Personnel }>;
}

interface CommandSquad {
	id: string;
	name: string;
	platoonLeaderId?: string | null;
	helperIds?: string[];
	platoonLeader?: Personnel;
	helpers?: Personnel[];
	squads?: Squad[];
}

interface Vehicle {
	id: string;
	name: string;
	licensePlate: string;
	vehicleType: string;
	isFunctional: boolean;
	fuelCapacity: number;
	currentFuel: number;
	notes?: string;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	isLogisticPlatoon: boolean;
}

interface VehicleBooking {
	id: string;
	vehicleId: string;
	customName: string; // External unit name (required)
	customUnit?: string | null; // External company/unit
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose: string;
	notes?: string | null;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	eventId?: string | null;
}

interface TrailerBooking {
	id: string;
	trailerId: string;
	customName: string; // External unit name (required)
	customUnit?: string | null; // External company/unit
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose: string;
	notes?: string | null;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	eventId?: string | null;
}

interface Trailer {
	id: string;
	name: string;
	licensePlate: string;
	trailerType: string;
	isFunctional: boolean;
	fuelCapacity?: number;
	currentFuel?: number;
	notes?: string;
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
}

type ViewMode = 'week' | 'day';

const HOURS = Array.from({ length: 24 }, (_, i) => i); // 00:00 to 23:00 (full day)

export default function CalendarView() {
	const navigate = useNavigate();
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const [events, setEvents] = useState<CalendarEvent[]>([]);
	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [orders, setOrders] = useState<LogisticalOrder[]>([]);
	const [routes, setRoutes] = useState<DbRoute[]>([]);
	const [convoys, setConvoys] = useState<ConvoyItinerary[]>([]);
	const [squads, setSquads] = useState<Squad[]>([]);
	const [commandSquad, setCommandSquad] = useState<CommandSquad | null>(null);
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [trailers, setTrailers] = useState<Trailer[]>([]);
	const [vehicleBookings, setVehicleBookings] = useState<VehicleBooking[]>([]);
	const [trailerBookings, setTrailerBookings] = useState<TrailerBooking[]>([]);
	const [viewMode, setViewMode] = useState<ViewMode>('day'); // Default to day view
	const [currentDate, setCurrentDate] = useState(new Date());
	const [showEventModal, setShowEventModal] = useState(false);
	const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

	// Detail modal states
	const [showPersonnelModal, setShowPersonnelModal] = useState(false);
	const [selectedPersonnel, setSelectedPersonnel] = useState<Personnel | null>(null);
	const [showSquadModal, setShowSquadModal] = useState(false);
	const [selectedSquad, setSelectedSquad] = useState<Squad | CommandSquad | null>(
		null
	);
	const [showOrderModal, setShowOrderModal] = useState(false);
	const [selectedOrder, setSelectedOrder] = useState<LogisticalOrder | null>(null);
	const [showRouteModal, setShowRouteModal] = useState(false);
	const [selectedRoute, setSelectedRoute] = useState<DbRoute | null>(null);
	const [showConvoyModal, setShowConvoyModal] = useState(false);
	const [selectedConvoy, setSelectedConvoy] = useState<ConvoyItinerary | null>(null);
	const [showVehicleModal, setShowVehicleModal] = useState(false);
	const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
	const [showTrailerModal, setShowTrailerModal] = useState(false);
	const [selectedTrailer, setSelectedTrailer] = useState<Trailer | null>(null);
	const [showJournalModal, setShowJournalModal] = useState(false);
	const [selectedJournalEntry, setSelectedJournalEntry] =
		useState<JournalEntry | null>(null);
	const [journalModalDate, setJournalModalDate] = useState<Date | null>(null);
	const [journalLoading, setJournalLoading] = useState(false);

	const [formData, setFormData] = useState({
		title: '',
		date: format(new Date(), 'yyyy-MM-dd'),
		startTime: '08:00',
		endTime: '',
		eventType: 'INSTRUCTION' as EventType,
		isPriorityMission: false,
		linkedPersonnelId: '',
		linkedOrderIds: [] as string[],
		notes: '',
		// New multi-assignment fields
		assignmentMode: 'PERSONNEL' as AssignmentMode,
		linkedPersonnelIds: [] as string[],
		linkedSquadIds: [] as string[],
		linkedRouteIds: [] as string[],
		linkedConvoyIds: [] as string[],
		linkedVehicleIds: [] as string[],
		linkedTrailerIds: [] as string[],
	});

	// State for vehicle-driver assignments (vehicleId -> personnelId)
	const [vehicleDriverAssignments, setVehicleDriverAssignments] = useState<
		Record<string, string>
	>({});
	// State for trailer-driver assignments (trailerId -> personnelId)
	const [trailerDriverAssignments, setTrailerDriverAssignments] = useState<
		Record<string, string>
	>({});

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

				// Fetch routes from database (full data including geometry)
				const routesRes = await fetch('/api/routes');
				if (routesRes.ok) {
					const data = await routesRes.json();
					// Parse geometry if it's a string
					const parsedRoutes = data.map((r: DbRoute & { geometry?: string }) => ({
						...r,
						geometry:
							typeof r.geometry === 'string' ? JSON.parse(r.geometry) : r.geometry,
						avoidAreas: r.avoidAreas
							? typeof r.avoidAreas === 'string'
								? JSON.parse(r.avoidAreas)
								: r.avoidAreas
							: [],
						mustGoPoints: r.mustGoPoints
							? typeof r.mustGoPoints === 'string'
								? JSON.parse(r.mustGoPoints)
								: r.mustGoPoints
							: [],
					}));
					setRoutes(parsedRoutes);
				}

				// Load convoys from API
				const convoysRes = await fetch('/api/convoys');
				if (convoysRes.ok) {
					const data = await convoysRes.json();
					console.log('Loaded convoys from API:', data.length, 'convoys');
					setConvoys(data); // Convoys are already parsed by the API
				} else {
					console.error('Failed to fetch convoys from API');
					setConvoys([]);
				}

				// Fetch squads and command squad from organigram
				const squadsRes = await fetch('/api/squads/organigram');
				if (squadsRes.ok) {
					const data = await squadsRes.json();
					// The organigram returns command squad with nested squads
					setSquads(data.squads || []);
					// Store the whole command squad object (which contains id, name, platoonLeader, helpers)
					setCommandSquad(data.id ? data : null);
				}

				// Fetch vehicles
				const vehiclesRes = await fetch('/api/vehicles');
				if (vehiclesRes.ok) {
					const data = await vehiclesRes.json();
					setVehicles(data);
				}

				// Fetch trailers
				const trailersRes = await fetch('/api/trailers');
				if (trailersRes.ok) {
					const data = await trailersRes.json();
					setTrailers(data);
				}

				// Fetch vehicle bookings for the current date range
				const bookingsUrl =
					viewMode === 'week'
						? `/api/bookings?startDate=${format(
								weekStart,
								'yyyy-MM-dd'
						  )}&endDate=${format(weekEnd, 'yyyy-MM-dd')}&status=ACTIVE`
						: `/api/bookings?startDate=${format(
								currentDate,
								'yyyy-MM-dd'
						  )}&endDate=${format(currentDate, 'yyyy-MM-dd')}&status=ACTIVE`;
				const bookingsRes = await fetch(bookingsUrl);
				if (bookingsRes.ok) {
					const data = await bookingsRes.json();
					setVehicleBookings(data);
				}

				// Fetch trailer bookings for the current date range
				const trailerBookingsUrl =
					viewMode === 'week'
						? `/api/trailer-bookings?startDate=${format(
								weekStart,
								'yyyy-MM-dd'
						  )}&endDate=${format(weekEnd, 'yyyy-MM-dd')}&status=ACTIVE`
						: `/api/trailer-bookings?startDate=${format(
								currentDate,
								'yyyy-MM-dd'
						  )}&endDate=${format(currentDate, 'yyyy-MM-dd')}&status=ACTIVE`;
				const trailerBookingsRes = await fetch(trailerBookingsUrl);
				if (trailerBookingsRes.ok) {
					const data = await trailerBookingsRes.json();
					setTrailerBookings(data);
				}

				// Update personnel readiness based on current time and events
				fetch('/api/personnel/update-readiness', { method: 'POST' }).catch(
					console.error
				);
			} catch (error) {
				console.error('Error fetching data:', error);
			}
		};

		fetchData();

		// Set up periodic readiness update every minute
		const readinessInterval = setInterval(() => {
			fetch('/api/personnel/update-readiness', { method: 'POST' }).catch(
				console.error
			);
		}, 60000); // Every minute

		return () => clearInterval(readinessInterval);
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

	const openEventModal = async (event?: CalendarEvent) => {
		if (event) {
			setEditingEvent(event);
			const orderIds = event.linkedOrderIds ? JSON.parse(event.linkedOrderIds) : [];
			const personnelIds = event.linkedPersonnelIds
				? JSON.parse(event.linkedPersonnelIds)
				: [];
			const squadIds = event.linkedSquadIds ? JSON.parse(event.linkedSquadIds) : [];
			const routeIds = event.linkedRouteIds ? JSON.parse(event.linkedRouteIds) : [];
			const convoyIds = event.linkedConvoyIds
				? JSON.parse(event.linkedConvoyIds)
				: [];
			const vehicleIds = event.linkedVehicleIds
				? JSON.parse(event.linkedVehicleIds)
				: [];
			const trailerIds = event.linkedTrailerIds
				? JSON.parse(event.linkedTrailerIds)
				: [];
			setFormData({
				title: event.title,
				date: format(parseISO(event.date), 'yyyy-MM-dd'),
				startTime: event.startTime,
				endTime: event.endTime || '',
				eventType: event.eventType || 'INSTRUCTION',
				isPriorityMission: event.isPriorityMission,
				linkedPersonnelId: event.linkedPersonnelId || '',
				linkedOrderIds: orderIds,
				notes: event.notes || '',
				assignmentMode: event.assignmentMode || 'PERSONNEL',
				linkedPersonnelIds: personnelIds,
				linkedSquadIds: squadIds,
				linkedRouteIds: routeIds,
				linkedConvoyIds: convoyIds,
				linkedVehicleIds: vehicleIds,
				linkedTrailerIds: trailerIds,
			});

			// Fetch bookings for this specific event to ensure we have them for updates
			try {
				const eventDate = format(parseISO(event.date), 'yyyy-MM-dd');
				const [bookingsRes, trailerBookingsRes] = await Promise.all([
					fetch(
						`/api/bookings?startDate=${eventDate}&endDate=${eventDate}&status=ACTIVE`
					),
					fetch(
						`/api/trailer-bookings?startDate=${eventDate}&endDate=${eventDate}&status=ACTIVE`
					),
				]);
				if (bookingsRes.ok) {
					const data = await bookingsRes.json();
					// Merge with existing bookings, avoiding duplicates
					setVehicleBookings(prev => {
						const existingIds = new Set(prev.map(b => b.id));
						const newBookings = data.filter(
							(b: VehicleBooking) => !existingIds.has(b.id)
						);
						return [...prev, ...newBookings];
					});
				}
				if (trailerBookingsRes.ok) {
					const data = await trailerBookingsRes.json();
					setTrailerBookings(prev => {
						const existingIds = new Set(prev.map(b => b.id));
						const newBookings = data.filter(
							(b: TrailerBooking) => !existingIds.has(b.id)
						);
						return [...prev, ...newBookings];
					});
				}
			} catch (error) {
				console.error('Error fetching event bookings:', error);
			}

			// Reset driver assignments when editing
			setVehicleDriverAssignments({});
			setTrailerDriverAssignments({});
		} else {
			setEditingEvent(null);
			setFormData({
				title: '',
				date: format(currentDate, 'yyyy-MM-dd'),
				startTime: '08:00',
				endTime: '',
				eventType: 'INSTRUCTION',
				isPriorityMission: false,
				linkedPersonnelId: '',
				linkedOrderIds: [],
				notes: '',
				assignmentMode: 'PERSONNEL',
				linkedPersonnelIds: [],
				linkedSquadIds: [],
				linkedRouteIds: [],
				linkedConvoyIds: [],
				linkedVehicleIds: [],
				linkedTrailerIds: [],
			});
			// Reset driver assignments for new event
			setVehicleDriverAssignments({});
			setTrailerDriverAssignments({});
		}
		setShowEventModal(true);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		console.log('=== handleSubmit called ===');
		console.log('editingEvent:', editingEvent);
		console.log('formData:', formData);

		// Validate end time is not before start time (if both are provided)
		if (formData.endTime && formData.startTime) {
			const startMinutes =
				parseInt(formData.startTime.split(':')[0]) * 60 +
				parseInt(formData.startTime.split(':')[1]);
			const endMinutes =
				parseInt(formData.endTime.split(':')[0]) * 60 +
				parseInt(formData.endTime.split(':')[1]);
			if (endMinutes <= startMinutes) {
				alert('End time must be after start time.');
				return;
			}
		}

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
				const savedEvent = await response.json();
				const eventId = savedEvent.id || editingEvent?.id;
				console.log(
					'Event saved, eventId:',
					eventId,
					'editingEvent:',
					editingEvent?.id
				);

				// Handle vehicle bookings
				if (eventId) {
					// When editing, delete all existing bookings for this event and recreate them
					// This is simpler and more reliable than trying to update each one
					if (editingEvent) {
						console.log('Deleting existing bookings for event:', eventId);
						try {
							// Delete all existing vehicle bookings for this event
							const vDelRes = await fetch(`/api/bookings/event/${eventId}`, {
								method: 'DELETE',
							});
							console.log('Vehicle bookings delete result:', vDelRes.status);
							// Delete all existing trailer bookings for this event
							const tDelRes = await fetch(`/api/trailer-bookings/event/${eventId}`, {
								method: 'DELETE',
							});
							console.log('Trailer bookings delete result:', tDelRes.status);
						} catch (error) {
							console.error('Error deleting existing bookings:', error);
						}
					}

					// Create bookings for all linked vehicles
					const vehicleIds = formData.linkedVehicleIds;
					console.log('Creating bookings for vehicles:', vehicleIds);
					for (const vehicleId of vehicleIds) {
						const assignedDriverId = vehicleDriverAssignments[vehicleId];
						const driverInfo: Record<string, unknown> = {
							vehicleId,
							customName: formData.title,
							startDate: formData.date,
							endDate: formData.date,
							startTime: formData.startTime || '08:00',
							endTime: formData.endTime || '17:00',
							purpose: `Event: ${formData.title}`,
							eventId: eventId,
							status: 'ACTIVE',
						};

						if (assignedDriverId) {
							driverInfo.assignedDriverId = assignedDriverId;
						} else {
							driverInfo.customDriverName = 'LOG Platoon';
							driverInfo.customDriverRank = '';
							driverInfo.customDriverCompany = '';
						}

						await fetch('/api/bookings', {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify(driverInfo),
						}).catch(console.error);
					}

					// Create bookings for all linked trailers
					const trailerIds = formData.linkedTrailerIds;
					for (const trailerId of trailerIds) {
						const assignedDriverId = trailerDriverAssignments[trailerId];
						const driverInfo: Record<string, unknown> = {
							trailerId,
							customName: formData.title,
							startDate: formData.date,
							endDate: formData.date,
							startTime: formData.startTime || '08:00',
							endTime: formData.endTime || '17:00',
							purpose: `Event: ${formData.title}`,
							eventId: eventId,
							status: 'ACTIVE',
						};

						if (assignedDriverId) {
							driverInfo.assignedDriverId = assignedDriverId;
						} else {
							driverInfo.customDriverName = 'LOG Platoon';
							driverInfo.customDriverRank = '';
							driverInfo.customDriverCompany = '';
						}

						await fetch('/api/trailer-bookings', {
							method: 'POST',
							headers: { 'Content-Type': 'application/json' },
							body: JSON.stringify(driverInfo),
						}).catch(console.error);
					}
				}

				setShowEventModal(false);
				refetchEvents();
				// Refetch bookings to update the cache
				const bookingsUrl =
					viewMode === 'week'
						? `/api/bookings?startDate=${format(
								weekStart,
								'yyyy-MM-dd'
						  )}&endDate=${format(weekEnd, 'yyyy-MM-dd')}&status=ACTIVE`
						: `/api/bookings?startDate=${format(
								currentDate,
								'yyyy-MM-dd'
						  )}&endDate=${format(currentDate, 'yyyy-MM-dd')}&status=ACTIVE`;
				const bookingsRes = await fetch(bookingsUrl);
				if (bookingsRes.ok) {
					const data = await bookingsRes.json();
					setVehicleBookings(data);
				}
				// Refetch trailer bookings
				const trailerBookingsUrl =
					viewMode === 'week'
						? `/api/trailer-bookings?startDate=${format(
								weekStart,
								'yyyy-MM-dd'
						  )}&endDate=${format(weekEnd, 'yyyy-MM-dd')}&status=ACTIVE`
						: `/api/trailer-bookings?startDate=${format(
								currentDate,
								'yyyy-MM-dd'
						  )}&endDate=${format(currentDate, 'yyyy-MM-dd')}&status=ACTIVE`;
				const trailerBookingsRes = await fetch(trailerBookingsUrl);
				if (trailerBookingsRes.ok) {
					const data = await trailerBookingsRes.json();
					setTrailerBookings(data);
				}
				// Update personnel readiness based on current events
				fetch('/api/personnel/update-readiness', { method: 'POST' }).catch(
					console.error
				);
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
		if (!confirm(t('calendar.deleteEventConfirm'))) return;

		try {
			// First delete any associated vehicle bookings
			const eventBookings = vehicleBookings.filter(b => b.eventId === eventId);
			for (const booking of eventBookings) {
				await fetch(`/api/bookings/${booking.id}`, { method: 'DELETE' }).catch(
					console.error
				);
			}

			// Delete any associated trailer bookings
			const eventTrailerBookings = trailerBookings.filter(
				b => b.eventId === eventId
			);
			for (const booking of eventTrailerBookings) {
				await fetch(`/api/trailer-bookings/${booking.id}`, {
					method: 'DELETE',
				}).catch(console.error);
			}

			const response = await fetch(`/api/calendar/${eventId}`, {
				method: 'DELETE',
			});

			if (response.ok) {
				refetchEvents();
				// Refetch bookings
				const bookingsUrl =
					viewMode === 'week'
						? `/api/bookings?startDate=${format(
								weekStart,
								'yyyy-MM-dd'
						  )}&endDate=${format(weekEnd, 'yyyy-MM-dd')}&status=ACTIVE`
						: `/api/bookings?startDate=${format(
								currentDate,
								'yyyy-MM-dd'
						  )}&endDate=${format(currentDate, 'yyyy-MM-dd')}&status=ACTIVE`;
				const bookingsRes = await fetch(bookingsUrl);
				if (bookingsRes.ok) {
					const data = await bookingsRes.json();
					setVehicleBookings(data);
				}
				// Refetch trailer bookings
				const trailerBookingsUrl =
					viewMode === 'week'
						? `/api/trailer-bookings?startDate=${format(
								weekStart,
								'yyyy-MM-dd'
						  )}&endDate=${format(weekEnd, 'yyyy-MM-dd')}&status=ACTIVE`
						: `/api/trailer-bookings?startDate=${format(
								currentDate,
								'yyyy-MM-dd'
						  )}&endDate=${format(currentDate, 'yyyy-MM-dd')}&status=ACTIVE`;
				const trailerBookingsRes = await fetch(trailerBookingsUrl);
				if (trailerBookingsRes.ok) {
					const data = await trailerBookingsRes.json();
					setTrailerBookings(data);
				}
				// Update personnel readiness after deleting event
				fetch('/api/personnel/update-readiness', { method: 'POST' }).catch(
					console.error
				);
			} else {
				alert('Failed to delete event');
			}
		} catch (error) {
			console.error('Error deleting event:', error);
		}
	};

	const getPersonnelName = (id: string) => {
		const person = personnel.find(p => p.id === id);
		return person ? `${getRankAbbr(person.rank, t)} ${person.lastName}` : '';
	};

	// Helper functions for getting names
	const getRouteName = (id: string) => {
		const route = routes.find(r => r.id === id);
		return route?.name || 'Unknown Route';
	};

	const getConvoyName = (id: string) => {
		const convoy = convoys.find(c => c.id === id);
		return convoy?.name || 'Unknown Convoy';
	};

	const getVehicleName = (id: string) => {
		const vehicle = vehicles.find(v => v.id === id);
		return vehicle ? `${vehicle.licensePlate} (${vehicle.name})` : 'Unknown Vehicle';
	};

	const getTrailerName = (id: string) => {
		const trailer = trailers.find(t => t.id === id);
		return trailer ? `${trailer.licensePlate} (${trailer.name})` : 'Unknown Trailer';
	};

	const getSquadName = (id: string) => {
		if (commandSquad && commandSquad.id === id) {
			return commandSquad.name;
		}
		const squad = squads.find(s => s.id === id);
		return squad?.name || 'Unknown Squad';
	};

	// Check if a vehicle is booked during the event time
	const isVehicleBookedDuringEvent = (vehicleId: string): boolean => {
		// Use form date and time if available
		const eventDate = formData.date || format(currentDate, 'yyyy-MM-dd');
		const eventStartTime = formData.startTime || '08:00';
		const eventEndTime = formData.endTime || '17:00';

		return vehicleBookings.some(booking => {
			if (booking.vehicleId !== vehicleId || booking.status !== 'ACTIVE')
				return false;
			// If this is an edit and the booking is for this event, it's not a conflict
			if (editingEvent && booking.eventId === editingEvent.id) return false;

			// Check date overlap
			const bookingStart = booking.startDate;
			const bookingEnd = booking.endDate;

			if (eventDate < bookingStart || eventDate > bookingEnd) return false;

			// Check time overlap on the same date
			const eventStartMins =
				parseInt(eventStartTime.split(':')[0]) * 60 +
				parseInt(eventStartTime.split(':')[1]);
			const eventEndMins =
				parseInt(eventEndTime.split(':')[0]) * 60 +
				parseInt(eventEndTime.split(':')[1]);
			const bookingStartMins =
				parseInt(booking.startTime.split(':')[0]) * 60 +
				parseInt(booking.startTime.split(':')[1]);
			const bookingEndMins =
				parseInt(booking.endTime.split(':')[0]) * 60 +
				parseInt(booking.endTime.split(':')[1]);

			// Check if time ranges overlap
			return eventStartMins < bookingEndMins && eventEndMins > bookingStartMins;
		});
	};

	// Get booking info for a vehicle
	const getVehicleBookingInfo = (vehicleId: string): VehicleBooking | undefined => {
		const eventDate = formData.date || format(currentDate, 'yyyy-MM-dd');
		const eventStartTime = formData.startTime || '08:00';
		const eventEndTime = formData.endTime || '17:00';

		return vehicleBookings.find(booking => {
			if (booking.vehicleId !== vehicleId || booking.status !== 'ACTIVE')
				return false;
			if (editingEvent && booking.eventId === editingEvent.id) return false;

			const bookingStart = booking.startDate;
			const bookingEnd = booking.endDate;

			if (eventDate < bookingStart || eventDate > bookingEnd) return false;

			const eventStartMins =
				parseInt(eventStartTime.split(':')[0]) * 60 +
				parseInt(eventStartTime.split(':')[1]);
			const eventEndMins =
				parseInt(eventEndTime.split(':')[0]) * 60 +
				parseInt(eventEndTime.split(':')[1]);
			const bookingStartMins =
				parseInt(booking.startTime.split(':')[0]) * 60 +
				parseInt(booking.startTime.split(':')[1]);
			const bookingEndMins =
				parseInt(booking.endTime.split(':')[0]) * 60 +
				parseInt(booking.endTime.split(':')[1]);

			return eventStartMins < bookingEndMins && eventEndMins > bookingStartMins;
		});
	};

	// Check if a trailer is booked during the event time
	const isTrailerBookedDuringEvent = (trailerId: string): boolean => {
		const eventDate = formData.date || format(currentDate, 'yyyy-MM-dd');
		const eventStartTime = formData.startTime || '08:00';
		const eventEndTime = formData.endTime || '17:00';

		return trailerBookings.some(booking => {
			if (booking.trailerId !== trailerId || booking.status !== 'ACTIVE')
				return false;
			// If this is an edit and the booking is for this event, it's not a conflict
			if (editingEvent && booking.eventId === editingEvent.id) return false;

			// Check date overlap
			const bookingStart = booking.startDate;
			const bookingEnd = booking.endDate;

			if (eventDate < bookingStart || eventDate > bookingEnd) return false;

			// Check time overlap on the same date
			const eventStartMins =
				parseInt(eventStartTime.split(':')[0]) * 60 +
				parseInt(eventStartTime.split(':')[1]);
			const eventEndMins =
				parseInt(eventEndTime.split(':')[0]) * 60 +
				parseInt(eventEndTime.split(':')[1]);
			const bookingStartMins =
				parseInt(booking.startTime.split(':')[0]) * 60 +
				parseInt(booking.startTime.split(':')[1]);
			const bookingEndMins =
				parseInt(booking.endTime.split(':')[0]) * 60 +
				parseInt(booking.endTime.split(':')[1]);

			// Check if time ranges overlap
			return eventStartMins < bookingEndMins && eventEndMins > bookingStartMins;
		});
	};

	// Get booking info for a trailer
	const getTrailerBookingInfo = (trailerId: string): TrailerBooking | undefined => {
		const eventDate = formData.date || format(currentDate, 'yyyy-MM-dd');
		const eventStartTime = formData.startTime || '08:00';
		const eventEndTime = formData.endTime || '17:00';

		return trailerBookings.find(booking => {
			if (booking.trailerId !== trailerId || booking.status !== 'ACTIVE')
				return false;
			if (editingEvent && booking.eventId === editingEvent.id) return false;

			const bookingStart = booking.startDate;
			const bookingEnd = booking.endDate;

			if (eventDate < bookingStart || eventDate > bookingEnd) return false;

			const eventStartMins =
				parseInt(eventStartTime.split(':')[0]) * 60 +
				parseInt(eventStartTime.split(':')[1]);
			const eventEndMins =
				parseInt(eventEndTime.split(':')[0]) * 60 +
				parseInt(eventEndTime.split(':')[1]);
			const bookingStartMins =
				parseInt(booking.startTime.split(':')[0]) * 60 +
				parseInt(booking.startTime.split(':')[1]);
			const bookingEndMins =
				parseInt(booking.endTime.split(':')[0]) * 60 +
				parseInt(booking.endTime.split(':')[1]);

			return eventStartMins < bookingEndMins && eventEndMins > bookingStartMins;
		});
	};

	// Modal open handlers
	const openPersonnelDetail = (personnelId: string) => {
		const person = personnel.find(p => p.id === personnelId);
		if (person) {
			setSelectedPersonnel(person);
			setShowPersonnelModal(true);
		}
	};

	const openSquadDetail = (squadId: string) => {
		if (commandSquad && commandSquad.id === squadId) {
			setSelectedSquad(commandSquad);
			setShowSquadModal(true);
		} else {
			const squad = squads.find(s => s.id === squadId);
			if (squad) {
				setSelectedSquad(squad);
				setShowSquadModal(true);
			}
		}
	};

	const openOrderDetail = (orderId: string) => {
		const order = orders.find(o => o.id === orderId);
		if (order) {
			setSelectedOrder(order);
			setShowOrderModal(true);
		}
	};

	const openRouteDetail = (routeId: string) => {
		if (isMobile) {
			alert(t('calendar.mobileViewerDisabled'));
			return;
		}
		const route = routes.find(r => r.id === routeId);
		if (route) {
			setSelectedRoute(route);
			setShowRouteModal(true);
		}
	};

	const openConvoyDetail = (convoyId: string) => {
		if (isMobile) {
			alert(t('calendar.mobileViewerDisabled'));
			return;
		}
		const convoy = convoys.find(c => c.id === convoyId);
		if (convoy) {
			setSelectedConvoy(convoy);
			setShowConvoyModal(true);
		}
	};

	// Parse JSON array fields from event
	const parseJsonArray = (value: string | null | undefined): string[] => {
		if (!value) return [];
		try {
			return JSON.parse(value);
		} catch {
			return [];
		}
	};

	const getEventsForDay = (day: Date) => {
		return events.filter(e => isSameDay(parseISO(e.date), day));
	};

	const timeToMinutes = (time: string): number => {
		const [hours, minutes] = time.split(':').map(Number);
		return hours * 60 + minutes;
	};

	// Calculate overlapping events and assign columns
	const getEventsWithColumns = (dayEvents: CalendarEvent[]) => {
		if (dayEvents.length === 0) return [];

		// Sort events by start time, then by end time (or put markers at the end)
		const sorted = [...dayEvents].sort((a, b) => {
			const aStart = timeToMinutes(a.startTime);
			const bStart = timeToMinutes(b.startTime);
			if (aStart !== bStart) return aStart - bStart;
			// If same start, longer events first
			const aEnd = a.endTime ? timeToMinutes(a.endTime) : aStart;
			const bEnd = b.endTime ? timeToMinutes(b.endTime) : bStart;
			return bEnd - aEnd;
		});

		const result: { event: CalendarEvent; column: number; totalColumns: number }[] =
			[];
		const columns: { endTime: number }[] = [];

		for (const event of sorted) {
			const eventStart = timeToMinutes(event.startTime);
			const eventEnd = event.endTime
				? timeToMinutes(event.endTime)
				: eventStart + 15; // Markers get 15 min

			// Find a column where this event fits (no overlap)
			let column = -1;
			for (let i = 0; i < columns.length; i++) {
				if (columns[i].endTime <= eventStart) {
					column = i;
					columns[i].endTime = eventEnd;
					break;
				}
			}

			// If no column found, create a new one
			if (column === -1) {
				column = columns.length;
				columns.push({ endTime: eventEnd });
			}

			result.push({ event, column, totalColumns: 0 });
		}

		// Calculate total columns for each group of overlapping events
		// Group events by overlap
		const groups: number[][] = [];
		for (let i = 0; i < result.length; i++) {
			const eventA = result[i].event;
			const aStart = timeToMinutes(eventA.startTime);
			const aEnd = eventA.endTime ? timeToMinutes(eventA.endTime) : aStart + 15;

			let foundGroup = false;
			for (const group of groups) {
				// Check if this event overlaps with any event in the group
				for (const idx of group) {
					const eventB = result[idx].event;
					const bStart = timeToMinutes(eventB.startTime);
					const bEnd = eventB.endTime ? timeToMinutes(eventB.endTime) : bStart + 15;

					if (aStart < bEnd && aEnd > bStart) {
						group.push(i);
						foundGroup = true;
						break;
					}
				}
				if (foundGroup) break;
			}

			if (!foundGroup) {
				groups.push([i]);
			}
		}

		// Merge overlapping groups
		let merged = true;
		while (merged) {
			merged = false;
			for (let i = 0; i < groups.length && !merged; i++) {
				for (let j = i + 1; j < groups.length && !merged; j++) {
					// Check if any events in group i overlap with any in group j
					for (const idxA of groups[i]) {
						const eventA = result[idxA].event;
						const aStart = timeToMinutes(eventA.startTime);
						const aEnd = eventA.endTime
							? timeToMinutes(eventA.endTime)
							: aStart + 15;

						for (const idxB of groups[j]) {
							const eventB = result[idxB].event;
							const bStart = timeToMinutes(eventB.startTime);
							const bEnd = eventB.endTime
								? timeToMinutes(eventB.endTime)
								: bStart + 15;

							if (aStart < bEnd && aEnd > bStart) {
								// Merge groups
								groups[i] = [...groups[i], ...groups[j]];
								groups.splice(j, 1);
								merged = true;
								break;
							}
						}
						if (merged) break;
					}
				}
			}
		}

		// Assign totalColumns based on group
		for (const group of groups) {
			const maxColumn = Math.max(...group.map(idx => result[idx].column)) + 1;
			for (const idx of group) {
				result[idx].totalColumns = maxColumn;
			}
		}

		return result;
	};

	const getEventStyle = (
		event: CalendarEvent,
		isWeekView: boolean,
		column = 0,
		totalColumns = 1
	) => {
		const startMinutes = timeToMinutes(event.startTime);
		const startHour = Math.floor(startMinutes / 60);
		const startOffset = startMinutes % 60;

		const pixelsPerHour = isWeekView ? 40 : 60;
		const baseTop = (startHour * 60 + startOffset) * (pixelsPerHour / 60);

		// Get color based on priority or event type
		const baseColor = event.isPriorityMission
			? PRIORITY_COLOR
			: EVENT_TYPE_CONFIG[event.eventType]?.color || '#3498db';

		// Calculate width and left position for overlapping events
		const widthPercent = 100 / totalColumns;
		const leftPercent = column * widthPercent;
		const gap = totalColumns > 1 ? 2 : 0; // Small gap between columns

		if (!event.endTime) {
			// For events without end time, use auto height with min-height
			return {
				top: `${baseTop}px`,
				minHeight: isWeekView ? '24px' : '60px',
				height: 'auto',
				backgroundColor: baseColor,
				left: `${leftPercent}%`,
				width: `calc(${widthPercent}% - ${gap}px)`,
			};
		}

		const endMinutes = timeToMinutes(event.endTime);
		const durationMinutes = endMinutes - startMinutes;
		const height = durationMinutes * (pixelsPerHour / 60);

		return {
			top: `${baseTop}px`,
			height: `${Math.max(height, 30)}px`,
			backgroundColor: baseColor,
			left: `${leftPercent}%`,
			width: `calc(${widthPercent}% - ${gap}px)`,
		};
	};

	// Print Day View
	const printDayView = () => {
		const dayEvents = getEventsForDay(currentDate);
		const sortedEvents = [...dayEvents].sort(
			(a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
		);

		// Build events HTML
		let eventsHtml = '';
		if (sortedEvents.length === 0) {
			eventsHtml =
				'<div class="no-events">' + t('calendar.noEventsScheduled') + '</div>';
		} else {
			eventsHtml =
				'<table class="events-table"><thead><tr><th style="width: 80px;">' +
				t('calendar.eventTable.time') +
				'</th><th>' +
				t('calendar.eventTable.event') +
				'</th><th>' +
				t('calendar.eventTable.assignments') +
				'</th></tr></thead><tbody>';

			for (const event of sortedEvents) {
				const typeConfig = EVENT_TYPE_CONFIG[event.eventType];
				const linkedPersonnelIds = parseJsonArray(event.linkedPersonnelIds);
				const linkedSquadIds = parseJsonArray(event.linkedSquadIds);
				const linkedVehicleIds = parseJsonArray(event.linkedVehicleIds);
				const linkedTrailerIds = parseJsonArray(event.linkedTrailerIds);
				const linkedRouteIds = parseJsonArray(event.linkedRouteIds);
				const linkedConvoyIds = parseJsonArray(event.linkedConvoyIds);
				const linkedOrderIds = parseJsonArray(event.linkedOrderIds);

				let assignmentsHtml = '<div class="assignments">';
				if (linkedPersonnelIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.personnelLabel') +
						':</strong> ' +
						linkedPersonnelIds.map(id => getPersonnelName(id)).join(', ') +
						'</div>';
				}
				if (linkedSquadIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.groupsLabel') +
						':</strong> ' +
						linkedSquadIds.map(id => getSquadName(id)).join(', ') +
						'</div>';
				}
				if (linkedVehicleIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.vehiclesLabel') +
						':</strong> ' +
						linkedVehicleIds.map(id => getVehicleName(id)).join(', ') +
						'</div>';
				}
				if (linkedTrailerIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.trailersLabel') +
						':</strong> ' +
						linkedTrailerIds.map(id => getTrailerName(id)).join(', ') +
						'</div>';
				}
				if (linkedRouteIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.routesLabel') +
						':</strong> ' +
						linkedRouteIds.map(id => getRouteName(id)).join(', ') +
						'</div>';
				}
				if (linkedConvoyIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.convoysLabel') +
						':</strong> ' +
						linkedConvoyIds.map(id => getConvoyName(id)).join(', ') +
						'</div>';
				}
				if (linkedOrderIds.length > 0) {
					assignmentsHtml +=
						'<div><strong>' +
						t('calendar.ordersLabel') +
						':</strong> ' +
						linkedOrderIds.map(id => '#' + id.slice(-8).toUpperCase()).join(', ') +
						'</div>';
				}
				assignmentsHtml += '</div>';

				const notesHtml = event.notes
					? '<div class="notes"><strong>' +
					  t('calendar.notes') +
					  ':</strong> ' +
					  event.notes.replace(/\n/g, '<br>') +
					  '</div>'
					: '';
				const priorityHtml = event.isPriorityMission
					? '<span class="priority-badge">! ' +
					  t('calendar.priorityLabel') +
					  '</span>'
					: '';

				eventsHtml += '<tr>';
				eventsHtml +=
					'<td><strong>' +
					event.startTime +
					'</strong>' +
					(event.endTime ? '<br>- ' + event.endTime : '') +
					'</td>';
				eventsHtml += '<td><div class="event-title">' + event.title + '</div>';
				eventsHtml +=
					'<span class="event-type" style="background: ' +
					(typeConfig?.color || '#7f8c8d') +
					'">' +
					t(`calendar.eventTypes.${EVENT_TYPE_KEYS[event.eventType]}`) +
					'</span>';
				eventsHtml += priorityHtml + notesHtml + '</td>';
				eventsHtml += '<td>' + assignmentsHtml + '</td>';
				eventsHtml += '</tr>';
			}

			eventsHtml += '</tbody></table>';
		}

		const priorityCount = sortedEvents.filter(e => e.isPriorityMission).length;
		const dateStr = format(currentDate, 'EEEE, dd MMMM yyyy', {
			locale: getDateFnsLocale(),
		});
		const printedStr = format(new Date(), 'dd.MM.yyyy HH:mm');

		const htmlContent =
			'<!DOCTYPE html><html><head><title>Mission Calendar - ' +
			format(currentDate, 'dd.MM.yyyy') +
			'</title>' +
			'<style>' +
			'* { margin: 0; padding: 0; box-sizing: border-box; }' +
			'@page { size: A4; margin: 15mm; }' +
			'body { font-family: Arial, sans-serif; font-size: 11px; line-height: 1.4; color: #333; padding: 20px; }' +
			'.header { text-align: center; border-bottom: 3px solid #4a5d23; padding-bottom: 15px; margin-bottom: 20px; }' +
			'.header h1 { font-size: 18px; color: #4a5d23; margin-bottom: 4px; }' +
			'.header h2 { font-size: 14px; color: #666; font-weight: normal; margin-bottom: 8px; }' +
			'.header p { font-size: 12px; color: #333; }' +
			'.summary { background: #f5f5f5; border: 1px solid #ddd; border-radius: 4px; padding: 12px; margin-bottom: 20px; display: flex; gap: 30px; }' +
			'.summary-item { font-size: 11px; }' +
			'.summary-item strong { color: #4a5d23; }' +
			'.events-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }' +
			'.events-table th { background: #4a5d23; color: white; padding: 10px 8px; text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; }' +
			'.events-table td { padding: 10px 8px; border-bottom: 1px solid #ddd; font-size: 10px; vertical-align: top; }' +
			'.events-table tr:nth-child(even) { background: #f9f9f9; }' +
			'.event-title { font-weight: bold; margin-bottom: 3px; }' +
			'.event-type { display: inline-block; padding: 2px 6px; border-radius: 3px; font-size: 9px; color: white; margin-right: 5px; }' +
			'.priority-badge { background: #e74c3c; color: white; padding: 2px 6px; border-radius: 3px; font-size: 9px; font-weight: bold; }' +
			'.assignments { font-size: 9px; color: #666; margin-top: 4px; }' +
			'.assignments div { margin-bottom: 2px; }' +
			'.notes { font-style: italic; color: #666; font-size: 9px; margin-top: 4px; }' +
			'.no-events { text-align: center; padding: 40px; color: #666; font-style: italic; }' +
			'.footer { margin-top: 30px; border-top: 1px solid #ddd; padding-top: 15px; }' +
			'.footer p { margin-bottom: 8px; font-size: 10px; }' +
			'.signature-line { display: inline-block; width: 200px; border-bottom: 1px solid #333; margin-left: 10px; }' +
			'@media print { body { padding: 0; } }' +
			'</style></head><body>' +
			'<div class="header">' +
			'<h1>HERMES</h1>' +
			'<h2>' +
			t('calendar.title') +
			' - ' +
			t('calendar.dailySchedule') +
			'</h2>' +
			'<p><strong>' +
			dateStr +
			'</strong></p>' +
			'</div>' +
			'<div class="summary">' +
			'<div class="summary-item"><strong>' +
			t('calendar.totalEvents') +
			':</strong> ' +
			sortedEvents.length +
			'</div>' +
			'<div class="summary-item"><strong>' +
			t('calendar.priorityMissions') +
			':</strong> ' +
			priorityCount +
			'</div>' +
			'</div>' +
			eventsHtml +
			'<div class="footer">' +
			'<p><strong>' +
			t('common.printed') +
			':</strong> ' +
			printedStr +
			'</p>' +
			'<p><strong>' +
			t('calendar.platoonLeader') +
			':</strong> <span class="signature-line"></span></p>' +
			'</div>' +
			'</body></html>';

		const printWindow = window.open(
			'',
			'_blank',
			'width=900,height=700,scrollbars=yes,resizable=yes'
		);
		if (printWindow) {
			printWindow.document.write(htmlContent);
			printWindow.document.close();
			setTimeout(() => {
				printWindow.print();
			}, 300);
		}
	};

	// Print Week View
	const printWeekView = () => {
		const printWindow = window.open(
			'',
			'_blank',
			'width=900,height=700,scrollbars=yes,resizable=yes'
		);
		if (printWindow) {
			printWindow.document.write(`
				<html>
					<head>
						<title>Mission Calendar - Week ${format(weekStart, 'dd.MM')} - ${format(
				weekEnd,
				'dd.MM.yyyy'
			)}</title>
						<style>
							* { margin: 0; padding: 0; box-sizing: border-box; }
							
							@page { 
								size: A4 landscape;
								margin: 10mm; 
							}
							
							body { 
								font-family: Arial, sans-serif; 
								font-size: 9px; 
								line-height: 1.3; 
								color: #333;
								padding: 15px;
							}
							
							.header { 
								text-align: center; 
								border-bottom: 3px solid #4a5d23; 
								padding-bottom: 10px; 
								margin-bottom: 15px; 
							}
							.header h1 { font-size: 16px; color: #4a5d23; margin-bottom: 4px; }
							.header h2 { font-size: 12px; color: #666; font-weight: normal; }
							
							.week-grid {
								display: grid;
								grid-template-columns: repeat(7, 1fr);
								gap: 4px;
								margin-bottom: 15px;
							}
							
							.day-column {
								border: 1px solid #ddd;
								border-radius: 4px;
								min-height: 400px;
							}
							
							.day-header {
								background: #4a5d23;
								color: white;
								padding: 8px 6px;
								text-align: center;
								font-weight: bold;
								font-size: 10px;
							}
							.day-header.today {
								background: #2980b9;
							}
							.day-header .day-name { 
								display: block;
								font-size: 9px;
								text-transform: uppercase;
								letter-spacing: 0.5px;
							}
							.day-header .day-num { 
								display: block;
								font-size: 14px;
								margin-top: 2px;
							}
							
							.day-events {
								padding: 4px;
							}
							
							.event-item {
								padding: 4px 6px;
								margin-bottom: 4px;
								border-radius: 3px;
								color: white;
								font-size: 8px;
							}
							.event-item.priority {
								border: 2px solid #e74c3c;
							}
							.event-time {
								font-weight: bold;
								font-size: 8px;
							}
							.event-title {
								font-weight: bold;
								margin-top: 2px;
								word-wrap: break-word;
								overflow-wrap: break-word;
							}
							.event-assignments {
								font-size: 7px;
								opacity: 0.9;
								margin-top: 2px;
							}
							
							.no-events {
								color: #999;
								font-style: italic;
								text-align: center;
								padding: 10px 4px;
								font-size: 8px;
							}
							
							.legend {
								display: flex;
								flex-wrap: wrap;
								gap: 10px;
								margin-bottom: 15px;
								padding: 8px;
								background: #f5f5f5;
								border-radius: 4px;
							}
							.legend-item {
								display: flex;
								align-items: center;
								gap: 4px;
								font-size: 8px;
							}
							.legend-color {
								width: 12px;
								height: 12px;
								border-radius: 2px;
							}
							
							.footer {
								border-top: 1px solid #ddd; 
								padding-top: 10px;
								font-size: 9px;
							}
							
							@media print { 
								body { padding: 0; }
							}
						</style>
					</head>
					<body>
						<div class="header">
							<h1>HERMES - ${t('calendar.title')}</h1>
							<h2>${t('calendar.weekSchedule')}: ${format(weekStart, 'dd MMMM', {
				locale: getDateFnsLocale(),
			})} - ${format(weekEnd, 'dd MMMM yyyy', { locale: getDateFnsLocale() })}</h2>
						</div>
						
						<div class="legend">
							${(Object.keys(EVENT_TYPE_CONFIG) as EventType[])
								.map(
									type => `
								<div class="legend-item">
									<div class="legend-color" style="background: ${EVENT_TYPE_CONFIG[type].color}"></div>
									<span>${t(`calendar.eventTypes.${EVENT_TYPE_KEYS[type]}`)}</span>
								</div>
							`
								)
								.join('')}
							<div class="legend-item">
								<div class="legend-color" style="background: #e74c3c"></div>
								<span>${t('calendar.priorityMissions')}</span>
							</div>
						</div>
						
						<div class="week-grid">
							${weekDays
								.map(day => {
									const dayEvents = getEventsForDay(day);
									const sortedEvents = [...dayEvents].sort(
										(a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
									);
									const isToday = isSameDay(day, new Date());

									return `
									<div class="day-column">
										<div class="day-header ${isToday ? 'today' : ''}">
											<span class="day-name">${format(day, 'EEE', { locale: getDateFnsLocale() })}</span>
											<span class="day-num">${format(day, 'd')}</span>
										</div>
										<div class="day-events">
											${
												sortedEvents.length === 0
													? `
												<div class="no-events">${t('calendar.noEvents')}</div>
											`
													: sortedEvents
															.map(event => {
																const typeConfig =
																	EVENT_TYPE_CONFIG[event.eventType];
																const bgColor = event.isPriorityMission
																	? '#e74c3c'
																	: typeConfig?.color || '#7f8c8d';
																const linkedPersonnelIds = parseJsonArray(
																	event.linkedPersonnelIds
																);
																const linkedSquadIds = parseJsonArray(
																	event.linkedSquadIds
																);

																return `
													<div class="event-item ${
														event.isPriorityMission ? 'priority' : ''
													}" style="background: ${bgColor}">
														<div class="event-time">${event.startTime}${
																	event.endTime ? ' - ' + event.endTime : ''
																}</div>
														<div class="event-title">${event.title}</div>
														${
															linkedPersonnelIds.length > 0 ||
															linkedSquadIds.length > 0
																? `
															<div class="event-assignments">
																${
																	linkedSquadIds.length > 0
																		? linkedSquadIds
																				.map(id => getSquadName(id))
																				.join(', ')
																		: ''
																}
																${
																	linkedPersonnelIds.length > 0
																		? linkedPersonnelIds
																				.map(id => getPersonnelName(id))
																				.join(', ')
																		: ''
																}
															</div>
														`
																: ''
														}
													</div>
												`;
															})
															.join('')
											}
										</div>
									</div>
								`;
								})
								.join('')}
						</div>
						
						<div class="footer">
							<p><strong>${t('common.printed')}:</strong> ${format(
				new Date(),
				'dd.MM.yyyy HH:mm'
			)}</p>
						</div>
					</body>
				</html>
			`);
			printWindow.document.close();
			setTimeout(() => {
				printWindow.print();
			}, 300);
		}
	};

	const openJournal = async (date: Date) => {
		setJournalModalDate(date);
		setJournalLoading(true);
		setShowJournalModal(true);

		try {
			const response = await fetch(
				`/api/journal?date=${format(date, 'yyyy-MM-dd')}`
			);
			if (response.ok) {
				const entries = await response.json();
				// Find entry for the specific date
				const entry = entries.find((e: JournalEntry) => {
					const entryDate = format(new Date(e.date), 'yyyy-MM-dd');
					return entryDate === format(date, 'yyyy-MM-dd');
				});
				setSelectedJournalEntry(entry || null);
			} else {
				setSelectedJournalEntry(null);
			}
		} catch (error) {
			console.error('Error fetching journal entry:', error);
			setSelectedJournalEntry(null);
		} finally {
			setJournalLoading(false);
		}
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
						<div className="cal-day-name">
							{format(day, 'EEE', { locale: getDateFnsLocale() })}
						</div>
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
											onClick={() => openEventModal(event)}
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

	const renderDayView = () => {
		const dayEvents = getEventsForDay(currentDate);
		const eventsWithColumns = getEventsWithColumns(dayEvents);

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
						<button
							className="btn btn-secondary"
							onClick={() => openJournal(currentDate)}
						>
							<BookOpen size={16} />
							Open Journal
						</button>
					</div>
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
								{eventsWithColumns.map(({ event, column, totalColumns }) => {
									const style = getEventStyle(event, false, column, totalColumns);
									const personName = event.linkedPersonnelId
										? getPersonnelName(event.linkedPersonnelId)
										: null;

									// Parse the new multi-assignment fields
									const linkedPersonnelIds = parseJsonArray(
										event.linkedPersonnelIds
									);
									const linkedSquadIds = parseJsonArray(event.linkedSquadIds);
									const linkedRouteIds = parseJsonArray(event.linkedRouteIds);
									const linkedConvoyIds = parseJsonArray(event.linkedConvoyIds);
									const linkedVehicleIds = parseJsonArray(event.linkedVehicleIds);
									const linkedTrailerIds = parseJsonArray(event.linkedTrailerIds);

									return (
										<div
											key={event.id}
											className={`cal-event-day ${
												!event.endTime ? 'no-end-time' : ''
											} ${event.isPriorityMission ? 'priority' : ''}`}
											style={style}
											onClick={() => openEventModal(event)}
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

												{/* Scrollable wrapper for all linked items */}
												<div className="cal-event-links-wrapper">
													{/* Legacy single personnel */}
													{personName && (
														<div className="cal-event-person">
															<User size={12} /> {personName}
														</div>
													)}

													{/* Multi-personnel assignment */}
													{linkedPersonnelIds.length > 0 && (
														<div className="cal-event-links-section">
															{linkedPersonnelIds.map(id => (
																<button
																	key={id}
																	className="cal-event-link personnel"
																	onClick={e => {
																		e.stopPropagation();
																		openPersonnelDetail(id);
																	}}
																>
																	<User size={10} /> {getPersonnelName(id)}
																</button>
															))}
														</div>
													)}

													{/* Squad/Group assignments */}
													{linkedSquadIds.length > 0 && (
														<div className="cal-event-links-section">
															{linkedSquadIds.map(id => (
																<button
																	key={id}
																	className={`cal-event-link squad ${
																		commandSquad?.id === id ? 'command' : ''
																	}`}
																	onClick={e => {
																		e.stopPropagation();
																		openSquadDetail(id);
																	}}
																>
																	<Users size={10} /> {getSquadName(id)}
																</button>
															))}
														</div>
													)}

													{/* Route assignments */}
													{linkedRouteIds.length > 0 && (
														<div className="cal-event-links-section">
															{linkedRouteIds.map(id => (
																<button
																	key={id}
																	className="cal-event-link route"
																	onClick={e => {
																		e.stopPropagation();
																		openRouteDetail(id);
																	}}
																>
																	<Route size={10} /> {getRouteName(id)}
																</button>
															))}
														</div>
													)}

													{/* Convoy assignments */}
													{linkedConvoyIds.length > 0 && (
														<div className="cal-event-links-section">
															{linkedConvoyIds.map(id => (
																<button
																	key={id}
																	className="cal-event-link convoy"
																	onClick={e => {
																		e.stopPropagation();
																		openConvoyDetail(id);
																	}}
																>
																	<Navigation size={10} /> {getConvoyName(id)}
																</button>
															))}
														</div>
													)}

													{/* Vehicle assignments */}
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
																			if (vehicle) {
																				setSelectedVehicle(vehicle);
																				setShowVehicleModal(true);
																			}
																		}}
																	>
																		<Truck size={10} /> {getVehicleName(id)}
																	</button>
																);
															})}
														</div>
													)}

													{/* Trailer assignments */}
													{linkedTrailerIds.length > 0 && (
														<div className="cal-event-links-section">
															{linkedTrailerIds.map(id => {
																const trailer = trailers.find(t => t.id === id);
																return (
																	<button
																		key={id}
																		className="cal-event-link trailer"
																		onClick={e => {
																			e.stopPropagation();
																			if (trailer) {
																				setSelectedTrailer(trailer);
																				setShowTrailerModal(true);
																			}
																		}}
																	>
																		<Car size={10} /> {getTrailerName(id)}
																	</button>
																);
															})}
														</div>
													)}

													{/* Linked orders */}
													{event.linkedOrders && event.linkedOrders.length > 0 && (
														<div className="cal-event-links-section">
															{event.linkedOrders.map(order => (
																<button
																	key={order.id}
																	className={`cal-event-link order ${order.status.toLowerCase()}`}
																	onClick={e => {
																		e.stopPropagation();
																		openOrderDetail(order.id);
																	}}
																>
																	<ClipboardList size={10} /> #
																	{order.id.slice(-8).toUpperCase()}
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

					{/* Events List Sidebar - Hidden on Mobile */}
					{!isMobile && (
						<div className="cal-events-sidebar">
							<h3>
								{t('calendar.events')} ({dayEvents.length})
							</h3>
							{dayEvents.length === 0 ? (
								<p className="cal-no-events">{t('calendar.noEventsScheduled')}</p>
							) : (
								<div className="cal-events-list">
									{dayEvents.map(event => {
										const personName = event.linkedPersonnelId
											? getPersonnelName(event.linkedPersonnelId)
											: null;
										const typeConfig = EVENT_TYPE_CONFIG[event.eventType];
										const TypeIcon = typeConfig?.icon || GraduationCap;
										const eventColor = event.isPriorityMission
											? PRIORITY_COLOR
											: typeConfig?.color || '#3498db';

										// Parse the new multi-assignment fields
										const linkedPersonnelIds = parseJsonArray(
											event.linkedPersonnelIds
										);
										const linkedSquadIds = parseJsonArray(event.linkedSquadIds);
										const linkedRouteIds = parseJsonArray(event.linkedRouteIds);
										const linkedConvoyIds = parseJsonArray(event.linkedConvoyIds);
										const linkedVehicleIds = parseJsonArray(event.linkedVehicleIds);
										const linkedTrailerIds = parseJsonArray(event.linkedTrailerIds);

										return (
											<details
												key={event.id}
												className={`cal-event-card-dropdown ${
													event.isPriorityMission ? 'priority' : ''
												}`}
												style={{ borderLeftColor: eventColor }}
											>
												<summary className="cal-event-summary">
													<div className="cal-summary-left">
														<span className="cal-card-time">
															{event.startTime}
															{event.endTime ? ` - ${event.endTime}` : ''}
														</span>
														<span className="cal-summary-title">{event.title}</span>
														<span
															className="cal-summary-type"
															style={{ color: eventColor }}
														>
															<TypeIcon size={12} />
														</span>
													</div>
													<div className="cal-summary-right">
														{event.isPriorityMission && (
															<AlertTriangle
																size={14}
																className="cal-priority-icon"
															/>
														)}
													</div>
												</summary>

												<div className="cal-event-content">
													<div
														className="cal-card-type"
														style={{ color: eventColor }}
													>
														<TypeIcon size={12} />{' '}
														{t(
															`calendar.eventTypes.${
																EVENT_TYPE_KEYS[event.eventType]
															}`
														)}
													</div>

													{/* Legacy single personnel */}
													{personName && (
														<div className="cal-card-person">
															<User size={12} /> {personName}
														</div>
													)}

													{/* Multi-personnel assignment */}
													{linkedPersonnelIds.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<User size={12} /> Personnel:
															</span>
															<div className="cal-card-links">
																{linkedPersonnelIds.map(id => (
																	<button
																		key={id}
																		className="cal-link-btn personnel"
																		onClick={() => openPersonnelDetail(id)}
																	>
																		{getPersonnelName(id)}
																	</button>
																))}
															</div>
														</div>
													)}

													{/* Squad/Group assignments */}
													{linkedSquadIds.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<Users size={12} /> Groups:
															</span>
															<div className="cal-card-links">
																{linkedSquadIds.map(id => (
																	<button
																		key={id}
																		className={`cal-link-btn squad ${
																			commandSquad?.id === id ? 'command' : ''
																		}`}
																		onClick={() => openSquadDetail(id)}
																	>
																		{commandSquad?.id === id && (
																			<span className="cmd-badge">CMD</span>
																		)}
																		{getSquadName(id)}
																	</button>
																))}
															</div>
														</div>
													)}

													{/* Route assignments */}
													{linkedRouteIds.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<Route size={12} /> Routes:
															</span>
															<div className="cal-card-links">
																{linkedRouteIds.map(id => (
																	<button
																		key={id}
																		className="cal-link-btn route"
																		onClick={() => openRouteDetail(id)}
																	>
																		{getRouteName(id)}
																	</button>
																))}
															</div>
														</div>
													)}

													{/* Convoy assignments */}
													{linkedConvoyIds.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<Navigation size={12} /> Convoys:
															</span>
															<div className="cal-card-links">
																{linkedConvoyIds.map(id => (
																	<button
																		key={id}
																		className="cal-link-btn convoy"
																		onClick={() => openConvoyDetail(id)}
																	>
																		{getConvoyName(id)}
																	</button>
																))}
															</div>
														</div>
													)}

													{/* Vehicle assignments */}
													{linkedVehicleIds.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<Truck size={12} /> Vehicles:
															</span>
															<div className="cal-card-links">
																{linkedVehicleIds.map(id => {
																	const vehicle = vehicles.find(v => v.id === id);
																	return (
																		<button
																			key={id}
																			className="cal-link-btn vehicle"
																			onClick={() => {
																				if (vehicle) {
																					setSelectedVehicle(vehicle);
																					setShowVehicleModal(true);
																				}
																			}}
																		>
																			{getVehicleName(id)}
																		</button>
																	);
																})}
															</div>
														</div>
													)}

													{/* Trailer assignments */}
													{linkedTrailerIds.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<Car size={12} /> Trailers:
															</span>
															<div className="cal-card-links">
																{linkedTrailerIds.map(id => {
																	const trailer = trailers.find(t => t.id === id);
																	return (
																		<button
																			key={id}
																			className="cal-link-btn trailer"
																			onClick={() => {
																				if (trailer) {
																					setSelectedTrailer(trailer);
																					setShowTrailerModal(true);
																				}
																			}}
																		>
																			{getTrailerName(id)}
																		</button>
																	);
																})}
															</div>
														</div>
													)}

													{event.notes && (
														<p className="cal-card-notes">{event.notes}</p>
													)}

													{/* Linked orders */}
													{event.linkedOrders && event.linkedOrders.length > 0 && (
														<div className="cal-card-section-inline">
															<span className="cal-section-label">
																<ClipboardList size={12} /> Orders:
															</span>
															<div className="cal-card-links">
																{event.linkedOrders.map(order => (
																	<button
																		key={order.id}
																		className={`cal-link-btn order ${order.status.toLowerCase()}`}
																		onClick={() => openOrderDetail(order.id)}
																	>
																		#{order.id.slice(-8).toUpperCase()}
																	</button>
																))}
															</div>
														</div>
													)}

													<div className="cal-card-actions">
														<button
															onClick={() => openEventModal(event)}
															title="Edit"
														>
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
											</details>
										);
									})}
								</div>
							)}
						</div>
					)}
				</div>
			</div>
		);
	};

	return (
		<div className="calendar-page">
			<div
				className="cal-header no-print"
				style={{
					flexDirection: isMobile ? 'column' : 'row',
					gap: isMobile ? '12px' : undefined,
					padding: isMobile ? '12px' : undefined,
				}}
			>
				<div
					className="cal-header-left"
					style={{
						width: isMobile ? '100%' : undefined,
						justifyContent: isMobile ? 'center' : undefined,
					}}
				>
					<CalendarIcon size={isMobile ? 24 : 28} />
					<h1 style={{ fontSize: isMobile ? '20px' : undefined }}>
						{t('calendar.title')}
					</h1>
				</div>
				<div
					className="cal-header-right"
					style={{
						width: isMobile ? '100%' : undefined,
						flexDirection: isMobile ? 'column' : 'row',
						gap: isMobile ? '8px' : undefined,
					}}
				>
					<div
						className="cal-view-toggle"
						style={{ width: isMobile ? '100%' : undefined }}
					>
						<button
							className={viewMode === 'day' ? 'active' : ''}
							onClick={() => setViewMode('day')}
							style={{
								flex: isMobile ? 1 : undefined,
								fontSize: isMobile ? '13px' : undefined,
							}}
						>
							{t('calendar.day')}
						</button>
						<button
							className={viewMode === 'week' ? 'active' : ''}
							onClick={() => setViewMode('week')}
							style={{
								flex: isMobile ? 1 : undefined,
								fontSize: isMobile ? '13px' : undefined,
							}}
						>
							{t('calendar.week')}
						</button>
					</div>
					<div
						style={{
							display: 'flex',
							gap: '8px',
							width: isMobile ? '100%' : undefined,
						}}
					>
						{!isMobile && (
							<button
								className="btn btn-secondary"
								onClick={viewMode === 'week' ? printWeekView : printDayView}
							>
								<Printer size={18} />
								Print
							</button>
						)}
						<button
							className="btn btn-primary"
							onClick={() => openEventModal()}
							style={{
								flex: isMobile ? 1 : undefined,
								fontSize: isMobile ? '13px' : undefined,
								padding: isMobile ? '10px' : undefined,
							}}
						>
							<Plus size={isMobile ? 16 : 18} />
							{isMobile ? 'New' : t('calendar.newEvent')}
						</button>
					</div>
				</div>
			</div>
			<div
				className="cal-nav no-print"
				style={{
					padding: isMobile ? '10px 12px' : undefined,
					gap: isMobile ? '8px' : undefined,
				}}
			>
				<button
					onClick={() => handleNavigate('prev')}
					className="cal-nav-btn"
					style={{
						padding: isMobile ? '6px 10px' : undefined,
					}}
				>
					<ChevronLeft size={isMobile ? 20 : 24} />
				</button>
				<div
					className="cal-current-date"
					style={{
						fontSize: isMobile ? '13px' : undefined,
						padding: isMobile ? '6px 10px' : undefined,
					}}
				>
					{viewMode === 'week'
						? isMobile
							? `${format(weekStart, 'd MMM', {
									locale: getDateFnsLocale(),
							  })} - ${format(weekEnd, 'd MMM yy', {
									locale: getDateFnsLocale(),
							  })}`
							: `${format(weekStart, 'MMM d', {
									locale: getDateFnsLocale(),
							  })} - ${format(weekEnd, 'MMM d, yyyy', {
									locale: getDateFnsLocale(),
							  })}`
						: isMobile
						? format(currentDate, 'd MMM yyyy', { locale: getDateFnsLocale() })
						: format(currentDate, 'MMMM d, yyyy', { locale: getDateFnsLocale() })}
				</div>
				<button
					onClick={() => handleNavigate('next')}
					className="cal-nav-btn"
					style={{
						padding: isMobile ? '6px 10px' : undefined,
					}}
				>
					<ChevronRight size={isMobile ? 20 : 24} />
				</button>
				<button
					onClick={goToToday}
					className="cal-today-btn"
					style={{
						fontSize: isMobile ? '12px' : undefined,
						padding: isMobile ? '6px 12px' : undefined,
					}}
				>
					{t('calendar.today')}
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
						style={{
							maxWidth: isMobile ? '95%' : undefined,
							width: isMobile ? '95%' : undefined,
							maxHeight: isMobile ? '90vh' : undefined,
							overflowY: isMobile ? 'auto' : undefined,
							padding: isMobile ? '16px' : undefined,
						}}
					>
						<div className="modal-header">
							<h2>
								{editingEvent
									? t('calendar.editEventTitle')
									: t('calendar.newEvent')}
							</h2>
							<button onClick={() => setShowEventModal(false)} className="close-btn">
								<X size={24} />
							</button>
						</div>
						<form onSubmit={handleSubmit}>
							<div className="cal-form-group">
								<label>{t('calendar.titleLabel')} *</label>
								<input
									type="text"
									value={formData.title}
									onChange={e => setFormData({ ...formData, title: e.target.value })}
									placeholder={t('calendar.eventTitlePlaceholder')}
									required
								/>
							</div>
							<div
								className="cal-form-row"
								style={{
									gridTemplateColumns: isMobile ? '1fr' : undefined,
									gap: isMobile ? '12px' : undefined,
								}}
							>
								<div className="cal-form-group">
									<label>{t('common.date')} *</label>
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
									<label>{t('calendar.startTime')} *</label>
									<input
										type="time"
										step="60"
										value={formData.startTime}
										onChange={e => {
											const newStartTime = e.target.value;
											setFormData({ ...formData, startTime: newStartTime });
											// Validate that end time is still valid after start time change
											if (formData.endTime && newStartTime) {
												const startMinutes =
													parseInt(newStartTime.split(':')[0]) * 60 +
													parseInt(newStartTime.split(':')[1]);
												const endMinutes =
													parseInt(formData.endTime.split(':')[0]) * 60 +
													parseInt(formData.endTime.split(':')[1]);
												if (endMinutes <= startMinutes) {
													// Clear end time if it becomes invalid
													setFormData({
														...formData,
														startTime: newStartTime,
														endTime: '',
													});
												}
											}
										}}
										required
									/>
								</div>
								<div className="cal-form-group">
									<label>{t('calendar.endTime')}</label>
									<input
										type="time"
										step="60"
										value={formData.endTime}
										onChange={e => {
											const newEndTime = e.target.value;
											// Validate that end time is after start time
											if (newEndTime && formData.startTime) {
												const startMinutes =
													parseInt(formData.startTime.split(':')[0]) * 60 +
													parseInt(formData.startTime.split(':')[1]);
												const endMinutes =
													parseInt(newEndTime.split(':')[0]) * 60 +
													parseInt(newEndTime.split(':')[1]);
												if (endMinutes <= startMinutes) {
													alert(
														'End time must be after start time. Please select a later time.'
													);
													e.target.value = formData.endTime; // Reset to previous value
													return;
												}
											}
											setFormData({ ...formData, endTime: newEndTime });
										}}
									/>
									<small>{t('calendar.leaveEmptyForMarker')}</small>
								</div>
							</div>
							<div className="cal-form-group">
								<label>{t('calendar.eventType')} *</label>
								<div className="cal-event-type-select">
									{(Object.keys(EVENT_TYPE_CONFIG) as EventType[]).map(type => {
										const config = EVENT_TYPE_CONFIG[type];
										const IconComponent = config.icon;
										return (
											<label
												key={type}
												className={`cal-event-type-option ${
													formData.eventType === type ? 'selected' : ''
												}`}
												style={
													{ '--type-color': config.color } as React.CSSProperties
												}
											>
												<input
													type="radio"
													name="eventType"
													value={type}
													checked={formData.eventType === type}
													onChange={() =>
														setFormData({ ...formData, eventType: type })
													}
												/>
												<IconComponent size={16} />
												<span>
													{t(`calendar.eventTypes.${EVENT_TYPE_KEYS[type]}`)}
												</span>
											</label>
										);
									})}
								</div>
							</div>
							<div
								className="cal-form-group cal-checkbox"
								style={{
									fontSize: isMobile ? '14px' : undefined,
								}}
							>
								<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
									<input
										type="checkbox"
										checked={formData.isPriorityMission}
										onChange={e =>
											setFormData({
												...formData,
												isPriorityMission: e.target.checked,
											})
										}
										style={{
											width: '16px',
											height: '16px',
											margin: 0,
										}}
									/>
									<AlertTriangle size={isMobile ? 14 : 16} />
									<span>{t('calendar.priorityMission')}</span>
								</label>
							</div>{' '}
							{/* Routes & Convoys Section */}
							<div className="cal-form-section">
								<h3 className="cal-section-title">
									<Route size={16} /> {t('calendar.routesAndConvoys')}
								</h3>

								<div className="cal-form-group">
									<label>
										<Route size={14} /> {t('calendar.assignedRoutes')}
									</label>
									<div className="cal-multi-select">
										{routes.length === 0 ? (
											<p className="cal-no-items">
												{t('calendar.noRoutesAvailable')}
											</p>
										) : (
											routes.map(r => (
												<label
													key={r.id}
													className={`cal-multi-option ${
														formData.linkedRouteIds.includes(r.id) ? 'selected' : ''
													}`}
												>
													<input
														type="checkbox"
														checked={formData.linkedRouteIds.includes(r.id)}
														onChange={() => {
															const current = formData.linkedRouteIds;
															if (current.includes(r.id)) {
																setFormData({
																	...formData,
																	linkedRouteIds: current.filter(id => id !== r.id),
																});
															} else {
																setFormData({
																	...formData,
																	linkedRouteIds: [...current, r.id],
																});
															}
														}}
													/>
													<span className={`cal-route-type ${r.type.toLowerCase()}`}>
														{r.type}
													</span>
													<span>{r.name}</span>
												</label>
											))
										)}
									</div>
								</div>

								<div className="cal-form-group">
									<label>
										<Navigation size={14} /> {t('calendar.assignedConvoys')}
									</label>
									<div className="cal-multi-select">
										{convoys.length === 0 ? (
											<p className="cal-no-items">
												{t('calendar.noConvoysAvailable')}
											</p>
										) : (
											convoys.map(c => (
												<label
													key={c.id}
													className={`cal-multi-option ${
														formData.linkedConvoyIds.includes(c.id) ? 'selected' : ''
													}`}
												>
													<input
														type="checkbox"
														checked={formData.linkedConvoyIds.includes(c.id)}
														onChange={() => {
															const current = formData.linkedConvoyIds;
															if (current.includes(c.id)) {
																setFormData({
																	...formData,
																	linkedConvoyIds: current.filter(id => id !== c.id),
																});
															} else {
																setFormData({
																	...formData,
																	linkedConvoyIds: [...current, c.id],
																});
															}
														}}
													/>
													<span>{c.name}</span>
												</label>
											))
										)}
									</div>
								</div>
							</div>
							{/* Assignment Mode Toggle */}
							<div className="cal-form-section">
								<h3 className="cal-section-title">
									<Users size={16} /> {t('calendar.personnelGroupsAssignment')}
								</h3>

								<div className="cal-assignment-mode-toggle">
									<button
										type="button"
										className={`cal-mode-btn ${
											formData.assignmentMode === 'PERSONNEL' ? 'active' : ''
										}`}
										onClick={() =>
											setFormData({
												...formData,
												assignmentMode: 'PERSONNEL',
												linkedSquadIds: [],
											})
										}
									>
										<User size={16} />
										{t('calendar.individualPersonnel')}
									</button>
									<button
										type="button"
										className={`cal-mode-btn ${
											formData.assignmentMode === 'GROUPS' ? 'active' : ''
										}`}
										onClick={() =>
											setFormData({
												...formData,
												assignmentMode: 'GROUPS',
												linkedPersonnelIds: [],
											})
										}
									>
										<Users size={16} />
										{t('calendar.groupsSquads')}
									</button>
								</div>

								{formData.assignmentMode === 'PERSONNEL' ? (
									<div className="cal-form-group">
										<label>{t('calendar.selectPersonnel')}</label>
										<div className="cal-multi-select personnel-select">
											{personnel.length === 0 ? (
												<p className="cal-no-items">
													{t('calendar.noPersonnelAvailable')}
												</p>
											) : (
												personnel.map(p => (
													<label
														key={p.id}
														className={`cal-multi-option ${
															formData.linkedPersonnelIds.includes(p.id)
																? 'selected'
																: ''
														}`}
													>
														<input
															type="checkbox"
															checked={formData.linkedPersonnelIds.includes(p.id)}
															onChange={() => {
																const current = formData.linkedPersonnelIds;
																if (current.includes(p.id)) {
																	setFormData({
																		...formData,
																		linkedPersonnelIds: current.filter(
																			id => id !== p.id
																		),
																	});
																} else {
																	setFormData({
																		...formData,
																		linkedPersonnelIds: [...current, p.id],
																	});
																}
															}}
														/>
														<span className="cal-personnel-rank">
															{getRankAbbr(p.rank, t)}
														</span>
														<span>
															{p.lastName} {p.firstName}
														</span>
													</label>
												))
											)}
										</div>
									</div>
								) : (
									<div className="cal-form-group">
										<label>{t('calendar.selectGroupsSquads')}</label>
										<div className="cal-multi-select squads-select">
											{/* Command Squad */}
											{commandSquad && (
												<label
													className={`cal-multi-option command-squad ${
														formData.linkedSquadIds.includes(commandSquad.id)
															? 'selected'
															: ''
													}`}
												>
													<input
														type="checkbox"
														checked={formData.linkedSquadIds.includes(
															commandSquad.id
														)}
														onChange={() => {
															const current = formData.linkedSquadIds;
															if (current.includes(commandSquad.id)) {
																setFormData({
																	...formData,
																	linkedSquadIds: current.filter(
																		id => id !== commandSquad.id
																	),
																});
															} else {
																setFormData({
																	...formData,
																	linkedSquadIds: [...current, commandSquad.id],
																});
															}
														}}
													/>
													<span className="cal-squad-badge command">CMD</span>
													<span>{commandSquad.name}</span>
												</label>
											)}
											{/* Regular Squads */}
											{squads.length === 0 && !commandSquad ? (
												<p className="cal-no-items">
													{t('calendar.noSquadsAvailable')}
												</p>
											) : (
												squads.map(s => (
													<label
														key={s.id}
														className={`cal-multi-option ${
															formData.linkedSquadIds.includes(s.id)
																? 'selected'
																: ''
														}`}
													>
														<input
															type="checkbox"
															checked={formData.linkedSquadIds.includes(s.id)}
															onChange={() => {
																const current = formData.linkedSquadIds;
																if (current.includes(s.id)) {
																	setFormData({
																		...formData,
																		linkedSquadIds: current.filter(
																			id => id !== s.id
																		),
																	});
																} else {
																	setFormData({
																		...formData,
																		linkedSquadIds: [...current, s.id],
																	});
																}
															}}
														/>
														<span className="cal-squad-badge">
															{s.name.charAt(0)}
														</span>
														<span>{s.name}</span>
													</label>
												))
											)}
										</div>
									</div>
								)}
							</div>
							{/* Vehicles & Trailers Section */}
							<div className="cal-form-section">
								<h3 className="cal-section-title">
									<Car size={16} /> {t('calendar.vehiclesAndTrailers')}
								</h3>
								<p className="cal-section-hint">
									{formData.assignmentMode === 'PERSONNEL'
										? t('calendar.assignToSelected')
										: t('calendar.assignToSelectedGroups')}
								</p>

								<div className="cal-form-group">
									<label>
										<Truck size={14} /> {t('calendar.vehiclesLabel')}
									</label>
									<div className="cal-multi-select vehicles-select">
										{vehicles.length === 0 ? (
											<p className="cal-no-items">
												{t('calendar.noVehiclesAvailable')}
											</p>
										) : (
											vehicles.map(v => {
												const isBooked = isVehicleBookedDuringEvent(v.id);
												const bookingInfo = isBooked
													? getVehicleBookingInfo(v.id)
													: null;
												const isAlreadySelected = formData.linkedVehicleIds.includes(
													v.id
												);

												return (
													<div key={v.id} style={{ width: '100%' }}>
														<label
															className={`cal-multi-option ${
																isAlreadySelected ? 'selected' : ''
															} ${isBooked ? 'disabled booked' : ''}`}
															title={
																isBooked
																	? `Booked: ${bookingInfo?.purpose || 'Reserved'}`
																	: ''
															}
															style={{
																marginBottom: isAlreadySelected ? '8px' : '0',
															}}
														>
															<input
																type="checkbox"
																checked={isAlreadySelected}
																disabled={isBooked && !isAlreadySelected}
																onChange={() => {
																	if (isBooked && !isAlreadySelected) return;
																	const current = formData.linkedVehicleIds;
																	if (current.includes(v.id)) {
																		// Remove vehicle and its driver assignment
																		setFormData({
																			...formData,
																			linkedVehicleIds: current.filter(
																				id => id !== v.id
																			),
																		});
																		setVehicleDriverAssignments(prev => {
																			const newAssignments = { ...prev };
																			delete newAssignments[v.id];
																			return newAssignments;
																		});
																	} else {
																		setFormData({
																			...formData,
																			linkedVehicleIds: [...current, v.id],
																		});
																	}
																}}
															/>
															<span
																className="cal-vehicle-type"
																style={{
																	background: v.isLogisticPlatoon
																		? 'var(--olive-dark)'
																		: '#2c3e50',
																	color: 'white',
																}}
															>
																{v.vehicleType}
															</span>
															<span style={{ color: 'var(--text-dark)' }}>
																{v.name}
															</span>
															<span className="cal-license-plate">
																{v.licensePlate}
															</span>
															{isBooked && (
																<span
																	className="cal-booked-badge"
																	title={bookingInfo?.purpose || 'Reserved'}
																>
																	<AlertCircle size={12} /> {t('calendar.booked')}
																</span>
															)}
														</label>
														{isAlreadySelected && (
															<div
																style={{
																	marginLeft: '32px',
																	marginBottom: '8px',
																	display: 'flex',
																	alignItems: 'center',
																	gap: '8px',
																}}
															>
																<label
																	style={{
																		fontSize: '12px',
																		fontWeight: '500',
																		minWidth: '80px',
																	}}
																>
																	{t('calendar.assignDriver')}
																</label>
																<select
																	value={vehicleDriverAssignments[v.id] || ''}
																	onChange={e => {
																		setVehicleDriverAssignments(prev => ({
																			...prev,
																			[v.id]: e.target.value,
																		}));
																	}}
																	style={{
																		flex: 1,
																		padding: '4px 8px',
																		fontSize: '12px',
																		border: '1px solid var(--border-color)',
																		borderRadius: '4px',
																		background: 'white',
																	}}
																>
																	<option value="">
																		{t('calendar.logPlatoonDefault')}
																	</option>
																	{personnel
																		.filter(p =>
																			formData.assignmentMode === 'PERSONNEL'
																				? formData.linkedPersonnelIds.includes(p.id)
																				: true
																		)
																		.map(p => (
																			<option key={p.id} value={p.id}>
																				{getRankAbbr(p.rank, t)} {p.lastName}{' '}
																				{p.firstName}
																			</option>
																		))}
																</select>
															</div>
														)}
													</div>
												);
											})
										)}
									</div>
								</div>

								<div className="cal-form-group">
									<label>
										<Package size={14} /> {t('calendar.trailersLabel')}
									</label>
									<div className="cal-multi-select trailers-select">
										{trailers.length === 0 ? (
											<p className="cal-no-items">
												{t('calendar.noTrailersAvailable')}
											</p>
										) : (
											trailers.map(trailer => {
												const isBooked = isTrailerBookedDuringEvent(trailer.id);
												const bookingInfo = isBooked
													? getTrailerBookingInfo(trailer.id)
													: null;
												const isAlreadySelected = formData.linkedTrailerIds.includes(
													trailer.id
												);

												return (
													<div key={trailer.id} style={{ width: '100%' }}>
														<label
															className={`cal-multi-option ${
																isAlreadySelected ? 'selected' : ''
															} ${isBooked ? 'disabled booked' : ''}`}
															title={
																isBooked
																	? `Booked: ${bookingInfo?.purpose || 'Reserved'}`
																	: ''
															}
															style={{
																marginBottom: isAlreadySelected ? '8px' : '0',
															}}
														>
															<input
																type="checkbox"
																checked={isAlreadySelected}
																disabled={isBooked && !isAlreadySelected}
																onChange={() => {
																	if (isBooked && !isAlreadySelected) return;
																	const current = formData.linkedTrailerIds;
																	if (current.includes(trailer.id)) {
																		// Remove trailer and its driver assignment
																		setFormData({
																			...formData,
																			linkedTrailerIds: current.filter(
																				id => id !== trailer.id
																			),
																		});
																		setTrailerDriverAssignments(prev => {
																			const newAssignments = { ...prev };
																			delete newAssignments[trailer.id];
																			return newAssignments;
																		});
																	} else {
																		setFormData({
																			...formData,
																			linkedTrailerIds: [...current, trailer.id],
																		});
																	}
																}}
															/>
															<span className="cal-trailer-type">
																{trailer.trailerType}
															</span>
															<span>{trailer.name}</span>
															<span className="cal-license-plate">
																{trailer.licensePlate}
															</span>
														</label>
														{isAlreadySelected && (
															<div
																style={{
																	marginLeft: '32px',
																	marginBottom: '8px',
																	display: 'flex',
																	alignItems: 'center',
																	gap: '8px',
																}}
															>
																<label
																	style={{
																		fontSize: '12px',
																		fontWeight: '500',
																		minWidth: '80px',
																	}}
																>
																	{t('calendar.assignDriver')}
																</label>
																<select
																	value={trailerDriverAssignments[trailer.id] || ''}
																	onChange={e => {
																		setTrailerDriverAssignments(prev => ({
																			...prev,
																			[trailer.id]: e.target.value,
																		}));
																	}}
																	style={{
																		flex: 1,
																		padding: '4px 8px',
																		fontSize: '12px',
																		border: '1px solid var(--border-color)',
																		borderRadius: '4px',
																		background: 'white',
																	}}
																>
																	<option value="">
																		{t('calendar.logPlatoonDefault')}
																	</option>
																	{personnel
																		.filter(p =>
																			formData.assignmentMode === 'PERSONNEL'
																				? formData.linkedPersonnelIds.includes(p.id)
																				: true
																		)
																		.map(p => (
																			<option key={p.id} value={p.id}>
																				{getRankAbbr(p.rank, t)} {p.lastName}{' '}
																				{p.firstName}
																			</option>
																		))}
																</select>
															</div>
														)}
													</div>
												);
											})
										)}
									</div>
								</div>
							</div>
							{/* Legacy single personnel (for backward compatibility) */}
							<div className="cal-form-group cal-legacy-field">
								<label>
									<User size={14} /> {t('calendar.primaryContactLegacy')}
								</label>
								<select
									value={formData.linkedPersonnelId}
									onChange={e =>
										setFormData({ ...formData, linkedPersonnelId: e.target.value })
									}
								>
									<option value="">{t('calendar.noneOption')}</option>
									{personnel.map(p => (
										<option key={p.id} value={p.id}>
											{getRankAbbr(p.rank, t)} {p.lastName} {p.firstName}
										</option>
									))}
								</select>
							</div>
							<div className="cal-form-group">
								<label>
									<ClipboardList size={14} /> {t('calendar.linkedOrders')}
								</label>
								<div className="cal-orders-select">
									{(() => {
										const filteredOrders = orders.filter(o => {
											const orderDate = format(parseISO(o.orderDate), 'yyyy-MM-dd');
											return orderDate === formData.date;
										});
										if (filteredOrders.length === 0) {
											return (
												<p className="cal-no-orders">
													{t('calendar.noOrdersForDate')}
												</p>
											);
										}
										return filteredOrders.map(o => (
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
													{o.platoon} - {o.company} - {o.personInChargeName}
												</span>
											</label>
										));
									})()}
								</div>
							</div>
							<div className="cal-form-group">
								<label>{t('common.notes')}</label>
								<textarea
									value={formData.notes}
									onChange={e => setFormData({ ...formData, notes: e.target.value })}
									rows={3}
									placeholder={t('calendar.additionalNotesPlaceholder')}
								/>
							</div>
							<div className="cal-form-actions">
								<button
									type="button"
									onClick={() => setShowEventModal(false)}
									className="btn-secondary"
								>
									{t('common.cancel')}
								</button>
								<button type="submit" className="btn-primary">
									{editingEvent
										? t('calendar.updateEvent')
										: t('calendar.createEvent')}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
			{/* Personnel Detail Modal */}
			{showPersonnelModal && selectedPersonnel && (
				<div className="modal-overlay" onClick={() => setShowPersonnelModal(false)}>
					<div
						className="modal-content cal-detail-modal personnel-modal"
						onClick={e => e.stopPropagation()}
					>
						<div className="modal-header">
							<h2>
								<User size={20} /> Personnel Details
							</h2>
							<button
								onClick={() => setShowPersonnelModal(false)}
								className="close-btn"
							>
								<X size={24} />
							</button>
						</div>
						<div className="cal-detail-content">
							{/* Status badges */}
							<div className="personnel-status-badges">
								{selectedPersonnel.presence === false && (
									<span className="status-badge absent">{t('common.absent')}</span>
								)}
								{selectedPersonnel.presence !== false && (
									<span className="status-badge present">{t('common.present')}</span>
								)}
								{selectedPersonnel.weaponRestriction && (
									<span className="status-badge weapon-restriction">
										{t('personnel.noWeapon')}
									</span>
								)}
								{selectedPersonnel.medicalExemption && (
									<span className="status-badge medical">
										{t('personnel.medicalExemption')}
									</span>
								)}
							</div>

							<div className="cal-detail-row">
								<span className="label">Rank:</span>
								<span className="value">
									{getRankAbbr(selectedPersonnel.rank, t)}
								</span>
							</div>
							<div className="cal-detail-row">
								<span className="label">Name:</span>
								<span className="value">
									{selectedPersonnel.firstName} {selectedPersonnel.lastName}
								</span>
							</div>
							<div className="cal-detail-row">
								<span className="label">Function:</span>
								<span className="value">
									{selectedPersonnel.function.replace(/_/g, ' ')}
								</span>
							</div>

							{/* Licenses */}
							<div className="cal-detail-row">
								<span className="label">Licenses:</span>
								<span className="value">
									{(() => {
										const licenses = selectedPersonnel.licenses;
										if (!licenses) return <span className="no-data">None</span>;
										const licenseArray =
											typeof licenses === 'string' ? JSON.parse(licenses) : licenses;
										if (!licenseArray || licenseArray.length === 0)
											return <span className="no-data">None</span>;
										return (
											<div className="license-badges">
												{licenseArray.map((lic: string) => (
													<span key={lic} className="license-badge">
														{lic}
													</span>
												))}
											</div>
										);
									})()}
								</span>
							</div>

							{/* Notes */}
							{selectedPersonnel.notes && (
								<div className="cal-detail-section">
									<span className="label">Notes:</span>
									<p className="personnel-notes">{selectedPersonnel.notes}</p>
								</div>
							)}
						</div>
						<div className="cal-detail-actions">
							<button
								onClick={() => setShowPersonnelModal(false)}
								className="btn-secondary"
							>
								Close
							</button>
							<button
								onClick={() => {
									setShowPersonnelModal(false);
									navigate('/personnel');
								}}
								className="btn-primary"
							>
								Go to Personnel
							</button>
						</div>
					</div>
				</div>
			)}
			{/* Squad Detail Modal */}
			{showSquadModal && selectedSquad && (
				<div className="modal-overlay" onClick={() => setShowSquadModal(false)}>
					<div
						className="modal-content cal-detail-modal squad-modal"
						onClick={e => e.stopPropagation()}
					>
						<div className="modal-header">
							<h2>
								<Users size={20} />{' '}
								{(selectedSquad as CommandSquad).platoonLeaderId !== undefined
									? 'Command Squad'
									: 'Squad'}{' '}
								Details
							</h2>
							<button onClick={() => setShowSquadModal(false)} className="close-btn">
								<X size={24} />
							</button>
						</div>
						<div className="cal-detail-content">
							<div className="cal-detail-row">
								<span className="label">Name:</span>
								<span className="value">{selectedSquad.name}</span>
							</div>

							{/* Command Squad details */}
							{(selectedSquad as CommandSquad).platoonLeaderId !== undefined && (
								<>
									{(selectedSquad as CommandSquad).platoonLeader && (
										<div className="cal-detail-row">
											<span className="label">Platoon Leader:</span>
											<span className="value">
												{getRankAbbr(
													(selectedSquad as CommandSquad).platoonLeader?.rank || '',
													t
												)}{' '}
												{(selectedSquad as CommandSquad).platoonLeader?.lastName}{' '}
												{(selectedSquad as CommandSquad).platoonLeader?.firstName}
											</span>
										</div>
									)}
									{(selectedSquad as CommandSquad).helpers &&
										(selectedSquad as CommandSquad).helpers!.length > 0 && (
											<div className="cal-detail-section">
												<span className="label">Helpers:</span>
												<div className="cal-detail-list">
													{(selectedSquad as CommandSquad).helpers!.map(h => (
														<div key={h.id} className="cal-detail-person">
															{getRankAbbr(h.rank, t)} {h.lastName} {h.firstName}
														</div>
													))}
												</div>
											</div>
										)}
								</>
							)}

							{/* Regular Squad details */}
							{(selectedSquad as Squad).squadLeaderId !== undefined &&
								!(selectedSquad as CommandSquad).platoonLeaderId && (
									<>
										{(selectedSquad as Squad).squadLeader && (
											<div className="cal-detail-row">
												<span className="label">Squad Leader:</span>
												<span className="value">
													{getRankAbbr(
														(selectedSquad as Squad).squadLeader?.rank || '',
														t
													)}{' '}
													{(selectedSquad as Squad).squadLeader?.lastName}{' '}
													{(selectedSquad as Squad).squadLeader?.firstName}
												</span>
											</div>
										)}
										{(selectedSquad as Squad).members &&
											(selectedSquad as Squad).members!.length > 0 && (
												<div className="cal-detail-section">
													<span className="label">Members:</span>
													<div className="cal-detail-list">
														{(selectedSquad as Squad).members!.map(m => (
															<div key={m.id} className="cal-detail-person">
																{getRankAbbr(m.personnel?.rank || '', t)}{' '}
																{m.personnel?.lastName} {m.personnel?.firstName}
															</div>
														))}
													</div>
												</div>
											)}
									</>
								)}
						</div>
						<div className="cal-detail-actions">
							<button
								onClick={() => setShowSquadModal(false)}
								className="btn-secondary"
							>
								Close
							</button>
							<button
								onClick={() => {
									setShowSquadModal(false);
									navigate('/organigram');
								}}
								className="btn-primary"
							>
								Go to Organigram
							</button>
						</div>
					</div>
				</div>
			)}
			{/* Order Detail Modal */}
			{showOrderModal &&
				selectedOrder &&
				(() => {
					// Parse order items
					const orderItems: OrderItem[] = selectedOrder.orderItems
						? typeof selectedOrder.orderItems === 'string'
							? JSON.parse(selectedOrder.orderItems)
							: selectedOrder.orderItems
						: [];

					return (
						<div className="modal-overlay" onClick={() => setShowOrderModal(false)}>
							<div
								className="modal-content cal-detail-modal order-detail-modal"
								onClick={e => e.stopPropagation()}
							>
								<div className="modal-header">
									<h2>
										<ClipboardList size={20} /> Order Details
									</h2>
									<button
										onClick={() => setShowOrderModal(false)}
										className="close-btn"
									>
										<X size={24} />
									</button>
								</div>
								<div className="cal-detail-content">
									<div className="cal-detail-row">
										<span className="label">Date:</span>
										<span className="value">
											{format(parseISO(selectedOrder.orderDate), 'dd MMM yyyy', {
												locale: getDateFnsLocale(),
											})}
										</span>
									</div>
									<div className="cal-detail-row">
										<span className="label">Platoon:</span>
										<span className="value">{selectedOrder.platoon}</span>
									</div>
									<div className="cal-detail-row">
										<span className="label">Company:</span>
										<span className="value">{selectedOrder.company}</span>
									</div>
									<div className="cal-detail-row">
										<span className="label">Person in Charge:</span>
										<span className="value">
											{getRankAbbr(selectedOrder.personInChargeRank, t)}{' '}
											{selectedOrder.personInChargeName}
										</span>
									</div>
									<div className="cal-detail-row">
										<span className="label">Status:</span>
										<span
											className={`value status-badge ${selectedOrder.status.toLowerCase()}`}
										>
											{selectedOrder.status}
										</span>
									</div>
									{selectedOrder.notes && (
										<div className="cal-detail-row">
											<span className="label">Notes:</span>
											<span className="value">{selectedOrder.notes}</span>
										</div>
									)}

									{/* Order Items Table */}
									{orderItems.length > 0 && (
										<div className="cal-detail-section">
											<h3>
												<Package size={16} /> Order Items ({orderItems.length})
											</h3>
											<div className="order-items-table-wrapper">
												<table className="order-items-table">
													<thead>
														<tr>
															<th>Class</th>
															<th>Item</th>
															<th>Source</th>
															<th>Ordered</th>
															<th>Returned</th>
															<th>Used</th>
														</tr>
													</thead>
													<tbody>
														{orderItems.map((item, index) => (
															<tr key={index}>
																<td>
																	<span className="nato-class-badge">
																		{item.natoClass}
																	</span>
																</td>
																<td>{item.name}</td>
																<td>{item.sourceName || '-'}</td>
																<td>
																	{item.quantity} {item.unit}
																</td>
																<td>
																	{item.returned} {item.unit}
																</td>
																<td
																	className={
																		item.quantity - item.returned > 0
																			? 'used-positive'
																			: ''
																	}
																>
																	{item.quantity - item.returned} {item.unit}
																</td>
															</tr>
														))}
													</tbody>
												</table>
											</div>
										</div>
									)}
								</div>
								<div className="cal-detail-actions">
									<button
										onClick={() => setShowOrderModal(false)}
										className="btn-secondary"
									>
										Close
									</button>
									<button
										onClick={() => {
											setShowOrderModal(false);
											navigate(`/orders?highlight=${selectedOrder.id}`);
										}}
										className="btn-primary"
									>
										Go to Orders
									</button>
								</div>
							</div>
						</div>
					);
				})()}
			{/* Route Viewer Modal - uses the same modal as Map view */}
			<RouteViewerModal
				isOpen={showRouteModal}
				onClose={() => setShowRouteModal(false)}
				route={
					selectedRoute as DbRoute & {
						geometry: { type: string; coordinates: [number, number][] };
						fromPoint?: MapPoint;
						toPoint?: MapPoint;
					}
				}
			/>
			{/* Convoy Viewer Modal - uses the same modal as Map view */}
			<ConvoyViewerModal
				isOpen={showConvoyModal}
				onClose={() => setShowConvoyModal(false)}
				convoy={selectedConvoy || null}
			/>{' '}
			{/* Vehicle Detail Modal */}
			{showVehicleModal && selectedVehicle && (
				<div className="modal-overlay" onClick={() => setShowVehicleModal(false)}>
					<div
						className="modal-content cal-detail-modal vehicle-modal"
						onClick={e => e.stopPropagation()}
					>
						<div className="modal-header">
							<h2>
								<Truck size={20} /> Vehicle Details
							</h2>
							<button
								onClick={() => setShowVehicleModal(false)}
								className="close-btn"
							>
								<X size={24} />
							</button>
						</div>
						<div className="cal-detail-content">
							{/* Status badges */}
							<div className="vehicle-status-badges">
								<span
									className={`status-badge ${
										selectedVehicle.isFunctional ? 'operational' : 'non-operational'
									}`}
								>
									{selectedVehicle.isFunctional ? (
										<>
											<Wrench size={14} /> Operational
										</>
									) : (
										<>
											<AlertCircle size={14} /> Non-Operational
										</>
									)}
								</span>
							</div>

							<div className="cal-detail-row">
								<span className="label">Name:</span>
								<span className="value">{selectedVehicle.name}</span>
							</div>
							<div className="cal-detail-row">
								<span className="label">License Plate:</span>
								<span className="value vehicle-plate">
									{selectedVehicle.licensePlate}
								</span>
							</div>
							<div className="cal-detail-row">
								<span className="label">Type:</span>
								<span className="value">
									{selectedVehicle.vehicleType.replace(/_/g, ' ')}
								</span>
							</div>

							{/* Fuel gauge */}
							<div className="cal-detail-section">
								<h3>
									<Fuel size={16} /> Fuel Level
								</h3>
								<div className="fuel-gauge-container">
									<div className="fuel-gauge">
										<div
											className="fuel-gauge-fill"
											style={{
												width: `${
													(selectedVehicle.currentFuel /
														selectedVehicle.fuelCapacity) *
													100
												}%`,
												backgroundColor:
													selectedVehicle.currentFuel /
														selectedVehicle.fuelCapacity <
													0.25
														? '#c62828'
														: selectedVehicle.currentFuel /
																selectedVehicle.fuelCapacity <
														  0.5
														? '#f57c00'
														: '#2e7d32',
											}}
										/>
									</div>
									<div className="fuel-gauge-info">
										<span className="fuel-amount">
											{Math.round(selectedVehicle.currentFuel)} L
										</span>
										<span className="fuel-capacity">
											/ {selectedVehicle.fuelCapacity} L
										</span>
										<span className="fuel-percent">
											(
											{Math.round(
												(selectedVehicle.currentFuel /
													selectedVehicle.fuelCapacity) *
													100
											)}
											%)
										</span>
									</div>
								</div>
							</div>

							{/* Assigned driver */}
							{(selectedVehicle.assignedToId ||
								selectedVehicle.customDriverName) && (
								<div className="cal-detail-row">
									<span className="label">Assigned Driver:</span>
									<span className="value">
										{selectedVehicle.customDriverName
											? `${getRankAbbr(selectedVehicle.customDriverRank || '', t)} ${
													selectedVehicle.customDriverName
											  }${
													selectedVehicle.customDriverCompany
														? ` (${selectedVehicle.customDriverCompany})`
														: ''
											  }`
											: (() => {
													const driver = personnel.find(
														p => p.id === selectedVehicle.assignedToId
													);
													return driver
														? `${getRankAbbr(driver.rank, t)} ${driver.lastName} ${
																driver.firstName
														  }`
														: 'Unknown';
											  })()}
									</span>
								</div>
							)}

							{selectedVehicle.notes && (
								<div className="cal-detail-row">
									<span className="label">Notes:</span>
									<span className="value">{selectedVehicle.notes}</span>
								</div>
							)}
						</div>
						<div className="cal-detail-actions">
							<button
								onClick={() => setShowVehicleModal(false)}
								className="btn-secondary"
							>
								Close
							</button>
							<button
								onClick={() => {
									setShowVehicleModal(false);
									navigate(`/transport?highlight=${selectedVehicle.id}`);
								}}
								className="btn-primary"
							>
								Go to Transport
							</button>
						</div>
					</div>
				</div>
			)}
			{/* Trailer Detail Modal */}
			{showTrailerModal && selectedTrailer && (
				<div className="modal-overlay" onClick={() => setShowTrailerModal(false)}>
					<div
						className="modal-content cal-detail-modal trailer-modal"
						onClick={e => e.stopPropagation()}
					>
						<div className="modal-header">
							<h2>
								<Car size={20} /> Trailer Details
							</h2>
							<button
								onClick={() => setShowTrailerModal(false)}
								className="close-btn"
							>
								<X size={24} />
							</button>
						</div>
						<div className="cal-detail-content">
							{/* Status badges */}
							<div className="vehicle-status-badges">
								<span
									className={`status-badge ${
										selectedTrailer.isFunctional ? 'operational' : 'non-operational'
									}`}
								>
									{selectedTrailer.isFunctional ? (
										<>
											<Wrench size={14} /> Operational
										</>
									) : (
										<>
											<AlertCircle size={14} /> Non-Operational
										</>
									)}
								</span>
								{selectedTrailer.trailerType === 'FUEL_TANKER' && (
									<span className="status-badge fuel-tanker">
										<Fuel size={14} /> Fuel Tanker
									</span>
								)}
							</div>

							<div className="cal-detail-row">
								<span className="label">Name:</span>
								<span className="value">{selectedTrailer.name}</span>
							</div>
							<div className="cal-detail-row">
								<span className="label">License Plate:</span>
								<span className="value vehicle-plate">
									{selectedTrailer.licensePlate}
								</span>
							</div>
							<div className="cal-detail-row">
								<span className="label">Type:</span>
								<span className="value">
									{selectedTrailer.trailerType.replace(/_/g, ' ')}
								</span>
							</div>

							{/* Fuel gauge for fuel tankers */}
							{selectedTrailer.trailerType === 'FUEL_TANKER' &&
								selectedTrailer.fuelCapacity && (
									<div className="cal-detail-section">
										<h3>
											<Fuel size={16} /> Fuel Level
										</h3>
										<div className="fuel-gauge-container">
											<div className="fuel-gauge">
												<div
													className="fuel-gauge-fill"
													style={{
														width: `${
															((selectedTrailer.currentFuel || 0) /
																selectedTrailer.fuelCapacity) *
															100
														}%`,
														backgroundColor:
															(selectedTrailer.currentFuel || 0) /
																selectedTrailer.fuelCapacity <
															0.25
																? '#c62828'
																: (selectedTrailer.currentFuel || 0) /
																		selectedTrailer.fuelCapacity <
																  0.5
																? '#f57c00'
																: '#2e7d32',
													}}
												/>
											</div>
											<div className="fuel-gauge-info">
												<span className="fuel-amount">
													{Math.round(selectedTrailer.currentFuel || 0)} L
												</span>
												<span className="fuel-capacity">
													/ {selectedTrailer.fuelCapacity} L
												</span>
												<span className="fuel-percent">
													(
													{Math.round(
														((selectedTrailer.currentFuel || 0) /
															selectedTrailer.fuelCapacity) *
															100
													)}
													%)
												</span>
											</div>
										</div>
									</div>
								)}

							{/* Assigned driver */}
							{(selectedTrailer.assignedToId ||
								selectedTrailer.customDriverName) && (
								<div className="cal-detail-row">
									<span className="label">Assigned Driver:</span>
									<span className="value">
										{selectedTrailer.customDriverName
											? `${getRankAbbr(selectedTrailer.customDriverRank || '', t)} ${
													selectedTrailer.customDriverName
											  }${
													selectedTrailer.customDriverCompany
														? ` (${selectedTrailer.customDriverCompany})`
														: ''
											  }`
											: (() => {
													const driver = personnel.find(
														p => p.id === selectedTrailer.assignedToId
													);
													return driver
														? `${getRankAbbr(driver.rank, t)} ${driver.lastName} ${
																driver.firstName
														  }`
														: 'Unknown';
											  })()}
									</span>
								</div>
							)}

							{selectedTrailer.notes && (
								<div className="cal-detail-row">
									<span className="label">Notes:</span>
									<span className="value">{selectedTrailer.notes}</span>
								</div>
							)}
						</div>
						<div className="cal-detail-actions">
							<button
								onClick={() => setShowTrailerModal(false)}
								className="btn-secondary"
							>
								Close
							</button>
							<button
								onClick={() => {
									setShowTrailerModal(false);
									navigate(`/transport?highlight=${selectedTrailer.id}`);
								}}
								className="btn-primary"
							>
								Go to Transport
							</button>
						</div>
					</div>
				</div>
			)}
			{/* Journal Modal */}
			{showJournalModal && journalModalDate && (
				<div className="modal-overlay" onClick={() => setShowJournalModal(false)}>
					<div
						className="modal-content cal-detail-modal journal-modal"
						onClick={e => e.stopPropagation()}
					>
						<div className="modal-header">
							<h2>
								<BookOpen size={20} /> Journal -{' '}
								{format(journalModalDate, 'EEEE, dd MMMM yyyy', {
									locale: getDateFnsLocale(),
								})}
							</h2>
							<button
								onClick={() => setShowJournalModal(false)}
								className="close-btn"
							>
								<X size={24} />
							</button>
						</div>
						<div className="cal-detail-content">
							{journalLoading ? (
								<div className="journal-loading">
									<p>Loading journal entry...</p>
								</div>
							) : selectedJournalEntry ? (
								<>
									{/* Daily Notes */}
									{selectedJournalEntry.notes && (
										<div className="journal-section">
											<h4>Daily Notes</h4>
											<p className="journal-text">{selectedJournalEntry.notes}</p>
										</div>
									)}

									{/* Retrospective PILC */}
									<div className="journal-pilc-grid">
										<div className="journal-pilc-section">
											<h4>Retrospective (PILC)</h4>
											{selectedJournalEntry.retrospectivePersonnel && (
												<div className="pilc-item">
													<strong>Personnel:</strong>
													<p>{selectedJournalEntry.retrospectivePersonnel}</p>
												</div>
											)}
											{selectedJournalEntry.retrospectiveInstruction && (
												<div className="pilc-item">
													<strong>Instruction:</strong>
													<p>{selectedJournalEntry.retrospectiveInstruction}</p>
												</div>
											)}
											{selectedJournalEntry.retrospectiveLogistics && (
												<div className="pilc-item">
													<strong>Logistics:</strong>
													<p>{selectedJournalEntry.retrospectiveLogistics}</p>
												</div>
											)}
											{selectedJournalEntry.retrospectiveConduct && (
												<div className="pilc-item">
													<strong>Conduct:</strong>
													<p>{selectedJournalEntry.retrospectiveConduct}</p>
												</div>
											)}
											{!selectedJournalEntry.retrospectivePersonnel &&
												!selectedJournalEntry.retrospectiveInstruction &&
												!selectedJournalEntry.retrospectiveLogistics &&
												!selectedJournalEntry.retrospectiveConduct && (
													<p className="no-data">
														{t('journal.noRetrospectiveEntries')}
													</p>
												)}
										</div>

										<div className="journal-pilc-section">
											<h4>Perspective (PILC)</h4>
											{selectedJournalEntry.perspectivePersonnel && (
												<div className="pilc-item">
													<strong>Personnel:</strong>
													<p>{selectedJournalEntry.perspectivePersonnel}</p>
												</div>
											)}
											{selectedJournalEntry.perspectiveInstruction && (
												<div className="pilc-item">
													<strong>Instruction:</strong>
													<p>{selectedJournalEntry.perspectiveInstruction}</p>
												</div>
											)}
											{selectedJournalEntry.perspectiveLogistics && (
												<div className="pilc-item">
													<strong>Logistics:</strong>
													<p>{selectedJournalEntry.perspectiveLogistics}</p>
												</div>
											)}
											{selectedJournalEntry.perspectiveConduct && (
												<div className="pilc-item">
													<strong>Conduct:</strong>
													<p>{selectedJournalEntry.perspectiveConduct}</p>
												</div>
											)}
											{!selectedJournalEntry.perspectivePersonnel &&
												!selectedJournalEntry.perspectiveInstruction &&
												!selectedJournalEntry.perspectiveLogistics &&
												!selectedJournalEntry.perspectiveConduct && (
													<p className="no-data">
														{t('journal.noPerspectiveEntries')}
													</p>
												)}
										</div>
									</div>

									<div className="journal-meta">
										<span>
											{t('journal.created')}:{' '}
											{format(
												new Date(selectedJournalEntry.createdAt),
												'dd.MM.yyyy HH:mm'
											)}
										</span>
										<span>
											{t('journal.updated')}:{' '}
											{format(
												new Date(selectedJournalEntry.updatedAt),
												'dd.MM.yyyy HH:mm'
											)}
										</span>
									</div>
								</>
							) : (
								<div className="journal-empty">
									<BookOpen size={48} strokeWidth={1} />
									<h3>{t('journal.noJournalEntry')}</h3>
									<p>
										{t('journal.noJournalEntryFor')}{' '}
										{format(journalModalDate, 'EEEE, dd MMMM yyyy', {
											locale: getDateFnsLocale(),
										})}
										.
									</p>
								</div>
							)}
						</div>
						<div className="cal-detail-actions">
							<button
								onClick={() => setShowJournalModal(false)}
								className="btn-secondary"
							>
								{t('common.close')}
							</button>
							<button
								onClick={() => {
									setShowJournalModal(false);
									navigate(
										`/journal?date=${format(journalModalDate, 'yyyy-MM-dd')}`
									);
								}}
								className="btn-primary"
							>
								{selectedJournalEntry
									? t('journal.editEntry')
									: t('journal.createEntryButton')}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
