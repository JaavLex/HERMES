import { format } from 'date-fns';
import { getDateFnsLocale } from '../../i18n';
import type { CalendarEvent } from '../../types/calendar';
import { EVENT_TYPE_CONFIG, EVENT_TYPE_KEYS, parseJsonArray, timeToMinutes } from './calendarHelpers';

interface PrintHelpers {
	getPersonnelName: (id: string) => string;
	getSquadName: (id: string) => string;
	getVehicleName: (id: string) => string;
	getTrailerName: (id: string) => string;
	getRouteName: (id: string) => string;
	getConvoyName: (id: string) => string;
	t: (key: string) => string;
}

const openPrintWindow = (html: string): void => {
	const blob = new Blob([html], { type: 'text/html' });
	const url = URL.createObjectURL(blob);
	const win = window.open(url, '_blank', 'width=900,height=700,scrollbars=yes,resizable=yes');
	if (win) {
		win.addEventListener('load', () => {
			setTimeout(() => {
				win.print();
				URL.revokeObjectURL(url);
			}, 300);
		});
	} else {
		URL.revokeObjectURL(url);
	}
};

export const printDayView = (
	currentDate: Date,
	events: CalendarEvent[],
	helpers: PrintHelpers
): void => {
	const { getPersonnelName, getSquadName, getVehicleName, getTrailerName, getRouteName, getConvoyName, t } = helpers;
	const sorted = [...events].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

	let eventsHtml = '';
	if (sorted.length === 0) {
		eventsHtml = `<div class="no-events">${t('calendar.noEventsScheduled')}</div>`;
	} else {
		eventsHtml = `<table class="events-table"><thead><tr>
			<th style="width:80px">${t('calendar.eventTable.time')}</th>
			<th>${t('calendar.eventTable.event')}</th>
			<th>${t('calendar.eventTable.assignments')}</th>
		</tr></thead><tbody>`;

		for (const event of sorted) {
			const typeConfig = EVENT_TYPE_CONFIG[event.eventType];
			const linkedPersonnelIds = parseJsonArray(event.linkedPersonnelIds);
			const linkedSquadIds = parseJsonArray(event.linkedSquadIds);
			const linkedVehicleIds = parseJsonArray(event.linkedVehicleIds);
			const linkedTrailerIds = parseJsonArray(event.linkedTrailerIds);
			const linkedRouteIds = parseJsonArray(event.linkedRouteIds);
			const linkedConvoyIds = parseJsonArray(event.linkedConvoyIds);
			const linkedOrderIds = parseJsonArray(event.linkedOrderIds);

			let assignmentsHtml = '<div class="assignments">';
			if (linkedPersonnelIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.personnelLabel')}:</strong> ${linkedPersonnelIds.map(id => getPersonnelName(id)).join(', ')}</div>`;
			if (linkedSquadIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.groupsLabel')}:</strong> ${linkedSquadIds.map(id => getSquadName(id)).join(', ')}</div>`;
			if (linkedVehicleIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.vehiclesLabel')}:</strong> ${linkedVehicleIds.map(id => getVehicleName(id)).join(', ')}</div>`;
			if (linkedTrailerIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.trailersLabel')}:</strong> ${linkedTrailerIds.map(id => getTrailerName(id)).join(', ')}</div>`;
			if (linkedRouteIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.routesLabel')}:</strong> ${linkedRouteIds.map(id => getRouteName(id)).join(', ')}</div>`;
			if (linkedConvoyIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.convoysLabel')}:</strong> ${linkedConvoyIds.map(id => getConvoyName(id)).join(', ')}</div>`;
			if (linkedOrderIds.length > 0) assignmentsHtml += `<div><strong>${t('calendar.ordersLabel')}:</strong> ${linkedOrderIds.map(id => '#' + id.slice(-8).toUpperCase()).join(', ')}</div>`;
			assignmentsHtml += '</div>';

			const notesHtml = event.notes ? `<div class="notes"><strong>${t('calendar.notes')}:</strong> ${event.notes.replace(/\n/g, '<br>')}</div>` : '';
			const priorityHtml = event.isPriorityMission ? `<span class="priority-badge">! ${t('calendar.priorityLabel')}</span>` : '';

			eventsHtml += '<tr>';
			eventsHtml += `<td><strong>${event.startTime}</strong>${event.endTime ? '<br>- ' + event.endTime : ''}</td>`;
			eventsHtml += `<td><div class="event-title">${event.title}</div>`;
			eventsHtml += `<span class="event-type" style="background:${typeConfig?.color || '#7f8c8d'}">${t(`calendar.eventTypes.${EVENT_TYPE_KEYS[event.eventType]}`)}</span>`;
			eventsHtml += priorityHtml + notesHtml + '</td>';
			eventsHtml += `<td>${assignmentsHtml}</td></tr>`;
		}
		eventsHtml += '</tbody></table>';
	}

	const priorityCount = sorted.filter(e => e.isPriorityMission).length;
	const dateStr = format(currentDate, 'EEEE, dd MMMM yyyy', { locale: getDateFnsLocale() });
	const printedStr = format(new Date(), 'dd.MM.yyyy HH:mm');

	const html = `<!DOCTYPE html><html><head><title>Mission Calendar - ${format(currentDate, 'dd.MM.yyyy')}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4;margin:15mm}body{font-family:Arial,sans-serif;font-size:11px;line-height:1.4;color:#333;padding:20px}.header{text-align:center;border-bottom:3px solid #4a5d23;padding-bottom:15px;margin-bottom:20px}.header h1{font-size:18px;color:#4a5d23;margin-bottom:4px}.header h2{font-size:14px;color:#666;font-weight:normal;margin-bottom:8px}.summary{background:#f5f5f5;border:1px solid #ddd;border-radius:4px;padding:12px;margin-bottom:20px;display:flex;gap:30px}.events-table{width:100%;border-collapse:collapse;margin-bottom:20px}.events-table th{background:#4a5d23;color:white;padding:10px 8px;text-align:left;font-size:10px}.events-table td{padding:10px 8px;border-bottom:1px solid #ddd;font-size:10px;vertical-align:top}.events-table tr:nth-child(even){background:#f9f9f9}.event-title{font-weight:bold;margin-bottom:3px}.event-type{display:inline-block;padding:2px 6px;border-radius:3px;font-size:9px;color:white;margin-right:5px}.priority-badge{background:#e74c3c;color:white;padding:2px 6px;border-radius:3px;font-size:9px;font-weight:bold}.assignments{font-size:9px;color:#666;margin-top:4px}.assignments div{margin-bottom:2px}.notes{font-style:italic;color:#666;font-size:9px;margin-top:4px}.no-events{text-align:center;padding:40px;color:#666;font-style:italic}.footer{margin-top:30px;border-top:1px solid #ddd;padding-top:15px}.footer p{margin-bottom:8px;font-size:10px}.signature-line{display:inline-block;width:200px;border-bottom:1px solid #333;margin-left:10px}@media print{body{padding:0}}</style>
</head><body>
<div class="header"><h1>HERMES</h1><h2>${t('calendar.title')} - ${t('calendar.dailySchedule')}</h2><p><strong>${dateStr}</strong></p></div>
<div class="summary"><div><strong>${t('calendar.totalEvents')}:</strong> ${sorted.length}</div><div><strong>${t('calendar.priorityMissions')}:</strong> ${priorityCount}</div></div>
${eventsHtml}
<div class="footer"><p><strong>${t('common.printed')}:</strong> ${printedStr}</p><p><strong>${t('calendar.platoonLeader')}:</strong> <span class="signature-line"></span></p></div>
</body></html>`;

	openPrintWindow(html);
};

export const printWeekView = (
	weekStart: Date,
	weekEnd: Date,
	weekDays: Date[],
	getEventsForDay: (day: Date) => CalendarEvent[],
	helpers: PrintHelpers
): void => {
	const { getPersonnelName, getSquadName, t } = helpers;

	const dayColumns = weekDays.map(day => {
		const dayEvents = [...getEventsForDay(day)].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
		const isToday = format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
		const eventsHtml = dayEvents.length === 0
			? `<div class="no-events">${t('calendar.noEvents')}</div>`
			: dayEvents.map(event => {
				const typeConfig = EVENT_TYPE_CONFIG[event.eventType];
				const bgColor = event.isPriorityMission ? '#e74c3c' : typeConfig?.color || '#7f8c8d';
				const linkedPersonnelIds = parseJsonArray(event.linkedPersonnelIds);
				const linkedSquadIds = parseJsonArray(event.linkedSquadIds);
				const assignHtml = linkedPersonnelIds.length > 0 || linkedSquadIds.length > 0
					? `<div class="event-assignments">${[...linkedSquadIds.map(id => getSquadName(id)), ...linkedPersonnelIds.map(id => getPersonnelName(id))].join(', ')}</div>`
					: '';
				return `<div class="event-item ${event.isPriorityMission ? 'priority' : ''}" style="background:${bgColor}">
					<div class="event-time">${event.startTime}${event.endTime ? ' - ' + event.endTime : ''}</div>
					<div class="event-title">${event.title}</div>${assignHtml}</div>`;
			}).join('');

		return `<div class="day-column">
			<div class="day-header ${isToday ? 'today' : ''}">
				<span class="day-name">${format(day, 'EEE', { locale: getDateFnsLocale() })}</span>
				<span class="day-num">${format(day, 'd')}</span>
			</div>
			<div class="day-events">${eventsHtml}</div>
		</div>`;
	}).join('');

	const legendHtml = (Object.keys(EVENT_TYPE_CONFIG) as Array<keyof typeof EVENT_TYPE_CONFIG>)
		.map(type => `<div class="legend-item"><div class="legend-color" style="background:${EVENT_TYPE_CONFIG[type].color}"></div><span>${t(`calendar.eventTypes.${EVENT_TYPE_KEYS[type]}`)}</span></div>`)
		.join('') + `<div class="legend-item"><div class="legend-color" style="background:#e74c3c"></div><span>${t('calendar.priorityMissions')}</span></div>`;

	const html = `<!DOCTYPE html><html><head><title>Mission Calendar - Week ${format(weekStart, 'dd.MM')} - ${format(weekEnd, 'dd.MM.yyyy')}</title>
<style>*{margin:0;padding:0;box-sizing:border-box}@page{size:A4 landscape;margin:10mm}body{font-family:Arial,sans-serif;font-size:9px;line-height:1.3;color:#333;padding:15px}.header{text-align:center;border-bottom:3px solid #4a5d23;padding-bottom:10px;margin-bottom:15px}.header h1{font-size:16px;color:#4a5d23;margin-bottom:4px}.header h2{font-size:12px;color:#666;font-weight:normal}.week-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:15px}.day-column{border:1px solid #ddd;border-radius:4px;min-height:400px}.day-header{background:#4a5d23;color:white;padding:8px 6px;text-align:center;font-weight:bold;font-size:10px}.day-header.today{background:#2980b9}.day-name{display:block;font-size:9px;text-transform:uppercase;letter-spacing:0.5px}.day-num{display:block;font-size:14px;margin-top:2px}.day-events{padding:4px}.event-item{padding:4px 6px;margin-bottom:4px;border-radius:3px;color:white;font-size:8px}.event-item.priority{border:2px solid #e74c3c}.event-time{font-weight:bold;font-size:8px}.event-title{font-weight:bold;margin-top:2px;word-wrap:break-word}.event-assignments{font-size:7px;opacity:0.9;margin-top:2px}.no-events{color:#999;font-style:italic;text-align:center;padding:10px 4px;font-size:8px}.legend{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:15px;padding:8px;background:#f5f5f5;border-radius:4px}.legend-item{display:flex;align-items:center;gap:4px;font-size:8px}.legend-color{width:12px;height:12px;border-radius:2px}.footer{border-top:1px solid #ddd;padding-top:10px;font-size:9px}@media print{body{padding:0}}</style>
</head><body>
<div class="header"><h1>HERMES - ${t('calendar.title')}</h1><h2>${t('calendar.weekSchedule')}: ${format(weekStart, 'dd MMMM', { locale: getDateFnsLocale() })} - ${format(weekEnd, 'dd MMMM yyyy', { locale: getDateFnsLocale() })}</h2></div>
<div class="legend">${legendHtml}</div>
<div class="week-grid">${dayColumns}</div>
<div class="footer"><p><strong>${t('common.printed')}:</strong> ${format(new Date(), 'dd.MM.yyyy HH:mm')}</p></div>
</body></html>`;

	openPrintWindow(html);
};
