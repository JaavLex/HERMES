import type { LogisticalOrder } from './logistics';

export type EventType =
	| 'INSTRUCTION'
	| 'SUPPLY_MISSION'
	| 'TRANSPORT'
	| 'EXERCISE'
	| 'MEETING'
	| 'OTHER';

export type AssignmentMode = 'PERSONNEL' | 'GROUPS';

export interface CalendarEvent {
	id: string;
	title: string;
	date: string;
	startTime: string;
	endTime?: string | null;
	eventType: EventType;
	isPriorityMission: boolean;
	notes?: string | null;
	linkedPersonnelId?: string | null;
	linkedOrderIds?: string | null;
	linkedOrders?: LogisticalOrder[];
	assignmentMode?: AssignmentMode;
	linkedPersonnelIds?: string | null;
	linkedSquadIds?: string | null;
	linkedRouteIds?: string | null;
	linkedConvoyIds?: string | null;
	linkedVehicleIds?: string | null;
	linkedTrailerIds?: string | null;
	createdAt: string;
	updatedAt: string;
}

/** Shape of the journal entry returned by GET /api/journal */
export interface JournalEntry {
	id: string;
	date: string;
	notes?: string;
	retrospectivePersonnel?: string;
	retrospectiveInstruction?: string;
	retrospectiveLogistics?: string;
	retrospectiveConduct?: string;
	perspectivePersonnel?: string;
	perspectiveInstruction?: string;
	perspectiveLogistics?: string;
	perspectiveConduct?: string;
	createdAt: string;
	updatedAt: string;
}

export type ViewMode = 'week' | 'day';
