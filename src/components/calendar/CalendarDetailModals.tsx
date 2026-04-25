import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import {
	User,
	Users,
	ClipboardList,
	Package,
	Truck,
	Car,
	Fuel,
	Wrench,
	AlertCircle,
	BookOpen,
	X,
} from 'lucide-react';
import { getDateFnsLocale } from '../../i18n';
import type { Personnel } from '../../types/personnel';
import type { CommandSquad, Squad } from '../../types/org';
import type { LogisticalOrder, OrderItem } from '../../types/logistics';
import type { Vehicle, Trailer } from '../../types/transport';
import type { JournalEntry } from '../../types/calendar';
import RouteViewerModal from '../RouteViewerModal';
import ConvoyViewerModal from '../ConvoyViewerModal';
import type { Route } from '../../types/route';
import type { ConvoyItinerary } from '../../types/convoy';

interface PersonnelModalProps {
	person: Personnel;
	getRankAbbr: (rank: string) => string;
	onClose: () => void;
}

export function PersonnelDetailModal({ person, getRankAbbr, onClose }: PersonnelModalProps) {
	const navigate = useNavigate();
	const { t } = useTranslation();
	const licenses = Array.isArray(person.licenses)
		? person.licenses
		: person.licenses
		? (() => { try { return JSON.parse(person.licenses as unknown as string); } catch { return []; } })()
		: [];

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content cal-detail-modal personnel-modal" onClick={e => e.stopPropagation()}>
				<div className="modal-header">
					<h2><User size={20} /> Personnel Details</h2>
					<button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={24} /></button>
				</div>
				<div className="cal-detail-content">
					<div className="personnel-status-badges">
						{person.presence === false
							? <span className="status-badge is-danger">{t('common.absent')}</span>
							: <span className="status-badge is-ok">{t('common.present')}</span>}
						{person.weaponRestriction && <span className="status-badge is-warn">{t('personnel.noWeapon')}</span>}
						{person.medicalExemption && <span className="status-badge is-info">{t('personnel.medicalExemption')}</span>}
					</div>
					<div className="cal-detail-row"><span className="label">Rank:</span><span className="value">{getRankAbbr(person.rank)}</span></div>
					<div className="cal-detail-row"><span className="label">Name:</span><span className="value">{person.firstName} {person.lastName}</span></div>
					<div className="cal-detail-row"><span className="label">Function:</span><span className="value">{person.function.replace(/_/g, ' ')}</span></div>
					<div className="cal-detail-row">
						<span className="label">Licenses:</span>
						<span className="value">
							{licenses.length === 0
								? <span className="no-data">None</span>
								: <div className="license-badges">{licenses.map((lic: string) => <span key={lic} className="license-badge">{lic}</span>)}</div>}
						</span>
					</div>
					{person.notes && <div className="cal-detail-section"><span className="label">Notes:</span><p className="personnel-notes">{person.notes}</p></div>}
				</div>
				<div className="cal-detail-actions">
					<button onClick={onClose} className="btn btn-ghost">Close</button>
					<button onClick={() => { onClose(); navigate('/personnel'); }} className="btn btn-primary">Go to Personnel</button>
				</div>
			</div>
		</div>
	);
}

interface SquadModalProps {
	squad: Squad | CommandSquad;
	getRankAbbr: (rank: string) => string;
	onClose: () => void;
}

export function SquadDetailModal({ squad, getRankAbbr, onClose }: SquadModalProps) {
	const navigate = useNavigate();
	const isCommandSquad = 'platoonLeaderId' in squad;
	const cmdSquad = squad as CommandSquad;
	const regSquad = squad as Squad;

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content cal-detail-modal squad-modal" onClick={e => e.stopPropagation()}>
				<div className="modal-header">
					<h2><Users size={20} /> {isCommandSquad ? 'Command Squad' : 'Squad'} Details</h2>
					<button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={24} /></button>
				</div>
				<div className="cal-detail-content">
					<div className="cal-detail-row"><span className="label">Name:</span><span className="value">{squad.name}</span></div>
					{isCommandSquad && (
						<>
							{cmdSquad.platoonLeader && (
								<div className="cal-detail-row">
									<span className="label">Platoon Leader:</span>
									<span className="value">{getRankAbbr(cmdSquad.platoonLeader.rank)} {cmdSquad.platoonLeader.lastName} {cmdSquad.platoonLeader.firstName}</span>
								</div>
							)}
							{cmdSquad.helpers && cmdSquad.helpers.length > 0 && (
								<div className="cal-detail-section">
									<span className="label">Helpers:</span>
									<div className="cal-detail-list">
										{cmdSquad.helpers.map(h => (
											<div key={h.id} className="cal-detail-person">{getRankAbbr(h.rank)} {h.lastName} {h.firstName}</div>
										))}
									</div>
								</div>
							)}
						</>
					)}
					{!isCommandSquad && (
						<>
							{regSquad.squadLeader && (
								<div className="cal-detail-row">
									<span className="label">Squad Leader:</span>
									<span className="value">{getRankAbbr(regSquad.squadLeader.rank)} {regSquad.squadLeader.lastName} {regSquad.squadLeader.firstName}</span>
								</div>
							)}
							{regSquad.members && regSquad.members.length > 0 && (
								<div className="cal-detail-section">
									<span className="label">Members:</span>
									<div className="cal-detail-list">
										{regSquad.members.map(m => (
											<div key={m.id} className="cal-detail-person">{getRankAbbr(m.personnel?.rank || '')} {m.personnel?.lastName} {m.personnel?.firstName}</div>
										))}
									</div>
								</div>
							)}
						</>
					)}
				</div>
				<div className="cal-detail-actions">
					<button onClick={onClose} className="btn btn-ghost">Close</button>
					<button onClick={() => { onClose(); navigate('/organigram'); }} className="btn btn-primary">Go to Organigram</button>
				</div>
			</div>
		</div>
	);
}

interface OrderModalProps {
	order: LogisticalOrder;
	getRankAbbr: (rank: string) => string;
	onClose: () => void;
	onNavigate: (id: string) => void;
}

export function OrderDetailModal({ order, getRankAbbr, onClose, onNavigate }: OrderModalProps) {
	const orderItems: OrderItem[] = order.orderItems
		? typeof order.orderItems === 'string'
			? (() => { try { return JSON.parse(order.orderItems); } catch { return []; } })()
			: (order.orderItems as OrderItem[])
		: [];

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content cal-detail-modal order-detail-modal" onClick={e => e.stopPropagation()}>
				<div className="modal-header">
					<h2><ClipboardList size={20} /> Order Details</h2>
					<button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={24} /></button>
				</div>
				<div className="cal-detail-content">
					<div className="cal-detail-row"><span className="label">Date:</span><span className="value">{format(new Date(order.orderDate), 'dd MMM yyyy', { locale: getDateFnsLocale() })}</span></div>
					<div className="cal-detail-row"><span className="label">Platoon:</span><span className="value">{order.platoon}</span></div>
					<div className="cal-detail-row"><span className="label">Company:</span><span className="value">{order.company}</span></div>
					<div className="cal-detail-row"><span className="label">Person in Charge:</span><span className="value">{getRankAbbr(order.personInChargeRank)} {order.personInChargeName}</span></div>
					<div className="cal-detail-row"><span className="label">Status:</span><span className={`value status-badge ${order.status.toLowerCase()}`}>{order.status}</span></div>
					{order.notes && <div className="cal-detail-row"><span className="label">Notes:</span><span className="value">{order.notes}</span></div>}
					{orderItems.length > 0 && (
						<div className="cal-detail-section">
							<h3><Package size={16} /> Order Items ({orderItems.length})</h3>
							<div className="order-items-table-wrapper">
								<table className="order-items-table">
									<thead><tr><th>Class</th><th>Item</th><th>Source</th><th>Ordered</th><th>Returned</th><th>Used</th></tr></thead>
									<tbody>
										{orderItems.map((item, i) => (
											<tr key={i}>
												<td><span className="nato-class-badge">{item.natoClass}</span></td>
												<td>{item.name}</td>
												<td>{item.sourceName || '-'}</td>
												<td>{item.quantity} {item.unit}</td>
												<td>{item.returned} {item.unit}</td>
												<td className={item.quantity - (item.returned || 0) > 0 ? 'used-positive' : ''}>{item.quantity - (item.returned || 0)} {item.unit}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					)}
				</div>
				<div className="cal-detail-actions">
					<button onClick={onClose} className="btn btn-ghost">Close</button>
					<button onClick={() => { onClose(); onNavigate(order.id); }} className="btn btn-primary">Go to Orders</button>
				</div>
			</div>
		</div>
	);
}

interface VehicleModalProps {
	vehicle: Vehicle;
	personnel: Personnel[];
	getRankAbbr: (rank: string) => string;
	onClose: () => void;
	onNavigate: (id: string) => void;
}

export function VehicleDetailModal({ vehicle, personnel, getRankAbbr, onClose, onNavigate }: VehicleModalProps) {
	const fuelPct = Math.round((vehicle.currentFuel / vehicle.fuelCapacity) * 100);
	const fuelColor = fuelPct < 25 ? '#c62828' : fuelPct < 50 ? '#f57c00' : '#2e7d32';
	const driver = personnel.find(p => p.id === vehicle.assignedToId);

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content cal-detail-modal vehicle-modal" onClick={e => e.stopPropagation()}>
				<div className="modal-header">
					<h2><Truck size={20} /> Vehicle Details</h2>
					<button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={24} /></button>
				</div>
				<div className="cal-detail-content">
					<div className="vehicle-status-badges">
						<span className={`status-badge ${vehicle.isFunctional ? 'is-ok' : 'is-danger'}`}>
							{vehicle.isFunctional ? <><Wrench size={14} /> Operational</> : <><AlertCircle size={14} /> Non-Operational</>}
						</span>
					</div>
					<div className="cal-detail-row"><span className="label">Name:</span><span className="value">{vehicle.name}</span></div>
					<div className="cal-detail-row"><span className="label">License Plate:</span><span className="value vehicle-plate">{vehicle.licensePlate}</span></div>
					<div className="cal-detail-row"><span className="label">Type:</span><span className="value">{vehicle.vehicleType.replace(/_/g, ' ')}</span></div>
					<div className="cal-detail-section">
						<h3><Fuel size={16} /> Fuel Level</h3>
						<div className="fuel-gauge-container">
							<div className="fuel-gauge">
								<div className="fuel-gauge-fill" style={{ width: `${fuelPct}%`, backgroundColor: fuelColor }} />
							</div>
							<div className="fuel-gauge-info">
								<span className="fuel-amount">{Math.round(vehicle.currentFuel)} L</span>
								<span className="fuel-capacity">/ {vehicle.fuelCapacity} L</span>
								<span className="fuel-percent">({fuelPct}%)</span>
							</div>
						</div>
					</div>
					{(vehicle.assignedToId || vehicle.customDriverName) && (
						<div className="cal-detail-row">
							<span className="label">Assigned Driver:</span>
							<span className="value">
								{vehicle.customDriverName
									? `${getRankAbbr(vehicle.customDriverRank || '')} ${vehicle.customDriverName}${vehicle.customDriverCompany ? ` (${vehicle.customDriverCompany})` : ''}`
									: driver ? `${getRankAbbr(driver.rank)} ${driver.lastName} ${driver.firstName}` : 'Unknown'}
							</span>
						</div>
					)}
					{vehicle.notes && <div className="cal-detail-row"><span className="label">Notes:</span><span className="value">{vehicle.notes}</span></div>}
				</div>
				<div className="cal-detail-actions">
					<button onClick={onClose} className="btn btn-ghost">Close</button>
					<button onClick={() => { onClose(); onNavigate(vehicle.id); }} className="btn btn-primary">Go to Transport</button>
				</div>
			</div>
		</div>
	);
}

interface TrailerModalProps {
	trailer: Trailer;
	personnel: Personnel[];
	getRankAbbr: (rank: string) => string;
	onClose: () => void;
	onNavigate: (id: string) => void;
}

export function TrailerDetailModal({ trailer, personnel, getRankAbbr, onClose, onNavigate }: TrailerModalProps) {
	const driver = personnel.find(p => p.id === trailer.assignedToId);
	const isFuelTanker = trailer.trailerType === 'FUEL_TANKER';
	const fuelPct = isFuelTanker && trailer.fuelCapacity
		? Math.round(((trailer.currentFuel || 0) / trailer.fuelCapacity) * 100)
		: 0;
	const fuelColor = fuelPct < 25 ? '#c62828' : fuelPct < 50 ? '#f57c00' : '#2e7d32';

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content cal-detail-modal trailer-modal" onClick={e => e.stopPropagation()}>
				<div className="modal-header">
					<h2><Car size={20} /> Trailer Details</h2>
					<button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={24} /></button>
				</div>
				<div className="cal-detail-content">
					<div className="vehicle-status-badges">
						<span className={`status-badge ${trailer.isFunctional ? 'is-ok' : 'is-danger'}`}>
							{trailer.isFunctional ? <><Wrench size={14} /> Operational</> : <><AlertCircle size={14} /> Non-Operational</>}
						</span>
						{isFuelTanker && <span className="status-badge is-info"><Fuel size={14} /> Fuel Tanker</span>}
					</div>
					<div className="cal-detail-row"><span className="label">Name:</span><span className="value">{trailer.name}</span></div>
					<div className="cal-detail-row"><span className="label">License Plate:</span><span className="value vehicle-plate">{trailer.licensePlate}</span></div>
					<div className="cal-detail-row"><span className="label">Type:</span><span className="value">{trailer.trailerType.replace(/_/g, ' ')}</span></div>
					{isFuelTanker && trailer.fuelCapacity && (
						<div className="cal-detail-section">
							<h3><Fuel size={16} /> Fuel Level</h3>
							<div className="fuel-gauge-container">
								<div className="fuel-gauge">
									<div className="fuel-gauge-fill" style={{ width: `${fuelPct}%`, backgroundColor: fuelColor }} />
								</div>
								<div className="fuel-gauge-info">
									<span className="fuel-amount">{Math.round(trailer.currentFuel || 0)} L</span>
									<span className="fuel-capacity">/ {trailer.fuelCapacity} L</span>
									<span className="fuel-percent">({fuelPct}%)</span>
								</div>
							</div>
						</div>
					)}
					{(trailer.assignedToId || trailer.customDriverName) && (
						<div className="cal-detail-row">
							<span className="label">Assigned Driver:</span>
							<span className="value">
								{trailer.customDriverName
									? `${getRankAbbr(trailer.customDriverRank || '')} ${trailer.customDriverName}${trailer.customDriverCompany ? ` (${trailer.customDriverCompany})` : ''}`
									: driver ? `${getRankAbbr(driver.rank)} ${driver.lastName} ${driver.firstName}` : 'Unknown'}
							</span>
						</div>
					)}
					{trailer.notes && <div className="cal-detail-row"><span className="label">Notes:</span><span className="value">{trailer.notes}</span></div>}
				</div>
				<div className="cal-detail-actions">
					<button onClick={onClose} className="btn btn-ghost">Close</button>
					<button onClick={() => { onClose(); onNavigate(trailer.id); }} className="btn btn-primary">Go to Transport</button>
				</div>
			</div>
		</div>
	);
}

interface JournalModalProps {
	journalDate: Date;
	entry: JournalEntry | null;
	loading: boolean;
	onClose: () => void;
	onNavigate: (date: string) => void;
}

export function JournalModal({ journalDate, entry, loading, onClose, onNavigate }: JournalModalProps) {
	const { t } = useTranslation();
	const dateStr = format(journalDate, 'EEEE, dd MMMM yyyy', { locale: getDateFnsLocale() });

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal-content cal-detail-modal journal-modal" onClick={e => e.stopPropagation()}>
				<div className="modal-header">
					<h2><BookOpen size={20} /> Journal - {dateStr}</h2>
					<button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={24} /></button>
				</div>
				<div className="cal-detail-content">
					{loading ? (
						<div className="journal-loading"><p>Loading journal entry...</p></div>
					) : entry ? (
						<>
							{entry.notes && <div className="journal-section"><h4>Daily Notes</h4><p className="journal-text">{entry.notes}</p></div>}
							<div className="journal-pilc-grid">
								<div className="journal-pilc-section">
									<h4>Retrospective (PILC)</h4>
									{entry.retrospectivePersonnel && <div className="pilc-item"><strong>Personnel:</strong><p>{entry.retrospectivePersonnel}</p></div>}
									{entry.retrospectiveInstruction && <div className="pilc-item"><strong>Instruction:</strong><p>{entry.retrospectiveInstruction}</p></div>}
									{entry.retrospectiveLogistics && <div className="pilc-item"><strong>Logistics:</strong><p>{entry.retrospectiveLogistics}</p></div>}
									{entry.retrospectiveConduct && <div className="pilc-item"><strong>Conduct:</strong><p>{entry.retrospectiveConduct}</p></div>}
									{!entry.retrospectivePersonnel && !entry.retrospectiveInstruction && !entry.retrospectiveLogistics && !entry.retrospectiveConduct && <p className="no-data">{t('journal.noRetrospectiveEntries')}</p>}
								</div>
								<div className="journal-pilc-section">
									<h4>Perspective (PILC)</h4>
									{entry.perspectivePersonnel && <div className="pilc-item"><strong>Personnel:</strong><p>{entry.perspectivePersonnel}</p></div>}
									{entry.perspectiveInstruction && <div className="pilc-item"><strong>Instruction:</strong><p>{entry.perspectiveInstruction}</p></div>}
									{entry.perspectiveLogistics && <div className="pilc-item"><strong>Logistics:</strong><p>{entry.perspectiveLogistics}</p></div>}
									{entry.perspectiveConduct && <div className="pilc-item"><strong>Conduct:</strong><p>{entry.perspectiveConduct}</p></div>}
									{!entry.perspectivePersonnel && !entry.perspectiveInstruction && !entry.perspectiveLogistics && !entry.perspectiveConduct && <p className="no-data">{t('journal.noPerspectiveEntries')}</p>}
								</div>
							</div>
							<div className="journal-meta">
								<span>{t('journal.created')}: {format(new Date(entry.createdAt), 'dd.MM.yyyy HH:mm')}</span>
								<span>{t('journal.updated')}: {format(new Date(entry.updatedAt), 'dd.MM.yyyy HH:mm')}</span>
							</div>
						</>
					) : (
						<div className="journal-empty">
							<BookOpen size={48} strokeWidth={1} />
							<h3>{t('journal.noJournalEntry')}</h3>
							<p>{t('journal.noJournalEntryFor')} {dateStr}.</p>
						</div>
					)}
				</div>
				<div className="cal-detail-actions">
					<button onClick={onClose} className="btn btn-ghost">{t('common.close')}</button>
					<button onClick={() => { onClose(); onNavigate(format(journalDate, 'yyyy-MM-dd')); }} className="btn btn-primary">
						{entry ? t('journal.editEntry') : t('journal.createEntryButton')}
					</button>
				</div>
			</div>
		</div>
	);
}

interface AllDetailModalsProps {
	// Personnel
	showPersonnelModal: boolean;
	selectedPersonnel: Personnel | null;
	onClosePersonnel: () => void;
	getRankAbbr: (rank: string) => string;
	// Squad
	showSquadModal: boolean;
	selectedSquad: Squad | CommandSquad | null;
	onCloseSquad: () => void;
	// Order
	showOrderModal: boolean;
	selectedOrder: LogisticalOrder | null;
	onCloseOrder: () => void;
	onNavigateOrder: (id: string) => void;
	// Route
	showRouteModal: boolean;
	selectedRoute: Route | null;
	onCloseRoute: () => void;
	// Convoy
	showConvoyModal: boolean;
	selectedConvoy: ConvoyItinerary | null;
	onCloseConvoy: () => void;
	// Vehicle
	showVehicleModal: boolean;
	selectedVehicle: Vehicle | null;
	onCloseVehicle: () => void;
	onNavigateVehicle: (id: string) => void;
	personnel: Personnel[];
	// Trailer
	showTrailerModal: boolean;
	selectedTrailer: Trailer | null;
	onCloseTrailer: () => void;
	onNavigateTrailer: (id: string) => void;
	// Journal
	showJournalModal: boolean;
	journalDate: Date | null;
	journalEntry: JournalEntry | null;
	journalLoading: boolean;
	onCloseJournal: () => void;
	onNavigateJournal: (date: string) => void;
}

export default function CalendarDetailModals({
	showPersonnelModal,
	selectedPersonnel,
	onClosePersonnel,
	getRankAbbr,
	showSquadModal,
	selectedSquad,
	onCloseSquad,
	showOrderModal,
	selectedOrder,
	onCloseOrder,
	onNavigateOrder,
	showRouteModal,
	selectedRoute,
	onCloseRoute,
	showConvoyModal,
	selectedConvoy,
	onCloseConvoy,
	showVehicleModal,
	selectedVehicle,
	onCloseVehicle,
	onNavigateVehicle,
	personnel,
	showTrailerModal,
	selectedTrailer,
	onCloseTrailer,
	onNavigateTrailer,
	showJournalModal,
	journalDate,
	journalEntry,
	journalLoading,
	onCloseJournal,
	onNavigateJournal,
}: AllDetailModalsProps) {
	return (
		<>
			{showPersonnelModal && selectedPersonnel && (
				<PersonnelDetailModal person={selectedPersonnel} getRankAbbr={getRankAbbr} onClose={onClosePersonnel} />
			)}
			{showSquadModal && selectedSquad && (
				<SquadDetailModal squad={selectedSquad} getRankAbbr={getRankAbbr} onClose={onCloseSquad} />
			)}
			{showOrderModal && selectedOrder && (
				<OrderDetailModal order={selectedOrder} getRankAbbr={getRankAbbr} onClose={onCloseOrder} onNavigate={onNavigateOrder} />
			)}
			<RouteViewerModal
				isOpen={showRouteModal}
				onClose={onCloseRoute}
				route={selectedRoute as unknown as import('../../types/route').Route | null}
			/>
			<ConvoyViewerModal
				isOpen={showConvoyModal}
				onClose={onCloseConvoy}
				convoy={selectedConvoy || null}
			/>
			{showVehicleModal && selectedVehicle && (
				<VehicleDetailModal vehicle={selectedVehicle} personnel={personnel} getRankAbbr={getRankAbbr} onClose={onCloseVehicle} onNavigate={onNavigateVehicle} />
			)}
			{showTrailerModal && selectedTrailer && (
				<TrailerDetailModal trailer={selectedTrailer} personnel={personnel} getRankAbbr={getRankAbbr} onClose={onCloseTrailer} onNavigate={onNavigateTrailer} />
			)}
			{showJournalModal && journalDate && (
				<JournalModal journalDate={journalDate} entry={journalEntry} loading={journalLoading} onClose={onCloseJournal} onNavigate={onNavigateJournal} />
			)}
		</>
	);
}
