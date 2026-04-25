import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { printTransportOverview, printFleetInventory } from '../utils/transportPrint';
import {
	isAssigned, isVehicleCurrentlyBooked, isTrailerCurrentlyBooked as isTrailerBooked,
	getFuelPercentage, getTankerFuelPercentage, getTrailerTypeDisplay as getTrailerType,
	getAssignedName as getAssignedNameFn,
} from '../utils/transportHelpers';
import {
	CalendarCheck, Caravan, CheckCircle, Eye, History, Shield, Truck, User,
} from 'lucide-react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useLookups } from '../contexts/LookupsContext';
import { useVehicles } from '../hooks/transport/useVehicles';
import { useTrailers } from '../hooks/transport/useTrailers';
import { useTransportPersonnel } from '../hooks/transport/useTransportPersonnel';
import { useVehicleBookings } from '../hooks/transport/useVehicleBookings';
import { useTrailerBookings } from '../hooks/transport/useTrailerBookings';
import { useDriverAssignment } from '../hooks/transport/useDriverAssignment';
import { useActivityHistory } from '../hooks/transport/useActivityHistory';
import { useAvailabilityCheck } from '../hooks/transport/useAvailabilityCheck';
import { useTransportForms } from '../hooks/transport/useTransportForms';
import OverviewTab from '../components/transport/OverviewTab';
import VehiclesTab from '../components/transport/VehiclesTab';
import TrailersTab from '../components/transport/TrailersTab';
import BookingsTab from '../components/transport/BookingsTab';
import ActivityTab from '../components/transport/ActivityTab';
import BookingModal from '../components/transport/BookingModal';
import TrailerBookingModal from '../components/transport/TrailerBookingModal';
import DayBookingsModal from '../components/transport/DayBookingsModal';
import AssignDriverModal from '../components/transport/AssignDriverModal';
import HistoryModal from '../components/transport/HistoryModal';
import AvailabilityCheckModal from '../components/transport/AvailabilityCheckModal';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../types/transport';
import type { CombinedBooking } from '../components/transport/BookingCalendar';

type DayBookingEntry =
	| (VehicleBooking & { vehicle?: Vehicle; type: 'vehicle' })
	| (TrailerBooking & { trailer?: Trailer; type: 'trailer' });

type ActiveTab = 'overview' | 'vehicles' | 'trailers' | 'bookings' | 'activity';

export default function TransportCentral() {
	const { t } = useTranslation();
	const { getLabel } = useLookups();
	const isMobile = useMediaQuery('(max-width: 768px)');

	const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
	const [selectedBookingMonth, setSelectedBookingMonth] = useState(() => {
		const now = new Date();
		return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
	});

	// Day bookings modal state (orchestrated here because it crosses vehicle+trailer bookings)
	const [showDayBookingsModal, setShowDayBookingsModal] = useState(false);
	const [selectedDay, setSelectedDay] = useState('');
	const [selectedDayBookings, setSelectedDayBookings] = useState<DayBookingEntry[]>([]);

	// Hooks
	const { vehicles, fetchVehicles, saveVehicle, deleteVehicle, toggleFunctional: toggleVehicleFunctional, updateFuelLevel, assignVehicle, unassignVehicle } = useVehicles();
	const { trailers, fetchTrailers, saveTrailer, deleteTrailer, toggleFunctional: toggleTrailerFunctional, updateTankerFuelLevel, assignTrailer, unassignTrailer } = useTrailers();
	const { personnel } = useTransportPersonnel();
	const {
		allBookings, showBookingModal, editingBooking, bookingForm, setBookingForm,
		bookingConflicts, openBookingModal, closeBookingModal, submitVehicleBooking, deleteBooking,
		getAvailableVehicles: getAvailVehicles,
	} = useVehicleBookings();
	const {
		allTrailerBookings, showTrailerBookingModal, editingTrailerBooking,
		trailerBookingForm, setTrailerBookingForm, openTrailerBookingModal, closeTrailerBookingModal,
		submitTrailerBooking, deleteTrailerBooking, getAvailableTrailers,
	} = useTrailerBookings();
	const {
		showAssignModal, assigningItem, assignmentType, selectedPersonnelId, customDriver,
		setAssignmentType, setSelectedPersonnelId, setCustomDriver, openAssignModal, closeAssignModal,
		getAssignmentData,
	} = useDriverAssignment();
	const {
		showHistoryModal, historyItem, historyLogs, historyLoading,
		openHistoryModal, closeHistoryModal,
	} = useActivityHistory();
	const {
		showAvailabilityModal, availabilityCheckVehicle, availabilityForm, setAvailabilityForm,
		availabilityResult, openAvailabilityCheck, closeAvailabilityModal, checkAvailability,
	} = useAvailabilityCheck();
	const {
		showForm, editingItem, vehicleForm, setVehicleForm, trailerForm, setTrailerForm,
		resetForm, startEditVehicle, startEditTrailer, startAddNew,
	} = useTransportForms();

	// ─── Utility helpers (bound to i18n/personnel context) ────────────────────

	const getRankAbbr = (rank: string) => {
		const tr = t(`personnel.rankAbbreviations.${rank}`);
		return tr && !tr.includes('rankAbbreviations') ? tr : getLabel('rank', rank);
	};
	const getTrailerTypeDisplay = (trailer: Trailer) => getTrailerType(trailer, t);
	const isTrailerCurrentlyBooked = (trailer: Trailer) => isTrailerBooked(trailer, allTrailerBookings);
	const getAssignedName = (item: Vehicle | Trailer) => getAssignedNameFn(item, personnel, getRankAbbr, t);

	// ─── Stats ────────────────────────────────────────────────────────────────

	const functionalVehicles = vehicles.filter(v => v.isFunctional).length;
	const functionalTrailers = trailers.filter(t => t.isFunctional).length;
	const logPlatoonVehicles = vehicles.filter(v => v.isLogisticPlatoon);
	const logPlatoonAvailable = logPlatoonVehicles.filter(v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)).length;
	const logPlatoonTotal = logPlatoonVehicles.length;
	const availableVehicles = vehicles.filter(v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)).length;
	const availableTrailers = trailers.filter(t => t.isFunctional && !isAssigned(t) && !isTrailerCurrentlyBooked(t)).length;
	const usedVehicles = vehicles.filter(v => isAssigned(v) || isVehicleCurrentlyBooked(v)).length;
	const usedTrailers = trailers.filter(t => isAssigned(t) || isTrailerCurrentlyBooked(t)).length;

	// ─── Print helpers ────────────────────────────────────────────────────────

	const handlePrintOverview = () => printTransportOverview(
		vehicles, trailers, getAssignedName, getTrailerTypeDisplay,
		isAssigned, isVehicleCurrentlyBooked, isTrailerCurrentlyBooked,
		availableVehicles, availableTrailers, functionalVehicles, functionalTrailers,
		usedVehicles, usedTrailers, t
	);

	const handlePrintInventory = () => printFleetInventory(vehicles, trailers, getTrailerTypeDisplay, t);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const handleAssignment = async () => {
		if (!assigningItem) return;
		const data = getAssignmentData();
		if (assigningItem.type === 'vehicle') {
			await assignVehicle(assigningItem.item.id, data);
		} else {
			await assignTrailer(assigningItem.item.id, data);
		}
		closeAssignModal();
	};

	const handleUnassign = async (type: 'vehicle' | 'trailer', id: string) => {
		if (type === 'vehicle') await unassignVehicle(id);
		else await unassignTrailer(id);
	};

	const handleSwitchTab = (tab: ActiveTab) => {
		setActiveTab(tab);
		resetForm();
	};

	const handleVehicleFormSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const ok = await saveVehicle(vehicleForm, editingItem?.id);
		if (ok) resetForm();
	};

	const handleTrailerFormSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const ok = await saveTrailer(trailerForm, editingItem?.id);
		if (ok) resetForm();
	};

	const handleVehicleBookingSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		await submitVehicleBooking(fetchVehicles);
	};

	const handleTrailerBookingSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		await submitTrailerBooking(fetchTrailers);
	};

	const handleDayClick = (dateStr: string, bookings: CombinedBooking[]) => {
		setSelectedDay(dateStr);
		setSelectedDayBookings(
			bookings.map(b => {
				if (b.type === 'vehicle') {
					const vehicle = vehicles.find(v => v.id === (b as VehicleBooking).vehicleId);
					return { ...b, vehicle } as VehicleBooking & { vehicle?: Vehicle; type: 'vehicle' };
				}
				const trailer = trailers.find(tr => tr.id === (b as TrailerBooking).trailerId);
				return { ...b, trailer } as TrailerBooking & { trailer?: Trailer; type: 'trailer' };
			})
		);
		setShowDayBookingsModal(true);
	};

	const handleOpenBookingFromAvailability = (vehicle: Vehicle, form: typeof availabilityForm) => {
		openBookingModal(vehicle);
		setBookingForm(prev => ({
			...prev,
			startDate: form.startDate,
			endDate: form.endDate,
			startTime: form.startTime,
			endTime: form.endTime,
		}));
	};

	const getAvailableVehiclesForBooking = (vehicles: Vehicle[], startDate: string, endDate: string, startTime: string, endTime: string) =>
		getAvailVehicles(vehicles, startDate, endDate, startTime, endTime);

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div className="page-container">
			<div className="page-header">
				<div>
					<h1>{t('transport.title')}</h1>
					<p className="cell-muted">{t('transport.subtitle')}</p>
				</div>
			</div>

			{/* KPI Grid */}
			{!isMobile && (
				<div className="kpi-grid">
					<div className={`kpi ${availableVehicles > 0 ? 'is-ok' : 'is-warn'}`}>
						<div className="kpi-label"><CheckCircle size={12} /> {t('transport.vehiclesAvailableLabel')}</div>
						<div className="kpi-value">{availableVehicles}<small>/{vehicles.length}</small></div>
						<div className={`kpi-meta ${availableVehicles > 0 ? 'is-up' : 'is-warn'}`}>{functionalVehicles} {t('transport.vehiclesOperational').toLowerCase()}</div>
					</div>
					<div className={`kpi ${availableTrailers > 0 ? 'is-ok' : 'is-warn'}`}>
						<div className="kpi-label"><CheckCircle size={12} /> {t('transport.trailersAvailableLabel')}</div>
						<div className="kpi-value">{availableTrailers}<small>/{trailers.length}</small></div>
						<div className={`kpi-meta ${availableTrailers > 0 ? 'is-up' : 'is-warn'}`}>{functionalTrailers} {t('transport.trailersOperational').toLowerCase()}</div>
					</div>
					<div className="kpi is-ok">
						<div className="kpi-label"><Shield size={12} /> {t('transport.logPlt')}</div>
						<div className="kpi-value">{logPlatoonAvailable}<small>/{logPlatoonTotal}</small></div>
						<div className="kpi-meta is-up">{t('common.available').toLowerCase()}</div>
					</div>
					<div className="kpi">
						<div className="kpi-label"><Truck size={12} /> {t('transport.vehiclesOperational')}</div>
						<div className="kpi-value">{functionalVehicles}<small>/{vehicles.length}</small></div>
					</div>
					<div className="kpi">
						<div className="kpi-label"><Caravan size={12} /> {t('transport.trailersOperational')}</div>
						<div className="kpi-value">{functionalTrailers}<small>/{trailers.length}</small></div>
					</div>
					<div className="kpi">
						<div className="kpi-label"><User size={12} /> {t('transport.inUse')}</div>
						<div className="kpi-value">{usedVehicles + usedTrailers}</div>
					</div>
				</div>
			)}

			{isMobile && (
				<div className="filter-row" style={{ marginBottom: '16px', fontSize: '12px', flexWrap: 'wrap' }}>
					<span className={`status-badge ${availableVehicles > 0 ? 'is-ok' : 'is-warn'}`}>{availableVehicles} {t('transport.mobile.vehiclesAvailable')}</span>
					<span className={`status-badge ${availableTrailers > 0 ? 'is-ok' : 'is-warn'}`}>{availableTrailers} {t('transport.mobile.trailersAvailable')}</span>
					<span className="status-badge">{functionalVehicles}/{vehicles.length} {t('transport.mobile.vehiclesOp')}</span>
					<span className="status-badge">{functionalTrailers}/{trailers.length} {t('transport.mobile.trailersOp')}</span>
					<span className="status-badge is-info">{usedVehicles + usedTrailers} {t('transport.mobile.inUse')}</span>
				</div>
			)}

			{/* Tab Nav */}
			<div className="section-tabs" style={{ marginBottom: '20px' }}>
				{([
					{ key: 'overview', icon: <Eye size={16} />, label: t('transport.overview') },
					{ key: 'vehicles', icon: <Truck size={16} />, label: `${t('nav.vehicles')} (${vehicles.length})` },
					{ key: 'trailers', icon: <Caravan size={16} />, label: `${t('nav.trailers')} (${trailers.length})` },
					{ key: 'bookings', icon: <CalendarCheck size={16} />, label: `${t('transport.bookings')} (${allBookings.length})` },
					{ key: 'activity', icon: <History size={16} />, label: t('common.activity') },
				] as { key: ActiveTab; icon: React.ReactNode; label: string }[]).map(tab => (
					<button
						key={tab.key}
						className={`btn btn-sm ${activeTab === tab.key ? 'btn-primary' : 'btn-ghost'}`}
						onClick={() => handleSwitchTab(tab.key)}
					>
						{tab.icon}
						{tab.label}
					</button>
				))}
			</div>

			{/* Tab Content */}
			{activeTab === 'overview' && (
				<OverviewTab
					vehicles={vehicles}
					trailers={trailers}
					personnel={personnel}
					allTrailerBookings={allTrailerBookings}
					isAssigned={isAssigned}
					isVehicleCurrentlyBooked={isVehicleCurrentlyBooked}
					isTrailerCurrentlyBooked={isTrailerCurrentlyBooked}
					getAssignedName={getAssignedName}
					getFuelPercentage={getFuelPercentage}
					getTankerFuelPercentage={getTankerFuelPercentage}
					getTrailerTypeDisplay={getTrailerTypeDisplay}
					onAssign={openAssignModal}
					onUnassign={handleUnassign}
					onOpenHistory={openHistoryModal}
					onPrintOverview={handlePrintOverview}
					onPrintInventory={handlePrintInventory}
				/>
			)}

			{activeTab === 'vehicles' && (
				<VehiclesTab
					vehicles={vehicles}
					showForm={showForm}
					editingItem={editingItem as Vehicle | null}
					vehicleForm={vehicleForm}
					setVehicleForm={setVehicleForm}
					onAddNew={startAddNew}
					onEdit={v => { startEditVehicle(v); }}
					onDelete={deleteVehicle}
					onToggleFunctional={toggleVehicleFunctional}
					onUpdateFuel={updateFuelLevel}
					onSubmit={handleVehicleFormSubmit}
					onCancelForm={resetForm}
				/>
			)}

			{activeTab === 'trailers' && (
				<TrailersTab
					trailers={trailers}
					showForm={showForm}
					editingItem={editingItem as Trailer | null}
					trailerForm={trailerForm}
					setTrailerForm={setTrailerForm}
					onAddNew={startAddNew}
					onEdit={tr => { startEditTrailer(tr); }}
					onDelete={deleteTrailer}
					onToggleFunctional={toggleTrailerFunctional}
					onUpdateFuel={updateTankerFuelLevel}
					onCheckAvailability={openAvailabilityCheck}
					onSubmit={handleTrailerFormSubmit}
					onCancelForm={resetForm}
				/>
			)}

			{activeTab === 'bookings' && (
				<BookingsTab
					vehicles={vehicles}
					trailers={trailers}
					allBookings={allBookings}
					allTrailerBookings={allTrailerBookings}
					selectedBookingMonth={selectedBookingMonth}
					setSelectedBookingMonth={setSelectedBookingMonth}
					availabilityForm={availabilityForm}
					setAvailabilityForm={f => setAvailabilityForm(f)}
					getAvailableVehicles={getAvailableVehiclesForBooking}
					getAvailableTrailers={getAvailableTrailers}
					onNewBooking={() => openBookingModal()}
					onEditVehicleBooking={b => openBookingModal(undefined, undefined, b)}
					onEditTrailerBooking={b => openTrailerBookingModal(undefined, b)}
					onDeleteVehicleBooking={id => deleteBooking(id, fetchVehicles)}
					onDeleteTrailerBooking={id => deleteTrailerBooking(id, fetchTrailers)}
					onDayClick={handleDayClick}
				/>
			)}

			{activeTab === 'activity' && <ActivityTab />}

			{/* Modals */}
			{showBookingModal && (
				<BookingModal
					editingBooking={editingBooking}
					bookingForm={bookingForm}
					setBookingForm={setBookingForm}
					bookingConflicts={bookingConflicts}
					vehicles={vehicles}
					trailers={trailers}
					getAvailableVehicles={(sd, ed, st, et, excId) => getAvailVehicles(vehicles, sd, ed, st, et, excId)}
					getAvailableTrailers={(trs, tbs, sd, ed, st, et, excId) => getAvailableTrailers(trs, tbs, sd, ed, st, et, excId)}
					allTrailerBookings={allTrailerBookings}
					onSubmit={handleVehicleBookingSubmit}
					onClose={closeBookingModal}
					onDelete={id => deleteBooking(id, fetchVehicles)}
				/>
			)}

			{showTrailerBookingModal && (
				<TrailerBookingModal
					editingTrailerBooking={editingTrailerBooking}
					trailerBookingForm={trailerBookingForm}
					setTrailerBookingForm={setTrailerBookingForm}
					trailers={trailers}
					allTrailerBookings={allTrailerBookings}
					getAvailableTrailers={getAvailableTrailers}
					onSubmit={handleTrailerBookingSubmit}
					onClose={closeTrailerBookingModal}
					onDelete={id => deleteTrailerBooking(id, fetchTrailers)}
				/>
			)}

			{showDayBookingsModal && (
				<DayBookingsModal
					selectedDay={selectedDay}
					selectedDayBookings={selectedDayBookings}
					onClose={() => setShowDayBookingsModal(false)}
					onEditVehicleBooking={b => { setShowDayBookingsModal(false); openBookingModal(undefined, undefined, b); }}
					onEditTrailerBooking={b => { setShowDayBookingsModal(false); openTrailerBookingModal(undefined, b); }}
					onDeleteVehicleBooking={id => deleteBooking(id, fetchVehicles)}
					onDeleteTrailerBooking={id => deleteTrailerBooking(id, fetchTrailers)}
					onUpdateDayBookings={setSelectedDayBookings}
				/>
			)}

			{showAssignModal && assigningItem && (
				<AssignDriverModal
					assigningItem={assigningItem}
					assignmentType={assignmentType}
					setAssignmentType={setAssignmentType}
					selectedPersonnelId={selectedPersonnelId}
					setSelectedPersonnelId={setSelectedPersonnelId}
					customDriver={customDriver}
					setCustomDriver={setCustomDriver}
					personnel={personnel}
					onAssign={handleAssignment}
					onClose={closeAssignModal}
				/>
			)}

			{showHistoryModal && historyItem && (
				<HistoryModal
					historyItem={historyItem}
					historyLogs={historyLogs}
					historyLoading={historyLoading}
					onClose={closeHistoryModal}
					onOpenAvailability={item => { closeHistoryModal(); openAvailabilityCheck(item); }}
					onOpenBooking={vehicle => { closeHistoryModal(); openBookingModal(vehicle); }}
				/>
			)}

			{showAvailabilityModal && availabilityCheckVehicle && (
				<AvailabilityCheckModal
					availabilityCheckVehicle={availabilityCheckVehicle}
					availabilityForm={availabilityForm}
					setAvailabilityForm={setAvailabilityForm}
					availabilityResult={availabilityResult}
					onCheck={checkAvailability}
					onClose={closeAvailabilityModal}
					onBookVehicle={handleOpenBookingFromAvailability}
				/>
			)}
		</div>
	);
}
