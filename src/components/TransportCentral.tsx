import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrentLocale } from '../i18n';
import {
	Plus,
	Edit2,
	Trash2,
	Truck,
	Fuel,
	Wrench,
	CheckCircle,
	AlertTriangle,
	Droplets,
	User,
	UserX,
	Link,
	Unlink,
	Eye,
	History,
	X,
	Clock,
	Printer,
	CalendarCheck,
	Building2,
	Shield,
	Search,
	Caravan,
} from 'lucide-react';
import ActivityLogViewer from './ActivityLogViewer';

// Hook for responsive design
function useMediaQuery(query: string): boolean {
	const [matches, setMatches] = useState(false);
	useEffect(() => {
		const media = window.matchMedia(query);
		if (media.matches !== matches) {
			setMatches(media.matches);
		}
		const listener = () => setMatches(media.matches);
		media.addEventListener('change', listener);
		return () => media.removeEventListener('change', listener);
	}, [matches, query]);
	return matches;
}

// Types
interface Personnel {
	id: string;
	firstName: string;
	lastName: string;
	rank: string;
	function: string;
}

interface VehicleBooking {
	id: string;
	vehicleId: string;
	customName: string; // External unit name (required)
	customUnit?: string; // External company/unit
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	vehicle?: Vehicle;
	// Driver assignment fields
	assignedDriverId?: string | null;
	customDriverName?: string | null;
	customDriverRank?: string | null;
	customDriverCompany?: string | null;
}

interface Vehicle {
	id: string;
	licensePlate: string;
	name: string;
	vehicleType: string; // Free text
	isFunctional: boolean;
	fuelCapacity: number;
	currentFuel: number;
	// Fuel tanker fields (when vehicle is a fuel tanker)
	isFuelTanker?: boolean;
	fuelSupplyCapacity?: number;
	currentFuelSupply?: number;
	linkedSupplyId?: string;
	notes?: string;
	// Ownership/platoon fields
	ownerUnit?: string;
	isLogisticPlatoon: boolean;
	// Assignment fields
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	// Bookings
	bookings?: VehicleBooking[];
}

interface Trailer {
	id: string;
	licensePlate: string;
	name: string;
	trailerType: TrailerType;
	customTrailerType?: string; // For OTHER type
	isFunctional: boolean;
	fuelCapacity?: number; // Only for FUEL_TANKER
	currentFuel?: number; // Only for FUEL_TANKER
	notes?: string;
	// Ownership/platoon fields
	isLogisticPlatoon?: boolean;
	// Assignment fields
	assignedToId?: string;
	customDriverRank?: string;
	customDriverName?: string;
	customDriverCompany?: string;
	// Bookings
	bookings?: TrailerBooking[];
}

type TrailerType = 'FUEL_TANKER' | 'CARGO' | 'KITCHEN' | 'GENERATOR' | 'OTHER';

interface TrailerBooking {
	id: string;
	trailerId: string;
	customName: string;
	customUnit?: string;
	startDate: string;
	endDate: string;
	startTime: string;
	endTime: string;
	purpose?: string;
	eventId?: string;
	status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
	notes?: string;
	trailer?: Trailer;
	// Driver assignment fields
	assignedDriverId?: string | null;
	customDriverName?: string | null;
	customDriverRank?: string | null;
	customDriverCompany?: string | null;
}

interface ActivityLog {
	id: string;
	module: string;
	action: string;
	entityType: string;
	entityId: string;
	entityName: string;
	description: string;
	details: string | null;
	timestamp: string;
}

// Labels
const RANKS: Record<string, string> = {
	SOLDIER: 'Sdt',
	CORPORAL: 'Cpl',
	SERGEANT: 'Sgt',
	STAFF_SERGEANT: 'Sgt-Chef',
	LIEUTENANT: 'Lt',
};

// Translation-aware getter
const getRankAbbr = (rank: string, t: (key: string) => string): string => {
	const translated = t(`personnel.rankAbbreviations.${rank}`);
	return translated && !translated.includes('rankAbbreviations')
		? translated
		: RANKS[rank] || rank;
};

export default function TransportCentral() {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');
	const [activeTab, setActiveTab] = useState<
		'overview' | 'vehicles' | 'trailers' | 'bookings' | 'activity'
	>('overview');
	const [vehicles, setVehicles] = useState<Vehicle[]>([]);
	const [trailers, setTrailers] = useState<Trailer[]>([]);
	const [personnel, setPersonnel] = useState<Personnel[]>([]);
	const [showForm, setShowForm] = useState(false);
	const [editingItem, setEditingItem] = useState<Vehicle | Trailer | null>(null);
	const [showAssignModal, setShowAssignModal] = useState(false);
	const [assigningItem, setAssigningItem] = useState<{
		type: 'vehicle' | 'trailer';
		item: Vehicle | Trailer;
	} | null>(null);
	const [assignmentType, setAssignmentType] = useState<'personnel' | 'custom'>(
		'personnel'
	);
	const [selectedPersonnelId, setSelectedPersonnelId] = useState<string>('');
	const [customDriver, setCustomDriver] = useState({
		rank: 'SOLDIER',
		name: '',
		company: '',
	});

	// History modal state
	const [showHistoryModal, setShowHistoryModal] = useState(false);
	const [historyItem, setHistoryItem] = useState<{
		type: 'vehicle' | 'trailer';
		item: Vehicle | Trailer;
	} | null>(null);
	const [historyLogs, setHistoryLogs] = useState<ActivityLog[]>([]);
	const [historyLoading, setHistoryLoading] = useState(false);

	// Booking state
	const [allBookings, setAllBookings] = useState<
		(VehicleBooking & { vehicle?: Vehicle })[]
	>([]);
	const [showBookingModal, setShowBookingModal] = useState(false);
	const [editingBooking, setEditingBooking] = useState<VehicleBooking | null>(null);
	const [showDayBookingsModal, setShowDayBookingsModal] = useState(false);
	const [selectedDayBookings, setSelectedDayBookings] = useState<
		(
			| (VehicleBooking & { vehicle?: Vehicle; type: 'vehicle' })
			| (TrailerBooking & { trailer?: Trailer; type: 'trailer' })
		)[]
	>([]);
	const [selectedDay, setSelectedDay] = useState<string>('');
	const [bookingForm, setBookingForm] = useState({
		bookingType: 'vehicle' as 'vehicle' | 'trailer',
		vehicleId: '',
		trailerId: '',
		customName: '', // Required for external bookings
		customUnit: '',
		startDate: '',
		endDate: '',
		startTime: '08:00',
		endTime: '17:00',
		purpose: '',
		notes: '',
	});
	const [bookingConflicts, setBookingConflicts] = useState<VehicleBooking[]>([]);
	const [selectedBookingMonth, setSelectedBookingMonth] = useState(() => {
		const now = new Date();
		return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
	});

	// Trailer booking state
	const [allTrailerBookings, setAllTrailerBookings] = useState<
		(TrailerBooking & { trailer?: Trailer })[]
	>([]);
	const [showTrailerBookingModal, setShowTrailerBookingModal] = useState(false);
	const [editingTrailerBooking, setEditingTrailerBooking] =
		useState<TrailerBooking | null>(null);
	const [trailerBookingForm, setTrailerBookingForm] = useState({
		trailerId: '',
		customName: '',
		customUnit: '',
		startDate: '',
		endDate: '',
		startTime: '08:00',
		endTime: '17:00',
		purpose: '',
		notes: '',
	});

	// Availability check state
	const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
	const [availabilityCheckVehicle, setAvailabilityCheckVehicle] = useState<
		Vehicle | Trailer | null
	>(null);
	const [availabilityForm, setAvailabilityForm] = useState({
		startDate: '',
		endDate: '',
		startTime: '08:00',
		endTime: '17:00',
		showAll: 'available',
		timestamp: 0,
	});
	const [availabilityResult, setAvailabilityResult] = useState<{
		available: boolean;
		conflicts: VehicleBooking[];
	} | null>(null);

	// Vehicle form state
	const [vehicleForm, setVehicleForm] = useState<Partial<Vehicle>>({
		licensePlate: '',
		name: '',
		vehicleType: '',
		isFunctional: true,
		fuelCapacity: 200,
		currentFuel: 0,
		notes: '',
		ownerUnit: '',
		isLogisticPlatoon: false,
		isFuelTanker: false,
		fuelSupplyCapacity: undefined,
		currentFuelSupply: undefined,
		linkedSupplyId: undefined,
	});

	// Trailer form state
	const [trailerForm, setTrailerForm] = useState<Partial<Trailer>>({
		licensePlate: '',
		name: '',
		trailerType: 'CARGO',
		customTrailerType: '',
		isFunctional: true,
		isLogisticPlatoon: false,
		fuelCapacity: undefined,
		currentFuel: undefined,
		notes: '',
	});

	const fetchVehicles = async () => {
		try {
			const res = await fetch('/api/vehicles');
			if (res.ok) {
				const data = await res.json();
				setVehicles(data);
			}
		} catch (error) {
			console.error('Error fetching vehicles:', error);
			// Mock data for development
			setVehicles([
				{
					id: '1',
					licensePlate: 'M 123 456',
					name: 'Duro-01',
					vehicleType: 'DURO',
					isFunctional: true,
					fuelCapacity: 200,
					currentFuel: 150,
					notes: '',
					isLogisticPlatoon: true,
				},
				{
					id: '2',
					licensePlate: 'M 123 457',
					name: 'Duro-02',
					vehicleType: 'DURO',
					isFunctional: true,
					fuelCapacity: 200,
					currentFuel: 80,
					notes: 'Recently serviced',
					isLogisticPlatoon: false,
				},
				{
					id: '3',
					licensePlate: 'M 234 567',
					name: 'Duro GMTF-01',
					vehicleType: 'DURO_GMTF',
					isFunctional: false,
					fuelCapacity: 250,
					currentFuel: 100,
					notes: 'Brake issues - in repair',
					isLogisticPlatoon: false,
				},
				{
					id: '4',
					licensePlate: 'M 345 678',
					name: 'Steyr-01',
					vehicleType: 'STEYR',
					isFunctional: true,
					fuelCapacity: 400,
					currentFuel: 350,
					notes: '',
					isLogisticPlatoon: true,
				},
			]);
		}
	};

	const fetchTrailers = async () => {
		try {
			const res = await fetch('/api/trailers');
			if (res.ok) {
				const data = await res.json();
				setTrailers(data);
			}
		} catch (error) {
			console.error('Error fetching trailers:', error);
			// Mock data for development
			setTrailers([
				{
					id: '1',
					licensePlate: 'M 111 000',
					name: 'Fuel Tanker Alpha',
					trailerType: 'FUEL_TANKER',
					isFunctional: true,
					fuelCapacity: 5000,
					currentFuel: 3500,
					notes: '',
				},
				{
					id: '2',
					licensePlate: 'M 111 001',
					name: 'Cargo-01',
					trailerType: 'CARGO',
					isFunctional: true,
					notes: '',
				},
				{
					id: '3',
					licensePlate: 'M 111 002',
					name: 'Field Kitchen',
					trailerType: 'KITCHEN',
					isFunctional: true,
					notes: 'For 100 pax',
				},
			]);
		}
	};

	const fetchPersonnel = async () => {
		try {
			const res = await fetch('/api/personnel');
			if (res.ok) {
				const data = await res.json();
				setPersonnel(data);
			}
		} catch (error) {
			console.error('Error fetching personnel:', error);
			// Mock data for development
			setPersonnel([
				{
					id: '1',
					firstName: 'Hans',
					lastName: 'Müller',
					rank: 'SERGEANT',
					function: 'HEAVY_VEHICLE_DRIVER',
				},
				{
					id: '2',
					firstName: 'Peter',
					lastName: 'Schmidt',
					rank: 'CORPORAL',
					function: 'HEAVY_VEHICLE_DRIVER',
				},
				{
					id: '3',
					firstName: 'Max',
					lastName: 'Weber',
					rank: 'SOLDIER',
					function: 'LOGISTICS_HANDLER',
				},
			]);
		}
	};

	const fetchBookings = async () => {
		try {
			const res = await fetch('/api/bookings?upcoming=true');
			if (res.ok) {
				const data = await res.json();
				setAllBookings(data);
			}
		} catch (error) {
			console.error('Error fetching bookings:', error);
		}
	};

	const fetchTrailerBookings = async () => {
		try {
			const res = await fetch('/api/trailer-bookings?upcoming=true');
			if (res.ok) {
				const data = await res.json();
				setAllTrailerBookings(data);
			}
		} catch (error) {
			console.error('Error fetching trailer bookings:', error);
		}
	};

	useEffect(() => {
		fetchVehicles();
		fetchTrailers();
		fetchPersonnel();
		fetchBookings();
		fetchTrailerBookings();
	}, []);

	// Automatically release vehicles/trailers from expired bookings
	useEffect(() => {
		const releaseExpiredBookings = async () => {
			try {
				// Release expired vehicle bookings
				const vehicleRes = await fetch('/api/bookings/release-expired', {
					method: 'POST',
				});
				if (vehicleRes.ok) {
					const vehicleData = await vehicleRes.json();
					if (vehicleData.releasedVehicles.length > 0) {
						console.log(
							`Released ${vehicleData.releasedVehicles.length} vehicles from expired bookings`
						);
						// Refresh vehicles to show updated assignments
						fetchVehicles();
					}
				}

				// Release expired trailer bookings
				const trailerRes = await fetch('/api/trailer-bookings/release-expired', {
					method: 'POST',
				});
				if (trailerRes.ok) {
					const trailerData = await trailerRes.json();
					if (trailerData.releasedTrailers.length > 0) {
						console.log(
							`Released ${trailerData.releasedTrailers.length} trailers from expired bookings`
						);
						// Refresh trailers to show updated assignments
						fetchTrailers();
					}
				}
			} catch (error) {
				console.error('Error releasing expired bookings:', error);
			}
		};

		// Check immediately on mount
		releaseExpiredBookings();

		// Then check every 5 minutes
		const interval = setInterval(releaseExpiredBookings, 5 * 60 * 1000);

		return () => clearInterval(interval);
	}, []);

	const getFuelPercentage = (vehicle: Vehicle) => {
		if (!vehicle.fuelCapacity || vehicle.fuelCapacity === 0) return 0;
		return Math.round((vehicle.currentFuel / vehicle.fuelCapacity) * 100);
	};

	// Get fuel supply percentage for fuel tanker vehicles
	const getFuelSupplyPercentage = (vehicle: Vehicle): number => {
		if (!vehicle.isFuelTanker || !vehicle.fuelSupplyCapacity) return 0;
		return Math.round(
			((vehicle.currentFuelSupply || 0) / vehicle.fuelSupplyCapacity) * 100
		);
	};

	// Helper to get trailer type display text
	const getTrailerTypeDisplay = (trailer: Trailer): string => {
		if (trailer.trailerType === 'OTHER' && trailer.customTrailerType) {
			return trailer.customTrailerType;
		}
		return t(`transport.trailerTypes.${trailer.trailerType}`) || trailer.trailerType;
	};

	const handleVehicleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			const method = editingItem ? 'PUT' : 'POST';
			const url = editingItem ? `/api/vehicles/${editingItem.id}` : '/api/vehicles';

			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(vehicleForm),
			});

			if (res.ok) {
				fetchVehicles();
				resetForm();
			}
		} catch (error) {
			console.error('Error saving vehicle:', error);
			// For demo, add to local state
			if (!editingItem) {
				setVehicles(prev => [
					...prev,
					{ ...vehicleForm, id: Date.now().toString() } as Vehicle,
				]);
			} else {
				setVehicles(prev =>
					prev.map(v =>
						v.id === editingItem.id
							? ({ ...vehicleForm, id: editingItem.id } as Vehicle)
							: v
					)
				);
			}
			resetForm();
		}
	};

	const handleTrailerSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			const method = editingItem ? 'PUT' : 'POST';
			const url = editingItem ? `/api/trailers/${editingItem.id}` : '/api/trailers';

			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(trailerForm),
			});

			if (res.ok) {
				fetchTrailers();
				resetForm();
			}
		} catch (error) {
			console.error('Error saving trailer:', error);
			// For demo, add to local state
			if (!editingItem) {
				setTrailers(prev => [
					...prev,
					{ ...trailerForm, id: Date.now().toString() } as Trailer,
				]);
			} else {
				setTrailers(prev =>
					prev.map(t =>
						t.id === editingItem.id
							? ({ ...trailerForm, id: editingItem.id } as Trailer)
							: t
					)
				);
			}
			resetForm();
		}
	};

	const toggleVehicleFunctional = async (id: string, isFunctional: boolean) => {
		try {
			await fetch(`/api/vehicles/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ isFunctional }),
			});
			setVehicles(prev => prev.map(v => (v.id === id ? { ...v, isFunctional } : v)));
		} catch (error) {
			console.error('Error updating vehicle:', error);
			setVehicles(prev => prev.map(v => (v.id === id ? { ...v, isFunctional } : v)));
		}
	};

	const toggleTrailerFunctional = async (id: string, isFunctional: boolean) => {
		try {
			await fetch(`/api/trailers/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ isFunctional }),
			});
			setTrailers(prev => prev.map(t => (t.id === id ? { ...t, isFunctional } : t)));
		} catch (error) {
			console.error('Error updating trailer:', error);
			setTrailers(prev => prev.map(t => (t.id === id ? { ...t, isFunctional } : t)));
		}
	};

	const updateFuelLevel = async (id: string, currentFuel: number) => {
		try {
			await fetch(`/api/vehicles/${id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ currentFuel }),
			});
			setVehicles(prev => prev.map(v => (v.id === id ? { ...v, currentFuel } : v)));
		} catch (error) {
			console.error('Error updating fuel level:', error);
			setVehicles(prev => prev.map(v => (v.id === id ? { ...v, currentFuel } : v)));
		}
	};

	// Update fuel tanker fuel level (also updates linked supply)
	const updateTankerFuelLevel = async (id: string, currentFuel: number) => {
		try {
			await fetch(`/api/trailers/${id}/fuel`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ currentFuel }),
			});
			setTrailers(prev => prev.map(t => (t.id === id ? { ...t, currentFuel } : t)));
		} catch (error) {
			console.error('Error updating tanker fuel level:', error);
			setTrailers(prev => prev.map(t => (t.id === id ? { ...t, currentFuel } : t)));
		}
	};

	const getTankerFuelPercentage = (trailer: Trailer) => {
		if (!trailer.fuelCapacity || trailer.fuelCapacity === 0) return 0;
		return Math.round(((trailer.currentFuel || 0) / trailer.fuelCapacity) * 100);
	};

	const deleteVehicle = async (id: string) => {
		if (!confirm(t('transport.deleteVehicleConfirm'))) return;
		try {
			await fetch(`/api/vehicles/${id}`, { method: 'DELETE' });
			setVehicles(prev => prev.filter(v => v.id !== id));
		} catch (error) {
			console.error('Error deleting vehicle:', error);
			setVehicles(prev => prev.filter(v => v.id !== id));
		}
	};

	const deleteTrailer = async (id: string) => {
		if (!confirm(t('transport.deleteTrailerConfirm'))) return;
		try {
			await fetch(`/api/trailers/${id}`, { method: 'DELETE' });
			setTrailers(prev => prev.filter(t => t.id !== id));
		} catch (error) {
			console.error('Error deleting trailer:', error);
			setTrailers(prev => prev.filter(t => t.id !== id));
		}
	};

	const resetForm = () => {
		setShowForm(false);
		setEditingItem(null);
		setVehicleForm({
			licensePlate: '',
			name: '',
			vehicleType: '',
			isFunctional: true,
			fuelCapacity: 200,
			currentFuel: 0,
			notes: '',
			ownerUnit: '',
			isLogisticPlatoon: false,
			isFuelTanker: false,
			fuelSupplyCapacity: undefined,
			currentFuelSupply: undefined,
			linkedSupplyId: undefined,
		});
		setTrailerForm({
			licensePlate: '',
			name: '',
			trailerType: 'CARGO',
			customTrailerType: '',
			isFunctional: true,
			isLogisticPlatoon: false,
			fuelCapacity: undefined,
			currentFuel: undefined,
			notes: '',
		});
	};

	// Booking functions
	const openBookingModal = (
		vehicle?: Vehicle,
		trailer?: Trailer,
		booking?: VehicleBooking
	) => {
		if (booking) {
			setEditingBooking(booking);
			setBookingForm({
				bookingType: 'vehicle',
				vehicleId: booking.vehicleId,
				trailerId: '',
				customName: booking.customName,
				customUnit: booking.customUnit || '',
				startDate: booking.startDate.split('T')[0],
				endDate: booking.endDate.split('T')[0],
				startTime: booking.startTime,
				endTime: booking.endTime,
				purpose: booking.purpose || '',
				notes: booking.notes || '',
			});
		} else {
			setEditingBooking(null);
			const today = new Date().toISOString().split('T')[0];
			setBookingForm({
				bookingType: trailer ? 'trailer' : 'vehicle',
				vehicleId: vehicle?.id || '',
				trailerId: trailer?.id || '',
				customName: '',
				customUnit: '',
				startDate: today,
				endDate: today,
				startTime: '08:00',
				endTime: '17:00',
				purpose: '',
				notes: '',
			});
		}
		setBookingConflicts([]);
		setShowBookingModal(true);
	};

	const closeBookingModal = () => {
		setShowBookingModal(false);
		setEditingBooking(null);
		setBookingConflicts([]);
	};

	const handleBookingSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validate customName is provided for external bookings
		if (!bookingForm.customName.trim()) {
			alert(
				`Please provide the name of the external unit or person booking this ${bookingForm.bookingType}.`
			);
			return;
		}

		// Validate that a vehicle or trailer is selected
		if (bookingForm.bookingType === 'vehicle' && !bookingForm.vehicleId) {
			alert(t('transport.pleaseSelectVehicle'));
			return;
		}
		if (bookingForm.bookingType === 'trailer' && !bookingForm.trailerId) {
			alert(t('transport.pleaseSelectTrailer'));
			return;
		}

		// Validate end date/time is not before start date/time
		const startDateTime = new Date(
			`${bookingForm.startDate}T${bookingForm.startTime}`
		);
		const endDateTime = new Date(`${bookingForm.endDate}T${bookingForm.endTime}`);
		if (endDateTime < startDateTime) {
			alert(t('transport.endDateTimeBeforeStart'));
			return;
		}

		try {
			if (bookingForm.bookingType === 'vehicle') {
				// Vehicle booking
				const payload = {
					vehicleId: bookingForm.vehicleId,
					customName: bookingForm.customName,
					customUnit: bookingForm.customUnit || null,
					startDate: bookingForm.startDate,
					endDate: bookingForm.endDate,
					startTime: bookingForm.startTime,
					endTime: bookingForm.endTime,
					purpose: bookingForm.purpose,
					notes: bookingForm.notes,
				};

				const method = editingBooking ? 'PUT' : 'POST';
				const url = editingBooking
					? `/api/bookings/${editingBooking.id}`
					: '/api/bookings';

				const res = await fetch(url, {
					method,
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload),
				});

				if (res.ok) {
					fetchBookings();
					fetchVehicles();
					closeBookingModal();
				} else if (res.status === 409) {
					const data = await res.json();
					setBookingConflicts(data.conflicts || []);
				} else {
					console.error('Error saving vehicle booking');
				}
			} else {
				// Trailer booking
				const payload = {
					trailerId: bookingForm.trailerId,
					customName: bookingForm.customName,
					customUnit: bookingForm.customUnit || null,
					startDate: bookingForm.startDate,
					endDate: bookingForm.endDate,
					startTime: bookingForm.startTime,
					endTime: bookingForm.endTime,
					purpose: bookingForm.purpose,
					notes: bookingForm.notes,
				};

				const res = await fetch('/api/trailer-bookings', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload),
				});

				if (res.ok) {
					fetchTrailerBookings();
					fetchTrailers();
					closeBookingModal();
				} else {
					const data = await res.json();
					alert(data.error || 'Error saving trailer booking');
				}
			}
		} catch (error) {
			console.error('Error saving booking:', error);
		}
	};

	const deleteBooking = async (id: string) => {
		if (!confirm(t('transport.cancelBookingConfirm'))) return;
		try {
			await fetch(`/api/bookings/${id}`, { method: 'DELETE' });
			fetchBookings();
			fetchVehicles();
		} catch (error) {
			console.error('Error deleting booking:', error);
		}
	};

	// Trailer Booking functions
	const openTrailerBookingModal = (trailer?: Trailer, booking?: TrailerBooking) => {
		if (booking) {
			setEditingTrailerBooking(booking);
			setTrailerBookingForm({
				trailerId: booking.trailerId,
				customName: booking.customName,
				customUnit: booking.customUnit || '',
				startDate: booking.startDate.split('T')[0],
				endDate: booking.endDate.split('T')[0],
				startTime: booking.startTime,
				endTime: booking.endTime,
				purpose: booking.purpose || '',
				notes: booking.notes || '',
			});
		} else {
			setEditingTrailerBooking(null);
			const today = new Date().toISOString().split('T')[0];
			setTrailerBookingForm({
				trailerId: trailer?.id || '',
				customName: '',
				customUnit: '',
				startDate: today,
				endDate: today,
				startTime: '08:00',
				endTime: '17:00',
				purpose: '',
				notes: '',
			});
		}
		setShowTrailerBookingModal(true);
	};

	const closeTrailerBookingModal = () => {
		setShowTrailerBookingModal(false);
		setEditingTrailerBooking(null);
	};

	const handleTrailerBookingSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!trailerBookingForm.customName.trim()) {
			alert(
				'Please provide the name of the external unit or person booking this trailer.'
			);
			return;
		}

		const startDateTime = new Date(
			`${trailerBookingForm.startDate}T${trailerBookingForm.startTime}`
		);
		const endDateTime = new Date(
			`${trailerBookingForm.endDate}T${trailerBookingForm.endTime}`
		);
		if (endDateTime < startDateTime) {
			alert(t('transport.endDateTimeBeforeStart'));
			return;
		}

		const payload = {
			trailerId: trailerBookingForm.trailerId,
			customName: trailerBookingForm.customName,
			customUnit: trailerBookingForm.customUnit || null,
			startDate: trailerBookingForm.startDate,
			endDate: trailerBookingForm.endDate,
			startTime: trailerBookingForm.startTime,
			endTime: trailerBookingForm.endTime,
			purpose: trailerBookingForm.purpose,
			notes: trailerBookingForm.notes,
		};

		try {
			const method = editingTrailerBooking ? 'PUT' : 'POST';
			const url = editingTrailerBooking
				? `/api/trailer-bookings/${editingTrailerBooking.id}`
				: '/api/trailer-bookings';

			const res = await fetch(url, {
				method,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload),
			});

			if (res.ok) {
				fetchTrailerBookings();
				fetchTrailers();
				closeTrailerBookingModal();
			} else {
				const data = await res.json();
				alert(data.error || 'Error saving trailer booking');
			}
		} catch (error) {
			console.error('Error saving trailer booking:', error);
		}
	};

	const deleteTrailerBooking = async (id: string) => {
		if (!confirm(t('transport.cancelTrailerBookingConfirm'))) return;
		try {
			await fetch(`/api/trailer-bookings/${id}`, { method: 'DELETE' });
			fetchTrailerBookings();
			fetchTrailers();
		} catch (error) {
			console.error('Error deleting trailer booking:', error);
		}
	};

	// Print functions for day bookings modal
	const printDayBookings = () => {
		const printWindow = window.open('', '_blank', 'width=1000,height=800');
		if (!printWindow) return;

		const bookingsHTML = selectedDayBookings
			.map(booking => {
				const isVehicle = booking.type === 'vehicle';
				const itemName = isVehicle
					? (booking as VehicleBooking & { vehicle?: Vehicle }).vehicle?.name ||
					  'Unknown Vehicle'
					: (booking as TrailerBooking & { trailer?: Trailer }).trailer?.name ||
					  'Unknown Trailer';
				const licensePlate = isVehicle
					? (booking as VehicleBooking & { vehicle?: Vehicle }).vehicle
							?.licensePlate || '-'
					: (booking as TrailerBooking & { trailer?: Trailer }).trailer
							?.licensePlate || '-';
				const bookerName = `${booking.customName}${
					booking.customUnit ? ` (${booking.customUnit})` : ''
				}`;
				const typeLabel = isVehicle ? 'Vehicle' : 'Trailer';
				return `
				<tr>
					<td>${typeLabel}</td>
					<td><strong>${itemName}</strong></td>
					<td>${licensePlate}</td>
					<td>${bookerName}</td>
					<td>${booking.startTime} - ${booking.endTime}</td>
					<td>${booking.purpose || '-'}</td>
				</tr>
			`;
			})
			.join('');

		printWindow.document.write(`
			<!DOCTYPE html>
			<html>
			<head>
				<title>${t('transport.bookings')} - ${selectedDay}</title>
				<style>
					body { font-family: Arial, sans-serif; padding: 20px; }
					h1 { color: #556b2f; border-bottom: 2px solid #556b2f; padding-bottom: 10px; }
					table { width: 100%; border-collapse: collapse; margin-top: 20px; }
					th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
					th { background-color: #556b2f; color: white; }
					tr:nth-child(even) { background-color: #f9f9f9; }
					@media print { button { display: none; } }
				</style>
			</head>
			<body>
				<h1>${t('transport.bookings')} - ${selectedDay}</h1>
				<p><strong>${t('transport.totalBookings')}:</strong> ${
			selectedDayBookings.length
		}</p>
				<table>
					<thead>
						<tr>
							<th>${t('common.type')}</th>
							<th>${t('common.name')}</th>
							<th>${t('transport.licensePlate')}</th>
							<th>${t('transport.bookedBy')}</th>
							<th>${t('common.time')}</th>
							<th>${t('transport.purpose')}</th>
						</tr>
					</thead>
					<tbody>
						${bookingsHTML}
					</tbody>
				</table>
				<p style="margin-top: 30px; font-size: 12px; color: #666;">${t(
					'common.printed'
				)}: ${new Date().toLocaleString(getCurrentLocale())}</p>
			</body>
			</html>
		`);
		printWindow.document.close();
		printWindow.print();
	};

	// Availability check functions
	const openAvailabilityCheck = (vehicleOrTrailer: Vehicle | Trailer) => {
		setAvailabilityCheckVehicle(vehicleOrTrailer);
		const today = new Date().toISOString().split('T')[0];
		setAvailabilityForm({
			startDate: today,
			endDate: today,
			startTime: '08:00',
			endTime: '17:00',
			showAll: 'available',
			timestamp: 0,
		});
		setAvailabilityResult(null);
		setShowAvailabilityModal(true);
	};

	// Get available vehicles for a date/time range
	const getAvailableVehicles = (
		startDate: string,
		endDate: string,
		startTime: string,
		endTime: string,
		excludeBookingId?: string
	) => {
		if (!startDate || !endDate || !startTime || !endTime) {
			return vehicles.filter(v => v.isFunctional);
		}

		return vehicles.filter(vehicle => {
			if (!vehicle.isFunctional) return false;

			// Check if vehicle has any conflicting bookings
			const conflictingBookings = vehicle.bookings?.filter(booking => {
				if (excludeBookingId && booking.id === excludeBookingId) return false;
				if (booking.status !== 'ACTIVE') return false;

				// Check date overlap
				const bookingStart = booking.startDate.split('T')[0];
				const bookingEnd = booking.endDate.split('T')[0];
				const hasDateOverlap = !(endDate < bookingStart || startDate > bookingEnd);

				if (!hasDateOverlap) return false;

				// If dates overlap, check time overlap
				const requestStart =
					parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
				const requestEnd =
					parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
				const bookingStartMin =
					parseInt(booking.startTime.split(':')[0]) * 60 +
					parseInt(booking.startTime.split(':')[1]);
				const bookingEndMin =
					parseInt(booking.endTime.split(':')[0]) * 60 +
					parseInt(booking.endTime.split(':')[1]);

				return requestStart < bookingEndMin && requestEnd > bookingStartMin;
			});

			return !conflictingBookings || conflictingBookings.length === 0;
		});
	};

	const getAvailableTrailers = (
		startDate: string,
		endDate: string,
		startTime: string,
		endTime: string,
		excludeBookingId?: string
	) => {
		if (!startDate || !endDate || !startTime || !endTime) {
			return trailers.filter(t => t.isFunctional);
		}

		return trailers.filter(trailer => {
			if (!trailer.isFunctional) return false;

			// Check if trailer has any conflicting bookings from allTrailerBookings
			const conflictingBookings = allTrailerBookings.filter(booking => {
				if (booking.trailerId !== trailer.id) return false;
				if (excludeBookingId && booking.id === excludeBookingId) return false;
				if (booking.status !== 'ACTIVE') return false;

				// Check date overlap
				const bookingStart = booking.startDate.split('T')[0];
				const bookingEnd = booking.endDate.split('T')[0];
				const hasDateOverlap = !(endDate < bookingStart || startDate > bookingEnd);

				if (!hasDateOverlap) return false;

				// If dates overlap, check time overlap
				const requestStart =
					parseInt(startTime.split(':')[0]) * 60 + parseInt(startTime.split(':')[1]);
				const requestEnd =
					parseInt(endTime.split(':')[0]) * 60 + parseInt(endTime.split(':')[1]);
				const bookingStartMin =
					parseInt(booking.startTime.split(':')[0]) * 60 +
					parseInt(booking.startTime.split(':')[1]);
				const bookingEndMin =
					parseInt(booking.endTime.split(':')[0]) * 60 +
					parseInt(booking.endTime.split(':')[1]);

				return requestStart < bookingEndMin && requestEnd > bookingStartMin;
			});

			return conflictingBookings.length === 0;
		});
	};

	const checkAvailability = async () => {
		if (!availabilityCheckVehicle) return;

		// Determine if it's a vehicle or trailer
		const isVehicle = 'vehicleType' in availabilityCheckVehicle;
		const endpoint = isVehicle
			? '/api/bookings/check-availability'
			: '/api/trailer-bookings/check-availability';
		const idField = isVehicle ? 'vehicleId' : 'trailerId';

		try {
			const res = await fetch(endpoint, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					[idField]: availabilityCheckVehicle.id,
					...availabilityForm,
				}),
			});

			if (res.ok) {
				const data = await res.json();
				setAvailabilityResult(data);
			}
		} catch (error) {
			console.error('Error checking availability:', error);
		}
	};

	// Helper to check if vehicle is currently booked
	const isVehicleCurrentlyBooked = (vehicle: Vehicle): boolean => {
		if (!vehicle.bookings || vehicle.bookings.length === 0) return false;
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		return vehicle.bookings.some(booking => {
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});
	};

	// Helper to check if trailer is currently booked
	const isTrailerCurrentlyBooked = (trailer: Trailer): boolean => {
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		// Check bookings from trailer object (if available)
		const trailerBookingsActive =
			trailer.bookings?.some(booking => {
				const bookingStart = booking.startDate.split('T')[0];
				const bookingEnd = booking.endDate.split('T')[0];
				if (today < bookingStart || today > bookingEnd) return false;
				if (currentTime < booking.startTime || currentTime > booking.endTime)
					return false;
				return true;
			}) || false;

		// Also check allTrailerBookings (from /api/trailer-bookings, includes mission calendar bookings)
		const allBookingsActive = allTrailerBookings.some(booking => {
			if (booking.trailerId !== trailer.id) return false;
			if (booking.status !== 'ACTIVE') return false;
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});

		return trailerBookingsActive || allBookingsActive;
	};

	// Get current booking for vehicle
	const getCurrentVehicleBooking = (vehicle: Vehicle) => {
		if (!vehicle.bookings || vehicle.bookings.length === 0) return null;
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		return vehicle.bookings.find(booking => {
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});
	};

	// Get current booking for trailer
	const getCurrentTrailerBooking = (trailer: Trailer) => {
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		// Check bookings from trailer object first
		const trailerBooking = trailer.bookings?.find(booking => {
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});
		if (trailerBooking) return trailerBooking;

		// Also check allTrailerBookings (includes mission calendar bookings)
		return allTrailerBookings.find(booking => {
			if (booking.trailerId !== trailer.id) return false;
			if (booking.status !== 'ACTIVE') return false;
			const bookingStart = booking.startDate.split('T')[0];
			const bookingEnd = booking.endDate.split('T')[0];
			if (today < bookingStart || today > bookingEnd) return false;
			if (currentTime < booking.startTime || currentTime > booking.endTime)
				return false;
			return true;
		});
	};

	// Get current booking for vehicle
	const editVehicle = (vehicle: Vehicle) => {
		setEditingItem(vehicle);
		setVehicleForm(vehicle);
		setActiveTab('vehicles');
		setShowForm(true);
	};

	const editTrailer = (trailer: Trailer) => {
		setEditingItem(trailer);
		setTrailerForm(trailer);
		setActiveTab('trailers');
		setShowForm(true);
	};

	// Assignment functions
	const openAssignModal = (type: 'vehicle' | 'trailer', item: Vehicle | Trailer) => {
		setAssigningItem({ type, item });
		setAssignmentType('personnel');
		setSelectedPersonnelId('');
		setCustomDriver({ rank: 'SOLDIER', name: '', company: '' });
		setShowAssignModal(true);
	};

	// History modal functions
	const openHistoryModal = async (
		type: 'vehicle' | 'trailer',
		item: Vehicle | Trailer
	) => {
		setHistoryItem({ type, item });
		setShowHistoryModal(true);
		setHistoryLoading(true);

		try {
			const res = await fetch(
				`/api/activity-log/entity/${item.id}?action=ASSIGN,RELEASE`
			);
			if (res.ok) {
				const data = await res.json();
				setHistoryLogs(data);
			}
		} catch (error) {
			console.error('Error fetching history:', error);
			setHistoryLogs([]);
		} finally {
			setHistoryLoading(false);
		}
	};

	const closeHistoryModal = () => {
		setShowHistoryModal(false);
		setHistoryItem(null);
		setHistoryLogs([]);
	};

	const closeAssignModal = () => {
		setShowAssignModal(false);
		setAssigningItem(null);
		setAssignmentType('personnel');
		setSelectedPersonnelId('');
		setCustomDriver({ rank: 'SOLDIER', name: '', company: '' });
	};

	const handleAssignment = async () => {
		if (!assigningItem) return;

		const assignmentData =
			assignmentType === 'personnel'
				? {
						assignedToId: selectedPersonnelId || undefined,
						customDriverRank: undefined as string | undefined,
						customDriverName: undefined as string | undefined,
						customDriverCompany: undefined as string | undefined,
				  }
				: {
						assignedToId: undefined as string | undefined,
						customDriverRank: customDriver.rank,
						customDriverName: customDriver.name,
						customDriverCompany: customDriver.company,
				  };

		try {
			const endpoint =
				assigningItem.type === 'vehicle'
					? `/api/vehicles/${assigningItem.item.id}`
					: `/api/trailers/${assigningItem.item.id}`;

			await fetch(endpoint, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(assignmentData),
			});

			// Update local state
			if (assigningItem.type === 'vehicle') {
				setVehicles(prev =>
					prev.map(v =>
						v.id === assigningItem.item.id
							? ({ ...v, ...assignmentData } as Vehicle)
							: v
					)
				);
			} else {
				setTrailers(prev =>
					prev.map(t =>
						t.id === assigningItem.item.id
							? ({ ...t, ...assignmentData } as Trailer)
							: t
					)
				);
			}

			closeAssignModal();
		} catch (error) {
			console.error('Error assigning:', error);
			// Update locally anyway for demo
			if (assigningItem.type === 'vehicle') {
				setVehicles(prev =>
					prev.map(v =>
						v.id === assigningItem.item.id
							? ({ ...v, ...assignmentData } as Vehicle)
							: v
					)
				);
			} else {
				setTrailers(prev =>
					prev.map(t =>
						t.id === assigningItem.item.id
							? ({ ...t, ...assignmentData } as Trailer)
							: t
					)
				);
			}
			closeAssignModal();
		}
	};

	const unassign = async (type: 'vehicle' | 'trailer', id: string) => {
		const clearData: Partial<Vehicle & Trailer> = {
			assignedToId: undefined,
			customDriverRank: undefined,
			customDriverName: undefined,
			customDriverCompany: undefined,
		};

		try {
			const endpoint =
				type === 'vehicle' ? `/api/vehicles/${id}` : `/api/trailers/${id}`;
			await fetch(endpoint, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					assignedToId: null,
					customDriverRank: null,
					customDriverName: null,
					customDriverCompany: null,
				}),
			});
		} catch (error) {
			console.error('Error unassigning:', error);
		}

		// Update local state
		if (type === 'vehicle') {
			setVehicles(prev =>
				prev.map(v => (v.id === id ? ({ ...v, ...clearData } as Vehicle) : v))
			);
		} else {
			setTrailers(prev =>
				prev.map(t => (t.id === id ? ({ ...t, ...clearData } as Trailer) : t))
			);
		}
	};

	const isAssigned = (item: Vehicle | Trailer) => {
		return !!(item.assignedToId || item.customDriverName);
	};

	const getAssignedName = (item: Vehicle | Trailer) => {
		// First check direct assignment
		if (item.assignedToId) {
			const person = personnel.find(p => p.id === item.assignedToId);
			return person
				? `${getRankAbbr(person.rank, t)} ${person.lastName}`
				: t('common.unknown');
		}
		if (item.customDriverName) {
			return `${getRankAbbr(item.customDriverRank || '', t)} ${
				item.customDriverName
			}${item.customDriverCompany ? ` (${item.customDriverCompany})` : ''}`;
		}

		// Check if it's currently booked
		const isVehicle = 'fuelCapacity' in item;
		const currentBooking = isVehicle
			? getCurrentVehicleBooking(item as Vehicle)
			: getCurrentTrailerBooking(item as Trailer);

		if (currentBooking) {
			// Check booking assignment
			if (currentBooking.assignedDriverId) {
				const person = personnel.find(p => p.id === currentBooking.assignedDriverId);
				return person
					? `${getRankAbbr(person.rank, t)} ${person.lastName} (${t(
							'transport.booked'
					  )})`
					: `${t('common.unknown')} (${t('transport.booked')})`;
			}
			if (currentBooking.customDriverName) {
				return `${getRankAbbr(currentBooking.customDriverRank || '', t)} ${
					currentBooking.customDriverName
				}${
					currentBooking.customDriverCompany
						? ` (${currentBooking.customDriverCompany})`
						: ''
				} (${t('transport.booked')})`;
			}
			// Booking exists but no driver assigned
			return `${currentBooking.customName || t('transport.reserved')} (${t(
				'transport.booked'
			)})`;
		}

		return null;
	};

	// Calculate stats
	const functionalVehicles = vehicles.filter(v => v.isFunctional).length;
	const functionalTrailers = trailers.filter(t => t.isFunctional).length;

	// Log Platoon vehicles (separate category)
	const logPlatoonVehicles = vehicles.filter(v => v.isLogisticPlatoon);
	const logPlatoonAvailable = logPlatoonVehicles.filter(
		v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)
	).length;
	const logPlatoonTotal = logPlatoonVehicles.length;

	// Total available (including both regular and LOG platoon vehicles)
	const availableVehicles = vehicles.filter(
		v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)
	).length;

	const availableTrailers = trailers.filter(
		t => t.isFunctional && !isAssigned(t) && !isTrailerCurrentlyBooked(t)
	).length;
	const usedVehicles = vehicles.filter(
		v => isAssigned(v) || isVehicleCurrentlyBooked(v)
	).length;
	const usedTrailers = trailers.filter(
		t => isAssigned(t) || isTrailerCurrentlyBooked(t)
	).length;
	const totalFuelCapacity = vehicles.reduce(
		(sum, v) => sum + (v.fuelCapacity || 0),
		0
	);
	const totalCurrentFuel = vehicles.reduce(
		(sum, v) => sum + (v.currentFuel || 0),
		0
	);

	// Print Overview function
	const handlePrintOverview = () => {
		const printWindow = window.open('', '_blank', 'width=1200,height=800');
		if (!printWindow) return;

		const availableVehiclesList = vehicles.filter(
			v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)
		);
		const availableTrailersList = trailers.filter(
			t => t.isFunctional && !isAssigned(t) && !isTrailerCurrentlyBooked(t)
		);
		const inUseVehiclesList = vehicles.filter(
			v => isAssigned(v) || isVehicleCurrentlyBooked(v)
		);
		const inUseTrailersList = trailers.filter(
			t => isAssigned(t) || isTrailerCurrentlyBooked(t)
		);
		const inRepairVehicles = vehicles.filter(v => !v.isFunctional);
		const inRepairTrailers = trailers.filter(t => !t.isFunctional);

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Transport Overview</title>
				<meta charset="utf-8">
				<style>
					@page {
						size: A4 portrait;
						margin: 15mm;
					}
					
					* { box-sizing: border-box; }
					
					body { 
						font-family: Arial, sans-serif; 
						margin: 0; 
						padding: 0;
						line-height: 1.4;
						color: #000;
						font-size: 11px;
					}
					
					.header { 
						display: flex;
						justify-content: space-between;
						align-items: center;
						border-bottom: 2px solid #4a5d23; 
						padding-bottom: 10px; 
						margin-bottom: 16px;
					}
					
					.header h1 { 
						margin: 0; 
						font-size: 20px;
						font-weight: bold;
						color: #4a5d23;
					}
					
					.header .meta {
						text-align: right;
						font-size: 10px;
						color: #666;
					}
					
					.stats-row {
						display: flex;
						gap: 12px;
						margin-bottom: 20px;
					}
					
					.stat-box {
						flex: 1;
						padding: 10px;
						background: #f5f5f5;
						border: 1px solid #ddd;
						border-radius: 4px;
						text-align: center;
					}
					
					.stat-box .value {
						font-size: 20px;
						font-weight: bold;
						color: #4a5d23;
					}
					
					.stat-box .label {
						font-size: 9px;
						color: #666;
						text-transform: uppercase;
					}
					
					.stat-box.success .value { color: #166534; }
					.stat-box.warning .value { color: #92400e; }
					
					.section {
						margin-bottom: 20px;
					}
					
					.section-title {
						font-size: 14px;
						font-weight: bold;
						color: #4a5d23;
						border-bottom: 1px solid #4a5d23;
						padding-bottom: 4px;
						margin-bottom: 10px;
						display: flex;
						align-items: center;
						gap: 8px;
					}
					
					.section-title .count {
						background: #4a5d23;
						color: white;
						padding: 2px 8px;
						border-radius: 10px;
						font-size: 11px;
					}
					
					table {
						width: 100%;
						border-collapse: collapse;
						font-size: 10px;
						margin-bottom: 8px;
					}
					
					th, td {
						border: 1px solid #ccc;
						padding: 6px 8px;
						text-align: left;
					}
					
					th {
						background: #4a5d23;
						color: white;
						font-weight: bold;
					}
					
					tr:nth-child(even) {
						background: #f9f9f9;
					}
					
					.badge {
						display: inline-block;
						padding: 2px 6px;
						border-radius: 3px;
						font-size: 9px;
						font-weight: bold;
					}
					
					.badge-available { background: #dcfce7; color: #166534; }
					.badge-inuse { background: #e0e7ff; color: #3730a3; }
					.badge-repair { background: #fef3c7; color: #92400e; }
					
					.driver-info {
						font-size: 9px;
						color: #666;
					}
					
					.fuel-bar {
						width: 60px;
						height: 8px;
						background: #e5e5e5;
						border-radius: 4px;
						overflow: hidden;
						display: inline-block;
						vertical-align: middle;
						margin-right: 4px;
					}
					
					.fuel-fill {
						height: 100%;
						background: #4a5d23;
					}
					
					.empty-message {
						text-align: center;
						padding: 16px;
						color: #666;
						font-style: italic;
					}
					
					@media print {
						body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
					}
				</style>
			</head>
			<body>
				<div class="header">
					<h1>${t('transport.overview')}</h1>
					<div class="meta">
						<div>${t('common.printed')}: ${new Date().toLocaleDateString(
			getCurrentLocale()
		)} ${new Date().toLocaleTimeString(getCurrentLocale(), {
			hour: '2-digit',
			minute: '2-digit',
		})}</div>
					</div>
				</div>
				
				<div class="stats-row">
					<div class="stat-box success">
						<div class="value">${availableVehicles}</div>
						<div class="label">${t('transport.vehiclesAvailable')}</div>
					</div>
					<div class="stat-box success">
						<div class="value">${availableTrailers}</div>
						<div class="label">${t('transport.trailersAvailable')}</div>
					</div>
					<div class="stat-box">
						<div class="value">${functionalVehicles}/${vehicles.length}</div>
						<div class="label">${t('transport.vehiclesOperational')}</div>
					</div>
					<div class="stat-box">
						<div class="value">${functionalTrailers}/${trailers.length}</div>
						<div class="label">${t('transport.trailersOperational')}</div>
					</div>
					<div class="stat-box">
						<div class="value">${usedVehicles + usedTrailers}</div>
						<div class="label">${t('transport.inUse')}</div>
					</div>
				</div>
				
				<!-- Available Section -->
				<div class="section">
					<div class="section-title">
						✓ ${t('common.available')}
						<span class="count">${
							availableVehiclesList.length + availableTrailersList.length
						}</span>
					</div>
					${
						availableVehiclesList.length + availableTrailersList.length > 0
							? `
						<table>
							<thead>
								<tr>
									<th>${t('transport.type')}</th>
									<th>${t('common.name')}</th>
									<th>${t('transport.licensePlate')}</th>
									<th>${t('supplies.category')}</th>
									<th>${t('transport.logPlt')}</th>
									<th>${t('transport.fuelLevel')}</th>
									<th>${t('transport.fuelSupply')}</th>
									<th>${t('common.notes')}</th>
								</tr>
							</thead>
							<tbody>
								${availableVehiclesList
									.map(
										v => `
									<tr>
										<td>${t('orders.vehicle')}</td>
										<td><strong>${v.name}</strong></td>
										<td style="font-family: monospace;">${v.licensePlate}</td>
										<td>${v.vehicleType}</td>
										<td>${
											v.isLogisticPlatoon
												? `<span class="badge" style="background: #4a5d23; color: white; font-weight: bold;">${t(
														'transport.logPlt'
												  )}</span>`
												: ''
										}</td>
										<td>
											<div class="fuel-bar"><div class="fuel-fill" style="width: ${Math.round(
												(v.currentFuel / v.fuelCapacity) * 100
											)}%"></div></div>
											${Math.round((v.currentFuel / v.fuelCapacity) * 100)}%
										</td>
										<td>${
											v.isFuelTanker && v.fuelSupplyCapacity
												? `${v.currentFuelSupply || 0}L / ${
														v.fuelSupplyCapacity
												  }L (${Math.round(
														((v.currentFuelSupply || 0) / v.fuelSupplyCapacity) * 100
												  )}%)`
												: '-'
										}</td>
										<td style="font-size: 9px;">${v.notes || '-'}</td>
									</tr>
								`
									)
									.join('')}
								${availableTrailersList
									.map(
										tr => `
									<tr>
										<td>${t('orders.trailer')}</td>
										<td><strong>${tr.name}</strong></td>
										<td style="font-family: monospace;">${tr.licensePlate}</td>
										<td>${
											tr.trailerType === 'OTHER' && tr.customTrailerType
												? tr.customTrailerType
												: t(`transport.trailerTypes.${tr.trailerType}`)
										}</td>
										<td>${
											tr.isLogisticPlatoon
												? `<span class="badge" style="background: #4a5d23; color: white; font-weight: bold;">${t(
														'transport.logPlt'
												  )}</span>`
												: ''
										}</td>
										<td>${
											tr.trailerType === 'FUEL_TANKER' && tr.fuelCapacity
												? `${Math.round(
														((tr.currentFuel || 0) / tr.fuelCapacity) * 100
												  )}%`
												: '-'
										}</td>
										<td>-</td>
										<td style="font-size: 9px;">${tr.notes || '-'}</td>
									</tr>
								`
									)
									.join('')}
							</tbody>
						</table>
					`
							: `<div class="empty-message">${t(
									'transport.noVehiclesOrTrailers'
							  )}</div>`
					}
				</div>
				
				<!-- In Use Section -->
				<div class="section">
					<div class="section-title">
						👤 ${t('transport.inUse')}
						<span class="count">${inUseVehiclesList.length + inUseTrailersList.length}</span>
					</div>
					${
						inUseVehiclesList.length + inUseTrailersList.length > 0
							? `
						<table>
							<thead>
								<tr>
									<th>${t('transport.type')}</th>
									<th>${t('common.name')}</th>
									<th>${t('transport.licensePlate')}</th>
									<th>${t('supplies.category')}</th>
									<th>${t('transport.logPlt')}</th>
									<th>${t('transport.fuelSupply')}</th>
									<th>${t('transport.assignedTo')}</th>
									<th>${t('common.notes')}</th>
								</tr>
							</thead>
							<tbody>
								${inUseVehiclesList
									.map(
										v => `
									<tr>
										<td>${t('orders.vehicle')}</td>
										<td><strong>${v.name}</strong></td>
										<td style="font-family: monospace;">${v.licensePlate}</td>
										<td>${v.vehicleType}</td>
										<td>${
											v.isLogisticPlatoon
												? `<span class="badge" style="background: #4a5d23; color: white; font-weight: bold;">${t(
														'transport.logPlt'
												  )}</span>`
												: ''
										}</td>
										<td>${
											v.isFuelTanker && v.fuelSupplyCapacity
												? `${v.currentFuelSupply || 0}L / ${v.fuelSupplyCapacity}L`
												: '-'
										}</td>
										<td><strong>${getAssignedName(v)}</strong></td>
										<td style="font-size: 9px;">${v.notes || '-'}</td>
									</tr>
								`
									)
									.join('')}
								${inUseTrailersList
									.map(
										tr => `
									<tr>
										<td>${t('orders.trailer')}</td>
										<td><strong>${tr.name}</strong></td>
										<td style="font-family: monospace;">${tr.licensePlate}</td>
										<td>${
											tr.trailerType === 'OTHER' && tr.customTrailerType
												? tr.customTrailerType
												: t(`transport.trailerTypes.${tr.trailerType}`)
										}</td>
										<td>${
											tr.isLogisticPlatoon
												? `<span class="badge" style="background: #4a5d23; color: white; font-weight: bold;">${t(
														'transport.logPlt'
												  )}</span>`
												: ''
										}</td>
										<td>-</td>
										<td><strong>${getAssignedName(tr)}</strong></td>
										<td style="font-size: 9px;">${tr.notes || '-'}</td>
									</tr>
								`
									)
									.join('')}
							</tbody>
						</table>
					`
							: `<div class="empty-message">${t(
									'transport.noVehiclesOrTrailersInUse'
							  )}</div>`
					}
				</div>
				
				<!-- In Repair Section -->
				${
					inRepairVehicles.length + inRepairTrailers.length > 0
						? `
					<div class="section">
						<div class="section-title">
							🔧 ${t('transport.inRepair')}
							<span class="count">${inRepairVehicles.length + inRepairTrailers.length}</span>
						</div>
						<table>
							<thead>
								<tr>
									<th>${t('transport.type')}</th>
									<th>${t('common.name')}</th>
									<th>${t('transport.licensePlate')}</th>
									<th>${t('supplies.category')}</th>
									<th>${t('transport.logPlt')}</th>
									<th>${t('transport.fuelSupply')}</th>
									<th>${t('common.notes')}</th>
								</tr>
							</thead>
							<tbody>
								${inRepairVehicles
									.map(
										v => `
									<tr>
										<td>${t('orders.vehicle')}</td>
										<td><strong>${v.name}</strong></td>
										<td style="font-family: monospace;">${v.licensePlate}</td>
										<td>${v.vehicleType}</td>
										<td>${
											v.isLogisticPlatoon
												? `<span class="badge" style="background: #4a5d23; color: white; font-weight: bold;">${t(
														'transport.logPlt'
												  )}</span>`
												: ''
										}</td>
										<td>${
											v.isFuelTanker && v.fuelSupplyCapacity
												? `${v.currentFuelSupply || 0}L / ${v.fuelSupplyCapacity}L`
												: '-'
										}</td>
										<td>${v.notes || '-'}</td>
									</tr>
								`
									)
									.join('')}
								${inRepairTrailers
									.map(
										tr => `
									<tr>
										<td>${t('orders.trailer')}</td>
										<td><strong>${tr.name}</strong></td>
										<td style="font-family: monospace;">${tr.licensePlate}</td>
										<td>${
											tr.trailerType === 'OTHER' && tr.customTrailerType
												? tr.customTrailerType
												: t(`transport.trailerTypes.${tr.trailerType}`)
										}</td>
										<td>${
											tr.isLogisticPlatoon
												? `<span class="badge" style="background: #4a5d23; color: white; font-weight: bold;">${t(
														'transport.logPlt'
												  )}</span>`
												: ''
										}</td>
										<td>-</td>
										<td>${tr.notes || '-'}</td>
									</tr>
								`
									)
									.join('')}
							</tbody>
						</table>
					</div>
				`
						: ''
				}
			</body>
			</html>
		`;

		printWindow.document.write(printContent);
		printWindow.document.close();
		setTimeout(() => {
			printWindow.print();
		}, 250);
	};

	// Print Vehicle History function
	const handlePrintHistory = () => {
		if (!historyItem || historyLogs.length === 0) return;

		const printWindow = window.open('', '_blank', 'width=800,height=600');
		if (!printWindow) return;

		const itemName =
			historyItem.type === 'vehicle'
				? (historyItem.item as Vehicle).name
				: (historyItem.item as Trailer).name;

		const printContent = `
			<!DOCTYPE html>
			<html>
			<head>
				<title>Assignment History - ${itemName}</title>
				<meta charset="utf-8">
				<style>
					@page {
						size: A4 portrait;
						margin: 15mm;
					}
					
					* { box-sizing: border-box; }
					
					body { 
						font-family: Arial, sans-serif; 
						margin: 0; 
						padding: 0;
						line-height: 1.4;
						color: #000;
						font-size: 11px;
					}
					
					.header { 
						border-bottom: 2px solid #4a5d23; 
						padding-bottom: 10px; 
						margin-bottom: 16px;
					}
					
					.header h1 { 
						margin: 0 0 4px 0; 
						font-size: 18px;
						font-weight: bold;
						color: #4a5d23;
					}
					
					.header .subtitle {
						font-size: 12px;
						color: #666;
					}
					
					.header .meta {
						font-size: 10px;
						color: #999;
						margin-top: 6px;
					}
					
					.vehicle-info {
						background: #f5f5f5;
						padding: 12px;
						border-radius: 6px;
						margin-bottom: 16px;
						display: flex;
						align-items: center;
						gap: 12px;
					}
					
					.vehicle-info .icon {
						font-size: 24px;
					}
					
					.vehicle-info .details h2 {
						margin: 0;
						font-size: 16px;
					}
					
					.vehicle-info .details .plate {
						font-family: monospace;
						color: #666;
						font-size: 12px;
					}
					
					table {
						width: 100%;
						border-collapse: collapse;
						font-size: 10px;
					}
					
					th, td {
						border: 1px solid #ccc;
						padding: 8px 10px;
						text-align: left;
					}
					
					th {
						background: #4a5d23;
						color: white;
						font-weight: bold;
					}
					
					tr:nth-child(even) {
						background: #f9f9f9;
					}
					
					.badge {
						display: inline-block;
						padding: 2px 8px;
						border-radius: 3px;
						font-size: 9px;
						font-weight: bold;
					}
					
					.badge-assign { background: #dcfce7; color: #166534; }
					.badge-release { background: #e0e7ff; color: #3730a3; }
					
					.summary {
						margin-top: 16px;
						padding: 10px;
						background: #f0f0f0;
						border-radius: 4px;
						font-size: 10px;
					}
					
					@media print {
						body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
					}
				</style>
			</head>
			<body>
				<div class="header">
					<h1>${t('transport.assignmentHistory')}</h1>
					<div class="meta">${t('common.printed')}: ${new Date().toLocaleDateString(
			getCurrentLocale()
		)} ${new Date().toLocaleTimeString(getCurrentLocale(), {
			hour: '2-digit',
			minute: '2-digit',
		})}</div>
				</div>
				
				<div class="vehicle-info">
					<div class="icon">[${historyItem.type === 'vehicle' ? 'V' : 'T'}]</div>
					<div class="details">
						<h2>${itemName}</h2>
						<div class="plate">${historyItem.item.licensePlate}</div>
					</div>
				</div>
				
				<table>
					<thead>
						<tr>
							<th style="width: 100px;">${t('transport.action')}</th>
							<th style="width: 140px;">${t('transport.dateTime')}</th>
							<th>${t('transport.driver')}</th>
						</tr>
					</thead>
					<tbody>
						${historyLogs
							.map(log => {
								const isAssign = log.action === 'ASSIGN';
								const date = new Date(log.timestamp);
								let details: Record<string, unknown> = {};
								try {
									if (log.details) {
										details = JSON.parse(log.details);
									}
								} catch {
									// ignore
								}
								const driverName = isAssign
									? details.assignee || t('transport.unknown')
									: details.previousAssignee || t('transport.unknown');

								return `
								<tr>
									<td><span class="badge ${isAssign ? 'badge-assign' : 'badge-release'}">${
									isAssign ? t('transport.assigned') : t('transport.released')
								}</span></td>
									<td>${date.toLocaleDateString(getCurrentLocale())} ${date.toLocaleTimeString(
									getCurrentLocale(),
									{
										hour: '2-digit',
										minute: '2-digit',
									}
								)}</td>
									<td><strong>${driverName}</strong></td>
								</tr>
							`;
							})
							.join('')}
					</tbody>
				</table>
				
				<div class="summary">
					<strong>${t('transport.totalEntries')}:</strong> ${historyLogs.length} | 
					<strong>${t('transport.assignments')}:</strong> ${
			historyLogs.filter(l => l.action === 'ASSIGN').length
		} | 
					<strong>${t('transport.releases')}:</strong> ${
			historyLogs.filter(l => l.action === 'RELEASE').length
		}
				</div>
			</body>
			</html>
		`;

		printWindow.document.write(printContent);
		printWindow.document.close();
		setTimeout(() => {
			printWindow.print();
		}, 250);
	};

	return (
		<div>
			<div className="page-header">
				<h1>{t('transport.title')}</h1>
				<p>{t('transport.subtitle')}</p>
			</div>

			{/* Stats Cards */}
			{isMobile ? (
				<div
					style={{
						padding: '10px 12px',
						background: 'var(--bg-secondary)',
						borderRadius: '6px',
						marginBottom: '16px',
						fontSize: '12px',
						display: 'flex',
						flexWrap: 'wrap',
						gap: '10px',
						lineHeight: '1.4',
					}}
				>
					<span>
						<strong
							style={{
								color: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)',
							}}
						>
							{availableVehicles}
						</strong>{' '}
						{t('transport.mobile.vehiclesAvailable')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong
							style={{
								color: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)',
							}}
						>
							{availableTrailers}
						</strong>{' '}
						{t('transport.mobile.trailersAvailable')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong>
							{functionalVehicles}/{vehicles.length}
						</strong>{' '}
						{t('transport.mobile.vehiclesOp')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong>
							{functionalTrailers}/{trailers.length}
						</strong>{' '}
						{t('transport.mobile.trailersOp')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong>{usedVehicles + usedTrailers}</strong>{' '}
						{t('transport.mobile.inUse')}
					</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span>
						<strong>
							{Math.round((totalCurrentFuel / totalFuelCapacity) * 100) || 0}%
						</strong>{' '}
						{t('transport.mobile.fleetFuel')}
					</span>
				</div>
			) : (
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: 'repeat(7, 1fr)',
						gap: '12px',
						marginBottom: '20px',
					}}
				>
					{/* 1. Vehicles Available - Most Important */}
					<div
						className="stat-card compact"
						style={{
							borderColor:
								availableVehicles > 0 ? 'var(--success)' : 'var(--warning)',
						}}
					>
						<CheckCircle
							size={20}
							color={availableVehicles > 0 ? 'var(--success)' : 'var(--warning)'}
						/>
						<div
							className="stat-value"
							style={{
								color: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)',
							}}
						>
							{availableVehicles}
						</div>
						<div className="stat-label">{t('transport.vehiclesAvailableLabel')}</div>
					</div>
					{/* 2. Trailers Available */}
					<div
						className="stat-card compact"
						style={{
							borderColor:
								availableTrailers > 0 ? 'var(--success)' : 'var(--warning)',
						}}
					>
						<CheckCircle
							size={20}
							color={availableTrailers > 0 ? 'var(--success)' : 'var(--warning)'}
						/>
						<div
							className="stat-value"
							style={{
								color: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)',
							}}
						>
							{availableTrailers}
						</div>
						<div className="stat-label">{t('transport.trailersAvailableLabel')}</div>
					</div>
					{/* 3. Log Platoon Available */}
					<div
						className="stat-card compact"
						style={{
							borderColor: 'var(--olive-dark)',
							background: 'rgba(85, 107, 47, 0.1)',
						}}
					>
						<Shield size={20} color="var(--olive-dark)" />
						<div
							className="stat-value"
							style={{
								color: 'var(--olive-dark)',
							}}
						>
							{logPlatoonAvailable}/{logPlatoonTotal}
						</div>
						<div className="stat-label">
							{t('transport.logPlt')} {t('common.available')}
						</div>
					</div>
					{/* 4. Vehicles Operational */}
					<div className="stat-card compact">
						<Truck size={20} color="var(--olive-dark)" />
						<div className="stat-value">
							{functionalVehicles}/{vehicles.length}
						</div>
						<div className="stat-label">{t('transport.vehiclesOperational')}</div>
					</div>
					{/* 4. Trailers Operational */}
					<div className="stat-card compact">
						<Caravan size={20} color="var(--olive-dark)" />
						<div className="stat-value">
							{functionalTrailers}/{trailers.length}
						</div>
						<div className="stat-label">{t('transport.trailersOperational')}</div>
					</div>
					{/* 5. In Use */}
					<div className="stat-card compact">
						<User size={20} color="var(--olive-dark)" />
						<div className="stat-value">{usedVehicles + usedTrailers}</div>
						<div className="stat-label">{t('transport.inUse')}</div>
					</div>
					{/* 6. Fleet Fuel */}
					<div className="stat-card compact">
						<Fuel size={20} color="var(--olive-dark)" />
						<div className="stat-value">
							{totalFuelCapacity > 0
								? Math.round((totalCurrentFuel / totalFuelCapacity) * 100)
								: 0}
							%
						</div>
						<div className="stat-label">{t('transport.fleetFuel')}</div>
					</div>
				</div>
			)}

			{/* Tabs */}
			<div className="card" style={{ marginBottom: '20px' }}>
				<div
					style={{
						display: 'grid',
						gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(5, 1fr)',
						gap: isMobile ? '8px' : '0',
						borderBottom: isMobile ? 'none' : '2px solid var(--border-color)',
						padding: isMobile ? '8px' : '0',
					}}
				>
					<button
						className={`btn ${
							activeTab === 'overview' ? 'btn-primary' : 'btn-secondary'
						}`}
						onClick={() => {
							setActiveTab('overview');
							resetForm();
						}}
						style={{
							borderRadius: isMobile ? '6px' : '8px 8px 0 0',
							borderBottom:
								!isMobile && activeTab === 'overview'
									? '2px solid var(--olive-dark)'
									: 'none',
							marginBottom: isMobile ? '0' : '-2px',
							fontSize: isMobile ? '11px' : '14px',
							padding: isMobile ? '10px 8px' : undefined,
							display: 'flex',
							flexDirection: isMobile ? 'column' : 'row',
							alignItems: 'center',
							justifyContent: 'center',
							gap: isMobile ? '4px' : '8px',
						}}
					>
						<Eye size={isMobile ? 18 : 16} />
						{isMobile ? t('transport.mobile.overview') : t('transport.overview')}
					</button>
					<button
						className={`btn ${
							activeTab === 'vehicles' ? 'btn-primary' : 'btn-secondary'
						}`}
						onClick={() => {
							setActiveTab('vehicles');
							resetForm();
						}}
						style={{
							borderRadius: isMobile ? '6px' : '8px 8px 0 0',
							borderBottom:
								!isMobile && activeTab === 'vehicles'
									? '2px solid var(--olive-dark)'
									: 'none',
							marginBottom: isMobile ? '0' : '-2px',
							fontSize: isMobile ? '11px' : '14px',
							padding: isMobile ? '10px 8px' : undefined,
							display: 'flex',
							flexDirection: isMobile ? 'column' : 'row',
							alignItems: 'center',
							justifyContent: 'center',
							gap: isMobile ? '4px' : '8px',
						}}
					>
						<Truck size={isMobile ? 18 : 16} />
						<div
							style={{
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								gap: '2px',
							}}
						>
							{isMobile ? (
								<>
									<span>{t('transport.mobile.vehicles')}</span>
									<span style={{ fontWeight: 'bold' }}>{vehicles.length}</span>
								</>
							) : (
								`${t('nav.vehicles')} (${vehicles.length})`
							)}
						</div>
					</button>
					<button
						className={`btn ${
							activeTab === 'trailers' ? 'btn-primary' : 'btn-secondary'
						}`}
						onClick={() => {
							setActiveTab('trailers');
							resetForm();
						}}
						style={{
							borderRadius: isMobile ? '6px' : '8px 8px 0 0',
							borderBottom:
								!isMobile && activeTab === 'trailers'
									? '2px solid var(--olive-dark)'
									: 'none',
							marginBottom: isMobile ? '0' : '-2px',
							fontSize: isMobile ? '11px' : '14px',
							padding: isMobile ? '10px 8px' : undefined,
							display: 'flex',
							flexDirection: isMobile ? 'column' : 'row',
							alignItems: 'center',
							justifyContent: 'center',
							gap: isMobile ? '4px' : '8px',
						}}
					>
						<Caravan size={isMobile ? 18 : 16} />
						<div
							style={{
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								gap: '2px',
							}}
						>
							{isMobile ? (
								<>
									<span>{t('transport.mobile.trailers')}</span>
									<span style={{ fontWeight: 'bold' }}>{trailers.length}</span>
								</>
							) : (
								`${t('nav.trailers')} (${trailers.length})`
							)}
						</div>
					</button>
					<button
						className={`btn ${
							activeTab === 'bookings' ? 'btn-primary' : 'btn-secondary'
						}`}
						onClick={() => {
							setActiveTab('bookings');
							resetForm();
						}}
						style={{
							borderRadius: isMobile ? '6px' : '8px 8px 0 0',
							borderBottom:
								!isMobile && activeTab === 'bookings'
									? '2px solid var(--olive-dark)'
									: 'none',
							marginBottom: isMobile ? '0' : '-2px',
							fontSize: isMobile ? '11px' : '14px',
							padding: isMobile ? '10px 8px' : undefined,
							display: 'flex',
							flexDirection: isMobile ? 'column' : 'row',
							alignItems: 'center',
							justifyContent: 'center',
							gap: isMobile ? '4px' : '8px',
						}}
					>
						<CalendarCheck size={isMobile ? 18 : 16} />
						<div
							style={{
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								gap: '2px',
							}}
						>
							{isMobile ? (
								<>
									<span>{t('transport.mobile.bookings')}</span>
									<span style={{ fontWeight: 'bold' }}>{allBookings.length}</span>
								</>
							) : (
								`${t('transport.bookings')} (${allBookings.length})`
							)}
						</div>
					</button>
					<button
						className={`btn ${
							activeTab === 'activity' ? 'btn-primary' : 'btn-secondary'
						}`}
						onClick={() => {
							setActiveTab('activity');
							resetForm();
						}}
						style={{
							borderRadius: isMobile ? '6px' : '8px 8px 0 0',
							borderBottom:
								!isMobile && activeTab === 'activity'
									? '2px solid var(--olive-dark)'
									: 'none',
							marginBottom: isMobile ? '0' : '-2px',
							fontSize: isMobile ? '11px' : '14px',
							padding: isMobile ? '10px 8px' : undefined,
							display: 'flex',
							flexDirection: isMobile ? 'column' : 'row',
							alignItems: 'center',
							justifyContent: 'center',
							gap: isMobile ? '4px' : '8px',
							gridColumn: isMobile ? '1 / -1' : 'auto',
						}}
					>
						<History size={isMobile ? 18 : 16} />
						{isMobile ? t('transport.mobile.activity') : t('common.activity')}
					</button>
				</div>
			</div>

			{/* Add Button - only show on vehicles/trailers tabs */}
			{(activeTab === 'vehicles' || activeTab === 'trailers') && (
				<button
					className="btn btn-primary"
					onClick={() => setShowForm(true)}
					style={{ marginBottom: '20px' }}
				>
					<Plus size={16} />{' '}
					{activeTab === 'vehicles'
						? t('transport.addVehicle')
						: t('transport.addTrailer')}
				</button>
			)}

			{/* Vehicle Form */}
			{showForm && activeTab === 'vehicles' && (
				<div className="card" style={{ marginBottom: '20px' }}>
					<div className="card-header">
						<h2 className="card-title">
							{editingItem
								? t('transport.editVehicle')
								: t('transport.addNewVehicle')}
						</h2>
					</div>
					<form onSubmit={handleVehicleSubmit}>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('transport.licensePlate')} *</label>
								<input
									type="text"
									className="form-input"
									value={vehicleForm.licensePlate || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											licensePlate: e.target.value,
										}))
									}
									placeholder="M 123 456"
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('transport.vehicleName')} *</label>
								<input
									type="text"
									className="form-input"
									value={vehicleForm.name || ''}
									onChange={e =>
										setVehicleForm(prev => ({ ...prev, name: e.target.value }))
									}
									placeholder="Duro-01"
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('transport.vehicleType')} *</label>
								<input
									type="text"
									className="form-input"
									value={vehicleForm.vehicleType || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											vehicleType: e.target.value,
										}))
									}
									placeholder={t('transport.vehicleTypePlaceholder')}
									required
								/>
							</div>
						</div>

						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">
									{t('transport.fuelCapacity')} (L) *
								</label>
								<input
									type="number"
									className="form-input"
									value={vehicleForm.fuelCapacity || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											fuelCapacity: parseFloat(e.target.value) || 0,
										}))
									}
									placeholder="200"
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">
									{t('transport.currentFuel')} (L)
								</label>
								<input
									type="number"
									className="form-input"
									value={vehicleForm.currentFuel || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											currentFuel: parseFloat(e.target.value) || 0,
										}))
									}
									placeholder="150"
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('common.status')}</label>
								<select
									className="form-select"
									value={vehicleForm.isFunctional ? 'true' : 'false'}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											isFunctional: e.target.value === 'true',
										}))
									}
								>
									<option value="true">{t('transport.operational')}</option>
									<option value="false">{t('transport.inRepair')}</option>
								</select>
							</div>
						</div>

						{/* Owner and Log Platoon fields */}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '16px',
								marginTop: '16px',
								padding: '16px',
								background: 'rgba(139, 69, 19, 0.1)',
								borderRadius: '8px',
								border: '1px solid var(--olive-light)',
							}}
						>
							<div className="form-group" style={{ marginBottom: 0 }}>
								<label className="form-label">
									<Building2 size={14} style={{ marginRight: '6px' }} />
									{t('transport.ownerUnit')}
								</label>
								<input
									type="text"
									className="form-input"
									value={vehicleForm.ownerUnit || ''}
									onChange={e =>
										setVehicleForm(prev => ({
											...prev,
											ownerUnit: e.target.value,
										}))
									}
									placeholder={t('transport.ownerUnitPlaceholder')}
								/>
							</div>
							<div className="form-group" style={{ marginBottom: 0 }}>
								<label className="form-label">
									<Shield size={14} style={{ marginRight: '6px' }} />
									{t('transport.logPlatoonVehicle')}
								</label>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '12px',
										marginTop: '8px',
									}}
								>
									<label
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											cursor: 'pointer',
										}}
									>
										<input
											type="checkbox"
											checked={vehicleForm.isLogisticPlatoon || false}
											onChange={e =>
												setVehicleForm(prev => ({
													...prev,
													isLogisticPlatoon: e.target.checked,
												}))
											}
											style={{ width: '18px', height: '18px' }}
										/>
										<span>{t('transport.markAsLogPlatoon')}</span>
									</label>
								</div>
							</div>
						</div>

						{/* Fuel Tanker Section */}
						<div
							style={{
								marginTop: '16px',
								padding: '16px',
								background: 'rgba(220, 180, 50, 0.1)',
								borderRadius: '8px',
								border: '1px solid var(--olive-light)',
							}}
						>
							<div className="form-group" style={{ marginBottom: '12px' }}>
								<label
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										cursor: 'pointer',
									}}
								>
									<input
										type="checkbox"
										checked={vehicleForm.isFuelTanker || false}
										onChange={e =>
											setVehicleForm(prev => ({
												...prev,
												isFuelTanker: e.target.checked,
											}))
										}
										style={{ width: '18px', height: '18px' }}
									/>
									<Fuel size={14} style={{ marginRight: '6px' }} />
									<span>{t('transport.isFuelTanker')}</span>
								</label>
							</div>

							{vehicleForm.isFuelTanker && (
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
										gap: '16px',
									}}
								>
									<div className="form-group" style={{ marginBottom: 0 }}>
										<label className="form-label">
											{t('transport.fuelSupplyCapacity')}
										</label>
										<input
											type="number"
											className="form-input"
											value={vehicleForm.fuelSupplyCapacity || ''}
											onChange={e =>
												setVehicleForm(prev => ({
													...prev,
													fuelSupplyCapacity: parseFloat(e.target.value),
												}))
											}
											placeholder="e.g., 5000"
											step="0.1"
										/>
									</div>
									<div className="form-group" style={{ marginBottom: 0 }}>
										<label className="form-label">
											{t('transport.currentFuelSupply')}
										</label>
										<input
											type="number"
											className="form-input"
											value={vehicleForm.currentFuelSupply || ''}
											onChange={e =>
												setVehicleForm(prev => ({
													...prev,
													currentFuelSupply: parseFloat(e.target.value),
												}))
											}
											placeholder="e.g., 3000"
											step="0.1"
										/>
									</div>
								</div>
							)}
						</div>

						<div className="form-group" style={{ marginTop: '16px' }}>
							<label className="form-label">{t('common.notes')}</label>
							<textarea
								className="form-textarea"
								value={vehicleForm.notes || ''}
								onChange={e =>
									setVehicleForm(prev => ({ ...prev, notes: e.target.value }))
								}
								placeholder={t('transport.notesPlaceholder')}
							/>
						</div>

						<div
							style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
						>
							<button
								type="button"
								className="btn btn-secondary"
								onClick={resetForm}
							>
								{t('common.cancel')}
							</button>
							<button type="submit" className="btn btn-primary">
								{editingItem
									? t('transport.updateVehicle')
									: t('transport.addVehicle')}
							</button>
						</div>
					</form>
				</div>
			)}

			{/* Trailer Form */}
			{showForm && activeTab === 'trailers' && (
				<div className="card" style={{ marginBottom: '20px' }}>
					<div className="card-header">
						<h2 className="card-title">
							{editingItem ? t('transport.editTrailer') : t('transport.addTrailer')}
						</h2>
					</div>
					<form onSubmit={handleTrailerSubmit}>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('transport.licensePlate')} *</label>
								<input
									type="text"
									className="form-input"
									value={trailerForm.licensePlate || ''}
									onChange={e =>
										setTrailerForm(prev => ({
											...prev,
											licensePlate: e.target.value,
										}))
									}
									placeholder="M 111 000"
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('transport.trailerName')} *</label>
								<input
									type="text"
									className="form-input"
									value={trailerForm.name || ''}
									onChange={e =>
										setTrailerForm(prev => ({ ...prev, name: e.target.value }))
									}
									placeholder={t('transport.trailerNamePlaceholder')}
									required
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('transport.trailerType')} *</label>
								<select
									className="form-select"
									value={trailerForm.trailerType || 'CARGO'}
									onChange={e => {
										const newType = e.target.value as TrailerType;
										setTrailerForm(prev => ({
											...prev,
											trailerType: newType,
											// Reset fuel fields if not a fuel tanker
											fuelCapacity:
												newType === 'FUEL_TANKER'
													? prev.fuelCapacity || 5000
													: undefined,
											currentFuel:
												newType === 'FUEL_TANKER'
													? prev.currentFuel || 0
													: undefined,
										}));
									}}
									required
								>
									{(
										[
											'FUEL_TANKER',
											'CARGO',
											'KITCHEN',
											'GENERATOR',
											'OTHER',
										] as const
									).map(key => (
										<option key={key} value={key}>
											{t(`transport.trailerTypes.${key}`)}
										</option>
									))}
								</select>
							</div>
							{trailerForm.trailerType === 'OTHER' && (
								<div className="form-group">
									<label className="form-label">{t('transport.customType')} *</label>
									<input
										type="text"
										className="form-input"
										value={trailerForm.customTrailerType || ''}
										onChange={e =>
											setTrailerForm(prev => ({
												...prev,
												customTrailerType: e.target.value,
											}))
										}
										placeholder={t('transport.customTypePlaceholder')}
										required
									/>
								</div>
							)}
						</div>

						{/* Fuel Tanker specific fields */}
						{trailerForm.trailerType === 'FUEL_TANKER' && (
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr',
									gap: '16px',
									marginTop: '16px',
									padding: '16px',
									background: 'rgba(76, 175, 80, 0.1)',
									borderRadius: '8px',
									border: '1px solid var(--success)',
								}}
							>
								<div
									style={{
										gridColumn: '1 / -1',
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										marginBottom: '8px',
									}}
								>
									<Droplets size={20} color="var(--success)" />
									<strong style={{ color: 'var(--success)' }}>
										{t('transport.fuelTankerConfiguration')}
									</strong>
									<span style={{ fontSize: '12px', opacity: 0.7 }}>
										({t('transport.createsLinkedSupplyItem')})
									</span>
								</div>
								<div className="form-group">
									<label className="form-label">
										{t('transport.fuelCapacityLabel')} *
									</label>
									<input
										type="number"
										className="form-input"
										value={trailerForm.fuelCapacity || ''}
										onChange={e =>
											setTrailerForm(prev => ({
												...prev,
												fuelCapacity: parseFloat(e.target.value) || 0,
											}))
										}
										placeholder="5000"
										required
									/>
								</div>
								<div className="form-group">
									<label className="form-label">
										{t('transport.currentFuelLabel')}
									</label>
									<input
										type="number"
										className="form-input"
										value={trailerForm.currentFuel || ''}
										onChange={e =>
											setTrailerForm(prev => ({
												...prev,
												currentFuel: parseFloat(e.target.value) || 0,
											}))
										}
										placeholder="0"
										max={trailerForm.fuelCapacity}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">
										{t('transport.fillPercentage')}
									</label>
									<div
										style={{
											padding: '10px',
											background: 'var(--bg-primary)',
											borderRadius: '4px',
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
										}}
									>
										<div
											style={{
												flex: 1,
												height: '8px',
												background: 'var(--border-color)',
												borderRadius: '4px',
												overflow: 'hidden',
											}}
										>
											<div
												style={{
													width: `${
														trailerForm.fuelCapacity
															? Math.round(
																	((trailerForm.currentFuel || 0) /
																		trailerForm.fuelCapacity) *
																		100
															  )
															: 0
													}%`,
													height: '100%',
													background: 'var(--success)',
													transition: 'width 0.3s ease',
												}}
											/>
										</div>
										<span style={{ fontWeight: 'bold', minWidth: '40px' }}>
											{trailerForm.fuelCapacity
												? Math.round(
														((trailerForm.currentFuel || 0) /
															trailerForm.fuelCapacity) *
															100
												  )
												: 0}
											%
										</span>
									</div>
								</div>
							</div>
						)}

						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '16px',
								marginTop: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('common.status')}</label>
								<select
									className="form-select"
									value={trailerForm.isFunctional ? 'true' : 'false'}
									onChange={e =>
										setTrailerForm(prev => ({
											...prev,
											isFunctional: e.target.value === 'true',
										}))
									}
								>
									<option value="true">{t('transport.operational')}</option>
									<option value="false">{t('transport.inRepair')}</option>
								</select>
							</div>
							<div className="form-group">
								<label className="form-label">
									<Shield size={14} style={{ marginRight: '6px' }} />
									{t('transport.logPlatoonTrailer')}
								</label>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '12px',
										marginTop: '8px',
									}}
								>
									<label
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											cursor: 'pointer',
										}}
									>
										<input
											type="checkbox"
											checked={trailerForm.isLogisticPlatoon || false}
											onChange={e =>
												setTrailerForm(prev => ({
													...prev,
													isLogisticPlatoon: e.target.checked,
												}))
											}
											style={{ width: '18px', height: '18px' }}
										/>
										<span>{t('transport.markAsLogPlatoonTrailer')}</span>
									</label>
								</div>
							</div>
						</div>

						<div className="form-group" style={{ marginTop: '16px' }}>
							<label className="form-label">{t('common.notes')}</label>
							<input
								type="text"
								className="form-input"
								value={trailerForm.notes || ''}
								onChange={e =>
									setTrailerForm(prev => ({ ...prev, notes: e.target.value }))
								}
								placeholder={t('transport.trailerNotesPlaceholder')}
							/>
						</div>

						<div
							style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
						>
							<button
								type="button"
								className="btn btn-secondary"
								onClick={resetForm}
							>
								{t('common.cancel')}
							</button>
							<button type="submit" className="btn btn-primary">
								{editingItem
									? t('transport.updateTrailer')
									: t('transport.addTrailer')}
							</button>
						</div>
					</form>
				</div>
			)}

			{/* Overview Tab Content */}
			{activeTab === 'overview' && (
				<div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
					{/* Print Button */}
					<div style={{ display: 'flex', justifyContent: 'flex-end' }}>
						<button
							className="btn btn-secondary"
							onClick={handlePrintOverview}
							style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
						>
							<Printer size={16} />
							{t('transport.printOverview')}
						</button>
					</div>

					{/* Available Section */}
					<div className="card">
						<div className="card-header">
							<h2
								className="card-title"
								style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
							>
								<CheckCircle color="var(--success)" size={20} />
								{t('transport.available')} ({availableVehicles + availableTrailers})
							</h2>
						</div>

						{/* Available Vehicles Subsection */}
						{vehicles.filter(
							v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)
						).length > 0 && (
							<div style={{ marginBottom: '16px' }}>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										padding: '8px 12px',
										background: 'var(--bg-tertiary)',
										borderRadius: '6px',
										marginBottom: '12px',
										fontSize: '13px',
										fontWeight: '600',
										color: 'var(--olive-dark)',
									}}
								>
									<Truck size={14} />
									{t('nav.vehicles')} (
									{
										vehicles.filter(
											v =>
												v.isFunctional &&
												!isAssigned(v) &&
												!isVehicleCurrentlyBooked(v)
										).length
									}
									)
								</div>
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
										gap: '12px',
									}}
								>
									{vehicles
										.filter(
											v =>
												v.isFunctional &&
												!isAssigned(v) &&
												!isVehicleCurrentlyBooked(v)
										)
										.map(vehicle => (
											<div
												key={vehicle.id}
												style={{
													padding: '12px',
													background: 'var(--bg-secondary)',
													borderRadius: '6px',
													border: '1px solid var(--success)',
													borderLeft: '3px solid var(--success)',
													display: 'flex',
													flexDirection: 'column',
													gap: '8px',
												}}
											>
												<div
													onClick={() => openHistoryModal('vehicle', vehicle)}
													style={{ cursor: 'pointer', flex: 1 }}
												>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'space-between',
															marginBottom: '6px',
														}}
													>
														<span style={{ fontWeight: 'bold', fontSize: '14px' }}>
															{vehicle.name}
														</span>
														{vehicle.isLogisticPlatoon && (
															<span
																style={{
																	fontSize: '9px',
																	padding: '2px 5px',
																	background: 'var(--olive-dark)',
																	color: 'white',
																	borderRadius: '3px',
																	fontWeight: 'bold',
																}}
															>
																LOG
															</span>
														)}
													</div>
													<div
														style={{
															fontSize: '11px',
															fontFamily: 'monospace',
															opacity: 0.7,
														}}
													>
														{vehicle.licensePlate}
													</div>
													<div
														style={{
															fontSize: '11px',
															color: 'var(--text-muted)',
															marginTop: '2px',
														}}
													>
														{vehicle.vehicleType}
													</div>
													<div
														style={{
															fontSize: '11px',
															marginTop: '4px',
															display: 'flex',
															alignItems: 'center',
															gap: '4px',
														}}
													>
														<Fuel size={12} style={{ opacity: 0.7 }} />
														<span>{getFuelPercentage(vehicle)}%</span>
													</div>
													{vehicle.notes && (
														<div
															style={{
																fontSize: '10px',
																color: 'var(--text-muted)',
																marginTop: '4px',
																fontStyle: 'italic',
															}}
														>
															{vehicle.notes}
														</div>
													)}
												</div>
												<button
													className="btn btn-small btn-primary"
													onClick={() => openAssignModal('vehicle', vehicle)}
													style={{
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
														gap: '4px',
														fontSize: '11px',
														padding: '6px',
													}}
												>
													<Link size={12} /> {t('transport.assign')}
												</button>
											</div>
										))}
								</div>
							</div>
						)}

						{/* Available Trailers Subsection */}
						{trailers.filter(
							t => t.isFunctional && !isAssigned(t) && !isTrailerCurrentlyBooked(t)
						).length > 0 && (
							<div>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										padding: '8px 12px',
										background: 'var(--bg-tertiary)',
										borderRadius: '6px',
										marginBottom: '12px',
										fontSize: '13px',
										fontWeight: '600',
										color: 'var(--olive-dark)',
									}}
								>
									<Caravan size={14} />
									{t('nav.trailers')} (
									{
										trailers.filter(
											t =>
												t.isFunctional &&
												!isAssigned(t) &&
												!isTrailerCurrentlyBooked(t)
										).length
									}
									)
								</div>
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
										gap: '12px',
									}}
								>
									{trailers
										.filter(
											t =>
												t.isFunctional &&
												!isAssigned(t) &&
												!isTrailerCurrentlyBooked(t)
										)
										.map(trailer => (
											<div
												key={trailer.id}
												style={{
													padding: '12px',
													background: 'var(--bg-secondary)',
													borderRadius: '6px',
													border: '1px solid var(--success)',
													borderLeft: '3px solid var(--success)',
													display: 'flex',
													flexDirection: 'column',
													gap: '8px',
												}}
											>
												<div
													onClick={() => openHistoryModal('trailer', trailer)}
													style={{ cursor: 'pointer', flex: 1 }}
												>
													<div
														style={{
															fontWeight: 'bold',
															fontSize: '14px',
															marginBottom: '6px',
														}}
													>
														{trailer.name}
													</div>
													<div
														style={{
															fontSize: '11px',
															fontFamily: 'monospace',
															opacity: 0.7,
														}}
													>
														{trailer.licensePlate}
													</div>
													<div
														style={{
															fontSize: '11px',
															color: 'var(--text-muted)',
															marginTop: '2px',
														}}
													>
														{getTrailerTypeDisplay(trailer)}
													</div>
													{trailer.trailerType === 'FUEL_TANKER' &&
														trailer.fuelCapacity && (
															<div
																style={{
																	fontSize: '11px',
																	marginTop: '4px',
																	display: 'flex',
																	alignItems: 'center',
																	gap: '4px',
																}}
															>
																<Fuel size={12} style={{ opacity: 0.7 }} />
																<span>{getTankerFuelPercentage(trailer)}% full</span>
															</div>
														)}
												</div>
												<button
													className="btn btn-small btn-primary"
													onClick={() => openAssignModal('trailer', trailer)}
													style={{
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
														gap: '4px',
														fontSize: '11px',
														padding: '6px',
													}}
												>
													<Link size={12} /> {t('transport.assign')}
												</button>
											</div>
										))}
								</div>
							</div>
						)}

						{availableVehicles + availableTrailers === 0 && (
							<div
								style={{
									textAlign: 'center',
									padding: '30px',
									opacity: 0.6,
									fontSize: '14px',
								}}
							>
								No vehicles or trailers available. All are either{' '}
								{t('transport.mobile.inUse')} or non-functional.
							</div>
						)}
					</div>

					{/* In Use Section */}
					<div className="card">
						<div className="card-header">
							<h2
								className="card-title"
								style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
							>
								<User color="var(--olive-dark)" size={20} />
								{t('transport.inUse')} ({usedVehicles + usedTrailers})
							</h2>
						</div>

						{/* In Use Vehicles Subsection */}
						{vehicles.filter(v => isAssigned(v) || isVehicleCurrentlyBooked(v))
							.length > 0 && (
							<div style={{ marginBottom: '16px' }}>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										padding: '8px 12px',
										background: 'var(--bg-tertiary)',
										borderRadius: '6px',
										marginBottom: '12px',
										fontSize: '13px',
										fontWeight: '600',
										color: 'var(--olive-dark)',
									}}
								>
									<Truck size={14} />
									Vehicles (
									{
										vehicles.filter(
											v => isAssigned(v) || isVehicleCurrentlyBooked(v)
										).length
									}
									)
								</div>
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
										gap: '12px',
									}}
								>
									{vehicles
										.filter(v => isAssigned(v) || isVehicleCurrentlyBooked(v))
										.map(vehicle => (
											<div
												key={vehicle.id}
												style={{
													padding: '12px',
													background: 'var(--bg-secondary)',
													borderRadius: '6px',
													border: '1px solid var(--olive-dark)',
													borderLeft: '3px solid var(--olive-dark)',
													display: 'flex',
													flexDirection: 'column',
													gap: '8px',
												}}
											>
												<div
													onClick={() => openHistoryModal('vehicle', vehicle)}
													style={{ cursor: 'pointer', flex: 1 }}
												>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'space-between',
															marginBottom: '6px',
														}}
													>
														<span style={{ fontWeight: 'bold', fontSize: '14px' }}>
															{vehicle.name}
														</span>
														{vehicle.isLogisticPlatoon && (
															<span
																style={{
																	fontSize: '9px',
																	padding: '2px 5px',
																	background: 'var(--olive-dark)',
																	color: 'white',
																	borderRadius: '3px',
																	fontWeight: 'bold',
																}}
															>
																LOG
															</span>
														)}
													</div>
													<div
														style={{
															fontSize: '11px',
															fontFamily: 'monospace',
															opacity: 0.7,
														}}
													>
														{vehicle.licensePlate}
													</div>
													<div
														style={{
															fontSize: '12px',
															marginTop: '8px',
															padding: '6px 8px',
															background: 'var(--bg-tertiary)',
															borderRadius: '4px',
															display: 'flex',
															alignItems: 'center',
															gap: '6px',
														}}
													>
														<User size={13} />
														<span style={{ fontWeight: '500', fontSize: '11px' }}>
															{getAssignedName(vehicle)}
														</span>
													</div>
													{vehicle.notes && (
														<div
															style={{
																fontSize: '10px',
																color: 'var(--text-muted)',
																marginTop: '4px',
																fontStyle: 'italic',
															}}
														>
															{vehicle.notes}
														</div>
													)}
												</div>
												{!isVehicleCurrentlyBooked(vehicle) && (
													<button
														className="btn btn-small btn-secondary"
														onClick={() => unassign('vehicle', vehicle.id)}
														style={{
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'center',
															gap: '4px',
															fontSize: '11px',
															padding: '6px',
														}}
													>
														<Unlink size={12} /> {t('transport.release')}
													</button>
												)}
											</div>
										))}
								</div>
							</div>
						)}

						{/* In Use Trailers Subsection */}
						{trailers.filter(t => isAssigned(t) || isTrailerCurrentlyBooked(t))
							.length > 0 && (
							<div>
								<div
									style={{
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										padding: '8px 12px',
										background: 'var(--bg-tertiary)',
										borderRadius: '6px',
										marginBottom: '12px',
										fontSize: '13px',
										fontWeight: '600',
										color: 'var(--olive-dark)',
									}}
								>
									<Caravan size={14} />
									Trailers (
									{
										trailers.filter(
											t => isAssigned(t) || isTrailerCurrentlyBooked(t)
										).length
									}
									)
								</div>
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
										gap: '12px',
									}}
								>
									{trailers
										.filter(t => isAssigned(t) || isTrailerCurrentlyBooked(t))
										.map(trailer => (
											<div
												key={trailer.id}
												style={{
													padding: '12px',
													background: 'var(--bg-secondary)',
													borderRadius: '6px',
													border: '1px solid var(--olive-dark)',
													borderLeft: '3px solid var(--olive-dark)',
													display: 'flex',
													flexDirection: 'column',
													gap: '8px',
												}}
											>
												<div
													onClick={() => openHistoryModal('trailer', trailer)}
													style={{ cursor: 'pointer', flex: 1 }}
												>
													<div
														style={{
															fontWeight: 'bold',
															fontSize: '14px',
															marginBottom: '6px',
														}}
													>
														{trailer.name}
													</div>
													<div
														style={{
															fontSize: '11px',
															fontFamily: 'monospace',
															opacity: 0.7,
														}}
													>
														{trailer.licensePlate}
													</div>
													<div
														style={{
															fontSize: '12px',
															marginTop: '8px',
															padding: '6px 8px',
															background: 'var(--bg-tertiary)',
															borderRadius: '4px',
															display: 'flex',
															alignItems: 'center',
															gap: '6px',
														}}
													>
														<User size={13} />
														<span style={{ fontWeight: '500', fontSize: '11px' }}>
															{getAssignedName(trailer)}
														</span>
													</div>
												</div>
												{!isTrailerCurrentlyBooked(trailer) && (
													<button
														className="btn btn-small btn-secondary"
														onClick={() => unassign('trailer', trailer.id)}
														style={{
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'center',
															gap: '4px',
															fontSize: '11px',
															padding: '6px',
														}}
													>
														<Unlink size={12} /> {t('transport.release')}
													</button>
												)}
											</div>
										))}
								</div>
							</div>
						)}

						{usedVehicles + usedTrailers === 0 && (
							<div
								style={{
									textAlign: 'center',
									padding: '30px',
									opacity: 0.6,
									fontSize: '14px',
								}}
							>
								{t('transport.noVehiclesOrTrailersCurrentlyInUse')}
							</div>
						)}
					</div>

					{/* Non-Functional Section */}
					{vehicles.filter(v => !v.isFunctional).length +
						trailers.filter(t => !t.isFunctional).length >
						0 && (
						<div className="card" style={{ borderLeft: '4px solid var(--warning)' }}>
							<div className="card-header">
								<h2
									className="card-title"
									style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
								>
									<Wrench color="var(--warning)" size={20} />
									{t('transport.inRepair')} (
									{vehicles.filter(v => !v.isFunctional).length +
										trailers.filter(t => !t.isFunctional).length}
									)
								</h2>
							</div>

							{/* Non-Functional Vehicles Subsection */}
							{vehicles.filter(v => !v.isFunctional).length > 0 && (
								<div style={{ marginBottom: '16px' }}>
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											padding: '8px 12px',
											background: 'var(--bg-tertiary)',
											borderRadius: '6px',
											marginBottom: '12px',
											fontSize: '13px',
											fontWeight: '600',
											color: 'var(--warning)',
										}}
									>
										<Truck size={14} />
										Vehicles ({vehicles.filter(v => !v.isFunctional).length})
									</div>
									<div
										style={{
											display: 'grid',
											gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
											gap: '12px',
										}}
									>
										{vehicles
											.filter(v => !v.isFunctional)
											.map(vehicle => (
												<div
													key={vehicle.id}
													style={{
														padding: '12px',
														background: 'var(--bg-secondary)',
														borderRadius: '6px',
														border: '1px solid var(--warning)',
														borderLeft: '3px solid var(--warning)',
														opacity: 0.85,
													}}
												>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'space-between',
															marginBottom: '6px',
														}}
													>
														<span style={{ fontWeight: 'bold', fontSize: '14px' }}>
															{vehicle.name}
														</span>
														{vehicle.isLogisticPlatoon && (
															<span
																style={{
																	fontSize: '9px',
																	padding: '2px 5px',
																	background: 'var(--olive-dark)',
																	color: 'white',
																	borderRadius: '3px',
																	fontWeight: 'bold',
																}}
															>
																LOG
															</span>
														)}
													</div>
													<div
														style={{
															fontSize: '11px',
															fontFamily: 'monospace',
															opacity: 0.7,
														}}
													>
														{vehicle.licensePlate}
													</div>
													{vehicle.notes && (
														<div
															style={{
																fontSize: '11px',
																color: 'var(--warning)',
																marginTop: '8px',
																fontWeight: '500',
															}}
														>
															{vehicle.notes}
														</div>
													)}
												</div>
											))}
									</div>
								</div>
							)}

							{/* Non-Functional Trailers Subsection */}
							{trailers.filter(t => !t.isFunctional).length > 0 && (
								<div>
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											padding: '8px 12px',
											background: 'var(--bg-tertiary)',
											borderRadius: '6px',
											marginBottom: '12px',
											fontSize: '13px',
											fontWeight: '600',
											color: 'var(--warning)',
										}}
									>
										<Caravan size={14} />
										Trailers ({trailers.filter(t => !t.isFunctional).length})
									</div>
									<div
										style={{
											display: 'grid',
											gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
											gap: '12px',
										}}
									>
										{trailers
											.filter(t => !t.isFunctional)
											.map(trailer => (
												<div
													key={trailer.id}
													style={{
														padding: '12px',
														background: 'var(--bg-secondary)',
														borderRadius: '6px',
														border: '1px solid var(--warning)',
														borderLeft: '3px solid var(--warning)',
														opacity: 0.85,
													}}
												>
													<div
														style={{
															fontWeight: 'bold',
															fontSize: '14px',
															marginBottom: '6px',
														}}
													>
														{trailer.name}
													</div>
													<div
														style={{
															fontSize: '11px',
															fontFamily: 'monospace',
															opacity: 0.7,
														}}
													>
														{trailer.licensePlate}
													</div>
													{trailer.notes && (
														<div
															style={{
																fontSize: '11px',
																color: 'var(--warning)',
																marginTop: '8px',
																fontWeight: '500',
															}}
														>
															{trailer.notes}
														</div>
													)}
												</div>
											))}
									</div>
								</div>
							)}
						</div>
					)}
				</div>
			)}

			{/* Vehicles Table */}
			{activeTab === 'vehicles' && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">{t('transport.vehicleFleet')}</h2>
					</div>

					{/* Mobile card view */}
					{isMobile ? (
						<div
							style={{
								display: 'flex',
								flexDirection: 'column',
								gap: '12px',
								padding: '12px',
							}}
						>
							{vehicles.map(vehicle => (
								<div
									key={vehicle.id}
									style={{
										background: 'var(--cream)',
										border: '1px solid var(--drab-light)',
										borderRadius: '8px',
										padding: '12px',
										opacity: vehicle.isFunctional ? 1 : 0.7,
									}}
								>
									{/* Header row */}
									<div
										style={{
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'flex-start',
											marginBottom: '8px',
										}}
									>
										<div>
											<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
												{vehicle.licensePlate}
											</strong>
											<div style={{ fontSize: '13px', color: 'var(--drab-medium)' }}>
												{vehicle.name} • {vehicle.vehicleType}
											</div>
										</div>
										<div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
											<button
												className="btn btn-small btn-secondary"
												onClick={() => editVehicle(vehicle)}
												style={{ padding: '6px 8px' }}
											>
												<Edit2 size={14} />
											</button>
											<button
												className="btn btn-small btn-danger"
												onClick={() => deleteVehicle(vehicle.id)}
												style={{ padding: '6px 8px' }}
											>
												<Trash2 size={14} />
											</button>
										</div>
									</div>

									{/* Status row */}
									<div
										style={{
											display: 'flex',
											gap: '8px',
											marginBottom: '8px',
											flexWrap: 'wrap',
										}}
									>
										<button
											className={`status ${
												vehicle.isFunctional ? 'status-operational' : 'status-repair'
											}`}
											onClick={() =>
												toggleVehicleFunctional(vehicle.id, !vehicle.isFunctional)
											}
											style={{
												border: 'none',
												cursor: 'pointer',
												display: 'flex',
												alignItems: 'center',
												gap: '4px',
											}}
										>
											{vehicle.isFunctional ? (
												<CheckCircle size={12} />
											) : (
												<Wrench size={12} />
											)}
											{vehicle.isFunctional
												? t('transport.operational')
												: t('transport.inRepair')}
										</button>
										{vehicle.isLogisticPlatoon && (
											<span
												style={{
													fontSize: '11px',
													padding: '3px 8px',
													background: 'var(--olive-dark)',
													color: 'white',
													borderRadius: '4px',
													fontWeight: 'bold',
												}}
											>
												LOG PLT
											</span>
										)}
									</div>

									{/* Fuel info */}
									<div style={{ marginBottom: '8px' }}>
										<div
											style={{
												fontSize: '12px',
												marginBottom: '4px',
												display: 'flex',
												justifyContent: 'space-between',
												alignItems: 'center',
											}}
										>
											<span>
												<Fuel size={12} style={{ marginRight: '4px' }} />
												{t('transport.fuelLevel')}
											</span>
											<span>
												{vehicle.currentFuel}L / {vehicle.fuelCapacity}L (
												{getFuelPercentage(vehicle)}%)
											</span>
										</div>
										<div
											style={{
												width: '100%',
												height: '8px',
												background: 'var(--border-color)',
												borderRadius: '4px',
												overflow: 'hidden',
											}}
										>
											<div
												style={{
													width: `${getFuelPercentage(vehicle)}%`,
													height: '100%',
													background:
														getFuelPercentage(vehicle) > 75
															? 'var(--success)'
															: getFuelPercentage(vehicle) > 25
															? 'var(--warning)'
															: 'var(--error)',
													transition: 'width 0.3s ease',
												}}
											/>
										</div>
									</div>

									{/* Quick fuel input */}
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											marginBottom: '8px',
										}}
									>
										<span style={{ fontSize: '12px' }}>
											{t('transport.quickFuel')}:
										</span>
										<input
											type="number"
											style={{
												width: '80px',
												padding: '4px 8px',
												fontSize: '12px',
												border: '1px solid var(--border-color)',
												borderRadius: '4px',
											}}
											placeholder="L"
											max={vehicle.fuelCapacity}
											onBlur={e => {
												const value = parseFloat(e.target.value);
												if (value >= 0 && value <= vehicle.fuelCapacity) {
													updateFuelLevel(vehicle.id, value);
													e.target.value = '';
												}
											}}
											onKeyPress={e => {
												if (e.key === 'Enter') e.currentTarget.blur();
											}}
										/>
									</div>

									{/* Fuel supply for tankers */}
									{vehicle.isFuelTanker && (
										<div
											style={{
												fontSize: '12px',
												padding: '8px',
												background: 'rgba(76, 175, 80, 0.1)',
												borderRadius: '4px',
											}}
										>
											<div
												style={{
													display: 'flex',
													justifyContent: 'space-between',
													marginBottom: '4px',
												}}
											>
												<span>
													<Droplets size={12} style={{ marginRight: '4px' }} />
													{t('dashboard.fuelSupply')}
												</span>
												<span>
													{vehicle.currentFuelSupply || 0}L /{' '}
													{vehicle.fuelSupplyCapacity || 0}L (
													{getFuelSupplyPercentage(vehicle)}%)
												</span>
											</div>
											<div
												style={{
													width: '100%',
													height: '6px',
													background: 'var(--border-color)',
													borderRadius: '3px',
													overflow: 'hidden',
												}}
											>
												<div
													style={{
														width: `${getFuelSupplyPercentage(vehicle)}%`,
														height: '100%',
														background:
															getFuelSupplyPercentage(vehicle) > 75
																? 'var(--success)'
																: getFuelSupplyPercentage(vehicle) > 25
																? 'var(--warning)'
																: 'var(--error)',
													}}
												/>
											</div>
										</div>
									)}

									{/* Notes */}
									{vehicle.notes && (
										<div
											style={{
												fontSize: '12px',
												color: 'var(--drab-medium)',
												marginTop: '8px',
												fontStyle: 'italic',
											}}
										>
											{vehicle.notes}
										</div>
									)}
								</div>
							))}
							{vehicles.length === 0 && (
								<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
									{t('transport.noVehiclesRegistered')}
								</div>
							)}
						</div>
					) : (
						/* Desktop table view */
						<table className="table">
							<thead>
								<tr>
									<th>{t('transport.licensePlate')}</th>
									<th>{t('common.name')}</th>
									<th>{t('transport.type')}</th>
									<th>{t('transport.logPlt')}</th>
									<th>{t('common.status')}</th>
									<th>{t('transport.fuelLevel')}</th>
									<th>{t('transport.quickFuel')}</th>
									<th>{t('dashboard.fuelSupply')}</th>
									<th>{t('common.notes')}</th>
									<th>{t('common.actions')}</th>
								</tr>
							</thead>
							<tbody>
								{vehicles.map(vehicle => (
									<tr
										key={vehicle.id}
										style={{ opacity: vehicle.isFunctional ? 1 : 0.7 }}
									>
										<td>
											<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
												{vehicle.licensePlate}
											</strong>
										</td>
										<td>{vehicle.name}</td>
										<td>{vehicle.vehicleType}</td>
										<td>
											{vehicle.isLogisticPlatoon && (
												<span
													style={{
														fontSize: '11px',
														padding: '3px 8px',
														background: 'var(--olive-dark)',
														color: 'white',
														borderRadius: '4px',
														fontWeight: 'bold',
														display: 'inline-block',
													}}
												>
													LOG PLT
												</span>
											)}
										</td>
										<td>
											<button
												className={`status ${
													vehicle.isFunctional
														? 'status-operational'
														: 'status-repair'
												}`}
												onClick={() =>
													toggleVehicleFunctional(vehicle.id, !vehicle.isFunctional)
												}
												style={{
													border: 'none',
													cursor: 'pointer',
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
												}}
											>
												{vehicle.isFunctional ? (
													<CheckCircle size={12} />
												) : (
													<Wrench size={12} />
												)}
												{vehicle.isFunctional
													? t('transport.operational')
													: t('transport.inRepair')}
											</button>
										</td>
										<td>
											<div>
												<div style={{ fontSize: '12px', marginBottom: '4px' }}>
													{vehicle.currentFuel}L / {vehicle.fuelCapacity}L (
													{getFuelPercentage(vehicle)}%)
												</div>
												<div
													style={{
														width: '100px',
														height: '8px',
														background: 'var(--border-color)',
														borderRadius: '4px',
														overflow: 'hidden',
													}}
												>
													<div
														style={{
															width: `${getFuelPercentage(vehicle)}%`,
															height: '100%',
															background:
																getFuelPercentage(vehicle) > 75
																	? 'var(--success)'
																	: getFuelPercentage(vehicle) > 25
																	? 'var(--warning)'
																	: 'var(--error)',
															transition: 'width 0.3s ease',
														}}
													/>
												</div>
											</div>
										</td>
										<td>
											<div
												style={{ display: 'flex', gap: '4px', alignItems: 'center' }}
											>
												<Fuel size={12} />
												<input
													type="number"
													style={{
														width: '60px',
														padding: '2px 4px',
														fontSize: '12px',
														border: '1px solid var(--border-color)',
														borderRadius: '4px',
													}}
													placeholder={t('transport.level')}
													max={vehicle.fuelCapacity}
													onBlur={e => {
														const value = parseFloat(e.target.value);
														if (value >= 0 && value <= vehicle.fuelCapacity) {
															updateFuelLevel(vehicle.id, value);
															e.target.value = '';
														}
													}}
													onKeyPress={e => {
														if (e.key === 'Enter') {
															e.currentTarget.blur();
														}
													}}
												/>
											</div>
										</td>
										<td>
											{vehicle.isFuelTanker ? (
												<div>
													<div style={{ fontSize: '12px', marginBottom: '4px' }}>
														{vehicle.currentFuelSupply || 0}L /{' '}
														{vehicle.fuelSupplyCapacity || 0}L (
														{getFuelSupplyPercentage(vehicle)}%)
													</div>
													<div
														style={{
															width: '100px',
															height: '8px',
															background: 'var(--border-color)',
															borderRadius: '4px',
															overflow: 'hidden',
														}}
													>
														<div
															style={{
																width: `${getFuelSupplyPercentage(vehicle)}%`,
																height: '100%',
																background:
																	getFuelSupplyPercentage(vehicle) > 75
																		? 'var(--success)'
																		: getFuelSupplyPercentage(vehicle) > 25
																		? 'var(--warning)'
																		: 'var(--error)',
																transition: 'width 0.3s ease',
															}}
														/>
													</div>
												</div>
											) : (
												<span style={{ opacity: 0.5 }}>-</span>
											)}
										</td>
										<td>
											{vehicle.notes ? (
												<div style={{ fontSize: '12px', maxWidth: '150px' }}>
													{vehicle.notes}
												</div>
											) : (
												<span style={{ opacity: 0.5 }}>-</span>
											)}
										</td>
										<td>
											<div style={{ display: 'flex', gap: '8px' }}>
												<button
													className="btn btn-small btn-secondary"
													onClick={() => editVehicle(vehicle)}
												>
													<Edit2 size={12} />
												</button>
												<button
													className="btn btn-small btn-danger"
													onClick={() => deleteVehicle(vehicle.id)}
												>
													<Trash2 size={12} />
												</button>
											</div>
										</td>
									</tr>
								))}
								{vehicles.length === 0 && (
									<tr>
										<td
											colSpan={10}
											style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}
										>
											{t('transport.noVehiclesRegistered')}
										</td>
									</tr>
								)}
							</tbody>
						</table>
					)}
				</div>
			)}

			{/* Trailers Table */}
			{activeTab === 'trailers' && (
				<div className="card">
					<div className="card-header">
						<h2 className="card-title">{t('transport.trailerFleet')}</h2>
					</div>

					{/* Mobile card view */}
					{isMobile ? (
						<div
							style={{
								display: 'flex',
								flexDirection: 'column',
								gap: '12px',
								padding: '12px',
							}}
						>
							{trailers.map(trailer => (
								<div
									key={trailer.id}
									style={{
										background: 'var(--cream)',
										border: '1px solid var(--drab-light)',
										borderRadius: '8px',
										padding: '12px',
										opacity: trailer.isFunctional ? 1 : 0.7,
									}}
								>
									{/* Header row */}
									<div
										style={{
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'flex-start',
											marginBottom: '8px',
										}}
									>
										<div>
											<div
												style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
											>
												{trailer.trailerType === 'FUEL_TANKER' && (
													<Droplets size={14} color="var(--success)" />
												)}
												<strong
													style={{ fontFamily: 'monospace', fontSize: '14px' }}
												>
													{trailer.licensePlate}
												</strong>
											</div>
											<div style={{ fontSize: '13px', color: 'var(--drab-medium)' }}>
												{trailer.name} • {getTrailerTypeDisplay(trailer)}
											</div>
										</div>
										<div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
											<button
												className="btn btn-small btn-secondary"
												onClick={() => openAvailabilityCheck(trailer)}
												title={t('transport.checkAvailability')}
												style={{ padding: '6px 8px' }}
											>
												<Search size={14} />
											</button>
											<button
												className="btn btn-small btn-secondary"
												onClick={() => editTrailer(trailer)}
												style={{ padding: '6px 8px' }}
											>
												<Edit2 size={14} />
											</button>
											<button
												className="btn btn-small btn-danger"
												onClick={() => deleteTrailer(trailer.id)}
												style={{ padding: '6px 8px' }}
											>
												<Trash2 size={14} />
											</button>
										</div>
									</div>

									{/* Status row */}
									<div
										style={{
											display: 'flex',
											gap: '8px',
											marginBottom: '8px',
											flexWrap: 'wrap',
										}}
									>
										<button
											className={`status ${
												trailer.isFunctional ? 'status-operational' : 'status-repair'
											}`}
											onClick={() =>
												toggleTrailerFunctional(trailer.id, !trailer.isFunctional)
											}
											style={{
												border: 'none',
												cursor: 'pointer',
												display: 'flex',
												alignItems: 'center',
												gap: '4px',
											}}
										>
											{trailer.isFunctional ? (
												<CheckCircle size={12} />
											) : (
												<Wrench size={12} />
											)}
											{trailer.isFunctional
												? t('transport.operational')
												: t('transport.inRepair')}
										</button>
										{trailer.isLogisticPlatoon && (
											<span
												style={{
													fontSize: '11px',
													padding: '3px 8px',
													background: 'var(--olive-dark)',
													color: 'white',
													borderRadius: '4px',
													fontWeight: 'bold',
												}}
											>
												LOG PLT
											</span>
										)}
									</div>

									{/* Fuel info for tankers */}
									{trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity && (
										<div style={{ marginBottom: '8px' }}>
											<div
												style={{
													fontSize: '12px',
													marginBottom: '4px',
													display: 'flex',
													justifyContent: 'space-between',
													alignItems: 'center',
												}}
											>
												<span>
													<Droplets size={12} style={{ marginRight: '4px' }} />
													{t('transport.fuelLevel')}
												</span>
												<span>
													{trailer.currentFuel || 0}L / {trailer.fuelCapacity}L (
													{getTankerFuelPercentage(trailer)}%)
												</span>
											</div>
											<div
												style={{
													width: '100%',
													height: '8px',
													background: 'var(--border-color)',
													borderRadius: '4px',
													overflow: 'hidden',
												}}
											>
												<div
													style={{
														width: `${getTankerFuelPercentage(trailer)}%`,
														height: '100%',
														background:
															getTankerFuelPercentage(trailer) > 75
																? 'var(--success)'
																: getTankerFuelPercentage(trailer) > 25
																? 'var(--warning)'
																: 'var(--error)',
														transition: 'width 0.3s ease',
													}}
												/>
											</div>
											<div
												style={{
													display: 'flex',
													alignItems: 'center',
													gap: '8px',
													marginTop: '8px',
												}}
											>
												<span style={{ fontSize: '12px' }}>
													{t('transport.quickUpdate')}:
												</span>
												<input
													type="number"
													style={{
														width: '80px',
														padding: '4px 8px',
														fontSize: '12px',
														border: '1px solid var(--border-color)',
														borderRadius: '4px',
													}}
													placeholder="L"
													max={trailer.fuelCapacity}
													onBlur={e => {
														const value = parseFloat(e.target.value);
														if (value >= 0 && value <= trailer.fuelCapacity!) {
															updateTankerFuelLevel(trailer.id, value);
															e.target.value = '';
														}
													}}
													onKeyPress={e => {
														if (e.key === 'Enter') e.currentTarget.blur();
													}}
												/>
											</div>
										</div>
									)}

									{/* Notes */}
									{trailer.notes && (
										<div
											style={{
												fontSize: '12px',
												color: 'var(--drab-medium)',
												marginTop: '8px',
												fontStyle: 'italic',
											}}
										>
											{trailer.notes}
										</div>
									)}
								</div>
							))}
							{trailers.length === 0 && (
								<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
									{t('transport.noTrailersRegistered')}
								</div>
							)}
						</div>
					) : (
						/* Desktop table view */
						<table className="table">
							<thead>
								<tr>
									<th>{t('transport.licensePlate')}</th>
									<th>{t('common.name')}</th>
									<th>{t('transport.type')}</th>
									<th>{t('transport.logPlt')}</th>
									<th>{t('common.status')}</th>
									<th>{t('transport.fuelLevel')}</th>
									<th>{t('transport.quickUpdate')}</th>
									<th>{t('common.notes')}</th>
									<th>{t('common.actions')}</th>
								</tr>
							</thead>
							<tbody>
								{trailers.map(trailer => (
									<tr
										key={trailer.id}
										style={{ opacity: trailer.isFunctional ? 1 : 0.7 }}
									>
										<td>
											<strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
												{trailer.licensePlate}
											</strong>
										</td>
										<td>
											<div
												style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
											>
												{trailer.trailerType === 'FUEL_TANKER' && (
													<Droplets size={14} color="var(--success)" />
												)}
												{trailer.name}
											</div>
										</td>
										<td>{getTrailerTypeDisplay(trailer)}</td>
										<td>
											{trailer.isLogisticPlatoon && (
												<span
													style={{
														fontSize: '11px',
														padding: '3px 8px',
														background: 'var(--olive-dark)',
														color: 'white',
														borderRadius: '4px',
														fontWeight: 'bold',
														display: 'inline-block',
													}}
												>
													LOG PLT
												</span>
											)}
										</td>
										<td>
											<button
												className={`status ${
													trailer.isFunctional
														? 'status-operational'
														: 'status-repair'
												}`}
												onClick={() =>
													toggleTrailerFunctional(trailer.id, !trailer.isFunctional)
												}
												style={{
													border: 'none',
													cursor: 'pointer',
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
												}}
											>
												{trailer.isFunctional ? (
													<CheckCircle size={12} />
												) : (
													<Wrench size={12} />
												)}
												{trailer.isFunctional
													? t('transport.operational')
													: t('transport.inRepair')}
											</button>
										</td>
										<td>
											{trailer.trailerType === 'FUEL_TANKER' &&
											trailer.fuelCapacity ? (
												<div>
													<div style={{ fontSize: '12px', marginBottom: '4px' }}>
														{trailer.currentFuel || 0}L / {trailer.fuelCapacity}L (
														{getTankerFuelPercentage(trailer)}%)
													</div>
													<div
														style={{
															width: '100px',
															height: '8px',
															background: 'var(--border-color)',
															borderRadius: '4px',
															overflow: 'hidden',
														}}
													>
														<div
															style={{
																width: `${getTankerFuelPercentage(trailer)}%`,
																height: '100%',
																background:
																	getTankerFuelPercentage(trailer) > 75
																		? 'var(--success)'
																		: getTankerFuelPercentage(trailer) > 25
																		? 'var(--warning)'
																		: 'var(--error)',
																transition: 'width 0.3s ease',
															}}
														/>
													</div>
												</div>
											) : (
												<span style={{ opacity: 0.5 }}>N/A</span>
											)}
										</td>
										<td>
											{trailer.trailerType === 'FUEL_TANKER' &&
												trailer.fuelCapacity && (
													<div
														style={{
															display: 'flex',
															gap: '4px',
															alignItems: 'center',
														}}
													>
														<Droplets size={12} color="var(--success)" />
														<input
															type="number"
															style={{
																width: '70px',
																padding: '2px 4px',
																fontSize: '12px',
																border: '1px solid var(--border-color)',
																borderRadius: '4px',
															}}
															placeholder={t('common.liters')}
															max={trailer.fuelCapacity}
															onBlur={e => {
																const value = parseFloat(e.target.value);
																if (value >= 0 && value <= trailer.fuelCapacity!) {
																	updateTankerFuelLevel(trailer.id, value);
																	e.target.value = '';
																}
															}}
															onKeyPress={e => {
																if (e.key === 'Enter') {
																	e.currentTarget.blur();
																}
															}}
														/>
													</div>
												)}
										</td>
										<td>
											{trailer.notes ? (
												<div style={{ fontSize: '12px', maxWidth: '200px' }}>
													{trailer.notes}
												</div>
											) : (
												<span style={{ opacity: 0.5 }}>-</span>
											)}
										</td>
										<td>
											<div style={{ display: 'flex', gap: '8px' }}>
												<button
													className="btn btn-small btn-secondary"
													onClick={() => openAvailabilityCheck(trailer)}
													title={t('transport.checkAvailability')}
												>
													<Search size={12} />
												</button>
												<button
													className="btn btn-small btn-secondary"
													onClick={() => editTrailer(trailer)}
												>
													<Edit2 size={12} />
												</button>
												<button
													className="btn btn-small btn-danger"
													onClick={() => deleteTrailer(trailer.id)}
												>
													<Trash2 size={12} />
												</button>
											</div>
										</td>
									</tr>
								))}
								{trailers.length === 0 && (
									<tr>
										<td
											colSpan={9}
											style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}
										>
											{t('transport.noTrailersRegistered')}
										</td>
									</tr>
								)}
							</tbody>
						</table>
					)}
				</div>
			)}

			{/* Bookings Tab */}
			{activeTab === 'bookings' && (
				<div className="card">
					<div
						className="card-header"
						style={{
							display: 'flex',
							justifyContent: 'space-between',
							alignItems: 'center',
						}}
					>
						<h2 className="card-title">
							<CalendarCheck size={20} style={{ marginRight: '8px' }} />
							{t('transport.allBookings')}
						</h2>
						<div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '16px',
									marginRight: '16px',
									fontSize: '12px',
								}}
							>
								<span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									<span
										style={{
											width: '12px',
											height: '12px',
											borderRadius: '2px',
											background: '#4d81b4',
										}}
									></span>
									Vehicle
								</span>
								<span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									<span
										style={{
											width: '12px',
											height: '12px',
											borderRadius: '2px',
											background: 'var(--olive-dark)',
										}}
									></span>
									Vehicle (Log Plt)
								</span>
								<span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
									<span
										style={{
											width: '12px',
											height: '12px',
											borderRadius: '2px',
											background: '#8b5a2b',
										}}
									></span>
									Trailer
								</span>
							</div>
							<input
								type="month"
								className="form-input"
								value={selectedBookingMonth}
								onChange={e => setSelectedBookingMonth(e.target.value)}
								style={{ width: '180px' }}
							/>
							<button className="btn btn-primary" onClick={() => openBookingModal()}>
								<Plus size={16} /> {t('transport.newBooking')}
							</button>
						</div>
					</div>

					{/* Calendar Grid */}
					<div style={{ marginTop: '20px' }}>
						{(() => {
							const [year, month] = selectedBookingMonth.split('-').map(Number);
							const firstDay = new Date(year, month - 1, 1);
							const lastDay = new Date(year, month, 0);
							const daysInMonth = lastDay.getDate();
							const startDayOfWeek = firstDay.getDay() || 7; // Monday = 1, Sunday = 7

							const days = [];
							// Add empty cells for days before the first of the month
							for (let i = 1; i < startDayOfWeek; i++) {
								days.push(null);
							}
							// Add days of the month
							for (let d = 1; d <= daysInMonth; d++) {
								days.push(d);
							}

							// Combined bookings with type identifier
							type CombinedBooking =
								| (VehicleBooking & { type: 'vehicle' })
								| (TrailerBooking & { type: 'trailer' });

							const getAllBookingsForDay = (day: number): CombinedBooking[] => {
								const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(
									day
								).padStart(2, '0')}`;

								const vehicleBookingsForDay: CombinedBooking[] = allBookings
									.filter(booking => {
										const start = booking.startDate.split('T')[0];
										const end = booking.endDate.split('T')[0];
										return dateStr >= start && dateStr <= end;
									})
									.map(b => ({ ...b, type: 'vehicle' as const }));

								const trailerBookingsForDay: CombinedBooking[] = allTrailerBookings
									.filter(booking => {
										const start = booking.startDate.split('T')[0];
										const end = booking.endDate.split('T')[0];
										return dateStr >= start && dateStr <= end;
									})
									.map(b => ({ ...b, type: 'trailer' as const }));

								return [...vehicleBookingsForDay, ...trailerBookingsForDay];
							};

							return (
								<div>
									{/* Mobile: List View */}
									{isMobile ? (
										<div
											style={{
												display: 'flex',
												flexDirection: 'column',
												gap: '8px',
											}}
										>
											<div
												style={{
													background: 'var(--olive-dark)',
													color: 'white',
													padding: '12px',
													borderRadius: '8px',
													fontWeight: '600',
													textAlign: 'center',
												}}
											>
												{new Date(year, month - 1, 1).toLocaleDateString(
													getCurrentLocale(),
													{
														month: 'long',
														year: 'numeric',
													}
												)}
											</div>
											{days.filter(
												d => d !== null && getAllBookingsForDay(d).length > 0
											).length === 0 ? (
												<div
													style={{
														padding: '20px',
														textAlign: 'center',
														color: 'var(--text-muted)',
														background: 'var(--bg-secondary)',
														borderRadius: '8px',
													}}
												>
													{t('transport.noBookingsThisMonth')}
												</div>
											) : (
												days
													.filter(d => d !== null)
													.map(day => {
														if (day === null) return null;
														const dayBookings = getAllBookingsForDay(day);
														if (dayBookings.length === 0) return null;

														const isToday =
															new Date().toISOString().split('T')[0] ===
															`${year}-${String(month).padStart(2, '0')}-${String(
																day
															).padStart(2, '0')}`;

														return (
															<div
																key={day}
																style={{
																	background: isToday
																		? 'rgba(85, 107, 47, 0.1)'
																		: 'white',
																	border: isToday
																		? '2px solid var(--olive-dark)'
																		: '1px solid var(--border-color)',
																	borderRadius: '8px',
																	overflow: 'hidden',
																}}
															>
																<div
																	style={{
																		padding: '10px 12px',
																		background: isToday
																			? 'var(--olive-dark)'
																			: 'var(--bg-secondary)',
																		color: isToday ? 'white' : 'inherit',
																		fontWeight: '600',
																		fontSize: '14px',
																	}}
																>
																	{new Date(year, month - 1, day).toLocaleDateString(
																		getCurrentLocale(),
																		{
																			weekday: 'short',
																			day: '2-digit',
																			month: 'short',
																		}
																	)}
																	<span
																		style={{
																			marginLeft: '8px',
																			fontSize: '12px',
																			fontWeight: '500',
																			padding: '2px 6px',
																			background: isToday
																				? 'rgba(255,255,255,0.2)'
																				: 'var(--olive-dark)',
																			color: 'white',
																			borderRadius: '4px',
																		}}
																	>
																		{dayBookings.length}{' '}
																		{dayBookings.length === 1
																			? 'booking'
																			: 'bookings'}
																	</span>
																</div>
																<div
																	style={{
																		padding: '8px',
																		display: 'flex',
																		flexDirection: 'column',
																		gap: '6px',
																	}}
																>
																	{dayBookings.map(booking => {
																		const isVehicle = booking.type === 'vehicle';
																		const vehicle = isVehicle
																			? vehicles.find(
																					v =>
																						v.id ===
																						(
																							booking as VehicleBooking & {
																								type: 'vehicle';
																							}
																						).vehicleId
																			  )
																			: null;
																		const trailer = !isVehicle
																			? trailers.find(
																					t =>
																						t.id ===
																						(
																							booking as TrailerBooking & {
																								type: 'trailer';
																							}
																						).trailerId
																			  )
																			: null;

																		return (
																			<div
																				key={`${booking.type}-${booking.id}`}
																				onClick={() => {
																					if (isVehicle) {
																						openBookingModal(
																							undefined,
																							undefined,
																							booking as VehicleBooking
																						);
																					} else {
																						openTrailerBookingModal(
																							undefined,
																							booking as TrailerBooking
																						);
																					}
																				}}
																				style={{
																					display: 'flex',
																					alignItems: 'center',
																					gap: '8px',
																					padding: '8px 10px',
																					background: isVehicle
																						? vehicle?.isLogisticPlatoon
																							? 'var(--olive-dark)'
																							: '#4d81b4'
																						: '#8b5a2b',
																					color: 'white',
																					borderRadius: '6px',
																					cursor: 'pointer',
																					fontSize: '13px',
																				}}
																			>
																				{isVehicle ? (
																					<Truck size={14} />
																				) : (
																					<Caravan size={14} />
																				)}
																				<span style={{ fontWeight: '600' }}>
																					{isVehicle
																						? vehicle?.licensePlate
																						: trailer?.licensePlate}
																				</span>
																				<span style={{ opacity: 0.9 }}>
																					{booking.startTime}-{booking.endTime}
																				</span>
																			</div>
																		);
																	})}
																</div>
															</div>
														);
													})
											)}
										</div>
									) : (
										<>
											{/* Desktop: Calendar Header */}
											<div
												style={{
													display: 'grid',
													gridTemplateColumns: 'repeat(7, 1fr)',
													gap: '2px',
													marginBottom: '4px',
												}}
											>
												{[
													t('calendar.weekdaysShort.monday'),
													t('calendar.weekdaysShort.tuesday'),
													t('calendar.weekdaysShort.wednesday'),
													t('calendar.weekdaysShort.thursday'),
													t('calendar.weekdaysShort.friday'),
													t('calendar.weekdaysShort.saturday'),
													t('calendar.weekdaysShort.sunday'),
												].map(day => (
													<div
														key={day}
														style={{
															textAlign: 'center',
															fontWeight: 'bold',
															padding: '8px',
															background: 'var(--olive-dark)',
															color: 'white',
															fontSize: '12px',
														}}
													>
														{day}
													</div>
												))}
											</div>
											{/* Desktop: Calendar Body */}
											<div
												style={{
													display: 'grid',
													gridTemplateColumns: 'repeat(7, 1fr)',
													gap: '2px',
												}}
											>
												{days.map((day, idx) => {
													if (day === null) {
														return (
															<div
																key={`empty-${idx}`}
																style={{ minHeight: '100px', background: '#f5f5f5' }}
															/>
														);
													}
													const dayBookings = getAllBookingsForDay(day);
													const isToday =
														new Date().toISOString().split('T')[0] ===
														`${year}-${String(month).padStart(2, '0')}-${String(
															day
														).padStart(2, '0')}`;

													return (
														<div
															key={day}
															style={{
																minHeight: '100px',
																border: isToday
																	? '2px solid var(--olive-dark)'
																	: '1px solid var(--border-color)',
																padding: '4px',
																background: isToday
																	? 'rgba(85, 107, 47, 0.1)'
																	: 'white',
																overflow: 'hidden',
																cursor: 'pointer',
															}}
															onClick={() => {
																const dateStr = `${year}-${String(month).padStart(
																	2,
																	'0'
																)}-${String(day).padStart(2, '0')}`;
																setSelectedDay(
																	new Date(dateStr).toLocaleDateString(
																		getCurrentLocale(),
																		{
																			weekday: 'long',
																			day: '2-digit',
																			month: 'long',
																			year: 'numeric',
																		}
																	)
																);
																// Map the combined bookings with vehicle/trailer info
																const bookingsWithInfo = dayBookings.map(b => {
																	if (b.type === 'vehicle') {
																		return {
																			...b,
																			vehicle: vehicles.find(
																				v => v.id === b.vehicleId
																			),
																		};
																	} else {
																		return {
																			...b,
																			trailer: trailers.find(
																				t => t.id === b.trailerId
																			),
																		};
																	}
																});
																setSelectedDayBookings(
																	bookingsWithInfo as typeof selectedDayBookings
																);
																setShowDayBookingsModal(true);
															}}
														>
															<div
																style={{
																	fontWeight: isToday ? 'bold' : 'normal',
																	fontSize: '12px',
																	marginBottom: '4px',
																	color: isToday ? 'var(--olive-dark)' : 'inherit',
																}}
															>
																{day}
															</div>
															<div
																style={{
																	display: 'flex',
																	flexDirection: 'column',
																	gap: '2px',
																}}
															>
																{dayBookings.slice(0, 3).map(booking => {
																	if (booking.type === 'vehicle') {
																		const vehicleBooking =
																			booking as VehicleBooking & {
																				type: 'vehicle';
																			};
																		const vehicle = vehicles.find(
																			v => v.id === vehicleBooking.vehicleId
																		);
																		return (
																			<div
																				key={`v-${booking.id}`}
																				onClick={e => {
																					e.stopPropagation();
																					openBookingModal(
																						undefined,
																						undefined,
																						vehicleBooking
																					);
																				}}
																				style={{
																					fontSize: '10px',
																					padding: '2px 4px',
																					background: vehicle?.isLogisticPlatoon
																						? 'var(--olive-dark)'
																						: '#4d81b4',
																					color: 'white',
																					borderRadius: '2px',
																					cursor: 'pointer',
																					whiteSpace: 'nowrap',
																					overflow: 'hidden',
																					textOverflow: 'ellipsis',
																				}}
																				title={`${vehicle?.name || 'Unknown'}: ${
																					booking.startTime
																				}-${booking.endTime}`}
																			>
																				{vehicle?.licensePlate || 'Unknown'}{' '}
																				{booking.startTime}
																			</div>
																		);
																	} else {
																		const trailerBooking =
																			booking as TrailerBooking & {
																				type: 'trailer';
																			};
																		const trailer = trailers.find(
																			t => t.id === trailerBooking.trailerId
																		);
																		return (
																			<div
																				key={`t-${booking.id}`}
																				onClick={e => {
																					e.stopPropagation();
																					openTrailerBookingModal(
																						undefined,
																						trailerBooking
																					);
																				}}
																				style={{
																					fontSize: '10px',
																					padding: '2px 4px',
																					background: '#8b5a2b',
																					color: 'white',
																					borderRadius: '2px',
																					cursor: 'pointer',
																					whiteSpace: 'nowrap',
																					overflow: 'hidden',
																					textOverflow: 'ellipsis',
																				}}
																				title={`🚃 ${trailer?.name || 'Unknown'}: ${
																					booking.startTime
																				}-${booking.endTime}`}
																			>
																				🚃 {trailer?.licensePlate || 'Unknown'}{' '}
																				{booking.startTime}
																			</div>
																		);
																	}
																})}
																{dayBookings.length > 3 && (
																	<div
																		style={{
																			fontSize: '10px',
																			color: 'var(--text-muted)',
																		}}
																	>
																		+{dayBookings.length - 3} more
																	</div>
																)}
															</div>
														</div>
													);
												})}
											</div>
										</>
									)}
								</div>
							);
						})()}
					</div>

					{/* Check Availability Section */}
					<div style={{ marginTop: '32px' }}>
						<div
							style={{
								padding: '20px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
								border: '1px solid var(--border-color)',
							}}
						>
							<h3
								style={{
									marginBottom: '16px',
									fontSize: '16px',
									fontWeight: 'bold',
									display: 'flex',
									alignItems: 'center',
								}}
							>
								<Search size={18} style={{ marginRight: '8px' }} />
								{t('transport.checkVehicleTrailerAvailability')}
							</h3>

							<div
								style={{
									display: 'grid',
									gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr 1fr auto',
									gap: '12px',
									alignItems: 'end',
								}}
							>
								<div className="form-group" style={{ margin: 0 }}>
									<label className="form-label">{t('common.date')}</label>
									<input
										type="date"
										className="form-input"
										value={availabilityForm.startDate}
										onChange={e =>
											setAvailabilityForm(prev => ({
												...prev,
												startDate: e.target.value,
												endDate: e.target.value,
											}))
										}
									/>
								</div>
								<div className="form-group" style={{ margin: 0 }}>
									<label className="form-label">{t('transport.startTime')}</label>
									<input
										type="time"
										step="60"
										className="form-input"
										value={availabilityForm.startTime}
										onChange={e => {
											const newStartTime = e.target.value;
											setAvailabilityForm(prev => ({
												...prev,
												startTime: newStartTime,
											}));
											// Clear end time if it becomes invalid
											if (availabilityForm.endTime && newStartTime) {
												const startMinutes =
													parseInt(newStartTime.split(':')[0]) * 60 +
													parseInt(newStartTime.split(':')[1]);
												const endMinutes =
													parseInt(availabilityForm.endTime.split(':')[0]) * 60 +
													parseInt(availabilityForm.endTime.split(':')[1]);
												if (endMinutes <= startMinutes) {
													setAvailabilityForm(prev => ({
														...prev,
														startTime: newStartTime,
														endTime: '',
													}));
												}
											}
										}}
									/>
								</div>
								<div className="form-group" style={{ margin: 0 }}>
									<label className="form-label">{t('transport.endTime')}</label>
									<input
										type="time"
										step="60"
										className="form-input"
										value={availabilityForm.endTime}
										onChange={e => {
											const newEndTime = e.target.value;
											// Validate that end time is after start time
											if (newEndTime && availabilityForm.startTime) {
												const startMinutes =
													parseInt(availabilityForm.startTime.split(':')[0]) * 60 +
													parseInt(availabilityForm.startTime.split(':')[1]);
												const endMinutes =
													parseInt(newEndTime.split(':')[0]) * 60 +
													parseInt(newEndTime.split(':')[1]);
												if (endMinutes <= startMinutes) {
													alert(t('transport.endTimeAfterStartTime'));
													e.target.value = availabilityForm.endTime;
													return;
												}
											}
											setAvailabilityForm(prev => ({
												...prev,
												endTime: newEndTime,
											}));
										}}
									/>
								</div>
								<div className="form-group" style={{ margin: 0 }}>
									<label className="form-label">{t('common.show')}</label>
									<select
										className="form-select"
										value={availabilityForm.showAll || 'available'}
										onChange={e =>
											setAvailabilityForm(prev => ({
												...prev,
												showAll: e.target.value,
											}))
										}
									>
										<option value="available">{t('transport.availableOnly')}</option>
										<option value="all">{t('transport.allVehicles')}</option>
									</select>
								</div>
								<button
									className="btn btn-primary"
									onClick={() => {
										setAvailabilityForm(prev => ({
											...prev,
											timestamp: Date.now(),
										}));
									}}
									style={{ marginBottom: 0 }}
								>
									<Search size={16} style={{ marginRight: '6px' }} />
									{t('common.check')}
								</button>
							</div>

							{/* Results */}
							{availabilityForm.startDate &&
								availabilityForm.startTime &&
								availabilityForm.endTime &&
								availabilityForm.timestamp > 0 && (
									<div style={{ marginTop: '20px' }}>
										{(() => {
											const availableVehicles = getAvailableVehicles(
												availabilityForm.startDate,
												availabilityForm.startDate,
												availabilityForm.startTime,
												availabilityForm.endTime
											);
											const showingAll = availabilityForm.showAll === 'all';
											const displayVehicles = showingAll
												? vehicles.filter(v => v.isFunctional)
												: availableVehicles;

											return (
												<>
													<div
														style={{
															display: 'flex',
															justifyContent: 'space-between',
															alignItems: 'center',
															marginBottom: '12px',
															padding: '12px',
															background: 'var(--bg-primary)',
															borderRadius: '6px',
															border: '1px solid var(--border-color)',
														}}
													>
														<div>
															<strong>{availableVehicles.length}</strong> of{' '}
															<strong>
																{vehicles.filter(v => v.isFunctional).length}
															</strong>{' '}
															vehicles available
														</div>
														<div
															style={{
																fontSize: '13px',
																color: 'var(--text-muted)',
															}}
														>
															{new Date(
																availabilityForm.startDate
															).toLocaleDateString(getCurrentLocale())}{' '}
															• {availabilityForm.startTime} -{' '}
															{availabilityForm.endTime}
														</div>
													</div>
													<div
														style={{
															display: 'grid',
															gridTemplateColumns:
																'repeat(auto-fill, minmax(280px, 1fr))',
															gap: '12px',
															maxHeight: '400px',
															overflowY: 'auto',
															padding: '4px',
														}}
													>
														{displayVehicles.map(vehicle => {
															const isAvailable = availableVehicles.some(
																v => v.id === vehicle.id
															);
															const fuelPercent = vehicle.fuelCapacity
																? Math.round(
																		(vehicle.currentFuel / vehicle.fuelCapacity) *
																			100
																  )
																: 0;

															return (
																<div
																	key={vehicle.id}
																	style={{
																		padding: '12px',
																		border: `2px solid ${
																			isAvailable
																				? 'var(--success)'
																				: 'var(--danger)'
																		}`,
																		borderRadius: '8px',
																		background: isAvailable
																			? 'rgba(34, 197, 94, 0.05)'
																			: 'rgba(239, 68, 68, 0.05)',
																	}}
																>
																	<div
																		style={{
																			display: 'flex',
																			justifyContent: 'space-between',
																			alignItems: 'start',
																			marginBottom: '8px',
																		}}
																	>
																		<div
																			style={{
																				display: 'flex',
																				alignItems: 'center',
																				gap: '6px',
																			}}
																		>
																			{vehicle.isLogisticPlatoon && (
																				<Shield
																					size={14}
																					color="var(--olive-dark)"
																				/>
																			)}
																			<strong style={{ fontSize: '15px' }}>
																				{vehicle.name}
																			</strong>
																		</div>
																		<span
																			style={{
																				padding: '2px 8px',
																				borderRadius: '12px',
																				fontSize: '11px',
																				fontWeight: 'bold',
																				background: isAvailable
																					? 'var(--success)'
																					: 'var(--danger)',
																				color: 'white',
																			}}
																		>
																			{isAvailable ? 'AVAILABLE' : 'BOOKED'}
																		</span>
																	</div>
																	<div
																		style={{
																			fontSize: '13px',
																			color: 'var(--text-muted)',
																			fontFamily: 'monospace',
																			marginBottom: '8px',
																		}}
																	>
																		{vehicle.licensePlate}
																	</div>
																	<div
																		style={{
																			fontSize: '12px',
																			color: 'var(--text-secondary)',
																		}}
																	>
																		{vehicle.vehicleType}
																	</div>
																	<div
																		style={{
																			marginTop: '8px',
																			padding: '6px 8px',
																			background: 'var(--bg-primary)',
																			borderRadius: '4px',
																			fontSize: '12px',
																			display: 'flex',
																			justifyContent: 'space-between',
																		}}
																	>
																		<span>Fuel: {fuelPercent}%</span>
																	</div>
																	{!isAvailable && (
																		<div
																			style={{
																				marginTop: '8px',
																				fontSize: '11px',
																				color: 'var(--text-muted)',
																				fontStyle: 'italic',
																			}}
																		>
																			{(() => {
																				const conflicts = vehicle.bookings?.filter(
																					booking => {
																						if (booking.status !== 'ACTIVE')
																							return false;
																						const bookingStart =
																							booking.startDate.split('T')[0];
																						const bookingEnd =
																							booking.endDate.split('T')[0];
																						const hasDateOverlap = !(
																							availabilityForm.startDate >
																								bookingEnd ||
																							availabilityForm.startDate <
																								bookingStart
																						);
																						if (!hasDateOverlap) return false;
																						const requestStart =
																							parseInt(
																								availabilityForm.startTime.split(
																									':'
																								)[0]
																							) *
																								60 +
																							parseInt(
																								availabilityForm.startTime.split(
																									':'
																								)[1]
																							);
																						const requestEnd =
																							parseInt(
																								availabilityForm.endTime.split(
																									':'
																								)[0]
																							) *
																								60 +
																							parseInt(
																								availabilityForm.endTime.split(
																									':'
																								)[1]
																							);
																						const bookingStartMin =
																							parseInt(
																								booking.startTime.split(':')[0]
																							) *
																								60 +
																							parseInt(
																								booking.startTime.split(':')[1]
																							);
																						const bookingEndMin =
																							parseInt(
																								booking.endTime.split(':')[0]
																							) *
																								60 +
																							parseInt(
																								booking.endTime.split(':')[1]
																							);
																						return (
																							requestStart < bookingEndMin &&
																							requestEnd > bookingStartMin
																						);
																					}
																				);
																				return conflicts && conflicts.length > 0
																					? `Booked by ${conflicts[0].customName}`
																					: 'Booked';
																			})()}
																		</div>
																	)}
																</div>
															);
														})}
													</div>

													{/* Trailers Section */}
													{(() => {
														const availableTrailers = getAvailableTrailers(
															availabilityForm.startDate,
															availabilityForm.startDate,
															availabilityForm.startTime,
															availabilityForm.endTime
														);
														const displayTrailers = showingAll
															? trailers.filter(t => t.isFunctional)
															: availableTrailers;

														if (displayTrailers.length === 0) return null;

														return (
															<>
																<div
																	style={{
																		display: 'flex',
																		justifyContent: 'space-between',
																		alignItems: 'center',
																		marginTop: '20px',
																		marginBottom: '12px',
																		padding: '12px',
																		background: 'var(--bg-primary)',
																		borderRadius: '6px',
																		border: '1px solid var(--border-color)',
																	}}
																>
																	<div>
																		<strong>{availableTrailers.length}</strong> of{' '}
																		<strong>
																			{trailers.filter(t => t.isFunctional).length}
																		</strong>{' '}
																		trailers available
																	</div>
																</div>
																<div
																	style={{
																		display: 'grid',
																		gridTemplateColumns:
																			'repeat(auto-fill, minmax(280px, 1fr))',
																		gap: '12px',
																		maxHeight: '400px',
																		overflowY: 'auto',
																		padding: '4px',
																	}}
																>
																	{displayTrailers.map(trailer => {
																		const isAvailable = availableTrailers.some(
																			t => t.id === trailer.id
																		);

																		return (
																			<div
																				key={trailer.id}
																				style={{
																					padding: '12px',
																					border: `2px solid ${
																						isAvailable
																							? 'var(--success)'
																							: 'var(--danger)'
																					}`,
																					borderRadius: '8px',
																					background: isAvailable
																						? 'rgba(34, 197, 94, 0.05)'
																						: 'rgba(239, 68, 68, 0.05)',
																				}}
																			>
																				<div
																					style={{
																						display: 'flex',
																						justifyContent: 'space-between',
																						alignItems: 'start',
																						marginBottom: '8px',
																					}}
																				>
																					<div
																						style={{
																							display: 'flex',
																							alignItems: 'center',
																							gap: '6px',
																						}}
																					>
																						<strong style={{ fontSize: '15px' }}>
																							{trailer.name}
																						</strong>
																					</div>
																					<span
																						style={{
																							padding: '2px 8px',
																							borderRadius: '12px',
																							fontSize: '11px',
																							fontWeight: 'bold',
																							background: isAvailable
																								? 'var(--success)'
																								: 'var(--danger)',
																							color: 'white',
																						}}
																					>
																						{isAvailable ? 'AVAILABLE' : 'BOOKED'}
																					</span>
																				</div>
																				<div
																					style={{
																						fontSize: '13px',
																						color: 'var(--text-muted)',
																						fontFamily: 'monospace',
																						marginBottom: '8px',
																					}}
																				>
																					{trailer.licensePlate}
																				</div>
																				<div
																					style={{
																						fontSize: '12px',
																						color: 'var(--text-secondary)',
																					}}
																				>
																					{trailer.trailerType}
																					{trailer.customTrailerType &&
																						` - ${trailer.customTrailerType}`}
																				</div>
																				{!isAvailable && (
																					<div
																						style={{
																							marginTop: '8px',
																							fontSize: '11px',
																							color: 'var(--text-muted)',
																							fontStyle: 'italic',
																						}}
																					>
																						{(() => {
																							const conflicts =
																								trailer.bookings?.filter(booking => {
																									if (booking.status !== 'ACTIVE')
																										return false;
																									const bookingStart =
																										booking.startDate.split('T')[0];
																									const bookingEnd =
																										booking.endDate.split('T')[0];
																									const hasDateOverlap = !(
																										availabilityForm.startDate >
																											bookingEnd ||
																										availabilityForm.startDate <
																											bookingStart
																									);
																									if (!hasDateOverlap) return false;
																									const requestStart =
																										parseInt(
																											availabilityForm.startTime.split(
																												':'
																											)[0]
																										) *
																											60 +
																										parseInt(
																											availabilityForm.startTime.split(
																												':'
																											)[1]
																										);
																									const requestEnd =
																										parseInt(
																											availabilityForm.endTime.split(
																												':'
																											)[0]
																										) *
																											60 +
																										parseInt(
																											availabilityForm.endTime.split(
																												':'
																											)[1]
																										);
																									const bookingStartMin =
																										parseInt(
																											booking.startTime.split(':')[0]
																										) *
																											60 +
																										parseInt(
																											booking.startTime.split(':')[1]
																										);
																									const bookingEndMin =
																										parseInt(
																											booking.endTime.split(':')[0]
																										) *
																											60 +
																										parseInt(
																											booking.endTime.split(':')[1]
																										);
																									return (
																										requestStart < bookingEndMin &&
																										requestEnd > bookingStartMin
																									);
																								});
																							return conflicts &&
																								conflicts.length > 0
																								? `Booked by ${conflicts[0].customName}`
																								: 'Booked';
																						})()}
																					</div>
																				)}
																			</div>
																		);
																	})}
																</div>
															</>
														);
													})()}
												</>
											);
										})()}
									</div>
								)}
						</div>
					</div>

					{/* Upcoming Bookings List */}
					<div style={{ marginTop: '32px' }}>
						<h3
							style={{ marginBottom: '20px', fontSize: '18px', fontWeight: 'bold' }}
						>
							{t('transport.upcomingBookings')}
						</h3>
						{(() => {
							// Combine vehicle and trailer bookings
							const combinedBookings: (
								| (VehicleBooking & { type: 'vehicle' })
								| (TrailerBooking & { type: 'trailer' })
							)[] = [
								...allBookings.map(b => ({ ...b, type: 'vehicle' as const })),
								...allTrailerBookings.map(b => ({ ...b, type: 'trailer' as const })),
							].sort(
								(a, b) =>
									new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
							);

							if (combinedBookings.length === 0) {
								return (
									<p
										style={{
											color: 'var(--text-muted)',
											textAlign: 'center',
											padding: '40px 20px',
											background: 'var(--bg-secondary)',
											borderRadius: '8px',
											border: '1px dashed var(--border-color)',
										}}
									>
										{t('transport.noUpcomingBookings')}
									</p>
								);
							}

							return (
								<div
									style={{
										display: 'flex',
										flexDirection: 'column',
										gap: '12px',
										maxHeight: '520px',
										overflowY: 'auto',
										paddingRight: '8px',
									}}
								>
									{combinedBookings.map(booking => {
										const isVehicle = booking.type === 'vehicle';
										const vehicleBooking = isVehicle
											? (booking as VehicleBooking & { type: 'vehicle' })
											: null;
										const trailerBooking = !isVehicle
											? (booking as TrailerBooking & { type: 'trailer' })
											: null;
										const vehicle = isVehicle
											? vehicles.find(v => v.id === vehicleBooking?.vehicleId)
											: null;
										const trailer = !isVehicle
											? trailers.find(t => t.id === trailerBooking?.trailerId)
											: null;
										const bookerName = `${booking.customName}${
											booking.customUnit ? ` (${booking.customUnit})` : ''
										}`;
										const isMultiDay =
											booking.startDate.split('T')[0] !==
											booking.endDate.split('T')[0];

										return (
											<div
												key={`${booking.type}-${booking.id}`}
												style={{
													padding: isMobile ? '12px' : '16px',
													background: 'white',
													border: '1px solid var(--border-color)',
													borderLeft: `4px solid ${
														isVehicle
															? vehicle?.isLogisticPlatoon
																? 'var(--olive-dark)'
																: '#4d81b4'
															: '#8b5a2b'
													}`,
													borderRadius: '8px',
													display: isMobile ? 'flex' : 'grid',
													flexDirection: isMobile ? 'column' : undefined,
													gridTemplateColumns: isMobile
														? undefined
														: '200px 1fr 180px 140px auto',
													gap: isMobile ? '12px' : '16px',
													alignItems: isMobile ? undefined : 'center',
													transition: 'box-shadow 0.2s',
												}}
												onMouseEnter={e => {
													e.currentTarget.style.boxShadow =
														'0 2px 8px rgba(0,0,0,0.1)';
												}}
												onMouseLeave={e => {
													e.currentTarget.style.boxShadow = 'none';
												}}
											>
												{/* Mobile: Header row with vehicle/time */}
												{isMobile && (
													<div
														style={{
															display: 'flex',
															justifyContent: 'space-between',
															alignItems: 'flex-start',
														}}
													>
														<div
															style={{
																display: 'flex',
																alignItems: 'center',
																gap: '8px',
															}}
														>
															{isVehicle ? (
																<>
																	{vehicle?.isLogisticPlatoon && (
																		<Shield size={14} color="var(--olive-dark)" />
																	)}
																	<Truck size={14} />
																</>
															) : (
																<Caravan size={14} />
															)}
															<div>
																<div style={{ fontWeight: '600', fontSize: '14px' }}>
																	{isVehicle ? vehicle?.name : trailer?.name}
																</div>
																<div
																	style={{
																		fontFamily: 'monospace',
																		fontSize: '12px',
																		color: 'var(--text-muted)',
																	}}
																>
																	{isVehicle
																		? vehicle?.licensePlate
																		: trailer?.licensePlate}
																</div>
															</div>
														</div>
														<span
															style={{
																fontSize: '10px',
																padding: '2px 6px',
																background: isVehicle ? '#4d81b4' : '#8b5a2b',
																color: 'white',
																borderRadius: '4px',
															}}
														>
															{isVehicle
																? t('transport.vehicle')
																: t('transport.trailer')}
														</span>
													</div>
												)}

												{/* Mobile: Date/Time row */}
												{isMobile && (
													<div
														style={{
															display: 'flex',
															justifyContent: 'space-between',
															padding: '8px',
															background: 'var(--bg-secondary)',
															borderRadius: '4px',
															fontSize: '13px',
														}}
													>
														<div>
															{isMultiDay ? (
																<>
																	<div>
																		{new Date(booking.startDate).toLocaleDateString(
																			getCurrentLocale()
																		)}
																	</div>
																	<div style={{ color: 'var(--text-muted)' }}>
																		{t('common.to')}{' '}
																		{new Date(booking.endDate).toLocaleDateString(
																			getCurrentLocale()
																		)}
																	</div>
																</>
															) : (
																new Date(booking.startDate).toLocaleDateString(
																	getCurrentLocale(),
																	{
																		weekday: 'short',
																		day: '2-digit',
																		month: '2-digit',
																	}
																)
															)}
														</div>
														<div
															style={{
																fontFamily: 'monospace',
																fontWeight: '600',
																color: 'var(--olive-dark)',
															}}
														>
															{booking.startTime} - {booking.endTime}
														</div>
													</div>
												)}

												{/* Mobile: Booking info */}
												{isMobile && (
													<div style={{ fontSize: '13px' }}>
														<strong>{t('transport.bookedBy')}:</strong> {bookerName}
														{booking.purpose && (
															<div
																style={{
																	color: 'var(--text-muted)',
																	fontStyle: 'italic',
																	marginTop: '4px',
																}}
															>
																{booking.purpose}
															</div>
														)}
													</div>
												)}

												{/* Mobile: Actions */}
												{isMobile && (
													<div
														style={{
															display: 'flex',
															gap: '8px',
															justifyContent: 'flex-end',
														}}
													>
														<button
															className="btn btn-small btn-secondary"
															onClick={() => {
																if (isVehicle && vehicleBooking) {
																	openBookingModal(
																		undefined,
																		undefined,
																		vehicleBooking
																	);
																} else if (trailerBooking) {
																	openTrailerBookingModal(undefined, trailerBooking);
																}
															}}
															style={{ padding: '8px 12px' }}
															title={t('transport.editBooking')}
														>
															<Edit2 size={16} />
														</button>
														<button
															className="btn btn-small btn-danger"
															onClick={() => {
																if (isVehicle) {
																	deleteBooking(booking.id);
																} else {
																	deleteTrailerBooking(booking.id);
																}
															}}
															style={{ padding: '8px 12px' }}
															title={t('transport.deleteBooking')}
														>
															<Trash2 size={16} />
														</button>
													</div>
												)}

												{/* Desktop: Vehicle/Trailer Info */}
												{!isMobile && (
													<div
														style={{
															display: 'flex',
															flexDirection: 'column',
															gap: '4px',
														}}
													>
														<div
															style={{
																display: 'flex',
																alignItems: 'center',
																gap: '6px',
															}}
														>
															{isVehicle ? (
																<>
																	{vehicle?.isLogisticPlatoon && (
																		<Shield size={16} color="var(--olive-dark)" />
																	)}
																	<Truck size={16} />
																	<strong style={{ fontSize: '15px' }}>
																		{vehicle?.name || 'Unknown'}
																	</strong>
																</>
															) : (
																<>
																	<Caravan size={16} />
																	<strong style={{ fontSize: '15px' }}>
																		{trailer?.name || 'Unknown'}
																	</strong>
																</>
															)}
														</div>
														<span
															style={{
																color: 'var(--text-muted)',
																fontFamily: 'monospace',
																fontSize: '13px',
															}}
														>
															{isVehicle
																? vehicle?.licensePlate
																: trailer?.licensePlate}
														</span>
														<span
															style={{
																fontSize: '10px',
																padding: '2px 6px',
																background: isVehicle ? '#4d81b4' : '#8b5a2b',
																color: 'white',
																borderRadius: '4px',
																width: 'fit-content',
															}}
														>
															{isVehicle
																? t('transport.vehicle')
																: t('transport.trailer')}
														</span>
													</div>
												)}

												{/* Desktop: Booking Info */}
												{!isMobile && (
													<div
														style={{
															display: 'flex',
															flexDirection: 'column',
															gap: '4px',
														}}
													>
														<div
															style={{
																fontSize: '14px',
																color: 'var(--text-secondary)',
															}}
														>
															<strong>{t('transport.bookedBy')}:</strong>{' '}
															{bookerName}
														</div>
														{booking.purpose && (
															<div
																style={{
																	fontSize: '13px',
																	color: 'var(--text-muted)',
																	fontStyle: 'italic',
																}}
															>
																{booking.purpose}
															</div>
														)}
													</div>
												)}

												{/* Desktop: Date */}
												{!isMobile && (
													<div
														style={{
															display: 'flex',
															flexDirection: 'column',
															gap: '2px',
														}}
													>
														<div style={{ fontSize: '14px', fontWeight: '500' }}>
															{isMultiDay ? (
																<>
																	<div>
																		{new Date(booking.startDate).toLocaleDateString(
																			getCurrentLocale()
																		)}
																	</div>
																	<div style={{ color: 'var(--text-muted)' }}>
																		{t('common.to')}{' '}
																		{new Date(booking.endDate).toLocaleDateString(
																			getCurrentLocale()
																		)}
																	</div>
																</>
															) : (
																new Date(booking.startDate).toLocaleDateString(
																	getCurrentLocale(),
																	{
																		weekday: 'short',
																		day: '2-digit',
																		month: '2-digit',
																		year: 'numeric',
																	}
																)
															)}
														</div>
													</div>
												)}

												{/* Desktop: Time */}
												{!isMobile && (
													<div
														style={{
															fontSize: '14px',
															fontFamily: 'monospace',
															fontWeight: '500',
															color: 'var(--olive-dark)',
														}}
													>
														{booking.startTime} - {booking.endTime}
													</div>
												)}

												{/* Desktop: Actions */}
												{!isMobile && (
													<div
														style={{
															display: 'flex',
															gap: '8px',
															justifyContent: 'flex-end',
														}}
													>
														<button
															className="btn btn-small btn-secondary"
															onClick={() => {
																if (isVehicle && vehicleBooking) {
																	openBookingModal(
																		undefined,
																		undefined,
																		vehicleBooking
																	);
																} else if (trailerBooking) {
																	openTrailerBookingModal(undefined, trailerBooking);
																}
															}}
															style={{ padding: '8px 12px' }}
															title={t('transport.editBooking')}
														>
															<Edit2 size={16} />
														</button>
														<button
															className="btn btn-small btn-danger"
															onClick={() => {
																if (isVehicle) {
																	deleteBooking(booking.id);
																} else {
																	deleteTrailerBooking(booking.id);
																}
															}}
															style={{ padding: '8px 12px' }}
															title={t('transport.deleteBooking')}
														>
															<Trash2 size={16} />
														</button>
													</div>
												)}
											</div>
										);
									})}
								</div>
							);
						})()}
					</div>
				</div>
			)}

			{/* Activity Log Tab */}
			{activeTab === 'activity' && (
				<div className="card" style={{ height: '600px' }}>
					<ActivityLogViewer
						moduleFilter="TRANSPORT"
						showFilters={false}
						limit={50}
						title={t('transport.transportActivity')}
						compact={false}
					/>
				</div>
			)}

			{/* Vehicles needing attention */}
			{activeTab !== 'activity' &&
				vehicles.filter(v => !v.isFunctional || getFuelPercentage(v) < 25).length >
					0 && (
					<div
						className="card"
						style={{ marginTop: '20px', borderLeft: '4px solid var(--warning)' }}
					>
						<div className="card-header">
							<h2
								className="card-title"
								style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
							>
								<AlertTriangle color="var(--warning)" size={20} />
								{t('transport.vehiclesRequiringAttention')}
							</h2>
						</div>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
								gap: '16px',
							}}
						>
							{vehicles
								.filter(v => !v.isFunctional || getFuelPercentage(v) < 25)
								.map(vehicle => (
									<div
										key={vehicle.id}
										style={{
											padding: '12px',
											background: 'var(--bg-secondary)',
											borderRadius: '8px',
											border: '1px solid var(--border-color)',
										}}
									>
										<div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
											{vehicle.name}
										</div>
										<div style={{ fontSize: '12px', fontFamily: 'monospace' }}>
											{vehicle.licensePlate}
										</div>
										{!vehicle.isFunctional && (
											<div
												style={{
													color: 'var(--error)',
													fontSize: '12px',
													marginTop: '8px',
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
												}}
											>
												<Wrench size={12} /> {t('transport.inRepairSection')}
											</div>
										)}
										{vehicle.isFunctional && getFuelPercentage(vehicle) < 25 && (
											<div
												style={{
													color: 'var(--warning)',
													fontSize: '12px',
													marginTop: '8px',
													display: 'flex',
													alignItems: 'center',
													gap: '4px',
												}}
											>
												<Fuel size={12} /> {t('transport.lowFuel')} (
												{getFuelPercentage(vehicle)}%)
											</div>
										)}
									</div>
								))}
						</div>
					</div>
				)}

			{/* Assignment Modal */}
			{showAssignModal && assigningItem && (
				<div
					style={{
						position: 'fixed',
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						background: 'rgba(0,0,0,0.6)',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						zIndex: 1000,
					}}
				>
					<div
						className="card"
						style={{
							width: '450px',
							maxHeight: '90vh',
							overflow: 'auto',
							boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
						}}
					>
						<div
							className="card-header"
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'center',
								borderBottom: '1px solid var(--border-color)',
								paddingBottom: '12px',
							}}
						>
							<h2
								className="card-title"
								style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
							>
								<Link size={20} color="var(--olive-dark)" />
								{t('transport.assignItem', {
									type:
										assigningItem.type === 'vehicle'
											? t('transport.vehicle')
											: t('transport.trailer'),
								})}
							</h2>
							<button
								className="btn btn-small btn-secondary"
								onClick={closeAssignModal}
								style={{ padding: '4px 8px' }}
							>
								✕
							</button>
						</div>

						{/* Item Info */}
						<div
							style={{
								padding: '12px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
								marginBottom: '20px',
							}}
						>
							<div style={{ fontWeight: 'bold' }}>
								{assigningItem.type === 'vehicle'
									? (assigningItem.item as Vehicle).name
									: (assigningItem.item as Trailer).name}
							</div>
							<div
								style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}
							>
								{assigningItem.item.licensePlate}
							</div>
						</div>

						{/* Assignment Type Tabs */}
						<div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
							<button
								className={`btn ${
									assignmentType === 'personnel' ? 'btn-primary' : 'btn-secondary'
								}`}
								onClick={() => setAssignmentType('personnel')}
								style={{ flex: 1 }}
							>
								<User size={16} style={{ marginRight: '8px' }} />
								{t('transport.fromPersonnel')}
							</button>
							<button
								className={`btn ${
									assignmentType === 'custom' ? 'btn-primary' : 'btn-secondary'
								}`}
								onClick={() => setAssignmentType('custom')}
								style={{ flex: 1 }}
							>
								<UserX size={16} style={{ marginRight: '8px' }} />
								{t('transport.customDriver')}
							</button>
						</div>

						{/* Personnel Selection */}
						{assignmentType === 'personnel' && (
							<div className="form-group">
								<label className="form-label">
									{t('transport.selectPersonnel')}
								</label>
								<select
									className="form-select"
									value={selectedPersonnelId}
									onChange={e => setSelectedPersonnelId(e.target.value)}
								>
									<option value="">-- {t('transport.selectAPerson')} --</option>
									{personnel
										.filter(
											p =>
												p.function === 'HEAVY_VEHICLE_DRIVER' ||
												p.function === 'LOGISTICS_HANDLER'
										)
										.map(person => (
											<option key={person.id} value={person.id}>
												{getRankAbbr(person.rank, t)} {person.firstName}{' '}
												{person.lastName}
											</option>
										))}
									{personnel.filter(
										p =>
											p.function !== 'HEAVY_VEHICLE_DRIVER' &&
											p.function !== 'LOGISTICS_HANDLER'
									).length > 0 && (
										<optgroup label="Other Personnel">
											{personnel
												.filter(
													p =>
														p.function !== 'HEAVY_VEHICLE_DRIVER' &&
														p.function !== 'LOGISTICS_HANDLER'
												)
												.map(person => (
													<option key={person.id} value={person.id}>
														{getRankAbbr(person.rank, t)} {person.firstName}{' '}
														{person.lastName}
													</option>
												))}
										</optgroup>
									)}
								</select>
								{personnel.length === 0 && (
									<p
										style={{
											fontSize: '12px',
											color: 'var(--text-muted)',
											marginTop: '8px',
										}}
									>
										{t('transport.noPersonnelAvailable')}
									</p>
								)}
							</div>
						)}

						{/* Custom Driver Form */}
						{assignmentType === 'custom' && (
							<div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
								<div className="form-group">
									<label className="form-label">{t('personnel.rank')}</label>
									<select
										className="form-select"
										value={customDriver.rank}
										onChange={e =>
											setCustomDriver(prev => ({ ...prev, rank: e.target.value }))
										}
									>
										{Object.entries(RANKS).map(([key, label]) => (
											<option key={key} value={key}>
												{label}
											</option>
										))}
									</select>
								</div>
								<div className="form-group">
									<label className="form-label">{t('common.name')} *</label>
									<input
										type="text"
										className="form-input"
										value={customDriver.name}
										onChange={e =>
											setCustomDriver(prev => ({ ...prev, name: e.target.value }))
										}
										placeholder={t('personnel.lastName')}
									/>
								</div>
								<div className="form-group">
									<label className="form-label">
										{t('transport.companyNumberOptional')}
									</label>
									<input
										type="text"
										className="form-input"
										value={customDriver.company}
										onChange={e =>
											setCustomDriver(prev => ({ ...prev, company: e.target.value }))
										}
										placeholder={t('transport.companyNumberPlaceholder')}
									/>
								</div>
							</div>
						)}

						{/* Actions */}
						<div
							style={{
								display: 'flex',
								gap: '12px',
								marginTop: '24px',
								justifyContent: 'flex-end',
							}}
						>
							<button className="btn btn-secondary" onClick={closeAssignModal}>
								{t('common.cancel')}
							</button>
							<button
								className="btn btn-primary"
								onClick={handleAssignment}
								disabled={
									(assignmentType === 'personnel' && !selectedPersonnelId) ||
									(assignmentType === 'custom' && !customDriver.name.trim())
								}
							>
								<Link size={14} style={{ marginRight: '6px' }} />
								Assign
							</button>
						</div>
					</div>
				</div>
			)}

			{/* History Modal */}
			{showHistoryModal && historyItem && (
				<div
					style={{
						position: 'fixed',
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						background: 'rgba(0,0,0,0.6)',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						zIndex: 1000,
					}}
					onClick={closeHistoryModal}
				>
					<div
						className="card"
						style={{
							width: '500px',
							maxHeight: '80vh',
							overflow: 'hidden',
							boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
							display: 'flex',
							flexDirection: 'column',
						}}
						onClick={e => e.stopPropagation()}
					>
						<div
							className="card-header"
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'center',
								borderBottom: '1px solid var(--border-color)',
								paddingBottom: '12px',
							}}
						>
							<h2
								className="card-title"
								style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
							>
								<History size={20} color="var(--olive-dark)" />
								{t('transport.assignmentHistory')}
							</h2>
							<button
								className="btn-icon-small"
								onClick={closeHistoryModal}
								title={t('common.close')}
							>
								<X size={16} />
							</button>
						</div>

						{/* Item Info */}
						<div
							style={{
								padding: '12px',
								background: 'var(--bg-secondary)',
								borderRadius: '8px',
								marginBottom: '16px',
								display: 'flex',
								alignItems: 'center',
								gap: '12px',
							}}
						>
							{historyItem.type === 'vehicle' ? (
								<Truck size={20} color="var(--olive-dark)" />
							) : (
								<Caravan size={20} color="var(--olive-dark)" />
							)}
							<div>
								<div style={{ fontWeight: 'bold' }}>
									{historyItem.type === 'vehicle'
										? (historyItem.item as Vehicle).name
										: (historyItem.item as Trailer).name}
								</div>
								<div
									style={{ fontSize: '12px', fontFamily: 'monospace', opacity: 0.8 }}
								>
									{historyItem.item.licensePlate}
								</div>
							</div>
						</div>

						{/* History List */}
						<div style={{ flex: 1, overflowY: 'auto', marginBottom: '8px' }}>
							{historyLoading ? (
								<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
									{t('transport.loadingHistory')}
								</div>
							) : historyLogs.length === 0 ? (
								<div style={{ textAlign: 'center', padding: '40px', opacity: 0.6 }}>
									{t('transport.noAssignmentHistory', { type: historyItem.type })}
								</div>
							) : (
								<div
									style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
								>
									{historyLogs.map(log => {
										const isAssign = log.action === 'ASSIGN';
										const date = new Date(log.timestamp);
										let details: Record<string, unknown> = {};
										try {
											if (log.details) {
												details = JSON.parse(log.details);
											}
										} catch {
											// ignore parse errors
										}
										// Backend stores: assignee (for ASSIGN), previousAssignee (for RELEASE)
										const driverName = isAssign
											? typeof details.assignee === 'string'
												? details.assignee
												: 'Unknown'
											: typeof details.previousAssignee === 'string'
											? details.previousAssignee
											: 'Unknown';
										return (
											<div
												key={log.id}
												style={{
													padding: '12px',
													background: isAssign
														? 'rgba(34, 197, 94, 0.1)'
														: 'rgba(99, 102, 241, 0.1)',
													borderRadius: '8px',
													borderLeft: `3px solid ${
														isAssign ? 'var(--success)' : '#6366f1'
													}`,
												}}
											>
												<div
													style={{
														display: 'flex',
														justifyContent: 'space-between',
														alignItems: 'flex-start',
														marginBottom: '6px',
													}}
												>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '8px',
														}}
													>
														{isAssign ? (
															<Link size={14} color="var(--success)" />
														) : (
															<Unlink size={14} color="#6366f1" />
														)}
														<span
															style={{
																fontSize: '12px',
																fontWeight: '600',
																padding: '2px 8px',
																background: isAssign ? 'var(--success)' : '#6366f1',
																color: 'white',
																borderRadius: '4px',
															}}
														>
															{isAssign ? 'ASSIGNED' : 'RELEASED'}
														</span>
													</div>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '4px',
															fontSize: '11px',
															color: 'var(--text-muted)',
														}}
													>
														<Clock size={12} />
														{date.toLocaleDateString(getCurrentLocale())}{' '}
														{date.toLocaleTimeString(getCurrentLocale(), {
															hour: '2-digit',
															minute: '2-digit',
														})}
													</div>
												</div>
												<div style={{ fontSize: '13px', marginLeft: '22px' }}>
													<span style={{ opacity: 0.7 }}>
														{isAssign
															? t('common.to') + ':'
															: t('common.from') + ':'}
													</span>{' '}
													<strong>{driverName}</strong>
												</div>
											</div>
										);
									})}
								</div>
							)}
						</div>

						{/* Action Buttons */}
						<div
							style={{
								display: 'flex',
								justifyContent: 'space-between',
								paddingTop: '12px',
								borderTop: '1px solid var(--border-color)',
							}}
						>
							<button
								className="btn btn-secondary"
								onClick={handlePrintHistory}
								disabled={historyLogs.length === 0}
								style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
							>
								<Printer size={14} />
								Print
							</button>
							<div style={{ display: 'flex', gap: '8px' }}>
								<button
									className="btn btn-primary"
									onClick={() => {
										closeHistoryModal();
										if (historyItem?.type === 'vehicle') {
											openAvailabilityCheck(historyItem.item as Vehicle);
										} else if (historyItem?.type === 'trailer') {
											openAvailabilityCheck(historyItem.item as Trailer);
										}
									}}
									style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
								>
									<Search size={14} />
									Check Availability
								</button>
								<button
									className="btn btn-primary"
									onClick={() => {
										closeHistoryModal();
										if (historyItem?.type === 'vehicle') {
											openBookingModal(historyItem.item as Vehicle);
										}
									}}
									style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
								>
									<CalendarCheck size={14} />
									Book Vehicle
								</button>
							</div>
						</div>
						<div
							style={{
								display: 'flex',
								justifyContent: 'flex-end',
								marginTop: '12px',
							}}
						>
							<button className="btn btn-secondary" onClick={closeHistoryModal}>
								Close
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Booking Modal */}
			{showBookingModal && (
				<div className="modal-overlay" onClick={closeBookingModal}>
					<div
						className="modal-content"
						onClick={e => e.stopPropagation()}
						style={{ maxWidth: '600px' }}
					>
						<div className="modal-header">
							<h2>
								<CalendarCheck size={20} style={{ marginRight: '8px' }} />
								{editingBooking
									? t('transport.editBooking')
									: bookingForm.bookingType === 'trailer'
									? t('transport.newTrailerBooking')
									: t('transport.newVehicleBooking')}
							</h2>
							<button className="btn btn-icon" onClick={closeBookingModal}>
								<X size={20} />
							</button>
						</div>

						<form onSubmit={handleBookingSubmit}>
							{/* Booking Type Toggle */}
							{!editingBooking && (
								<div className="form-group">
									<label className="form-label">
										{t('transport.bookingType')} *
									</label>
									<div style={{ display: 'flex', gap: '12px' }}>
										<button
											type="button"
											className={`btn ${
												bookingForm.bookingType === 'vehicle'
													? 'btn-primary'
													: 'btn-secondary'
											}`}
											onClick={() =>
												setBookingForm(prev => ({
													...prev,
													bookingType: 'vehicle',
													vehicleId: '',
													trailerId: '',
												}))
											}
											style={{
												flex: 1,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												gap: '8px',
											}}
										>
											<Truck size={16} />
											{t('transport.vehicle')}
										</button>
										<button
											type="button"
											className={`btn ${
												bookingForm.bookingType === 'trailer'
													? 'btn-primary'
													: 'btn-secondary'
											}`}
											onClick={() =>
												setBookingForm(prev => ({
													...prev,
													bookingType: 'trailer',
													vehicleId: '',
													trailerId: '',
												}))
											}
											style={{
												flex: 1,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												gap: '8px',
											}}
										>
											<Caravan size={16} />
											{t('transport.trailer')}
										</button>
									</div>
								</div>
							)}
							{/* Vehicle Selection */}
							{bookingForm.bookingType === 'vehicle' && (
								<div className="form-group">
									<label className="form-label">{t('transport.vehicle')} *</label>
									<select
										className="form-select"
										value={bookingForm.vehicleId}
										onChange={e =>
											setBookingForm(prev => ({
												...prev,
												vehicleId: e.target.value,
											}))
										}
										required
										disabled={!!editingBooking}
									>
										<option value="">{t('transport.selectAVehicle')}</option>
										{getAvailableVehicles(
											bookingForm.startDate,
											bookingForm.endDate,
											bookingForm.startTime,
											bookingForm.endTime,
											editingBooking?.id
										).map(v => (
											<option key={v.id} value={v.id}>
												{v.licensePlate} - {v.name} ({v.vehicleType})
												{v.isLogisticPlatoon ? ' [Log Plt]' : ''}
											</option>
										))}
									</select>
								</div>
							)}
							{/* Trailer Selection */}
							{bookingForm.bookingType === 'trailer' && (
								<div className="form-group">
									<label className="form-label">{t('transport.trailer')} *</label>
									<select
										className="form-select"
										value={bookingForm.trailerId}
										onChange={e =>
											setBookingForm(prev => ({
												...prev,
												trailerId: e.target.value,
											}))
										}
										required
									>
										<option value="">{t('transport.selectATrailer')}</option>
										{getAvailableTrailers(
											bookingForm.startDate,
											bookingForm.endDate,
											bookingForm.startTime,
											bookingForm.endTime
										).map(t => (
											<option key={t.id} value={t.id}>
												{t.licensePlate} - {t.name} ({t.trailerType})
											</option>
										))}
									</select>
								</div>
							)}
							{/* Date Range */}
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: '1fr 1fr',
									gap: '16px',
								}}
							>
								<div className="form-group">
									<label className="form-label">{t('transport.startDate')} *</label>
									<input
										type="date"
										className="form-input"
										value={bookingForm.startDate}
										onChange={e => {
											const newStartDate = e.target.value;
											setBookingForm(prev => ({
												...prev,
												startDate: newStartDate,
												// If new start date is after end date, update end date to match
												endDate:
													newStartDate > prev.endDate ? newStartDate : prev.endDate,
											}));
										}}
										required
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('transport.endDate')} *</label>
									<input
										type="date"
										className="form-input"
										value={bookingForm.endDate}
										onChange={e =>
											setBookingForm(prev => ({ ...prev, endDate: e.target.value }))
										}
										min={bookingForm.startDate}
										required
									/>
								</div>
							</div>
							{/* Time Range */}
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
									gap: '16px',
								}}
							>
								<div className="form-group">
									<label className="form-label">{t('transport.startTime')} *</label>
									<input
										type="time"
										step="60"
										className="form-input"
										value={bookingForm.startTime}
										onChange={e => {
											const newStartTime = e.target.value;
											setBookingForm(prev => ({
												...prev,
												startTime: newStartTime,
											}));
											// Clear end time if it becomes invalid (only if same date)
											if (
												bookingForm.endTime &&
												newStartTime &&
												bookingForm.startDate === bookingForm.endDate
											) {
												const startMinutes =
													parseInt(newStartTime.split(':')[0]) * 60 +
													parseInt(newStartTime.split(':')[1]);
												const endMinutes =
													parseInt(bookingForm.endTime.split(':')[0]) * 60 +
													parseInt(bookingForm.endTime.split(':')[1]);
												if (endMinutes <= startMinutes) {
													setBookingForm(prev => ({
														...prev,
														startTime: newStartTime,
														endTime: '',
													}));
												}
											}
										}}
										required
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('transport.endTime')} *</label>
									<input
										type="time"
										step="60"
										className="form-input"
										value={bookingForm.endTime}
										onChange={e => {
											const newEndTime = e.target.value;
											// Validate that end time is after start time (only if same date)
											if (
												newEndTime &&
												bookingForm.startTime &&
												bookingForm.startDate === bookingForm.endDate
											) {
												const startMinutes =
													parseInt(bookingForm.startTime.split(':')[0]) * 60 +
													parseInt(bookingForm.startTime.split(':')[1]);
												const endMinutes =
													parseInt(newEndTime.split(':')[0]) * 60 +
													parseInt(newEndTime.split(':')[1]);
												if (endMinutes <= startMinutes) {
													alert(
														'End time must be after start time when booking is on the same day.'
													);
													e.target.value = bookingForm.endTime;
													return;
												}
											}
											setBookingForm(prev => ({ ...prev, endTime: newEndTime }));
										}}
										required
									/>
								</div>
							</div>
							{/* External Booker Info */}
							<div className="form-group">
								<label className="form-label">
									{t('transport.externalUnitPerson')} *
								</label>
								<div
									style={{
										fontSize: '13px',
										color: 'var(--text-secondary)',
										marginBottom: '8px',
									}}
								>
									{t('transport.externalBookingsNote')}
								</div>
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: '1fr 1fr',
										gap: '12px',
									}}
								>
									<input
										type="text"
										className="form-input"
										placeholder={t('transport.nameUnitPlaceholder')}
										value={bookingForm.customName}
										onChange={e =>
											setBookingForm(prev => ({
												...prev,
												customName: e.target.value,
											}))
										}
										required
									/>
									<input
										type="text"
										className="form-input"
										placeholder={t('transport.companyUnitPlaceholder')}
										value={bookingForm.customUnit}
										onChange={e =>
											setBookingForm(prev => ({
												...prev,
												customUnit: e.target.value,
											}))
										}
									/>
								</div>
							</div>{' '}
							{/* Purpose */}
							<div className="form-group">
								<label className="form-label">{t('transport.purpose')}</label>
								<input
									type="text"
									className="form-input"
									value={bookingForm.purpose}
									onChange={e =>
										setBookingForm(prev => ({ ...prev, purpose: e.target.value }))
									}
									placeholder={t('transport.purposePlaceholder')}
								/>
							</div>
							{/* Notes */}
							<div className="form-group">
								<label className="form-label">{t('common.notes')}</label>
								<textarea
									className="form-textarea"
									value={bookingForm.notes}
									onChange={e =>
										setBookingForm(prev => ({ ...prev, notes: e.target.value }))
									}
									placeholder={t('transport.additionalNotesPlaceholder')}
								/>
							</div>
							{/* Conflict Warning */}
							{bookingConflicts.length > 0 && (
								<div
									style={{
										padding: '12px',
										background: 'rgba(220, 53, 69, 0.1)',
										borderRadius: '8px',
										border: '1px solid var(--danger)',
										marginBottom: '16px',
									}}
								>
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											color: 'var(--danger)',
											fontWeight: 'bold',
										}}
									>
										<AlertTriangle size={16} />
										{t('transport.bookingConflict')}
									</div>
									<p style={{ marginTop: '8px', fontSize: '14px' }}>
										{t('transport.vehicleAlreadyBooked')}
									</p>
									<ul
										style={{
											marginTop: '8px',
											paddingLeft: '20px',
											fontSize: '13px',
										}}
									>
										{bookingConflicts.map(c => (
											<li key={c.id}>
												{new Date(c.startDate).toLocaleDateString(
													getCurrentLocale()
												)}{' '}
												-{' '}
												{new Date(c.endDate).toLocaleDateString(getCurrentLocale())},
												{c.startTime} - {c.endTime}
											</li>
										))}
									</ul>
								</div>
							)}
							{/* Actions */}
							<div
								style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
							>
								<button
									type="button"
									className="btn btn-secondary"
									onClick={closeBookingModal}
								>
									{t('common.cancel')}
								</button>
								{editingBooking && (
									<button
										type="button"
										className="btn btn-danger"
										onClick={() => {
											deleteBooking(editingBooking.id);
											closeBookingModal();
										}}
									>
										{t('common.delete')}
									</button>
								)}
								<button type="submit" className="btn btn-primary">
									{editingBooking
										? t('transport.updateBooking')
										: t('transport.createBooking')}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Trailer Booking Modal */}
			{showTrailerBookingModal && (
				<div className="modal-overlay" onClick={closeTrailerBookingModal}>
					<div
						className="modal-content"
						onClick={e => e.stopPropagation()}
						style={{ maxWidth: '600px' }}
					>
						<div className="modal-header">
							<h2>
								<CalendarCheck size={20} style={{ marginRight: '8px' }} />
								{editingTrailerBooking
									? t('transport.editTrailerBooking')
									: t('transport.newTrailerBooking')}
							</h2>
							<button className="btn btn-icon" onClick={closeTrailerBookingModal}>
								<X size={20} />
							</button>
						</div>

						<form onSubmit={handleTrailerBookingSubmit}>
							{/* Trailer Selection */}
							<div className="form-group">
								<label className="form-label">{t('transport.trailer')} *</label>
								<select
									className="form-select"
									value={trailerBookingForm.trailerId}
									onChange={e =>
										setTrailerBookingForm(prev => ({
											...prev,
											trailerId: e.target.value,
										}))
									}
									required
									disabled={!!editingTrailerBooking}
								>
									<option value="">{t('transport.selectATrailer')}</option>
									{getAvailableTrailers(
										trailerBookingForm.startDate,
										trailerBookingForm.endDate,
										trailerBookingForm.startTime,
										trailerBookingForm.endTime,
										editingTrailerBooking?.id
									).map(t => (
										<option key={t.id} value={t.id}>
											{t.licensePlate} - {t.name} ({t.trailerType})
										</option>
									))}
								</select>
							</div>
							{/* Date Range */}
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
									gap: '16px',
								}}
							>
								<div className="form-group">
									<label className="form-label">{t('transport.startDate')} *</label>
									<input
										type="date"
										className="form-input"
										value={trailerBookingForm.startDate}
										onChange={e => {
											const newStartDate = e.target.value;
											setTrailerBookingForm(prev => ({
												...prev,
												startDate: newStartDate,
												// If new start date is after end date, update end date to match
												endDate:
													newStartDate > prev.endDate ? newStartDate : prev.endDate,
											}));
										}}
										required
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('transport.endDate')} *</label>
									<input
										type="date"
										className="form-input"
										value={trailerBookingForm.endDate}
										onChange={e =>
											setTrailerBookingForm(prev => ({
												...prev,
												endDate: e.target.value,
											}))
										}
										min={trailerBookingForm.startDate}
										required
									/>
								</div>
							</div>
							{/* Time Range */}
							<div
								style={{
									display: 'grid',
									gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
									gap: '16px',
								}}
							>
								<div className="form-group">
									<label className="form-label">{t('transport.startTime')} *</label>
									<input
										type="time"
										step="60"
										className="form-input"
										value={trailerBookingForm.startTime}
										onChange={e =>
											setTrailerBookingForm(prev => ({
												...prev,
												startTime: e.target.value,
											}))
										}
										required
									/>
								</div>
								<div className="form-group">
									<label className="form-label">{t('transport.endTime')} *</label>
									<input
										type="time"
										step="60"
										className="form-input"
										value={trailerBookingForm.endTime}
										onChange={e =>
											setTrailerBookingForm(prev => ({
												...prev,
												endTime: e.target.value,
											}))
										}
										required
									/>
								</div>
							</div>
							{/* External Booker Info */}
							<div className="form-group">
								<label className="form-label">
									{t('transport.externalUnitPerson')} *
								</label>
								<div
									style={{
										fontSize: '13px',
										color: 'var(--text-secondary)',
										marginBottom: '8px',
									}}
								>
									{t('transport.externalBookingsNote')}
								</div>
								<div
									style={{
										display: 'grid',
										gridTemplateColumns: '1fr 1fr',
										gap: '12px',
									}}
								>
									<input
										type="text"
										className="form-input"
										value={trailerBookingForm.customName}
										onChange={e =>
											setTrailerBookingForm(prev => ({
												...prev,
												customName: e.target.value,
											}))
										}
										placeholder={t('transport.nameUnitPlaceholder')}
										required
									/>
									<input
										type="text"
										className="form-input"
										value={trailerBookingForm.customUnit}
										onChange={e =>
											setTrailerBookingForm(prev => ({
												...prev,
												customUnit: e.target.value,
											}))
										}
										placeholder={t('transport.companyUnitPlaceholder')}
									/>
								</div>
							</div>
							{/* Purpose */}
							<div className="form-group">
								<label className="form-label">{t('transport.purpose')}</label>
								<input
									type="text"
									className="form-input"
									value={trailerBookingForm.purpose}
									onChange={e =>
										setTrailerBookingForm(prev => ({
											...prev,
											purpose: e.target.value,
										}))
									}
									placeholder={t('transport.purposePlaceholder')}
								/>
							</div>
							{/* Notes */}
							<div className="form-group">
								<label className="form-label">{t('common.notes')}</label>
								<textarea
									className="form-input"
									value={trailerBookingForm.notes}
									onChange={e =>
										setTrailerBookingForm(prev => ({
											...prev,
											notes: e.target.value,
										}))
									}
									placeholder={t('transport.additionalNotesPlaceholder')}
								/>
							</div>
							{/* Actions */}
							<div
								style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}
							>
								<button
									type="button"
									className="btn btn-secondary"
									onClick={closeTrailerBookingModal}
								>
									{t('common.cancel')}
								</button>
								{editingTrailerBooking && (
									<button
										type="button"
										className="btn btn-danger"
										onClick={() => {
											deleteTrailerBooking(editingTrailerBooking.id);
											closeTrailerBookingModal();
										}}
									>
										{t('common.delete')}
									</button>
								)}
								<button type="submit" className="btn btn-primary">
									{editingTrailerBooking
										? t('transport.updateBooking')
										: t('transport.createBooking')}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Availability Check Modal */}
			{showAvailabilityModal && availabilityCheckVehicle && (
				<div
					className="modal-overlay"
					onClick={() => setShowAvailabilityModal(false)}
				>
					<div
						className="modal-content"
						onClick={e => e.stopPropagation()}
						style={{ maxWidth: '500px' }}
					>
						<div className="modal-header">
							<h2>
								<Search size={20} style={{ marginRight: '8px' }} />
								{t('transport.checkAvailability')}
							</h2>
							<button
								className="btn btn-icon"
								onClick={() => setShowAvailabilityModal(false)}
							>
								<X size={20} />
							</button>
						</div>

						<div style={{ marginBottom: '16px' }}>
							<strong>
								{'vehicleType' in availabilityCheckVehicle
									? t('transport.vehicle')
									: t('transport.trailer')}
								:
							</strong>{' '}
							{availabilityCheckVehicle.name} (
							{availabilityCheckVehicle.licensePlate})
						</div>

						{/* Date Range */}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('transport.startDate')}</label>
								<input
									type="date"
									className="form-input"
									value={availabilityForm.startDate}
									onChange={e =>
										setAvailabilityForm(prev => ({
											...prev,
											startDate: e.target.value,
										}))
									}
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('transport.endDate')}</label>
								<input
									type="date"
									className="form-input"
									value={availabilityForm.endDate}
									onChange={e =>
										setAvailabilityForm(prev => ({
											...prev,
											endDate: e.target.value,
										}))
									}
									min={availabilityForm.startDate}
								/>
							</div>
						</div>

						{/* Time Range */}
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
								gap: '16px',
							}}
						>
							<div className="form-group">
								<label className="form-label">{t('transport.startTime')}</label>
								<input
									type="time"
									step="60"
									className="form-input"
									value={availabilityForm.startTime}
									onChange={e => {
										const newStartTime = e.target.value;
										setAvailabilityForm(prev => ({
											...prev,
											startTime: newStartTime,
										}));
										// Clear end time if it becomes invalid (only if same date)
										if (
											availabilityForm.endTime &&
											newStartTime &&
											availabilityForm.startDate === availabilityForm.endDate
										) {
											const startMinutes =
												parseInt(newStartTime.split(':')[0]) * 60 +
												parseInt(newStartTime.split(':')[1]);
											const endMinutes =
												parseInt(availabilityForm.endTime.split(':')[0]) * 60 +
												parseInt(availabilityForm.endTime.split(':')[1]);
											if (endMinutes <= startMinutes) {
												setAvailabilityForm(prev => ({
													...prev,
													startTime: newStartTime,
													endTime: '',
												}));
											}
										}
									}}
								/>
							</div>
							<div className="form-group">
								<label className="form-label">{t('transport.endTime')}</label>
								<input
									type="time"
									step="60"
									className="form-input"
									value={availabilityForm.endTime}
									onChange={e => {
										const newEndTime = e.target.value;
										// Validate that end time is after start time (only if same date)
										if (
											newEndTime &&
											availabilityForm.startTime &&
											availabilityForm.startDate === availabilityForm.endDate
										) {
											const startMinutes =
												parseInt(availabilityForm.startTime.split(':')[0]) * 60 +
												parseInt(availabilityForm.startTime.split(':')[1]);
											const endMinutes =
												parseInt(newEndTime.split(':')[0]) * 60 +
												parseInt(newEndTime.split(':')[1]);
											if (endMinutes <= startMinutes) {
												alert(t('transport.endTimeAfterStartTime'));
												e.target.value = availabilityForm.endTime;
												return;
											}
										}
										setAvailabilityForm(prev => ({
											...prev,
											endTime: newEndTime,
										}));
									}}
								/>
							</div>
						</div>

						<button
							className="btn btn-primary"
							onClick={checkAvailability}
							style={{ width: '100%', marginBottom: '16px' }}
						>
							<Search size={16} style={{ marginRight: '8px' }} />
							{t('transport.checkAvailability')}
						</button>

						{/* Result */}
						{availabilityResult && (
							<div
								style={{
									padding: '16px',
									background: availabilityResult.available
										? 'rgba(40, 167, 69, 0.1)'
										: 'rgba(220, 53, 69, 0.1)',
									borderRadius: '8px',
									border: `1px solid ${
										availabilityResult.available ? 'var(--success)' : 'var(--danger)'
									}`,
								}}
							>
								{availabilityResult.available ? (
									<div
										style={{
											display: 'flex',
											alignItems: 'center',
											gap: '8px',
											color: 'var(--success)',
										}}
									>
										<CheckCircle size={20} />
										<strong>{t('transport.vehicleAvailable')}</strong>
									</div>
								) : (
									<div>
										<div
											style={{
												display: 'flex',
												alignItems: 'center',
												gap: '8px',
												color: 'var(--danger)',
											}}
										>
											<AlertTriangle size={20} />
											<strong>{t('transport.vehicleHasConflicts')}</strong>
										</div>
										<ul
											style={{
												marginTop: '12px',
												paddingLeft: '20px',
												fontSize: '14px',
											}}
										>
											{availabilityResult.conflicts.map((c: VehicleBooking) => {
												// External bookings only - show customName and customUnit
												const bookerName = `${c.customName}${
													c.customUnit ? ` (${c.customUnit})` : ''
												}`;
												return (
													<li key={c.id} style={{ marginBottom: '8px' }}>
														<strong>
															{new Date(c.startDate).toLocaleDateString(
																getCurrentLocale()
															)}
														</strong>
														{c.startDate !== c.endDate &&
															` - ${new Date(c.endDate).toLocaleDateString(
																getCurrentLocale()
															)}`}
														<br />
														{c.startTime} - {c.endTime} {t('common.by')} {bookerName}
														{c.purpose && (
															<>
																<br />
																<em>
																	{t('transport.purpose')}: {c.purpose}
																</em>
															</>
														)}
													</li>
												);
											})}
										</ul>
									</div>
								)}
							</div>
						)}

						{/* Actions */}
						<div
							style={{
								display: 'flex',
								gap: '12px',
								justifyContent: 'flex-end',
								marginTop: '16px',
							}}
						>
							<button
								className="btn btn-secondary"
								onClick={() => setShowAvailabilityModal(false)}
							>
								{t('common.close')}
							</button>
							{availabilityResult?.available &&
								'vehicleType' in availabilityCheckVehicle && (
									<button
										className="btn btn-primary"
										onClick={() => {
											setShowAvailabilityModal(false);
											openBookingModal(availabilityCheckVehicle as Vehicle);
											setBookingForm(prev => ({
												...prev,
												startDate: availabilityForm.startDate,
												endDate: availabilityForm.endDate,
												startTime: availabilityForm.startTime,
												endTime: availabilityForm.endTime,
											}));
										}}
									>
										<CalendarCheck size={16} style={{ marginRight: '8px' }} />
										Book This Time
									</button>
								)}
						</div>
					</div>
				</div>
			)}

			{/* Day Bookings Modal */}
			{showDayBookingsModal && (
				<div
					className="modal-overlay"
					onClick={() => setShowDayBookingsModal(false)}
				>
					<div
						className="modal-content"
						onClick={e => e.stopPropagation()}
						style={{ maxWidth: '800px' }}
					>
						<div className="modal-header">
							<div
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: '12px',
									flex: 1,
								}}
							>
								<h2 style={{ margin: 0 }}>
									{t('transport.bookingsForDate', { date: selectedDay })}
								</h2>
								<button
									className="btn btn-small btn-secondary"
									onClick={printDayBookings}
									title={t('transport.printBookingsForDay')}
								>
									<Printer size={16} style={{ marginRight: '6px' }} />
									{t('transport.printBookings')}
								</button>
							</div>
							<button
								className="modal-close"
								onClick={() => setShowDayBookingsModal(false)}
								aria-label={t('common.close')}
							>
								×
							</button>
						</div>
						<div className="modal-body">
							{selectedDayBookings.length === 0 ? (
								<p
									style={{
										textAlign: 'center',
										color: 'var(--text-muted)',
										padding: '20px',
									}}
								>
									No bookings for this day
								</p>
							) : (
								<div
									style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
								>
									{selectedDayBookings.map(booking => {
										const isVehicleBooking = booking.type === 'vehicle';
										const vehicleBooking = isVehicleBooking
											? (booking as VehicleBooking & {
													vehicle?: Vehicle;
													type: 'vehicle';
											  })
											: null;
										const trailerBooking = !isVehicleBooking
											? (booking as TrailerBooking & {
													trailer?: Trailer;
													type: 'trailer';
											  })
											: null;
										const bookerName = `${booking.customName}${
											booking.customUnit ? ` (${booking.customUnit})` : ''
										}`;

										return (
											<div
												key={`${booking.type}-${booking.id}`}
												style={{
													padding: '16px',
													background: 'white',
													border: '1px solid var(--border-color)',
													borderLeft: `4px solid ${
														isVehicleBooking
															? vehicleBooking?.vehicle?.isLogisticPlatoon
																? 'var(--olive-dark)'
																: '#4d81b4'
															: '#8b5a2b'
													}`,
													borderRadius: '8px',
													display: 'grid',
													gridTemplateColumns: '200px 1fr 140px auto',
													gap: '16px',
													alignItems: 'center',
												}}
											>
												{/* Vehicle/Trailer Info */}
												<div
													style={{
														display: 'flex',
														flexDirection: 'column',
														gap: '4px',
													}}
												>
													<div
														style={{
															display: 'flex',
															alignItems: 'center',
															gap: '6px',
														}}
													>
														{isVehicleBooking ? (
															<>
																{vehicleBooking?.vehicle?.isLogisticPlatoon && (
																	<Shield size={16} color="var(--olive-dark)" />
																)}
																<Truck size={16} />
																<strong style={{ fontSize: '15px' }}>
																	{vehicleBooking?.vehicle?.name || 'Unknown'}
																</strong>
															</>
														) : (
															<>
																<Caravan size={16} />
																<strong style={{ fontSize: '15px' }}>
																	{trailerBooking?.trailer?.name || 'Unknown'}
																</strong>
															</>
														)}
													</div>
													<span
														style={{
															color: 'var(--text-muted)',
															fontFamily: 'monospace',
															fontSize: '13px',
														}}
													>
														{isVehicleBooking
															? vehicleBooking?.vehicle?.licensePlate
															: trailerBooking?.trailer?.licensePlate}
													</span>
													<span
														style={{
															fontSize: '11px',
															padding: '2px 6px',
															background: isVehicleBooking ? '#4d81b4' : '#8b5a2b',
															color: 'white',
															borderRadius: '4px',
															width: 'fit-content',
														}}
													>
														{isVehicleBooking
															? t('transport.vehicle')
															: t('transport.trailer')}
													</span>
												</div>

												{/* Booking Info */}
												<div
													style={{
														display: 'flex',
														flexDirection: 'column',
														gap: '4px',
													}}
												>
													<div
														style={{
															fontSize: '14px',
															color: 'var(--text-secondary)',
														}}
													>
														<strong>{t('transport.bookedBy')}:</strong> {bookerName}
													</div>
													{booking.purpose && (
														<div
															style={{
																fontSize: '13px',
																color: 'var(--text-muted)',
																fontStyle: 'italic',
															}}
														>
															{booking.purpose}
														</div>
													)}
												</div>

												{/* Time */}
												<div
													style={{
														fontSize: '14px',
														fontFamily: 'monospace',
														fontWeight: '500',
														color: 'var(--olive-dark)',
													}}
												>
													{booking.startTime} - {booking.endTime}
												</div>

												{/* Actions */}
												<div
													style={{
														display: 'flex',
														gap: '8px',
														justifyContent: 'flex-end',
													}}
												>
													<button
														className="btn btn-small btn-secondary"
														onClick={() => {
															setShowDayBookingsModal(false);
															if (isVehicleBooking && vehicleBooking) {
																openBookingModal(
																	undefined,
																	undefined,
																	vehicleBooking
																);
															} else if (trailerBooking) {
																openTrailerBookingModal(undefined, trailerBooking);
															}
														}}
														style={{ padding: '8px 12px' }}
														title={t('transport.editBooking')}
													>
														<Edit2 size={16} />
													</button>
													<button
														className="btn btn-small btn-danger"
														onClick={async () => {
															if (confirm(t('transport.deleteBookingConfirm'))) {
																if (isVehicleBooking) {
																	await deleteBooking(booking.id);
																} else {
																	await deleteTrailerBooking(booking.id);
																}
																setSelectedDayBookings(prev =>
																	prev.filter(
																		b =>
																			!(
																				b.id === booking.id &&
																				b.type === booking.type
																			)
																	)
																);
																if (selectedDayBookings.length <= 1) {
																	setShowDayBookingsModal(false);
																}
															}
														}}
														style={{ padding: '8px 12px' }}
														title={t('transport.deleteBooking')}
													>
														<Trash2 size={16} />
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
			)}
		</div>
	);
}
