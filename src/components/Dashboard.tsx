import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getDateFnsLocale } from '../i18n';
import {
	Users,
	Package,
	Truck,
	MapPin,
	Fuel,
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
import PlatoonChat from './PlatoonChat';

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
	const fleetFuelPct =
		totalVehCapacity > 0 ? Math.round((totalVehFuel / totalVehCapacity) * 100) : 0;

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
	const supplyEvents = missionEvents.filter(
		e => e.eventType === 'SUPPLY_MISSION' && !e.isPriorityMission
	);
	const transportEvents = missionEvents.filter(
		e => e.eventType === 'TRANSPORT' && !e.isPriorityMission
	);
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

	const getFuelColor = (pct: number) =>
		pct > 50 ? '#27ae60' : pct > 25 ? '#f39c12' : '#e74c3c';

	return (
		<div className="dashboard-monitor">
			{/* Header Bar */}
			<div className="dash-header">
				<div className="dash-header-left">
					<h1>{t('dashboard.title')}</h1>
					{earl && areaName && (
						<div className="dash-location">
							<MapPin size={14} />
							<span>{areaName}</span>
						</div>
					)}
				</div>
				<div className="dash-header-right">
					<div className="dash-time">
						<Clock size={16} />
						<span>{format(currentTime, 'HH:mm')}</span>
					</div>
					<div className="dash-date">
						{format(currentTime, 'EEEE, d MMMM yyyy', {
							locale: getDateFnsLocale(),
						})}
					</div>
				</div>
			</div>

			{/* Main Grid */}
			<div className="dash-grid">
				{/* Row 1: Key Metrics */}
				<div className="dash-section dash-metrics">
					{/* Personnel */}
					<div className="dash-metric" onClick={() => navigate('/personnel')}>
						<div className="dash-metric-icon" style={{ background: '#3498db' }}>
							<Users size={20} />
						</div>
						<div className="dash-metric-content">
							<div className="dash-metric-value">
								{presentPersonnel}/{personnel.length}
							</div>
							<div className="dash-metric-label">
								{t('dashboard.personnel')} {t('dashboard.present')}
							</div>
							<div className="dash-metric-sub">
								<span className="available">
									{availablePersonnel} {t('common.available').toLowerCase()}
								</span>
								<span className="busy">
									{busyPersonnel}{' '}
									{t('personnel.busy').replace(' Only', '').toLowerCase()}
								</span>
							</div>
						</div>
					</div>

					{/* Vehicles */}
					<div className="dash-metric" onClick={() => navigate('/transport')}>
						<div className="dash-metric-icon" style={{ background: '#9b59b6' }}>
							<Truck size={20} />
						</div>
						<div className="dash-metric-content">
							<div className="dash-metric-value">
								{operationalVehicles}/{vehicles.length}
							</div>
							<div className="dash-metric-label">
								{t('dashboard.vehicles')} {t('dashboard.operationalReady')}
							</div>
							<div className="dash-metric-sub">
								<span className="available">
									{availableVehicles} {t('common.available').toLowerCase()}
								</span>
								{logPlatoonVehicles.length > 0 && (
									<span className="info" style={{ color: '#3498db' }}>
										{logPlatoonAvailable}/{logPlatoonVehicles.length} LOG
									</span>
								)}
							</div>
						</div>
					</div>

					{/* Trailers */}
					<div className="dash-metric" onClick={() => navigate('/transport')}>
						<div className="dash-metric-icon" style={{ background: '#e67e22' }}>
							<Car size={20} />
						</div>
						<div className="dash-metric-content">
							<div className="dash-metric-value">
								{operationalTrailers}/{trailers.length}
							</div>
							<div className="dash-metric-label">
								{t('transport.trailers')} {t('dashboard.operationalReady')}
							</div>
							<div className="dash-metric-sub">
								<span className="available">
									{availableTrailers} {t('common.available').toLowerCase()}
								</span>
							</div>
						</div>
					</div>

					{/* Fleet Fuel */}
					<div className="dash-metric">
						<div
							className="dash-metric-icon"
							style={{ background: getFuelColor(fleetFuelPct) }}
						>
							<Fuel size={20} />
						</div>
						<div className="dash-metric-content">
							<div
								className="dash-metric-value"
								style={{ color: getFuelColor(fleetFuelPct) }}
							>
								{fleetFuelPct}%
							</div>
							<div className="dash-metric-label">{t('dashboard.fleetFuel')}</div>
							<div className="dash-fuel-bar">
								<div
									style={{
										width: `${fleetFuelPct}%`,
										background: getFuelColor(fleetFuelPct),
									}}
								/>
							</div>
						</div>
					</div>

					{/* Tanker Supply */}
					<div className="dash-metric">
						<div
							className="dash-metric-icon"
							style={{ background: getFuelColor(tankerPct) }}
						>
							<Droplets size={20} />
						</div>
						<div className="dash-metric-content">
							<div
								className="dash-metric-value"
								style={{ color: getFuelColor(tankerPct) }}
							>
								{tankerFuel.toLocaleString()}L
							</div>
							<div className="dash-metric-label">
								{t('dashboard.fuelSupply')} ({tankerPct}%)
							</div>
							<div className="dash-fuel-bar">
								<div
									style={{
										width: `${tankerPct}%`,
										background: getFuelColor(tankerPct),
									}}
								/>
							</div>
						</div>
					</div>

					{/* Ammunition (Class V) */}
					<div
						className="dash-metric dash-metric-ammo"
						onClick={() => navigate('/supplies')}
					>
						<div
							className="dash-metric-icon"
							style={{ background: ammoLowStock > 0 ? '#e74c3c' : '#27ae60' }}
						>
							<Target size={20} />
						</div>
						<div className="dash-metric-content">
							<div className="dash-metric-label">
								{t('dashboard.ammunition')} (Class V)
							</div>
							<div className="dash-ammo-list">
								{ammoSupplies.slice(0, 3).map(a => (
									<div
										key={a.id}
										className={`dash-ammo-item ${
											a.minLevel && a.quantity < a.minLevel ? 'low' : ''
										}`}
									>
										<span className="ammo-name">{a.name}</span>
										<span className="ammo-qty">
											{a.quantity.toLocaleString()} {a.unit}
										</span>
									</div>
								))}
								{ammoSupplies.length > 3 && (
									<div className="dash-ammo-more">
										+{ammoSupplies.length - 3} {t('dashboard.moreItems')}
									</div>
								)}
								{ammoSupplies.length === 0 && (
									<div className="dash-ammo-empty">
										{t('dashboard.noAmmoTracked')}
									</div>
								)}
							</div>
						</div>
					</div>
				</div>

				{/* Row 2: Details Grid */}
				<div className="dash-section dash-details">
					{/* Today's Missions */}
					<div
						className="dash-card dash-events"
						onClick={() => navigate('/calendar')}
					>
						<div className="dash-card-header">
							<Calendar size={16} />
							<span>{t('dashboard.todayMissions')}</span>
							<span className="dash-badge">{missionEvents.length}</span>
						</div>
						<div className="dash-card-body">
							<div className="dash-mission-summary">
								{priorityEvents.length > 0 && (
									<span className="mission-count priority">
										<AlertTriangle size={12} /> {priorityEvents.length}{' '}
										{t('calendar.priority')}
									</span>
								)}
								{supplyEvents.length > 0 && (
									<span className="mission-count supply">
										<Package size={12} /> {supplyEvents.length} {t('nav.supplies')}
									</span>
								)}
								{transportEvents.length > 0 && (
									<span className="mission-count transport">
										<Truck size={12} /> {transportEvents.length}{' '}
										{t('nav.transport').split(' ')[0]}
									</span>
								)}
								{activeEvents.length > 0 && (
									<span className="mission-count active">
										<Clock size={12} /> {activeEvents.length} {t('common.active')}
									</span>
								)}
							</div>
							<div className="dash-events-list">
								{missionEvents.slice(0, 5).map(e => (
									<div key={e.id} className={`dash-event-item ${getEventColor(e)}`}>
										<span className="time">{e.startTime}</span>
										<span className="title">{e.title}</span>
										<span className="type-badge">
											{e.eventType.replace('_', ' ')}
										</span>
									</div>
								))}
								{missionEvents.length > 5 && (
									<div className="dash-more">
										+{missionEvents.length - 5} {t('dashboard.moreItems')}
									</div>
								)}
								{missionEvents.length === 0 && (
									<div className="dash-empty">{t('dashboard.noMissionsToday')}</div>
								)}
							</div>
						</div>
					</div>

					{/* Orders Status */}
					<div className="dash-card dash-orders" onClick={() => navigate('/orders')}>
						<div className="dash-card-header">
							<ClipboardList size={16} />
							<span>{t('nav.orders')}</span>
							<span className="dash-badge">{orders.length}</span>
						</div>
						<div className="dash-card-body">
							<div className="dash-orders-grid">
								<div className="dash-order-stat pending">
									<div className="value">{pendingOrders}</div>
									<div className="label">{t('orders.status.pending')}</div>
								</div>
								<div className="dash-order-stat transit">
									<div className="value">{inTransitOrders}</div>
									<div className="label">{t('orders.status.inProgress')}</div>
								</div>
								<div className="dash-order-stat delivered">
									<div className="value">{deliveredOrders}</div>
									<div className="label">{t('orders.status.completed')}</div>
								</div>
							</div>
						</div>
					</div>

					{/* Supplies Inventory */}
					<div
						className="dash-card dash-supplies"
						onClick={() => navigate('/supplies')}
					>
						<div className="dash-card-header">
							<Package size={16} />
							<span>{t('supplies.inventory')}</span>
							{lowStockCount > 0 && (
								<span className="dash-badge warning">
									{lowStockCount} {t('supplies.lowStock').toLowerCase()}
								</span>
							)}
						</div>
						<div className="dash-card-body">
							<div className="dash-inventory-list">
								{supplies
									.filter(s => s.natoClass !== 'CLASS_V')
									.slice(0, 6)
									.map(s => (
										<div
											key={s.id}
											className={`dash-inventory-item ${
												s.minLevel && s.quantity < s.minLevel ? 'low' : ''
											}`}
										>
											<span className="item-name">{s.name}</span>
											<span className="item-qty">
												{s.quantity.toLocaleString()} {s.unit}
											</span>
											{s.minLevel && s.quantity < s.minLevel && (
												<AlertTriangle size={12} />
											)}
										</div>
									))}
								{supplies.filter(s => s.natoClass !== 'CLASS_V').length > 6 && (
									<div className="dash-more">
										+{supplies.filter(s => s.natoClass !== 'CLASS_V').length - 6}{' '}
										{t('dashboard.moreItems')}
									</div>
								)}
								{supplies.filter(s => s.natoClass !== 'CLASS_V').length === 0 && (
									<div className="dash-empty">
										{t('dashboard.noSuppliesTracked')}
									</div>
								)}
							</div>
						</div>
					</div>

					{/* Transport Quick View */}
					<div
						className={`dash-card dash-transport ${getTransportStatusColor()}`}
						onClick={() => navigate('/transport')}
					>
						<div className="dash-card-header">
							<Navigation size={16} />
							<span>{t('dashboard.transportStatus')}</span>
						</div>
						<div className="dash-card-body">
							<div className="dash-transport-row">
								<span>{t('dashboard.vehicles')}</span>
								<div className="dash-status-icons">
									{vehicles.slice(0, 6).map(v => (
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
									{vehicles.length > 6 && (
										<span className="more">+{vehicles.length - 6}</span>
									)}
								</div>
							</div>
							<div className="dash-transport-row">
								<span>{t('transport.trailers')}</span>
								<div className="dash-status-icons">
									{trailers.slice(0, 6).map(t => (
										<div
											key={t.id}
											className={`dash-status-dot ${
												t.isFunctional
													? isTrailerAvailable(t)
														? 'available'
														: 'busy'
													: 'down'
											}`}
											title={`${t.name}: ${
												t.isFunctional
													? isTrailerAvailable(t)
														? 'Available'
														: 'In Use'
													: 'Not Operational'
											}`}
										/>
									))}
									{trailers.length > 6 && (
										<span className="more">+{trailers.length - 6}</span>
									)}
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* Row 3: Status Indicators */}
				<div className="dash-section dash-status-row">
					{/* Company Journal Status */}
					<div
						className={`dash-status-item ${journalExists ? 'ok' : 'error'}`}
						onClick={() => navigate('/journal')}
					>
						{journalExists ? <CheckCircle size={16} /> : <XCircle size={16} />}
						<FileText size={16} />
						<span>{t('journal.companyJournal')}</span>
					</div>
					{/* Weather Status */}
					{earl && weather ? (
						<div className="dash-status-item weather">
							{weather.icon === 'sun' && <Sun size={16} />}
							{weather.icon === 'cloud-sun' && <CloudSun size={16} />}
							{weather.icon === 'cloud' && <Cloud size={16} />}
							{weather.icon === 'rain' && <CloudRain size={16} />}
							{weather.icon === 'snow' && <CloudSnow size={16} />}
							{weather.icon === 'fog' && <CloudFog size={16} />}
							{weather.icon === 'lightning' && <CloudLightning size={16} />}
							<Thermometer size={16} />
							<span>
								{weather.condition} • {weather.temp}°C
							</span>
						</div>
					) : (
						<div
							className={`dash-status-item ${earl ? 'warning' : 'error'}`}
							onClick={() => navigate('/map')}
						>
							<XCircle size={16} />
							<Cloud size={16} />
							<span>
								{earl
									? t('dashboard.weatherUnavailable')
									: t('dashboard.setEarlForWeather')}
							</span>
						</div>
					)}
					{lowStockCount > 0 && (
						<div className="dash-status-item warning">
							<AlertTriangle size={16} />
							<span>
								{lowStockCount} {t('supplies.lowStock')}
							</span>
						</div>
					)}
					{vehicles.filter(v => !v.isFunctional).length > 0 && (
						<div 
							className="dash-status-item error"
							onClick={() => navigate('/transport')}
							style={{ cursor: 'pointer' }}
						>
							<XCircle size={16} />
							<span>
								{vehicles.filter(v => !v.isFunctional).length}{' '}
								{t('dashboard.vehiclesDown')}
							</span>
						</div>
					)}
					{trailers.filter(t => !t.isFunctional).length > 0 && (
						<div 
							className="dash-status-item error"
							onClick={() => navigate('/transport')}
							style={{ cursor: 'pointer' }}
						>
							<XCircle size={16} />
							<span>
								{trailers.filter(t => !t.isFunctional).length}{' '}
								{t('dashboard.trailersDown')}
							</span>
						</div>
					)}
				</div>

				{/* Row 4: Platoon Chat */}
				<div className="dash-section dash-chat-section">
					<PlatoonChat />
				</div>
			</div>
		</div>
	);
}
