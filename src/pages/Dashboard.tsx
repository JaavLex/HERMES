import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getDateFnsLocale } from '../i18n';
import {
	Users,
	Package,
	Truck,
	MapPin,
	AlertTriangle,
	Droplets,
	Calendar,
	ClipboardList,
	Navigation,
	Car,
	CheckCircle,
	XCircle,
	Clock,
	FileText,
	Target,
	Cloud,
	CloudRain,
	CloudSnow,
	Sun,
	CloudSun,
	CloudFog,
	CloudLightning,
	Thermometer,
} from 'lucide-react';
import { format } from 'date-fns';
import PlatoonChat from '../components/PlatoonChat';

interface Personnel {
	id: string;
	presence: boolean;
	readiness: 'AVAILABLE' | 'BUSY';
}

interface VehicleBooking {
	id: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

interface TrailerBooking {
	id: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

interface Vehicle {
	id: string;
	name: string;
	isFunctional: boolean;
	fuelCapacity: number;
	currentFuel: number;
	assignedToId?: string | null;
	customDriverName?: string | null;
	isLogisticPlatoon?: boolean;
	isFuelTanker?: boolean;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	bookings?: VehicleBooking[];
}

interface Trailer {
	id: string;
	name: string;
	trailerType: string;
	isFunctional: boolean;
	fuelCapacity?: number;
	currentFuel?: number;
	assignedToId?: string | null;
	customDriverName?: string | null;
	bookings?: TrailerBooking[];
}

interface Supply {
	id: string;
	natoClass: string;
	name: string;
	quantity: number;
	unit: string;
	minLevel?: number;
	linkedTrailerId?: string;
	linkedVehicleId?: string;
}

interface Order {
	id: string;
	status: 'PENDING' | 'IN_TRANSIT' | 'DELIVERED' | 'RETURNED';
	company: string;
}

interface CalendarEvent {
	id: string;
	title: string;
	date: string;
	startTime: string;
	endTime?: string | null;
	eventType: string;
	isPriorityMission: boolean;
}

interface EARL {
	id: string;
	name: string;
	lat: number;
	lng: number;
}

// Reverse geocode to get city name from coordinates
async function getCityFromCoordinates(
	lat: number,
	lng: number
): Promise<string | null> {
	try {
		const response = await fetch(
			`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`,
			{ headers: { 'User-Agent': 'HERMES/1.0' } }
		);
		if (!response.ok) return null;
		const data = await response.json();
		const address = data.address;
		return (
			address?.city ||
			address?.town ||
			address?.village ||
			address?.municipality ||
			null
		);
	} catch {
		return null;
	}
}

export default function Dashboard() {
	const navigate = useNavigate();
	const { t } = useTranslation();
	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [trailers, setTrailers] = useState<Trailer[]>([]);
	const [supplies, setSupplies] = useState<Supply[]>([]);
	const [orders, setOrders] = useState<Order[]>([]);
	const [todayEvents, setTodayEvents] = useState<CalendarEvent[]>([]);
	const [earl, setEarl] = useState<EARL | null>(null);
	const [areaName, setAreaName] = useState<string>('');
	const [currentTime, setCurrentTime] = useState(new Date());
	const [journalExists, setJournalExists] = useState<boolean>(false);
	const [weather, setWeather] = useState<{
		temp: number;
		condition: string;
		icon: string;
	} | null>(null);

	// Update time every minute
	useEffect(() => {
		const timer = setInterval(() => setCurrentTime(new Date()), 60000);
		return () => clearInterval(timer);
	}, []);

	// Fetch all data
	useEffect(() => {
		const fetchData = async () => {
			try {
				const today = format(new Date(), 'yyyy-MM-dd');
				const [
					persRes,
					vehRes,
					trailRes,
					supRes,
					ordRes,
					calRes,
					pointsRes,
					journalRes,
				] = await Promise.all([
					fetch('/api/personnel').catch(() => null),
					fetch('/api/vehicles').catch(() => null),
					fetch('/api/trailers').catch(() => null),
					fetch('/api/supplies').catch(() => null),
					fetch('/api/orders').catch(() => null),
					fetch(`/api/calendar?date=${today}`).catch(() => null),
					fetch('/api/points').catch(() => null),
					fetch(`/api/journal?date=${today}`).catch(() => null),
				]);

				if (persRes?.ok) setPersonnel(await persRes.json());
				if (vehRes?.ok) setVehicles(await vehRes.json());
				if (trailRes?.ok) setTrailers(await trailRes.json());
				if (supRes?.ok) setSupplies(await supRes.json());
				if (ordRes?.ok) setOrders(await ordRes.json());
				if (calRes?.ok) {
					const events = await calRes.json();
					setTodayEvents(
						events.sort((a: CalendarEvent, b: CalendarEvent) =>
							a.startTime.localeCompare(b.startTime)
						)
					);
				}
				if (pointsRes?.ok) {
					const points = await pointsRes.json();
					const earlPoint = points.find((p: { type: string }) => p.type === 'EARL');
					if (earlPoint) {
						setEarl(earlPoint);
						const city = await getCityFromCoordinates(earlPoint.lat, earlPoint.lng);
						setAreaName(city || earlPoint.name);

						// Fetch weather using EARL coordinates
						try {
							const weatherRes = await fetch(
								`https://api.open-meteo.com/v1/forecast?latitude=${earlPoint.lat}&longitude=${earlPoint.lng}&current=temperature_2m,weather_code`
							);
							if (weatherRes.ok) {
								const weatherData = await weatherRes.json();
								const code = weatherData.current.weather_code;
								const temp = Math.round(weatherData.current.temperature_2m);
								// Map WMO weather codes to conditions
								let condition = 'Clear';
								let icon = 'sun';
								if (code === 0) {
									condition = 'Clear';
									icon = 'sun';
								} else if (code <= 3) {
									condition = 'Partly Cloudy';
									icon = 'cloud-sun';
								} else if (code <= 49) {
									condition = 'Foggy';
									icon = 'fog';
								} else if (code <= 59) {
									condition = 'Drizzle';
									icon = 'rain';
								} else if (code <= 69) {
									condition = 'Rain';
									icon = 'rain';
								} else if (code <= 79) {
									condition = 'Snow';
									icon = 'snow';
								} else if (code <= 84) {
									condition = 'Rain Showers';
									icon = 'rain';
								} else if (code <= 86) {
									condition = 'Snow Showers';
									icon = 'snow';
								} else if (code <= 99) {
									condition = 'Thunderstorm';
									icon = 'lightning';
								} else {
									condition = 'Cloudy';
									icon = 'cloud';
								}
								setWeather({ temp, condition, icon });
							} else {
								setWeather(null);
							}
						} catch {
							setWeather(null);
						}
					}
				}
				// Check if journal entry exists for today
				if (journalRes?.ok) {
					const journalData = await journalRes.json();
					// API returns an array of entries
					setJournalExists(Array.isArray(journalData) && journalData.length > 0);
				} else {
					setJournalExists(false);
				}
			} catch (error) {
				console.error('Error fetching dashboard data:', error);
			}
		};
		fetchData();
		// Refresh every 30 seconds for real-time updates
		const interval = setInterval(fetchData, 30000);
		return () => clearInterval(interval);
	}, []);

	// Computed stats
	const presentPersonnel = personnel.filter(p => p.presence).length;
	const availablePersonnel = personnel.filter(
		p => p.presence && p.readiness === 'AVAILABLE'
	).length;
	const busyPersonnel = personnel.filter(
		p => p.presence && p.readiness === 'BUSY'
	).length;

	// Check if vehicle/trailer is assigned
	const isAssigned = (item: Vehicle | Trailer) => {
		return !!(item.assignedToId || item.customDriverName);
	};

	// Check if vehicle has an active booking right now (SAME AS TRANSPORTCENTRAL)
	const isVehicleCurrentlyBooked = (vehicle: Vehicle): boolean => {
		if (!vehicle.bookings || vehicle.bookings.length === 0) return false;
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		return vehicle.bookings.some(booking => {
			if (booking.status !== 'ACTIVE') return false;
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});
	};

	// Check if trailer has an active booking right now (SAME AS TRANSPORTCENTRAL)
	const isTrailerCurrentlyBooked = (trailer: Trailer): boolean => {
		if (!trailer.bookings || trailer.bookings.length === 0) return false;
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		return trailer.bookings.some(booking => {
			if (booking.status !== 'ACTIVE') return false;
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});
	};

	// Vehicle availability: functional, not assigned, and not booked (SAME AS TRANSPORTCENTRAL)
	const isVehicleAvailable = (v: Vehicle) =>
		!isAssigned(v) && !isVehicleCurrentlyBooked(v);
	const operationalVehicles = vehicles.filter(v => v.isFunctional).length;
	const availableVehicles = vehicles.filter(
		v => v.isFunctional && isVehicleAvailable(v)
	).length;

	// Logistic Platoon vehicles (SAME AS TRANSPORTCENTRAL)
	const logPlatoonVehicles = vehicles.filter(v => v.isLogisticPlatoon);
	const logPlatoonAvailable = logPlatoonVehicles.filter(
		v => v.isFunctional && isVehicleAvailable(v)
	).length;

	// Trailer availability: functional, not assigned, and not booked (SAME AS TRANSPORTCENTRAL)
	const isTrailerAvailable = (t: Trailer) =>
		!isAssigned(t) && !isTrailerCurrentlyBooked(t);
	const operationalTrailers = trailers.filter(t => t.isFunctional).length;
	const availableTrailers = trailers.filter(
		t => t.isFunctional && isTrailerAvailable(t)
	).length;

	// Fleet fuel
	const totalVehCapacity = vehicles.reduce((s, v) => s + (v.fuelCapacity || 0), 0);
	const totalVehFuel = vehicles.reduce((s, v) => s + (v.currentFuel || 0), 0);

	// Tanker fuel - ALL CLASS III POL (Petroleum, Oils, Lubricants)
	// Include trailer fuel tankers
	const fuelTankers = trailers.filter(
		t => t.trailerType === 'FUEL_TANKER' && t.isFunctional
	);
	const trailerTankerCapacity = fuelTankers.reduce(
		(s, t) => s + (t.fuelCapacity || 0),
		0
	);
	const trailerTankerFuel = fuelTankers.reduce(
		(s, t) => s + (t.currentFuel || 0),
		0
	);

	// Include vehicle fuel tankers
	const vehicleFuelTankers = vehicles.filter(
		v => v.isFuelTanker && v.isFunctional && v.fuelSupplyCapacity
	);
	const vehicleTankerCapacity = vehicleFuelTankers.reduce(
		(s, v) => s + (v.fuelSupplyCapacity || 0),
		0
	);
	const vehicleTankerFuel = vehicleFuelTankers.reduce(
		(s, v) => s + (v.currentFuelSupply || 0),
		0
	);

	// Include CLASS_III supplies from inventory (non-linked items)
	const class3Supplies = supplies.filter(
		s =>
			s.natoClass === 'CLASS_III' &&
			!s.linkedTrailerId &&
			!s.linkedVehicleId &&
			s.unit === 'L'
	);
	const class3Capacity = class3Supplies.reduce(
		(s, supply) => s + (supply.minLevel ? supply.minLevel * 5 : supply.quantity),
		0
	); // Estimate max capacity as 5x min level or current qty
	const class3Fuel = class3Supplies.reduce((s, supply) => s + supply.quantity, 0);

	// Total fuel supply across all sources
	const tankerCapacity =
		trailerTankerCapacity + vehicleTankerCapacity + class3Capacity;
	const tankerFuel = trailerTankerFuel + vehicleTankerFuel + class3Fuel;
	const tankerPct =
		tankerCapacity > 0 ? Math.round((tankerFuel / tankerCapacity) * 100) : 0;

	// Fleet fuel % (used for KPI threshold)
	const fleetFuelPct =
		totalVehCapacity > 0 ? Math.round((totalVehFuel / totalVehCapacity) * 100) : 0;

	// Supplies - low stock count
	const lowStockCount = supplies.filter(
		s => s.minLevel && s.quantity < s.minLevel
	).length;

	// Ammo (Class V) summary
	const ammoSupplies = supplies.filter(s => s.natoClass === 'CLASS_V');
	const ammoLowStock = ammoSupplies.filter(
		s => s.minLevel && s.quantity < s.minLevel
	).length;

	// Transport status color calculation (based on unavailable percentage)
	const getTransportStatusColor = () => {
		const totalTransport = vehicles.length + trailers.length;
		if (totalTransport === 0) return 'ok';
		const unavailable =
			vehicles.filter(v => !v.isFunctional).length +
			trailers.filter(t => !t.isFunctional).length;
		const unavailablePct = (unavailable / totalTransport) * 100;
		if (unavailablePct >= 80) return 'error';
		if (unavailablePct >= 60) return 'critical';
		if (unavailablePct >= 30) return 'warning';
		return 'ok';
	};

	// Orders
	const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
	const inTransitOrders = orders.filter(o => o.status === 'IN_TRANSIT').length;
	const deliveredOrders = orders.filter(o => o.status === 'DELIVERED').length;

	// Events - filter to only mission-relevant types
	const missionEvents = todayEvents.filter(
		e =>
			e.isPriorityMission ||
			e.eventType === 'SUPPLY_MISSION' ||
			e.eventType === 'TRANSPORT'
	);
	const priorityEvents = missionEvents.filter(e => e.isPriorityMission);
	const activeEvents = missionEvents.filter(e => {
		const now = format(currentTime, 'HH:mm');
		return e.startTime <= now && (!e.endTime || e.endTime >= now);
	});

	// Get event color based on type
	const getEventColor = (e: CalendarEvent) => {
		if (e.isPriorityMission) return 'priority';
		if (e.eventType === 'SUPPLY_MISSION') return 'supply';
		if (e.eventType === 'TRANSPORT') return 'transport';
		return '';
	};

	// KPI threshold helpers
	const personnelKpiState =
		presentPersonnel === 0 && personnel.length > 0
			? 'is-alert'
			: availablePersonnel < personnel.length * 0.5
				? 'is-warn'
				: 'is-ok';

	const vehicleKpiState =
		operationalVehicles === 0 && vehicles.length > 0
			? 'is-alert'
			: operationalVehicles < vehicles.length * 0.6
				? 'is-warn'
				: 'is-ok';

	const trailerKpiState =
		operationalTrailers === 0 && trailers.length > 0
			? 'is-alert'
			: operationalTrailers < trailers.length * 0.6
				? 'is-warn'
				: 'is-ok';

	const tankerKpiState =
		tankerPct < 25 ? 'is-alert' : tankerPct < 50 ? 'is-warn' : 'is-ok';

	const fleetFuelKpiState =
		fleetFuelPct < 25 ? 'is-alert' : fleetFuelPct < 50 ? 'is-warn' : 'is-ok';

	const ammoKpiState = ammoLowStock > 0 ? 'is-warn' : 'is-ok';

	const ordersKpiState = pendingOrders > 5 ? 'is-alert' : pendingOrders > 0 ? 'is-warn' : 'is-ok';

	const transportStatus = getTransportStatusColor();
	const transportKpiState =
		transportStatus === 'error' || transportStatus === 'critical'
			? 'is-alert'
			: transportStatus === 'warning'
				? 'is-warn'
				: 'is-ok';

	// Fuel bar modifier class
	const fuelBarClass = (pct: number) =>
		pct < 25 ? 'is-low' : pct < 50 ? 'is-warn' : '';

	return (
		<div className="page-container">
			{/* Page Header */}
			<div className="page-header">
				<div>
					<div className="crumb">
						{earl && areaName ? (
							<><MapPin size={12} /> {areaName} · </>
						) : null}
						{format(currentTime, 'EEEE, d MMMM yyyy', { locale: getDateFnsLocale() })}
					</div>
					<h1>{t('dashboard.title')}</h1>
					<p>
						<Clock size={12} /> {format(currentTime, 'HH:mm')} UTC+0
					</p>
				</div>
				<div className="page-header-actions">
					<button className="btn btn-ghost btn-sm" onClick={() => navigate('/journal')}>
						<FileText size={14} />
						{t('journal.companyJournal')}
						{journalExists
							? <CheckCircle size={14} />
							: <XCircle size={14} />
						}
					</button>
					<button className="btn btn-primary" onClick={() => navigate('/orders')}>
						<ClipboardList size={14} />
						{t('nav.orders')}
					</button>
				</div>
			</div>

			{/* Alert strip: low stock warning */}
			{lowStockCount > 0 && (
				<div className="alert-strip is-warn" style={{ marginBottom: 16, borderRadius: 2 }}>
					<AlertTriangle size={14} />
					{lowStockCount} {t('supplies.lowStock')}
				</div>
			)}

			{/* KPI Grid */}
			<div className="kpi-grid">
				{/* Personnel */}
				<div
					className={`kpi ${personnelKpiState}`}
					onClick={() => navigate('/personnel')}
					style={{ cursor: 'pointer' }}
				>
					<div className="kpi-label">
						<Users size={12} /> {t('dashboard.personnel')} {t('dashboard.present')}
					</div>
					<div className="kpi-value">
						{presentPersonnel}<small>/{personnel.length}</small>
					</div>
					<div className={`kpi-meta ${availablePersonnel > 0 ? 'is-up' : 'is-warn'}`}>
						{availablePersonnel} {t('common.available').toLowerCase()}
						{busyPersonnel > 0 && <> · {busyPersonnel} {t('personnel.busy').replace(' Only', '').toLowerCase()}</>}
					</div>
				</div>

				{/* Vehicles */}
				<div
					className={`kpi ${vehicleKpiState}`}
					onClick={() => navigate('/transport')}
					style={{ cursor: 'pointer' }}
				>
					<div className="kpi-label">
						<Truck size={12} /> {t('dashboard.vehicles')} {t('dashboard.operationalReady')}
					</div>
					<div className="kpi-value">
						{operationalVehicles}<small>/{vehicles.length}</small>
					</div>
					<div className={`kpi-meta ${availableVehicles > 0 ? 'is-up' : 'is-warn'}`}>
						{availableVehicles} {t('common.available').toLowerCase()}
						{logPlatoonVehicles.length > 0 && (
							<> · {logPlatoonAvailable}/{logPlatoonVehicles.length} LOG</>
						)}
					</div>
				</div>

				{/* Trailers */}
				<div
					className={`kpi ${trailerKpiState}`}
					onClick={() => navigate('/transport')}
					style={{ cursor: 'pointer' }}
				>
					<div className="kpi-label">
						<Car size={12} /> {t('transport.trailers')} {t('dashboard.operationalReady')}
					</div>
					<div className="kpi-value">
						{operationalTrailers}<small>/{trailers.length}</small>
					</div>
					<div className={`kpi-meta ${availableTrailers > 0 ? 'is-up' : 'is-warn'}`}>
						{availableTrailers} {t('common.available').toLowerCase()}
					</div>
				</div>

				{/* Tanker Supply */}
				<div className={`kpi ${tankerKpiState}`}>
					<div className="kpi-label">
						<Droplets size={12} /> {t('dashboard.fuelSupply')}
					</div>
					<div className="kpi-value">
						{tankerFuel.toLocaleString()}<small>L</small>
					</div>
					<div className={`fuel-bar ${fuelBarClass(tankerPct)}`} style={{ marginTop: 8 }}>
						<div className="track">
							<div className="fill" style={{ width: `${tankerPct}%` }} />
						</div>
						<span className="pct">{tankerPct}%</span>
					</div>
				</div>

				{/* Fleet Fuel */}
				<div className={`kpi ${fleetFuelKpiState}`}>
					<div className="kpi-label">
						<Droplets size={12} /> {t('dashboard.vehicles')} — Fuel
					</div>
					<div className="kpi-value">
						{totalVehFuel.toLocaleString()}<small>L</small>
					</div>
					<div className={`fuel-bar ${fuelBarClass(fleetFuelPct)}`} style={{ marginTop: 8 }}>
						<div className="track">
							<div className="fill" style={{ width: `${fleetFuelPct}%` }} />
						</div>
						<span className="pct">{fleetFuelPct}%</span>
					</div>
				</div>

				{/* Ammunition (Class V) */}
				<div
					className={`kpi ${ammoKpiState}`}
					onClick={() => navigate('/supplies')}
					style={{ cursor: 'pointer' }}
				>
					<div className="kpi-label">
						<Target size={12} /> {t('dashboard.ammunition')} (Class V)
					</div>
					<div className="kpi-value">
						{ammoSupplies.length}<small> items</small>
					</div>
					<div className={`kpi-meta ${ammoLowStock > 0 ? 'is-warn' : 'is-up'}`}>
						{ammoLowStock > 0
							? <><AlertTriangle size={12} /> {ammoLowStock} low stock</>
							: 'All levels OK'
						}
					</div>
				</div>

				{/* Orders */}
				<div
					className={`kpi ${ordersKpiState}`}
					onClick={() => navigate('/orders')}
					style={{ cursor: 'pointer' }}
				>
					<div className="kpi-label">
						<ClipboardList size={12} /> {t('nav.orders')}
					</div>
					<div className="kpi-value">
						{pendingOrders}<small> pending</small>
					</div>
					<div className="kpi-meta">
						{inTransitOrders} {t('orders.status.inProgress').toLowerCase()}
						{' · '}
						{deliveredOrders} {t('orders.status.completed').toLowerCase()}
					</div>
				</div>

				{/* Transport status */}
				<div
					className={`kpi ${transportKpiState}`}
					onClick={() => navigate('/transport')}
					style={{ cursor: 'pointer' }}
				>
					<div className="kpi-label">
						<Navigation size={12} /> {t('dashboard.transportStatus')}
					</div>
					<div className="kpi-value">
						{vehicles.filter(v => !v.isFunctional).length + trailers.filter(t => !t.isFunctional).length}
						<small> down</small>
					</div>
					<div className="kpi-meta">
						{vehicles.filter(v => !v.isFunctional).length} {t('dashboard.vehiclesDown').toLowerCase()}
						{' · '}
						{trailers.filter(t => !t.isFunctional).length} {t('dashboard.trailersDown').toLowerCase()}
					</div>
				</div>
			</div>

			{/* Sections Row: Missions + Orders + Supplies */}
			<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
				{/* Today's Missions */}
				<section className="section" style={{ marginTop: 0 }}>
					<div className="section-head">
						<h2><Calendar size={14} /> {t('dashboard.todayMissions')}</h2>
						<button className="btn btn-ghost btn-sm" onClick={() => navigate('/calendar')}>
							{t('dashboard.moreItems')}
						</button>
					</div>
					<div className="panel">
						<div className="panel-head">
							<h3>
								{missionEvents.length} {t('dashboard.todayMissions').toLowerCase()}
							</h3>
							<div className="filter-row">
								{priorityEvents.length > 0 && (
									<span className="status-badge is-danger">
										<AlertTriangle size={10} /> {priorityEvents.length} {t('calendar.priority')}
									</span>
								)}
								{activeEvents.length > 0 && (
									<span className="status-badge is-info">
										<Clock size={10} /> {activeEvents.length} {t('common.active')}
									</span>
								)}
							</div>
						</div>
						<div className="panel-body" style={{ padding: 0 }}>
							{missionEvents.length === 0 ? (
								<div className="panel-body" style={{ color: 'var(--muted)', fontSize: 13 }}>
									{t('dashboard.noMissionsToday')}
								</div>
							) : (
								<table className="data-table">
									<tbody>
										{missionEvents.slice(0, 5).map(e => (
											<tr key={e.id} className={`dash-event-item ${getEventColor(e)}`}>
												<td className="cell-id">{e.startTime}</td>
												<td>{e.title}</td>
												<td>
													{e.isPriorityMission ? (
														<span className="status-badge is-danger">Priority</span>
													) : e.eventType === 'SUPPLY_MISSION' ? (
														<span className="status-badge is-warn">
															<Package size={10} /> {t('nav.supplies')}
														</span>
													) : e.eventType === 'TRANSPORT' ? (
														<span className="status-badge is-info">
															<Truck size={10} /> {t('nav.transport').split(' ')[0]}
														</span>
													) : (
														<span className="status-badge">
															{e.eventType.replace('_', ' ')}
														</span>
													)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							)}
							{missionEvents.length > 5 && (
								<div className="panel-body" style={{ paddingTop: 8, color: 'var(--muted)', fontSize: 12 }}>
									+{missionEvents.length - 5} {t('dashboard.moreItems')}
								</div>
							)}
						</div>
					</div>
				</section>

				{/* Supplies Inventory */}
				<section className="section" style={{ marginTop: 0 }}>
					<div className="section-head">
						<h2><Package size={14} /> {t('supplies.inventory')}</h2>
						<button className="btn btn-ghost btn-sm" onClick={() => navigate('/supplies')}>
							{t('dashboard.moreItems')}
						</button>
					</div>
					<div className="panel">
						<div className="panel-head">
							<h3>{supplies.filter(s => s.natoClass !== 'CLASS_V').length} items</h3>
							{lowStockCount > 0 && (
								<span className="status-badge is-warn">
									{lowStockCount} {t('supplies.lowStock').toLowerCase()}
								</span>
							)}
						</div>
						<div className="panel-body" style={{ padding: 0 }}>
							{supplies.filter(s => s.natoClass !== 'CLASS_V').length === 0 ? (
								<div className="panel-body" style={{ color: 'var(--muted)', fontSize: 13 }}>
									{t('dashboard.noSuppliesTracked')}
								</div>
							) : (
								<table className="data-table">
									<tbody>
										{supplies
											.filter(s => s.natoClass !== 'CLASS_V')
											.slice(0, 6)
											.map(s => (
												<tr key={s.id}>
													<td>{s.name}</td>
													<td className="cell-id">
														{s.quantity.toLocaleString()} {s.unit}
													</td>
													<td>
														{s.minLevel && s.quantity < s.minLevel ? (
															<span className="status-badge is-warn">
																<AlertTriangle size={10} /> Low
															</span>
														) : (
															<span className="status-badge is-ok">OK</span>
														)}
													</td>
												</tr>
											))}
									</tbody>
								</table>
							)}
							{supplies.filter(s => s.natoClass !== 'CLASS_V').length > 6 && (
								<div className="panel-body" style={{ paddingTop: 8, color: 'var(--muted)', fontSize: 12 }}>
									+{supplies.filter(s => s.natoClass !== 'CLASS_V').length - 6}{' '}
									{t('dashboard.moreItems')}
								</div>
							)}
						</div>
					</div>
				</section>

				{/* Ammo (Class V) */}
				<section className="section" style={{ marginTop: 0 }}>
					<div className="section-head">
						<h2><Target size={14} /> {t('dashboard.ammunition')} (Class V)</h2>
						<button className="btn btn-ghost btn-sm" onClick={() => navigate('/supplies')}>
							{t('dashboard.moreItems')}
						</button>
					</div>
					<div className="panel">
						<div className="panel-head">
							<h3>{ammoSupplies.length} items</h3>
							{ammoLowStock > 0 && (
								<span className="status-badge is-warn">
									{ammoLowStock} low
								</span>
							)}
						</div>
						<div className="panel-body" style={{ padding: 0 }}>
							{ammoSupplies.length === 0 ? (
								<div className="panel-body" style={{ color: 'var(--muted)', fontSize: 13 }}>
									{t('dashboard.noAmmoTracked')}
								</div>
							) : (
								<table className="data-table">
									<tbody>
										{ammoSupplies.slice(0, 5).map(a => (
											<tr key={a.id}>
												<td>{a.name}</td>
												<td className="cell-id">
													{a.quantity.toLocaleString()} {a.unit}
												</td>
												<td>
													{a.minLevel && a.quantity < a.minLevel ? (
														<span className="status-badge is-warn">
															<AlertTriangle size={10} /> Low
														</span>
													) : (
														<span className="status-badge is-ok">OK</span>
													)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							)}
							{ammoSupplies.length > 5 && (
								<div className="panel-body" style={{ paddingTop: 8, color: 'var(--muted)', fontSize: 12 }}>
									+{ammoSupplies.length - 5} {t('dashboard.moreItems')}
								</div>
							)}
						</div>
					</div>
				</section>
			</div>

			{/* Transport quick view */}
			<section className="section">
				<div className="section-head">
					<h2><Navigation size={14} /> {t('dashboard.transportStatus')}</h2>
					<button className="btn btn-ghost btn-sm" onClick={() => navigate('/transport')}>
						{t('dashboard.moreItems')}
					</button>
				</div>
				<div className="panel">
					<div className="panel-body">
						<div className="dash-transport-row">
							<span className="uppercase-label">{t('dashboard.vehicles')}</span>
							<div className="dash-status-icons">
								{vehicles.slice(0, 8).map(v => (
									<div
										key={v.id}
										className={`dash-status-dot ${
											v.isFunctional
												? isVehicleAvailable(v)
													? 'available'
													: 'busy'
												: 'down'
										}`}
										title={`${v.name}: ${
											v.isFunctional
												? isVehicleAvailable(v)
													? t('common.available')
													: t('dashboard.inUse')
												: t('transport.outOfService')
										}`}
									/>
								))}
								{vehicles.length > 8 && (
									<span className="more">+{vehicles.length - 8}</span>
								)}
							</div>
						</div>
						<div className="dash-transport-row" style={{ marginTop: 12 }}>
							<span className="uppercase-label">{t('transport.trailers')}</span>
							<div className="dash-status-icons">
								{trailers.slice(0, 8).map(tr => (
									<div
										key={tr.id}
										className={`dash-status-dot ${
											tr.isFunctional
												? isTrailerAvailable(tr)
													? 'available'
													: 'busy'
												: 'down'
										}`}
										title={`${tr.name}: ${
											tr.isFunctional
												? isTrailerAvailable(tr)
													? 'Available'
													: 'In Use'
												: 'Not Operational'
										}`}
									/>
								))}
								{trailers.length > 8 && (
									<span className="more">+{trailers.length - 8}</span>
								)}
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Status strip: journal + weather + alerts */}
			<section className="section">
				<div className="section-head">
					<h2><Cloud size={14} /> Status</h2>
				</div>
				<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
					{/* Journal */}
					<button
						className={`btn ${journalExists ? 'btn-ghost' : 'btn-danger'}`}
						onClick={() => navigate('/journal')}
					>
						<FileText size={14} />
						{t('journal.companyJournal')}
						{journalExists ? (
							<span className="status-badge is-ok"><CheckCircle size={10} /> OK</span>
						) : (
							<span className="status-badge is-danger"><XCircle size={10} /> Missing</span>
						)}
					</button>

					{/* Weather */}
					{earl && weather ? (
						<div className="btn btn-ghost" style={{ cursor: 'default' }}>
							{weather.icon === 'sun' && <Sun size={14} />}
							{weather.icon === 'cloud-sun' && <CloudSun size={14} />}
							{weather.icon === 'cloud' && <Cloud size={14} />}
							{weather.icon === 'rain' && <CloudRain size={14} />}
							{weather.icon === 'snow' && <CloudSnow size={14} />}
							{weather.icon === 'fog' && <CloudFog size={14} />}
							{weather.icon === 'lightning' && <CloudLightning size={14} />}
							<Thermometer size={14} />
							{weather.condition} · {weather.temp}°C
						</div>
					) : (
						<button
							className="btn btn-ghost"
							onClick={() => navigate('/map')}
						>
							<XCircle size={14} />
							<Cloud size={14} />
							{earl
								? t('dashboard.weatherUnavailable')
								: t('dashboard.setEarlForWeather')}
						</button>
					)}

					{/* Vehicles down */}
					{vehicles.filter(v => !v.isFunctional).length > 0 && (
						<button
							className="btn btn-ghost"
							onClick={() => navigate('/transport')}
						>
							<span className="status-badge is-danger">
								{vehicles.filter(v => !v.isFunctional).length} {t('dashboard.vehiclesDown')}
							</span>
						</button>
					)}

					{/* Trailers down */}
					{trailers.filter(t => !t.isFunctional).length > 0 && (
						<button
							className="btn btn-ghost"
							onClick={() => navigate('/transport')}
						>
							<span className="status-badge is-danger">
								{trailers.filter(t => !t.isFunctional).length} {t('dashboard.trailersDown')}
							</span>
						</button>
					)}
				</div>
			</section>

			{/* Platoon Chat */}
			<section className="section">
				<PlatoonChat />
			</section>
		</div>
	);
}
