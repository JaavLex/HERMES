import { useTranslation } from 'react-i18next';
import {
	AlertTriangle,
	Caravan,
	CheckCircle,
	Fuel,
	Link,
	Printer,
	Truck,
	Unlink,
	User,
	Wrench,
} from 'lucide-react';
import type { Vehicle, Trailer, TrailerBooking } from '../../types/transport';
import type { Personnel } from '../../types/personnel';

interface OverviewTabProps {
	vehicles: Vehicle[];
	trailers: Trailer[];
	personnel: Personnel[];
	allTrailerBookings: TrailerBooking[];
	isAssigned: (item: Vehicle | Trailer) => boolean;
	isVehicleCurrentlyBooked: (v: Vehicle) => boolean;
	isTrailerCurrentlyBooked: (t: Trailer) => boolean;
	getAssignedName: (item: Vehicle | Trailer) => string | null;
	getFuelPercentage: (v: Vehicle) => number;
	getTankerFuelPercentage: (t: Trailer) => number;
	getTrailerTypeDisplay: (t: Trailer) => string;
	onAssign: (type: 'vehicle' | 'trailer', item: Vehicle | Trailer) => void;
	onUnassign: (type: 'vehicle' | 'trailer', id: string) => void;
	onOpenHistory: (type: 'vehicle' | 'trailer', item: Vehicle | Trailer) => void;
	onPrintOverview: () => void;
	onPrintInventory: () => void;
}

export default function OverviewTab({
	vehicles,
	trailers,
	isAssigned,
	isVehicleCurrentlyBooked,
	isTrailerCurrentlyBooked,
	getAssignedName,
	getFuelPercentage,
	getTankerFuelPercentage,
	getTrailerTypeDisplay,
	onAssign,
	onUnassign,
	onOpenHistory,
	onPrintOverview,
	onPrintInventory,
}: OverviewTabProps) {
	const { t } = useTranslation();

	const availableVehicles = vehicles.filter(
		v => v.isFunctional && !isAssigned(v) && !isVehicleCurrentlyBooked(v)
	);
	const availableTrailers = trailers.filter(
		tr => tr.isFunctional && !isAssigned(tr) && !isTrailerCurrentlyBooked(tr)
	);
	const inUseVehicles = vehicles.filter(v => isAssigned(v) || isVehicleCurrentlyBooked(v));
	const inUseTrailers = trailers.filter(tr => isAssigned(tr) || isTrailerCurrentlyBooked(tr));
	const nonFunctionalVehicles = vehicles.filter(v => !v.isFunctional);

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
			{/* Print Buttons */}
			<div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
				<button
					className="btn btn-secondary"
					onClick={onPrintInventory}
					style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
				>
					<Printer size={16} />
					{t('transport.printInventory')}
				</button>
				<button
					className="btn btn-secondary"
					onClick={onPrintOverview}
					style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
				>
					<Printer size={16} />
					{t('transport.printOverview')}
				</button>
			</div>

			{/* Available Section */}
			<div className="card">
				<div className="card-header">
					<h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<CheckCircle color="var(--success)" size={20} />
						{t('transport.available')} ({availableVehicles.length + availableTrailers.length})
					</h2>
				</div>

				{/* Available Vehicles */}
				{availableVehicles.length > 0 && (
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
							{t('nav.vehicles')} ({availableVehicles.length})
						</div>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
								gap: '12px',
							}}
						>
							{availableVehicles.map(vehicle => (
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
									<div onClick={() => onOpenHistory('vehicle', vehicle)} style={{ cursor: 'pointer', flex: 1 }}>
										<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
											<span style={{ fontWeight: 'bold', fontSize: '14px' }}>{vehicle.name}</span>
											{vehicle.isLogisticPlatoon && (
												<span style={{ fontSize: '9px', padding: '2px 5px', background: 'var(--olive-dark)', color: 'white', borderRadius: '3px', fontWeight: 'bold' }}>
													LOG
												</span>
											)}
										</div>
										<div style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.7 }}>{vehicle.licensePlate}</div>
										<div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{vehicle.vehicleType}</div>
										<div style={{ fontSize: '11px', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
											<Fuel size={12} style={{ opacity: 0.7 }} />
											<span>{getFuelPercentage(vehicle)}%</span>
										</div>
										{vehicle.notes && (
											<div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', fontStyle: 'italic' }}>
												{vehicle.notes}
											</div>
										)}
									</div>
									<button
										className="btn btn-small btn-primary"
										onClick={() => onAssign('vehicle', vehicle)}
										style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '11px', padding: '6px' }}
									>
										<Link size={12} /> {t('transport.assign')}
									</button>
								</div>
							))}
						</div>
					</div>
				)}

				{/* Available Trailers */}
				{availableTrailers.length > 0 && (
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
							{t('nav.trailers')} ({availableTrailers.length})
						</div>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
								gap: '12px',
							}}
						>
							{availableTrailers.map(trailer => (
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
									<div onClick={() => onOpenHistory('trailer', trailer)} style={{ cursor: 'pointer', flex: 1 }}>
										<div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '6px' }}>{trailer.name}</div>
										<div style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.7 }}>{trailer.licensePlate}</div>
										<div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
											{getTrailerTypeDisplay(trailer)}
										</div>
										{trailer.trailerType === 'FUEL_TANKER' && trailer.fuelCapacity && (
											<div style={{ fontSize: '11px', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
												<Fuel size={12} style={{ opacity: 0.7 }} />
												<span>{getTankerFuelPercentage(trailer)}% full</span>
											</div>
										)}
									</div>
									<button
										className="btn btn-small btn-primary"
										onClick={() => onAssign('trailer', trailer)}
										style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '11px', padding: '6px' }}
									>
										<Link size={12} /> {t('transport.assign')}
									</button>
								</div>
							))}
						</div>
					</div>
				)}

				{availableVehicles.length + availableTrailers.length === 0 && (
					<div style={{ textAlign: 'center', padding: '30px', opacity: 0.6, fontSize: '14px' }}>
						No vehicles or trailers available. All are either {t('transport.mobile.inUse')} or non-functional.
					</div>
				)}
			</div>

			{/* In Use Section */}
			<div className="card">
				<div className="card-header">
					<h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
						<User color="var(--olive-dark)" size={20} />
						{t('transport.inUse')} ({inUseVehicles.length + inUseTrailers.length})
					</h2>
				</div>

				{/* In Use Vehicles */}
				{inUseVehicles.length > 0 && (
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
							Vehicles ({inUseVehicles.length})
						</div>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
								gap: '12px',
							}}
						>
							{inUseVehicles.map(vehicle => (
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
									<div onClick={() => onOpenHistory('vehicle', vehicle)} style={{ cursor: 'pointer', flex: 1 }}>
										<div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
											<span style={{ fontWeight: 'bold', fontSize: '14px' }}>{vehicle.name}</span>
											{vehicle.isLogisticPlatoon && (
												<span style={{ fontSize: '9px', padding: '2px 5px', background: 'var(--olive-dark)', color: 'white', borderRadius: '3px', fontWeight: 'bold' }}>
													LOG
												</span>
											)}
										</div>
										<div style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.7 }}>{vehicle.licensePlate}</div>
										<div style={{ fontSize: '12px', marginTop: '8px', padding: '6px 8px', background: 'var(--bg-tertiary)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
											<User size={13} />
											<span style={{ fontWeight: '500', fontSize: '11px' }}>{getAssignedName(vehicle)}</span>
										</div>
										{vehicle.notes && (
											<div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px', fontStyle: 'italic' }}>{vehicle.notes}</div>
										)}
									</div>
									{!isVehicleCurrentlyBooked(vehicle) && (
										<button
											className="btn btn-small btn-secondary"
											onClick={() => onUnassign('vehicle', vehicle.id)}
											style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '11px', padding: '6px' }}
										>
											<Unlink size={12} /> {t('transport.release')}
										</button>
									)}
								</div>
							))}
						</div>
					</div>
				)}

				{/* In Use Trailers */}
				{inUseTrailers.length > 0 && (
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
							Trailers ({inUseTrailers.length})
						</div>
						<div
							style={{
								display: 'grid',
								gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
								gap: '12px',
							}}
						>
							{inUseTrailers.map(trailer => (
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
									<div onClick={() => onOpenHistory('trailer', trailer)} style={{ cursor: 'pointer', flex: 1 }}>
										<div style={{ fontWeight: 'bold', fontSize: '14px', marginBottom: '6px' }}>{trailer.name}</div>
										<div style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.7 }}>{trailer.licensePlate}</div>
										<div style={{ fontSize: '12px', marginTop: '8px', padding: '6px 8px', background: 'var(--bg-tertiary)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
											<User size={13} />
											<span style={{ fontWeight: '500', fontSize: '11px' }}>{getAssignedName(trailer)}</span>
										</div>
									</div>
									{!isTrailerCurrentlyBooked(trailer) && (
										<button
											className="btn btn-small btn-secondary"
											onClick={() => onUnassign('trailer', trailer.id)}
											style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '11px', padding: '6px' }}
										>
											<Unlink size={12} /> {t('transport.release')}
										</button>
									)}
								</div>
							))}
						</div>
					</div>
				)}

				{inUseVehicles.length + inUseTrailers.length === 0 && (
					<div style={{ textAlign: 'center', padding: '30px', opacity: 0.6, fontSize: '14px' }}>
						{t('transport.noVehiclesOrTrailersCurrentlyInUse')}
					</div>
				)}
			</div>

			{/* Vehicles needing attention */}
			{nonFunctionalVehicles.length > 0 && (
				<div className="card" style={{ borderLeft: '4px solid var(--warning)' }}>
					<div className="card-header">
						<h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
							<AlertTriangle color="var(--warning)" size={20} />
							{t('transport.vehiclesRequiringAttention')}
						</h2>
					</div>
					<div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
						{nonFunctionalVehicles.map(vehicle => (
							<div key={vehicle.id} style={{ padding: '12px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
								<div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{vehicle.name}</div>
								<div style={{ fontSize: '12px', fontFamily: 'monospace' }}>{vehicle.licensePlate}</div>
								<div style={{ color: 'var(--error)', fontSize: '12px', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
									<Wrench size={12} /> {t('transport.inRepairSection')}
								</div>
							</div>
						))}
					</div>
				</div>
			)}

			</div>
	);
}
