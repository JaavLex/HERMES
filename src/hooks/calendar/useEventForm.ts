import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import type { CalendarEvent, AssignmentMode, EventType } from '../../types/calendar';

export interface EventFormData {
	title: string;
	date: string;
	startTime: string;
	endTime: string;
	eventType: EventType;
	isPriorityMission: boolean;
	linkedPersonnelId: string;
	linkedOrderIds: string[];
	notes: string;
	assignmentMode: AssignmentMode;
	linkedPersonnelIds: string[];
	linkedSquadIds: string[];
	linkedRouteIds: string[];
	linkedConvoyIds: string[];
	linkedVehicleIds: string[];
	linkedTrailerIds: string[];
}

const DEFAULT_FORM = (date: string): EventFormData => ({
	title: '',
	date,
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

const parseJsonArray = (value: string | null | undefined): string[] => {
	if (!value) return [];
	try {
		return JSON.parse(value);
	} catch {
		return [];
	}
};

export function useEventForm(currentDate: Date) {
	const [formData, setFormData] = useState<EventFormData>(
		DEFAULT_FORM(format(currentDate, 'yyyy-MM-dd'))
	);
	const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
	const [showEventModal, setShowEventModal] = useState(false);
	const [vehicleDriverAssignments, setVehicleDriverAssignments] = useState<Record<string, string>>({});
	const [trailerDriverAssignments, setTrailerDriverAssignments] = useState<Record<string, string>>({});

	const openForCreate = (date: Date) => {
		setEditingEvent(null);
		setFormData(DEFAULT_FORM(format(date, 'yyyy-MM-dd')));
		setVehicleDriverAssignments({});
		setTrailerDriverAssignments({});
		setShowEventModal(true);
	};

	const openForEdit = (event: CalendarEvent) => {
		setEditingEvent(event);
		setFormData({
			title: event.title,
			date: format(parseISO(event.date), 'yyyy-MM-dd'),
			startTime: event.startTime,
			endTime: event.endTime || '',
			eventType: event.eventType || 'INSTRUCTION',
			isPriorityMission: event.isPriorityMission,
			linkedPersonnelId: event.linkedPersonnelId || '',
			linkedOrderIds: parseJsonArray(event.linkedOrderIds),
			notes: event.notes || '',
			assignmentMode: event.assignmentMode || 'PERSONNEL',
			linkedPersonnelIds: parseJsonArray(event.linkedPersonnelIds),
			linkedSquadIds: parseJsonArray(event.linkedSquadIds),
			linkedRouteIds: parseJsonArray(event.linkedRouteIds),
			linkedConvoyIds: parseJsonArray(event.linkedConvoyIds),
			linkedVehicleIds: parseJsonArray(event.linkedVehicleIds),
			linkedTrailerIds: parseJsonArray(event.linkedTrailerIds),
		});
		setVehicleDriverAssignments({});
		setTrailerDriverAssignments({});
		setShowEventModal(true);
	};

	const closeModal = () => setShowEventModal(false);

	const toggleMultiId = (field: keyof EventFormData, id: string) => {
		setFormData(prev => {
			const current = prev[field] as string[];
			return {
				...prev,
				[field]: current.includes(id)
					? current.filter(x => x !== id)
					: [...current, id],
			};
		});
	};

	const removeVehicleDriver = (vehicleId: string) => {
		setFormData(prev => ({
			...prev,
			linkedVehicleIds: prev.linkedVehicleIds.filter(id => id !== vehicleId),
		}));
		setVehicleDriverAssignments(prev => {
			const next = { ...prev };
			delete next[vehicleId];
			return next;
		});
	};

	const removeTrailerDriver = (trailerId: string) => {
		setFormData(prev => ({
			...prev,
			linkedTrailerIds: prev.linkedTrailerIds.filter(id => id !== trailerId),
		}));
		setTrailerDriverAssignments(prev => {
			const next = { ...prev };
			delete next[trailerId];
			return next;
		});
	};

	return {
		formData,
		setFormData,
		editingEvent,
		showEventModal,
		vehicleDriverAssignments,
		setVehicleDriverAssignments,
		trailerDriverAssignments,
		setTrailerDriverAssignments,
		openForCreate,
		openForEdit,
		closeModal,
		toggleMultiId,
		removeVehicleDriver,
		removeTrailerDriver,
	};
}
