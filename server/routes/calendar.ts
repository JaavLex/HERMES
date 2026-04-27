import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// Helper to get orders by IDs
async function getOrdersByIds(orderIds: string[], platoonId: string) {
	if (!orderIds || orderIds.length === 0) return [];
	return prisma.logisticalOrder.findMany({
		where: { id: { in: orderIds }, platoonId },
	});
}

// GET /api/calendar - Get calendar events (optionally filter by date range)
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { startDate, endDate, date } = req.query;

		let whereClause: Record<string, unknown> = { platoonId };

		// Single date query (for day view)
		if (date) {
			const queryDate = new Date(date as string);
			whereClause = {
				platoonId,
				date: {
					gte: new Date(
						queryDate.getFullYear(),
						queryDate.getMonth(),
						queryDate.getDate()
					),
					lt: new Date(
						queryDate.getFullYear(),
						queryDate.getMonth(),
						queryDate.getDate() + 1
					),
				},
			};
		}
		// Date range query (for week view)
		else if (startDate && endDate) {
			whereClause = {
				platoonId,
				date: {
					gte: new Date(startDate as string),
					lte: new Date(endDate as string),
				},
			};
		}

		const events = await withPlatoonContext(req, tx => tx.calendarEvent.findMany({
			where: whereClause,
			orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
		}));

		// Enrich events with linked orders data
		const enrichedEvents = await Promise.all(
			events.map(async event => {
				const orderIds = event.linkedOrderIds
					? JSON.parse(event.linkedOrderIds)
					: [];
				const linkedOrders = await getOrdersByIds(orderIds, platoonId);
				return {
					...event,
					linkedOrders,
				};
			})
		);

		res.json(enrichedEvents);
	} catch (error) {
		console.error('Error fetching calendar events:', error);
		res.status(500).json({ error: 'Failed to fetch calendar events' });
	}
});

// GET /api/calendar/:id - Get single calendar event
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const event = await withPlatoonContext(req, tx =>
			tx.calendarEvent.findUnique({ where: { id, platoonId } }),
		);

		if (!event) {
			return res.status(404).json({ error: 'Calendar event not found' });
		}

		const orderIds = event.linkedOrderIds ? JSON.parse(event.linkedOrderIds) : [];
		const linkedOrders = await getOrdersByIds(orderIds, platoonId);

		res.json({ ...event, linkedOrders });
	} catch (error) {
		console.error('Error fetching calendar event:', error);
		res.status(500).json({ error: 'Failed to fetch calendar event' });
	}
});

// POST /api/calendar - Create new calendar event
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			title,
			date,
			startTime,
			endTime,
			eventType,
			isPriorityMission,
			linkedPersonnelId,
			linkedOrderIds,
			notes,
			// New multi-assignment fields
			assignmentMode,
			linkedPersonnelIds,
			linkedSquadIds,
			linkedRouteIds,
			linkedConvoyIds,
			linkedVehicleIds,
			linkedTrailerIds,
		} = req.body;

		const event = await withPlatoonContext(req, tx => tx.calendarEvent.create({
			data: {
				platoonId,
				title,
				date: new Date(date),
				startTime,
				endTime: endTime || null,
				eventType: eventType || 'INSTRUCTION',
				isPriorityMission: isPriorityMission || false,
				linkedPersonnelId: linkedPersonnelId || null,
				linkedOrderIds:
					linkedOrderIds && linkedOrderIds.length > 0
						? JSON.stringify(linkedOrderIds)
						: null,
				notes: notes || null,
				// New multi-assignment fields
				assignmentMode: assignmentMode || 'PERSONNEL',
				linkedPersonnelIds:
					linkedPersonnelIds && linkedPersonnelIds.length > 0
						? JSON.stringify(linkedPersonnelIds)
						: null,
				linkedSquadIds:
					linkedSquadIds && linkedSquadIds.length > 0
						? JSON.stringify(linkedSquadIds)
						: null,
				linkedRouteIds:
					linkedRouteIds && linkedRouteIds.length > 0
						? JSON.stringify(linkedRouteIds)
						: null,
				linkedConvoyIds:
					linkedConvoyIds && linkedConvoyIds.length > 0
						? JSON.stringify(linkedConvoyIds)
						: null,
				linkedVehicleIds:
					linkedVehicleIds && linkedVehicleIds.length > 0
						? JSON.stringify(linkedVehicleIds)
						: null,
				linkedTrailerIds:
					linkedTrailerIds && linkedTrailerIds.length > 0
						? JSON.stringify(linkedTrailerIds)
						: null,
			},
		}));

		const orderIds = event.linkedOrderIds ? JSON.parse(event.linkedOrderIds) : [];
		const linkedOrders = await getOrdersByIds(orderIds, platoonId);

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'CALENDAR',
			action: 'CREATE',
			entityType: 'CalendarEvent',
			entityId: event.id,
			entityName: title,
			description: `Created calendar event: ${title}`,
			details: { eventType, date, isPriorityMission },
		});

		res.status(201).json({ ...event, linkedOrders });
	} catch (error) {
		console.error('Error creating calendar event:', error);
		res.status(500).json({ error: 'Failed to create calendar event' });
	}
});

// PUT /api/calendar/:id - Update calendar event
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const {
			title,
			date,
			startTime,
			endTime,
			eventType,
			isPriorityMission,
			linkedPersonnelId,
			linkedOrderIds,
			notes,
			// New multi-assignment fields
			assignmentMode,
			linkedPersonnelIds,
			linkedSquadIds,
			linkedRouteIds,
			linkedConvoyIds,
			linkedVehicleIds,
			linkedTrailerIds,
		} = req.body;

		const event = await withPlatoonContext(req, tx => tx.calendarEvent.update({
			where: { id, platoonId },
			data: {
				title,
				date: date ? new Date(date) : undefined,
				startTime,
				endTime: endTime === '' ? null : endTime,
				eventType: eventType || undefined,
				isPriorityMission,
				linkedPersonnelId: linkedPersonnelId === '' ? null : linkedPersonnelId,
				linkedOrderIds:
					linkedOrderIds && linkedOrderIds.length > 0
						? JSON.stringify(linkedOrderIds)
						: null,
				notes: notes === '' ? null : notes,
				// New multi-assignment fields
				assignmentMode: assignmentMode || undefined,
				linkedPersonnelIds:
					linkedPersonnelIds && linkedPersonnelIds.length > 0
						? JSON.stringify(linkedPersonnelIds)
						: null,
				linkedSquadIds:
					linkedSquadIds && linkedSquadIds.length > 0
						? JSON.stringify(linkedSquadIds)
						: null,
				linkedRouteIds:
					linkedRouteIds && linkedRouteIds.length > 0
						? JSON.stringify(linkedRouteIds)
						: null,
				linkedConvoyIds:
					linkedConvoyIds && linkedConvoyIds.length > 0
						? JSON.stringify(linkedConvoyIds)
						: null,
				linkedVehicleIds:
					linkedVehicleIds && linkedVehicleIds.length > 0
						? JSON.stringify(linkedVehicleIds)
						: null,
				linkedTrailerIds:
					linkedTrailerIds && linkedTrailerIds.length > 0
						? JSON.stringify(linkedTrailerIds)
						: null,
			},
		}));

		const orderIds = event.linkedOrderIds ? JSON.parse(event.linkedOrderIds) : [];
		const linkedOrders = await getOrdersByIds(orderIds, platoonId);

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'CALENDAR',
			action: 'UPDATE',
			entityType: 'CalendarEvent',
			entityId: id,
			entityName: title,
			description: `Updated calendar event: ${title}`,
		});

		res.json({ ...event, linkedOrders });
	} catch (error) {
		console.error('Error updating calendar event:', error);
		res.status(500).json({ error: 'Failed to update calendar event' });
	}
});

// DELETE /api/calendar/:id - Delete calendar event
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const event = await withPlatoonContext(req, async tx => {
			const found = await tx.calendarEvent.findUnique({ where: { id, platoonId } });
			await tx.calendarEvent.delete({ where: { id, platoonId } });
			return found;
		});

		if (event) {
			await logActivity({
				userId: req.user?.userId,
				platoonId,
				module: 'CALENDAR',
				action: 'DELETE',
				entityType: 'CalendarEvent',
				entityId: id,
				entityName: event.title,
				description: `Deleted calendar event: ${event.title}`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting calendar event:', error);
		res.status(500).json({ error: 'Failed to delete calendar event' });
	}
});

export default router;
