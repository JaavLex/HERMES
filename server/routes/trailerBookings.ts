import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();
const prisma = new PrismaClient();

// GET all trailer bookings (with optional filters)
router.get('/', async (req, res) => {
	try {
		const { upcoming, trailerId, month } = req.query;

		let where: any = {};

		// Filter by trailer
		if (trailerId) {
			where.trailerId = trailerId as string;
		}

		// Filter upcoming bookings (from today onwards)
		if (upcoming === 'true') {
			where.status = 'ACTIVE';
			where.endDate = {
				gte: new Date(new Date().setHours(0, 0, 0, 0)),
			};
		}

		// Filter by month
		if (month) {
			const [year, monthNum] = (month as string).split('-');
			const startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
			const endDate = new Date(parseInt(year), parseInt(monthNum), 0, 23, 59, 59);
			where.startDate = { lte: endDate };
			where.endDate = { gte: startDate };
		}

		const bookings = await prisma.trailerBooking.findMany({
			where,
			include: {
				trailer: true,
			},
			orderBy: { startDate: 'asc' },
		});

		res.json(bookings);
	} catch (error) {
		console.error('Error fetching trailer bookings:', error);
		res.status(500).json({ error: 'Failed to fetch trailer bookings' });
	}
});

// POST create new trailer booking
router.post('/', async (req, res) => {
	try {
		const {
			trailerId,
			customName,
			customUnit,
			startDate,
			endDate,
			startTime,
			endTime,
			purpose,
			notes,
			eventId,
		} = req.body;

		// Validate required fields
		if (
			!trailerId ||
			!customName ||
			!startDate ||
			!endDate ||
			!startTime ||
			!endTime
		) {
			return res.status(400).json({ error: 'Missing required fields' });
		}

		// Get trailer info for logging
		const trailer = await prisma.trailer.findUnique({ where: { id: trailerId } });
		if (!trailer) {
			return res.status(404).json({ error: 'Trailer not found' });
		}

		const booking = await prisma.trailerBooking.create({
			data: {
				trailerId,
				customName,
				customUnit,
				startDate: new Date(startDate),
				endDate: new Date(endDate),
				startTime,
				endTime,
				purpose,
				notes,
				eventId,
				status: 'ACTIVE',
			},
			include: {
				trailer: true,
			},
		});

		// Log activity
		await logActivity({
			action: 'BOOK',
			targetType: 'TRAILER',
			targetId: trailerId,
			description: `Trailer "${trailer.name}" booked by ${customName}${
				customUnit ? ` (${customUnit})` : ''
			}`,
		});

		res.json(booking);
	} catch (error) {
		console.error('Error creating trailer booking:', error);
		res.status(500).json({ error: 'Failed to create trailer booking' });
	}
});

// PUT update trailer booking
router.put('/:id', async (req, res) => {
	try {
		const { id } = req.params;
		const {
			customName,
			customUnit,
			startDate,
			endDate,
			startTime,
			endTime,
			purpose,
			notes,
			status,
		} = req.body;

		const booking = await prisma.trailerBooking.update({
			where: { id },
			data: {
				customName,
				customUnit,
				startDate: startDate ? new Date(startDate) : undefined,
				endDate: endDate ? new Date(endDate) : undefined,
				startTime,
				endTime,
				purpose,
				notes,
				status,
			},
			include: {
				trailer: true,
			},
		});

		res.json(booking);
	} catch (error) {
		console.error('Error updating trailer booking:', error);
		res.status(500).json({ error: 'Failed to update trailer booking' });
	}
});

// DELETE trailer booking
router.delete('/:id', async (req, res) => {
	try {
		const { id } = req.params;

		const booking = await prisma.trailerBooking.findUnique({
			where: { id },
			include: { trailer: true },
		});

		if (!booking) {
			return res.status(404).json({ error: 'Booking not found' });
		}

		await prisma.trailerBooking.delete({
			where: { id },
		});

		// Log activity
		await logActivity({
			action: 'CANCEL_BOOKING',
			targetType: 'TRAILER',
			targetId: booking.trailerId,
			description: `Trailer booking for "${booking.trailer.name}" cancelled`,
		});

		res.json({ message: 'Booking deleted successfully' });
	} catch (error) {
		console.error('Error deleting trailer booking:', error);
		res.status(500).json({ error: 'Failed to delete trailer booking' });
	}
});

// POST check trailer availability
router.post('/check-availability', async (req, res) => {
	try {
		const { trailerId, startDate, endDate, startTime, endTime, excludeBookingId } =
			req.body;

		if (!trailerId || !startDate || !endDate || !startTime || !endTime) {
			return res.status(400).json({ error: 'Missing required fields' });
		}

		const start = new Date(startDate);
		const end = new Date(endDate);

		// Check for conflicting bookings
		const conflicts = await prisma.trailerBooking.findMany({
			where: {
				trailerId,
				status: 'ACTIVE',
				id: excludeBookingId ? { not: excludeBookingId } : undefined,
				OR: [
					{
						AND: [{ startDate: { lte: end } }, { endDate: { gte: start } }],
					},
				],
			},
			include: {
				trailer: true,
			},
		});

		const available = conflicts.length === 0;

		res.json({
			available,
			conflicts,
		});
	} catch (error) {
		console.error('Error checking trailer availability:', error);
		res.status(500).json({ error: 'Failed to check trailer availability' });
	}
});

export default router;
