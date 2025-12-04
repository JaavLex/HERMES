import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logActivity } from '../utils/activityLogger';

const router = express.Router();
const prisma = new PrismaClient();

// Helper function to check for booking conflicts
async function checkBookingConflicts(
	vehicleId: string,
	startDate: Date,
	endDate: Date,
	startTime: string,
	endTime: string,
	excludeBookingId?: string
): Promise<{ hasConflict: boolean; conflicts: unknown[] }> {
	// Find all ACTIVE bookings for this vehicle that overlap with the date range
	const existingBookings = await prisma.vehicleBooking.findMany({
		where: {
			vehicleId,
			status: 'ACTIVE',
			id: excludeBookingId ? { not: excludeBookingId } : undefined,
			OR: [
				// Booking starts during the new booking period
				{
					startDate: { gte: startDate, lte: endDate },
				},
				// Booking ends during the new booking period
				{
					endDate: { gte: startDate, lte: endDate },
				},
				// Booking spans the entire new booking period
				{
					startDate: { lte: startDate },
					endDate: { gte: endDate },
				},
			],
		},
		include: {
			vehicle: true,
		},
	});

	// Now check for time overlaps within those date ranges
	const conflicts = existingBookings.filter(booking => {
		// Convert times to minutes for comparison
		const newStart = timeToMinutes(startTime);
		const newEnd = timeToMinutes(endTime);
		const existingStart = timeToMinutes(booking.startTime);
		const existingEnd = timeToMinutes(booking.endTime);

		// Check if times overlap
		return newStart < existingEnd && newEnd > existingStart;
	});

	return {
		hasConflict: conflicts.length > 0,
		conflicts,
	};
}

function timeToMinutes(time: string): number {
	const [hours, minutes] = time.split(':').map(Number);
	return hours * 60 + minutes;
}

// GET /api/bookings - Get all bookings (with optional filters)
router.get('/', async (req, res) => {
	try {
		const { vehicleId, startDate, endDate, upcoming, status } = req.query;

		const where: Record<string, unknown> = {};

		if (vehicleId) {
			where.vehicleId = vehicleId as string;
		}

		if (status) {
			where.status = status as string;
		}

		if (startDate && endDate) {
			where.OR = [
				{
					startDate: {
						gte: new Date(startDate as string),
						lte: new Date(endDate as string),
					},
				},
				{
					endDate: {
						gte: new Date(startDate as string),
						lte: new Date(endDate as string),
					},
				},
				{
					startDate: { lte: new Date(startDate as string) },
					endDate: { gte: new Date(endDate as string) },
				},
			];
		} else if (upcoming === 'true') {
			where.endDate = { gte: new Date() };
		}

		const bookings = await prisma.vehicleBooking.findMany({
			where,
			include: {
				vehicle: true,
			},
			orderBy: [{ startDate: 'asc' }, { startTime: 'asc' }],
		});

		res.json(bookings);
	} catch (error) {
		console.error('Error fetching bookings:', error);
		res.status(500).json({ error: 'Failed to fetch bookings' });
	}
});

// GET /api/bookings/vehicle/:vehicleId - Get bookings for a specific vehicle
router.get('/vehicle/:vehicleId', async (req, res) => {
	try {
		const { vehicleId } = req.params;
		const { upcoming } = req.query;

		const where: Record<string, unknown> = { vehicleId };

		if (upcoming === 'true') {
			where.endDate = { gte: new Date() };
		}

		const bookings = await prisma.vehicleBooking.findMany({
			where,
			include: {
				vehicle: true,
			},
			orderBy: [{ startDate: 'asc' }, { startTime: 'asc' }],
		});

		res.json(bookings);
	} catch (error) {
		console.error('Error fetching vehicle bookings:', error);
		res.status(500).json({ error: 'Failed to fetch vehicle bookings' });
	}
});

// POST /api/bookings/check-availability - Check if a vehicle is available for a timeframe
router.post('/check-availability', async (req, res) => {
	try {
		const { vehicleId, startDate, endDate, startTime, endTime, excludeBookingId } =
			req.body;

		if (!vehicleId || !startDate || !endDate || !startTime || !endTime) {
			return res.status(400).json({ error: 'Missing required fields' });
		}

		const result = await checkBookingConflicts(
			vehicleId,
			new Date(startDate),
			new Date(endDate),
			startTime,
			endTime,
			excludeBookingId
		);

		res.json({
			available: !result.hasConflict,
			conflicts: result.conflicts,
		});
	} catch (error) {
		console.error('Error checking availability:', error);
		res.status(500).json({ error: 'Failed to check availability' });
	}
});

// POST /api/bookings - Create a new booking
router.post('/', async (req, res) => {
	try {
		const {
			vehicleId,
			personnelId,
			customName,
			customUnit,
			startDate,
			endDate,
			startTime,
			endTime,
			purpose,
			eventId,
			status,
			notes,
		} = req.body;

		// Check for conflicts first
		const conflictCheck = await checkBookingConflicts(
			vehicleId,
			new Date(startDate),
			new Date(endDate),
			startTime,
			endTime
		);

		if (conflictCheck.hasConflict) {
			return res.status(409).json({
				error: 'Vehicle is already booked for this time period',
				conflicts: conflictCheck.conflicts,
			});
		}

		const booking = await prisma.vehicleBooking.create({
			data: {
				vehicleId,
				personnelId: personnelId || null,
				customName: customName || null,
				customUnit: customUnit || null,
				startDate: new Date(startDate),
				endDate: new Date(endDate),
				startTime,
				endTime,
				purpose: purpose || null,
				eventId: eventId || null,
				status: status || 'ACTIVE',
				notes: notes || null,
			},
			include: {
				vehicle: true,
			},
		});

		// Get booker name
		let bookerName = customName || 'Unknown';
		if (personnelId) {
			const person = await prisma.personnel.findUnique({
				where: { id: personnelId },
			});
			if (person) {
				bookerName = `${person.firstName} ${person.lastName}`;
			}
		}

		await logActivity({
			module: 'TRANSPORT',
			action: 'BOOK',
			entityType: 'Vehicle',
			entityId: vehicleId,
			entityName: booking.vehicle.name,
			description: `Vehicle "${booking.vehicle.name}" booked by ${bookerName} (${startDate} ${startTime} - ${endDate} ${endTime})`,
			details: { bookerName, startDate, endDate, startTime, endTime, purpose },
		});

		res.status(201).json(booking);
	} catch (error) {
		console.error('Error creating booking:', error);
		res.status(500).json({ error: 'Failed to create booking' });
	}
});

// PUT /api/bookings/:id - Update a booking
router.put('/:id', async (req, res) => {
	try {
		const { id } = req.params;
		const {
			personnelId,
			customName,
			customUnit,
			startDate,
			endDate,
			startTime,
			endTime,
			purpose,
			notes,
		} = req.body;

		// Get existing booking
		const existing = await prisma.vehicleBooking.findUnique({ where: { id } });
		if (!existing) {
			return res.status(404).json({ error: 'Booking not found' });
		}

		// Check for conflicts (excluding this booking)
		const conflictCheck = await checkBookingConflicts(
			existing.vehicleId,
			new Date(startDate),
			new Date(endDate),
			startTime,
			endTime,
			id
		);

		if (conflictCheck.hasConflict) {
			return res.status(409).json({
				error: 'Vehicle is already booked for this time period',
				conflicts: conflictCheck.conflicts,
			});
		}

		const booking = await prisma.vehicleBooking.update({
			where: { id },
			data: {
				personnelId: personnelId !== undefined ? personnelId || null : undefined,
				customName: customName !== undefined ? customName || null : undefined,
				customUnit: customUnit !== undefined ? customUnit || null : undefined,
				startDate: startDate ? new Date(startDate) : undefined,
				endDate: endDate ? new Date(endDate) : undefined,
				startTime: startTime || undefined,
				endTime: endTime || undefined,
				purpose: purpose !== undefined ? purpose || null : undefined,
				notes: notes !== undefined ? notes || null : undefined,
			},
			include: {
				vehicle: true,
			},
		});

		await logActivity({
			module: 'TRANSPORT',
			action: 'UPDATE',
			entityType: 'VehicleBooking',
			entityId: id,
			entityName: booking.vehicle.name,
			description: `Updated booking for "${booking.vehicle.name}"`,
		});

		res.json(booking);
	} catch (error) {
		console.error('Error updating booking:', error);
		res.status(500).json({ error: 'Failed to update booking' });
	}
});

// DELETE /api/bookings/:id - Delete a booking
router.delete('/:id', async (req, res) => {
	try {
		const { id } = req.params;

		const booking = await prisma.vehicleBooking.findUnique({
			where: { id },
			include: { vehicle: true },
		});

		if (!booking) {
			return res.status(404).json({ error: 'Booking not found' });
		}

		await prisma.vehicleBooking.delete({ where: { id } });

		await logActivity({
			module: 'TRANSPORT',
			action: 'DELETE',
			entityType: 'VehicleBooking',
			entityId: id,
			entityName: booking.vehicle.name,
			description: `Cancelled booking for "${booking.vehicle.name}"`,
		});

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting booking:', error);
		res.status(500).json({ error: 'Failed to delete booking' });
	}
});

// DELETE /api/bookings/event/:eventId - Delete bookings by event ID
router.delete('/event/:eventId', async (req, res) => {
	try {
		const { eventId } = req.params;

		const bookings = await prisma.vehicleBooking.findMany({
			where: { eventId },
			include: { vehicle: true },
		});

		await prisma.vehicleBooking.deleteMany({ where: { eventId } });

		for (const booking of bookings) {
			await logActivity({
				module: 'TRANSPORT',
				action: 'DELETE',
				entityType: 'VehicleBooking',
				entityId: booking.id,
				entityName: booking.vehicle.name,
				description: `Cancelled event booking for "${booking.vehicle.name}"`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting event bookings:', error);
		res.status(500).json({ error: 'Failed to delete event bookings' });
	}
});

export default router;
