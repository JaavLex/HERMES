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
		<div>
			<div className="page-header">
				<h1>{t('transport.title')}</h1>
				<p>{t('transport.subtitle')}</p>
			</div>

			{/* Stats */}
			{isMobile ? (
				<div style={{ padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: '6px', marginBottom: '16px', fontSize: '12px', display: 'flex', flexWrap: 'wrap', gap: '10px', lineHeight: '1.4' }}>
					<span><strong style={{ color: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)' }}>{availableVehicles}</strong> {t('transport.mobile.vehiclesAvailable')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span><strong style={{ color: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)' }}>{availableTrailers}</strong> {t('transport.mobile.trailersAvailable')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span><strong>{functionalVehicles}/{vehicles.length}</strong> {t('transport.mobile.vehiclesOp')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span><strong>{functionalTrailers}/{trailers.length}</strong> {t('transport.mobile.trailersOp')}</span>
					<span style={{ color: 'var(--text-muted)' }}>|</span>
					<span><strong>{usedVehicles + usedTrailers}</strong> {t('transport.mobile.inUse')}</span>
				</div>
			) : (
				<div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '12px', marginBottom: '20px' }}>
					<div className="stat-card compact" style={{ borderColor: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)' }}>
						<CheckCircle size={20} color={availableVehicles > 0 ? 'var(--success)' : 'var(--warning)'} />
						<div className="stat-value" style={{ color: availableVehicles > 0 ? 'var(--success)' : 'var(--warning)' }}>{availableVehicles}</div>
						<div className="stat-label">{t('transport.vehiclesAvailableLabel')}</div>
					</div>
					<div className="stat-card compact" style={{ borderColor: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)' }}>
						<CheckCircle size={20} color={availableTrailers > 0 ? 'var(--success)' : 'var(--warning)'} />
						<div className="stat-value" style={{ color: availableTrailers > 0 ? 'var(--success)' : 'var(--warning)' }}>{availableTrailers}</div>
						<div className="stat-label">{t('transport.trailersAvailableLabel')}</div>
					</div>
					<div className="stat-card compact" style={{ borderColor: 'var(--olive-dark)', background: 'rgba(85, 107, 47, 0.1)' }}>
						<Shield size={20} color="var(--olive-dark)" />
						<div className="stat-value" style={{ color: 'var(--olive-dark)' }}>{logPlatoonAvailable}/{logPlatoonTotal}</div>
						<div className="stat-label">{t('transport.logPlt')} {t('common.available')}</div>
					</div>
					<div className="stat-card compact">
						<Truck size={20} color="var(--olive-dark)" />
						<div className="stat-value">{functionalVehicles}/{vehicles.length}</div>
						<div className="stat-label">{t('transport.vehiclesOperational')}</div>
					</div>
					<div className="stat-card compact">
						<Caravan size={20} color="var(--olive-dark)" />
						<div className="stat-value">{functionalTrailers}/{trailers.length}</div>
						<div className="stat-label">{t('transport.trailersOperational')}</div>
					</div>
					<div className="stat-card compact">
						<User size={20} color="var(--olive-dark)" />
						<div className="stat-value">{usedVehicles + usedTrailers}</div>
						<div className="stat-label">{t('transport.inUse')}</div>
					</div>
				</div>
			)}

			{/* Tab Nav */}
			<div className="card" style={{ marginBottom: '20px' }}>
				<div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(5, 1fr)', gap: isMobile ? '8px' : '0', borderBottom: isMobile ? 'none' : '2px solid var(--border-color)', padding: isMobile ? '8px' : '0' }}>
					{([
						{ key: 'overview', icon: <Eye size={isMobile ? 18 : 16} />, label: isMobile ? t('transport.mobile.overview') : t('transport.overview') },
						{ key: 'vehicles', icon: <Truck size={isMobile ? 18 : 16} />, label: isMobile ? <><span>{t('transport.mobile.vehicles')}</span><span style={{ fontWeight: 'bold' }}>{vehicles.length}</span></> : `${t('nav.vehicles')} (${vehicles.length})` },
						{ key: 'trailers', icon: <Caravan size={isMobile ? 18 : 16} />, label: isMobile ? <><span>{t('transport.mobile.trailers')}</span><span style={{ fontWeight: 'bold' }}>{trailers.length}</span></> : `${t('nav.trailers')} (${trailers.length})` },
						{ key: 'bookings', icon: <CalendarCheck size={isMobile ? 18 : 16} />, label: isMobile ? <><span>{t('transport.mobile.bookings')}</span><span style={{ fontWeight: 'bold' }}>{allBookings.length}</span></> : `${t('transport.bookings')} (${allBookings.length})` },
						{ key: 'activity', icon: <History size={isMobile ? 18 : 16} />, label: isMobile ? t('transport.mobile.activity') : t('common.activity'), extraStyle: isMobile ? { gridColumn: '1 / -1' } as React.CSSProperties : undefined },
					] as { key: ActiveTab; icon: React.ReactNode; label: React.ReactNode; extraStyle?: React.CSSProperties }[]).map(tab => (
						<button
							key={tab.key}
							className={`btn ${activeTab === tab.key ? 'btn-primary' : 'btn-secondary'}`}
							onClick={() => handleSwitchTab(tab.key)}
							style={{ borderRadius: isMobile ? '6px' : '8px 8px 0 0', borderBottom: !isMobile && activeTab === tab.key ? '2px solid var(--olive-dark)' : 'none', marginBottom: isMobile ? '0' : '-2px', fontSize: isMobile ? '11px' : '14px', padding: isMobile ? '10px 8px' : undefined, display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', gap: isMobile ? '4px' : '8px', ...tab.extraStyle }}
						>
							{tab.icon}
							<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
								{tab.label}
							</div>
						</button>
					))}
				</div>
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
