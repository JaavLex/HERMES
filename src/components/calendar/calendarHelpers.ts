import type { CalendarEvent, EventType } from '../../types/calendar';
import {
	GraduationCap,
	Package,
	Truck,
	Dumbbell,
	User,
	ClipboardList,
} from 'lucide-react';

export const EVENT_TYPE_CONFIG: Record<
	EventType,
	{ label: string; color: string; icon: typeof GraduationCap }
> = {
	INSTRUCTION: { label: 'Instruction', color: '#3498db', icon: GraduationCap },
	SUPPLY_MISSION: { label: 'Supply Mission', color: '#27ae60', icon: Package },
	TRANSPORT: { label: 'Transport', color: '#9b59b6', icon: Truck },
	EXERCISE: { label: 'Exercise', color: '#f39c12', icon: Dumbbell },
	MEETING: { label: 'Meeting', color: '#1abc9c', icon: User },
	OTHER: { label: 'Other', color: '#7f8c8d', icon: ClipboardList },
};

export const PRIORITY_COLOR = '#e74c3c';

export const EVENT_TYPE_KEYS: Record<EventType, string> = {
	INSTRUCTION: 'instruction',
	SUPPLY_MISSION: 'supplyMission',
	TRANSPORT: 'transport',
	EXERCISE: 'exercise',
	MEETING: 'meeting',
	OTHER: 'other',
};

export const HOURS = Array.from({ length: 24 }, (_, i) => i);

export const parseJsonArray = (value: string | null | undefined): string[] => {
	if (!value) return [];
	try {
		return JSON.parse(value);
	} catch {
		return [];
	}
};

export const timeToMinutes = (time: string): number => {
	const [hours, minutes] = time.split(':').map(Number);
	return hours * 60 + minutes;
};

export const getEventsWithColumns = (
	dayEvents: CalendarEvent[]
): { event: CalendarEvent; column: number; totalColumns: number }[] => {
	if (dayEvents.length === 0) return [];

	const sorted = [...dayEvents].sort((a, b) => {
		const aStart = timeToMinutes(a.startTime);
		const bStart = timeToMinutes(b.startTime);
		if (aStart !== bStart) return aStart - bStart;
		const aEnd = a.endTime ? timeToMinutes(a.endTime) : aStart;
		const bEnd = b.endTime ? timeToMinutes(b.endTime) : bStart;
		return bEnd - aEnd;
	});

	const result: { event: CalendarEvent; column: number; totalColumns: number }[] = [];
	const columns: { endTime: number }[] = [];

	for (const event of sorted) {
		const eventStart = timeToMinutes(event.startTime);
		const eventEnd = event.endTime ? timeToMinutes(event.endTime) : eventStart + 15;

		let column = -1;
		for (let i = 0; i < columns.length; i++) {
			if (columns[i].endTime <= eventStart) {
				column = i;
				columns[i].endTime = eventEnd;
				break;
			}
		}
		if (column === -1) {
			column = columns.length;
			columns.push({ endTime: eventEnd });
		}
		result.push({ event, column, totalColumns: 0 });
	}

	const groups: number[][] = [];
	for (let i = 0; i < result.length; i++) {
		const eventA = result[i].event;
		const aStart = timeToMinutes(eventA.startTime);
		const aEnd = eventA.endTime ? timeToMinutes(eventA.endTime) : aStart + 15;
		let foundGroup = false;
		for (const group of groups) {
			for (const idx of group) {
				const eventB = result[idx].event;
				const bStart = timeToMinutes(eventB.startTime);
				const bEnd = eventB.endTime ? timeToMinutes(eventB.endTime) : bStart + 15;
				if (aStart < bEnd && aEnd > bStart) {
					group.push(i);
					foundGroup = true;
					break;
				}
			}
			if (foundGroup) break;
		}
		if (!foundGroup) groups.push([i]);
	}

	let merged = true;
	while (merged) {
		merged = false;
		for (let i = 0; i < groups.length && !merged; i++) {
			for (let j = i + 1; j < groups.length && !merged; j++) {
				for (const idxA of groups[i]) {
					const eventA = result[idxA].event;
					const aStart = timeToMinutes(eventA.startTime);
					const aEnd = eventA.endTime ? timeToMinutes(eventA.endTime) : aStart + 15;
					for (const idxB of groups[j]) {
						const eventB = result[idxB].event;
						const bStart = timeToMinutes(eventB.startTime);
						const bEnd = eventB.endTime ? timeToMinutes(eventB.endTime) : bStart + 15;
						if (aStart < bEnd && aEnd > bStart) {
							groups[i] = [...groups[i], ...groups[j]];
							groups.splice(j, 1);
							merged = true;
							break;
						}
					}
					if (merged) break;
				}
			}
		}
	}

	for (const group of groups) {
		const maxColumn = Math.max(...group.map(idx => result[idx].column)) + 1;
		for (const idx of group) {
			result[idx].totalColumns = maxColumn;
		}
	}

	return result;
};

export const getEventStyle = (
	event: CalendarEvent,
	isWeekView: boolean,
	column = 0,
	totalColumns = 1
): React.CSSProperties => {
	const startMinutes = timeToMinutes(event.startTime);
	const startHour = Math.floor(startMinutes / 60);
	const startOffset = startMinutes % 60;
	const pixelsPerHour = isWeekView ? 40 : 60;
	const baseTop = (startHour * 60 + startOffset) * (pixelsPerHour / 60);
	const baseColor = event.isPriorityMission
		? PRIORITY_COLOR
		: EVENT_TYPE_CONFIG[event.eventType]?.color || '#3498db';
	const widthPercent = 100 / totalColumns;
	const leftPercent = column * widthPercent;
	const gap = totalColumns > 1 ? 2 : 0;

	if (!event.endTime) {
		return {
			top: `${baseTop}px`,
			minHeight: isWeekView ? '24px' : '60px',
			height: 'auto',
			backgroundColor: baseColor,
			left: `${leftPercent}%`,
			width: `calc(${widthPercent}% - ${gap}px)`,
		};
	}

	const endMinutes = timeToMinutes(event.endTime);
	const durationMinutes = endMinutes - startMinutes;
	const height = durationMinutes * (pixelsPerHour / 60);

	return {
		top: `${baseTop}px`,
		height: `${Math.max(height, 30)}px`,
		backgroundColor: baseColor,
		left: `${leftPercent}%`,
		width: `calc(${widthPercent}% - ${gap}px)`,
	};
};
