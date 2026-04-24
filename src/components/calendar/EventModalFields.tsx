import React from 'react';
import { useTranslation } from 'react-i18next';
import { format, parseISO } from 'date-fns';
import {
	AlertTriangle,
	User,
	Users,
	Route,
	Navigation,
	Truck,
	Package,
	ClipboardList,
	Car,
	AlertCircle,
} from 'lucide-react';
import type { EventFormData } from '../../hooks/calendar/useEventForm';
import type { Personnel } from '../../types/personnel';
import type { LogisticalOrder } from '../../types/logistics';
import type { Route as DbRoute } from '../../types/route';
import type { ConvoyItinerary } from '../../types/convoy';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../../types/transport';
import type { CommandSquad, Squad } from '../../types/org';
import { EVENT_TYPE_CONFIG, EVENT_TYPE_KEYS } from './calendarHelpers';
import type { EventType } from '../../types/calendar';

interface EventModalFieldsProps {
	formData: EventFormData;
	setFormData: React.Dispatch<React.SetStateAction<EventFormData>>;
	editingEventId?: string | null;
	personnel: Personnel[];
	orders: LogisticalOrder[];
	routes: DbRoute[];
	convoys: ConvoyItinerary[];
	vehicles: Vehicle[];
	trailers: Trailer[];
	squads: Squad[];
	commandSquad: CommandSquad | null;
	vehicleBookings: VehicleBooking[];
	trailerBookings: TrailerBooking[];
	vehicleDriverAssignments: Record<string, string>;
	setVehicleDriverAssignments: React.Dispatch<React.SetStateAction<Record<string, string>>>;
	trailerDriverAssignments: Record<string, string>;
	setTrailerDriverAssignments: React.Dispatch<React.SetStateAction<Record<string, string>>>;
	getRankAbbr: (rank: string) => string;
}

const timeToMins = (t: string) => {
	const [h, m] = t.split(':').map(Number);
	return h * 60 + m;
};

export default function EventModalFields({
	formData,
	setFormData,
	editingEventId,
	personnel,
	orders,
	routes,
	convoys,
	vehicles,
	trailers,
	squads,
	commandSquad,
	vehicleBookings,
	trailerBookings,
	vehicleDriverAssignments,
	setVehicleDriverAssignments,
	trailerDriverAssignments,
	setTrailerDriverAssignments,
	getRankAbbr,
}: EventModalFieldsProps) {
	const { t } = useTranslation();

	const isVehicleBooked = (vehicleId: string) =>
		vehicleBookings.some(b => {
			if (b.vehicleId !== vehicleId || b.status !== 'ACTIVE') return false;
			if (editingEventId && b.eventId === editingEventId) return false;
			const eventDate = formData.date;
			if (eventDate < b.startDate || eventDate > b.endDate) return false;
			const es = timeToMins(formData.startTime || '08:00');
			const ee = timeToMins(formData.endTime || '17:00');
			const bs = timeToMins(b.startTime);
			const be = timeToMins(b.endTime);
			return es < be && ee > bs;
		});

	const getVehicleBookingInfo = (vehicleId: string) =>
		vehicleBookings.find(b => {
			if (b.vehicleId !== vehicleId || b.status !== 'ACTIVE') return false;
			if (editingEventId && b.eventId === editingEventId) return false;
			const eventDate = formData.date;
			if (eventDate < b.startDate || eventDate > b.endDate) return false;
			const es = timeToMins(formData.startTime || '08:00');
			const ee = timeToMins(formData.endTime || '17:00');
			const bs = timeToMins(b.startTime);
			const be = timeToMins(b.endTime);
			return es < be && ee > bs;
		});

	const isTrailerBooked = (trailerId: string) =>
		trailerBookings.some(b => {
			if (b.trailerId !== trailerId || b.status !== 'ACTIVE') return false;
			if (editingEventId && b.eventId === editingEventId) return false;
			const eventDate = formData.date;
			if (eventDate < b.startDate || eventDate > b.endDate) return false;
			const es = timeToMins(formData.startTime || '08:00');
			const ee = timeToMins(formData.endTime || '17:00');
			const bs = timeToMins(b.startTime);
			const be = timeToMins(b.endTime);
			return es < be && ee > bs;
		});

	const toggle = (field: keyof EventFormData, id: string) => {
		setFormData(prev => {
			const current = prev[field] as string[];
			return {
				...prev,
				[field]: current.includes(id) ? current.filter(x => x !== id) : [...current, id],
			};
		});
	};

	return (
		<>
			{/* Title */}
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

			{/* Date / Times */}
			<div className="cal-form-row">
				<div className="cal-form-group">
					<label>{t('common.date')} *</label>
					<input
						type="date"
						value={formData.date}
						onChange={e => setFormData({ ...formData, date: e.target.value })}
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
							const v = e.target.value;
							if (formData.endTime && timeToMins(formData.endTime) <= timeToMins(v)) {
								setFormData({ ...formData, startTime: v, endTime: '' });
							} else {
								setFormData({ ...formData, startTime: v });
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
							const v = e.target.value;
							if (v && formData.startTime && timeToMins(v) <= timeToMins(formData.startTime)) {
								alert('End time must be after start time. Please select a later time.');
								e.target.value = formData.endTime;
								return;
							}
							setFormData({ ...formData, endTime: v });
						}}
					/>
					<small>{t('calendar.leaveEmptyForMarker')}</small>
				</div>
			</div>

			{/* Event type */}
			<div className="cal-form-group">
				<label>{t('calendar.eventType')} *</label>
				<div className="cal-event-type-select">
					{(Object.keys(EVENT_TYPE_CONFIG) as EventType[]).map(type => {
						const config = EVENT_TYPE_CONFIG[type];
						const IconComponent = config.icon;
						return (
							<label
								key={type}
								className={`cal-event-type-option ${formData.eventType === type ? 'selected' : ''}`}
								style={{ '--type-color': config.color } as React.CSSProperties}
							>
								<input
									type="radio"
									name="eventType"
									value={type}
									checked={formData.eventType === type}
									onChange={() => setFormData({ ...formData, eventType: type })}
								/>
								<IconComponent size={16} />
								<span>{t(`calendar.eventTypes.${EVENT_TYPE_KEYS[type]}`)}</span>
							</label>
						);
					})}
				</div>
			</div>

			{/* Priority */}
			<div className="cal-form-group cal-checkbox">
				<label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
					<input
						type="checkbox"
						checked={formData.isPriorityMission}
						onChange={e => setFormData({ ...formData, isPriorityMission: e.target.checked })}
						style={{ width: '16px', height: '16px', margin: 0 }}
					/>
					<AlertTriangle size={16} />
					<span>{t('calendar.priorityMission')}</span>
				</label>
			</div>

			{/* Routes & Convoys */}
			<div className="cal-form-section">
				<h3 className="cal-section-title">
					<Route size={16} /> {t('calendar.routesAndConvoys')}
				</h3>
				<div className="cal-form-group">
					<label><Route size={14} /> {t('calendar.assignedRoutes')}</label>
					<div className="cal-multi-select">
						{routes.length === 0 ? (
							<p className="cal-no-items">{t('calendar.noRoutesAvailable')}</p>
						) : routes.map(r => (
							<label key={r.id} className={`cal-multi-option ${formData.linkedRouteIds.includes(r.id) ? 'selected' : ''}`}>
								<input
									type="checkbox"
									checked={formData.linkedRouteIds.includes(r.id)}
									onChange={() => toggle('linkedRouteIds', r.id)}
								/>
								<span className={`cal-route-type ${r.type.toLowerCase()}`}>{r.type}</span>
								<span>{r.name}</span>
							</label>
						))}
					</div>
				</div>
				<div className="cal-form-group">
					<label><Navigation size={14} /> {t('calendar.assignedConvoys')}</label>
					<div className="cal-multi-select">
						{convoys.length === 0 ? (
							<p className="cal-no-items">{t('calendar.noConvoysAvailable')}</p>
						) : convoys.map(c => (
							<label key={c.id} className={`cal-multi-option ${formData.linkedConvoyIds.includes(c.id) ? 'selected' : ''}`}>
								<input
									type="checkbox"
									checked={formData.linkedConvoyIds.includes(c.id)}
									onChange={() => toggle('linkedConvoyIds', c.id)}
								/>
								<span>{c.name}</span>
							</label>
						))}
					</div>
				</div>
			</div>

			{/* Personnel / Groups assignment */}
			<div className="cal-form-section">
				<h3 className="cal-section-title">
					<Users size={16} /> {t('calendar.personnelGroupsAssignment')}
				</h3>
				<div className="cal-assignment-mode-toggle">
					<button
						type="button"
						className={`cal-mode-btn ${formData.assignmentMode === 'PERSONNEL' ? 'active' : ''}`}
						onClick={() => setFormData({ ...formData, assignmentMode: 'PERSONNEL', linkedSquadIds: [] })}
					>
						<User size={16} /> {t('calendar.individualPersonnel')}
					</button>
					<button
						type="button"
						className={`cal-mode-btn ${formData.assignmentMode === 'GROUPS' ? 'active' : ''}`}
						onClick={() => setFormData({ ...formData, assignmentMode: 'GROUPS', linkedPersonnelIds: [] })}
					>
						<Users size={16} /> {t('calendar.groupsSquads')}
					</button>
				</div>

				{formData.assignmentMode === 'PERSONNEL' ? (
					<div className="cal-form-group">
						<label>{t('calendar.selectPersonnel')}</label>
						<div className="cal-multi-select personnel-select">
							{personnel.length === 0 ? (
								<p className="cal-no-items">{t('calendar.noPersonnelAvailable')}</p>
							) : personnel.map(p => (
								<label key={p.id} className={`cal-multi-option ${formData.linkedPersonnelIds.includes(p.id) ? 'selected' : ''}`}>
									<input
										type="checkbox"
										checked={formData.linkedPersonnelIds.includes(p.id)}
										onChange={() => toggle('linkedPersonnelIds', p.id)}
									/>
									<span className="cal-personnel-rank">{getRankAbbr(p.rank)}</span>
									<span>{p.lastName} {p.firstName}</span>
								</label>
							))}
						</div>
					</div>
				) : (
					<div className="cal-form-group">
						<label>{t('calendar.selectGroupsSquads')}</label>
						<div className="cal-multi-select squads-select">
							{commandSquad && (
								<label className={`cal-multi-option command-squad ${formData.linkedSquadIds.includes(commandSquad.id) ? 'selected' : ''}`}>
									<input
										type="checkbox"
										checked={formData.linkedSquadIds.includes(commandSquad.id)}
										onChange={() => toggle('linkedSquadIds', commandSquad.id)}
									/>
									<span className="cal-squad-badge command">CMD</span>
									<span>{commandSquad.name}</span>
								</label>
							)}
							{squads.length === 0 && !commandSquad ? (
								<p className="cal-no-items">{t('calendar.noSquadsAvailable')}</p>
							) : squads.map(s => (
								<label key={s.id} className={`cal-multi-option ${formData.linkedSquadIds.includes(s.id) ? 'selected' : ''}`}>
									<input
										type="checkbox"
										checked={formData.linkedSquadIds.includes(s.id)}
										onChange={() => toggle('linkedSquadIds', s.id)}
									/>
									<span className="cal-squad-badge">{s.name.charAt(0)}</span>
									<span>{s.name}</span>
								</label>
							))}
						</div>
					</div>
				)}
			</div>

			{/* Vehicles & Trailers */}
			<div className="cal-form-section">
				<h3 className="cal-section-title">
					<Car size={16} /> {t('calendar.vehiclesAndTrailers')}
				</h3>
				<p className="cal-section-hint">
					{formData.assignmentMode === 'PERSONNEL'
						? t('calendar.assignToSelected')
						: t('calendar.assignToSelectedGroups')}
				</p>

				{/* Vehicles */}
				<div className="cal-form-group">
					<label><Truck size={14} /> {t('calendar.vehiclesLabel')}</label>
					<div className="cal-multi-select vehicles-select">
						{vehicles.length === 0 ? (
							<p className="cal-no-items">{t('calendar.noVehiclesAvailable')}</p>
						) : vehicles.map(v => {
							const isBooked = isVehicleBooked(v.id);
							const bookingInfo = isBooked ? getVehicleBookingInfo(v.id) : null;
							const isSelected = formData.linkedVehicleIds.includes(v.id);
							return (
								<div key={v.id} style={{ width: '100%' }}>
									<label
										className={`cal-multi-option ${isSelected ? 'selected' : ''} ${isBooked ? 'disabled booked' : ''}`}
										title={isBooked ? `Booked: ${bookingInfo?.purpose || 'Reserved'}` : ''}
										style={{ marginBottom: isSelected ? '8px' : '0' }}
									>
										<input
											type="checkbox"
											checked={isSelected}
											disabled={isBooked && !isSelected}
											onChange={() => {
												if (isBooked && !isSelected) return;
												if (isSelected) {
													setFormData(prev => ({ ...prev, linkedVehicleIds: prev.linkedVehicleIds.filter(id => id !== v.id) }));
													setVehicleDriverAssignments(prev => { const n = { ...prev }; delete n[v.id]; return n; });
												} else {
													setFormData(prev => ({ ...prev, linkedVehicleIds: [...prev.linkedVehicleIds, v.id] }));
												}
											}}
										/>
										<span className="cal-vehicle-type" style={{ background: v.isLogisticPlatoon ? 'var(--olive-dark)' : '#2c3e50', color: 'white' }}>
											{v.vehicleType}
										</span>
										<span style={{ color: 'var(--text-dark)' }}>{v.name}</span>
										<span className="cal-license-plate">{v.licensePlate}</span>
										{isBooked && (
											<span className="cal-booked-badge" title={bookingInfo?.purpose || 'Reserved'}>
												<AlertCircle size={12} /> {t('calendar.booked')}
											</span>
										)}
									</label>
									{isSelected && (
										<div style={{ marginLeft: '32px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
											<label style={{ fontSize: '12px', fontWeight: '500', minWidth: '80px' }}>{t('calendar.assignDriver')}</label>
											<select
												value={vehicleDriverAssignments[v.id] || ''}
												onChange={e => setVehicleDriverAssignments(prev => ({ ...prev, [v.id]: e.target.value }))}
												style={{ flex: 1, padding: '4px 8px', fontSize: '12px', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'white' }}
											>
												<option value="">{t('calendar.logPlatoonDefault')}</option>
												{personnel
													.filter(p => formData.assignmentMode === 'PERSONNEL' ? formData.linkedPersonnelIds.includes(p.id) : true)
													.map(p => (
														<option key={p.id} value={p.id}>{getRankAbbr(p.rank)} {p.lastName} {p.firstName}</option>
													))}
											</select>
										</div>
									)}
								</div>
							);
						})}
					</div>
				</div>

				{/* Trailers */}
				<div className="cal-form-group">
					<label><Package size={14} /> {t('calendar.trailersLabel')}</label>
					<div className="cal-multi-select trailers-select">
						{trailers.length === 0 ? (
							<p className="cal-no-items">{t('calendar.noTrailersAvailable')}</p>
						) : trailers.map(trailer => {
							const isBooked = isTrailerBooked(trailer.id);
							const isSelected = formData.linkedTrailerIds.includes(trailer.id);
							return (
								<div key={trailer.id} style={{ width: '100%' }}>
									<label
										className={`cal-multi-option ${isSelected ? 'selected' : ''} ${isBooked ? 'disabled booked' : ''}`}
										style={{ marginBottom: isSelected ? '8px' : '0' }}
									>
										<input
											type="checkbox"
											checked={isSelected}
											disabled={isBooked && !isSelected}
											onChange={() => {
												if (isBooked && !isSelected) return;
												if (isSelected) {
													setFormData(prev => ({ ...prev, linkedTrailerIds: prev.linkedTrailerIds.filter(id => id !== trailer.id) }));
													setTrailerDriverAssignments(prev => { const n = { ...prev }; delete n[trailer.id]; return n; });
												} else {
													setFormData(prev => ({ ...prev, linkedTrailerIds: [...prev.linkedTrailerIds, trailer.id] }));
												}
											}}
										/>
										<span className="cal-trailer-type">{trailer.trailerType}</span>
										<span>{trailer.name}</span>
										<span className="cal-license-plate">{trailer.licensePlate}</span>
									</label>
									{isSelected && (
										<div style={{ marginLeft: '32px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
											<label style={{ fontSize: '12px', fontWeight: '500', minWidth: '80px' }}>{t('calendar.assignDriver')}</label>
											<select
												value={trailerDriverAssignments[trailer.id] || ''}
												onChange={e => setTrailerDriverAssignments(prev => ({ ...prev, [trailer.id]: e.target.value }))}
												style={{ flex: 1, padding: '4px 8px', fontSize: '12px', border: '1px solid var(--border-color)', borderRadius: '4px', background: 'white' }}
											>
												<option value="">{t('calendar.logPlatoonDefault')}</option>
												{personnel
													.filter(p => formData.assignmentMode === 'PERSONNEL' ? formData.linkedPersonnelIds.includes(p.id) : true)
													.map(p => (
														<option key={p.id} value={p.id}>{getRankAbbr(p.rank)} {p.lastName} {p.firstName}</option>
													))}
											</select>
										</div>
									)}
								</div>
							);
						})}
					</div>
				</div>
			</div>

			{/* Legacy single personnel */}
			<div className="cal-form-group cal-legacy-field">
				<label><User size={14} /> {t('calendar.primaryContactLegacy')}</label>
				<select
					value={formData.linkedPersonnelId}
					onChange={e => setFormData({ ...formData, linkedPersonnelId: e.target.value })}
				>
					<option value="">{t('calendar.noneOption')}</option>
					{personnel.map(p => (
						<option key={p.id} value={p.id}>{getRankAbbr(p.rank)} {p.lastName} {p.firstName}</option>
					))}
				</select>
			</div>

			{/* Linked orders */}
			<div className="cal-form-group">
				<label><ClipboardList size={14} /> {t('calendar.linkedOrders')}</label>
				<div className="cal-orders-select">
					{(() => {
						const filtered = orders.filter(o => {
							try { return format(parseISO(o.orderDate), 'yyyy-MM-dd') === formData.date; } catch { return false; }
						});
						if (filtered.length === 0) return <p className="cal-no-orders">{t('calendar.noOrdersForDate')}</p>;
						return filtered.map(o => (
							<label key={o.id} className={`cal-order-option ${formData.linkedOrderIds.includes(o.id) ? 'selected' : ''}`}>
								<input
									type="checkbox"
									checked={formData.linkedOrderIds.includes(o.id)}
									onChange={() => toggle('linkedOrderIds', o.id)}
								/>
								<span className={`cal-order-status ${o.status.toLowerCase()}`}>{o.status}</span>
								<span className="cal-order-info">{o.platoon} - {o.company} - {o.personInChargeName}</span>
							</label>
						));
					})()}
				</div>
			</div>

			{/* Notes */}
			<div className="cal-form-group">
				<label>{t('common.notes')}</label>
				<textarea
					value={formData.notes}
					onChange={e => setFormData({ ...formData, notes: e.target.value })}
					rows={3}
					placeholder={t('calendar.additionalNotesPlaceholder')}
				/>
			</div>
		</>
	);
}
