import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import type { EventFormData } from '../../hooks/calendar/useEventForm';
import type { Personnel } from '../../types/personnel';
import type { LogisticalOrder } from '../../types/logistics';
import type { Route } from '../../types/route';
import type { ConvoyItinerary } from '../../types/convoy';
import type { Vehicle, Trailer, VehicleBooking, TrailerBooking } from '../../types/transport';
import type { CommandSquad, Squad } from '../../types/org';
import EventModalFields from './EventModalFields';

interface EventModalProps {
	isEditing: boolean;
	editingEventId?: string | null;
	formData: EventFormData;
	setFormData: React.Dispatch<React.SetStateAction<EventFormData>>;
	personnel: Personnel[];
	orders: LogisticalOrder[];
	routes: Route[];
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
	onClose: () => void;
	onSubmit: (e: React.FormEvent) => void;
}

export default function EventModal({
	isEditing,
	editingEventId,
	formData,
	setFormData,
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
	onClose,
	onSubmit,
}: EventModalProps) {
	const { t } = useTranslation();
	const isMobile = useMediaQuery('(max-width: 768px)');

	return (
		<div className="modal-overlay" onClick={onClose}>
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
						{isEditing ? t('calendar.editEventTitle') : t('calendar.newEvent')}
					</h2>
					<button onClick={onClose} className="close-btn">
						<X size={24} />
					</button>
				</div>
				<form onSubmit={onSubmit}>
					<EventModalFields
						formData={formData}
						setFormData={setFormData}
						editingEventId={editingEventId}
						personnel={personnel}
						orders={orders}
						routes={routes}
						convoys={convoys}
						vehicles={vehicles}
						trailers={trailers}
						squads={squads}
						commandSquad={commandSquad}
						vehicleBookings={vehicleBookings}
						trailerBookings={trailerBookings}
						vehicleDriverAssignments={vehicleDriverAssignments}
						setVehicleDriverAssignments={setVehicleDriverAssignments}
						trailerDriverAssignments={trailerDriverAssignments}
						setTrailerDriverAssignments={setTrailerDriverAssignments}
						getRankAbbr={getRankAbbr}
					/>
					<div className="cal-form-actions">
						<button type="button" onClick={onClose} className="btn btn-ghost">
							{t('common.cancel')}
						</button>
						<button type="submit" className="btn btn-primary">
							{isEditing ? t('calendar.updateEvent') : t('calendar.createEvent')}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
