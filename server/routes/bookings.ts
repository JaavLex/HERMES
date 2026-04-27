import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// Helper function to check for booking conflicts
async function checkBookingConflicts(
	vehicleId: string,
	platoonId: string,
	startDate: Date,
	endDate: Date,
	startTime: string,
	endTime: string,
	excludeBookingId?: string
): Promise<{ hasConflict: boolean; conflicts: unknown[] }> {
	// Find all ACTIVE bookings for this vehicle that overlap with the date range
	const existingBookings = await prisma.vehicleBooking.findMany({
		where: {
			platoonId,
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

// POST /api/bookings/release-expired - Release vehicles from expired bookings
router.post('/release-expired', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		// Find all ACTIVE bookings that have ended
		const expiredBookings = await prisma.vehicleBooking.findMany({
			where: {
				platoonId,
				status: 'ACTIVE',
				OR: [
					// End date is before today
					{
						endDate: { lt: now },
					},
					// End date is today but end time has passed
					{
						endDate: { equals: new Date(today) },
						endTime: { lt: currentTime },
					},
				],
			},
			include: { vehicle: true },
		});

		const releasedVehicles: Array<{
			vehicleId: string;
			vehicleName: string;
			bookingId: string;
		}> = [];

		const assignedDriverIds = expiredBookings
			.map(b => b.vehicle.assignedToId)
			.filter((id): id is string => !!id);
		const drivers = assignedDriverIds.length
			? await prisma.personnel.findMany({
					where: { id: { in: assignedDriverIds } },
					select: { id: true, firstName: true, lastName: true },
				})
			: [];
		const driverById = new Map(drivers.map(d => [d.id, d]));

		for (const booking of expiredBookings) {
			const vehicle = booking.vehicle;
			if (vehicle.assignedToId || vehicle.customDriverName) {
				await prisma.vehicle.update({
					where: { id: booking.vehicleId },
					data: {
						assignedToId: null,
						customDriverName: null,
						customDriverRank: null,
						customDriverCompany: null,
					},
				});

				let previousAssignee = vehicle.customDriverName || 'Unknown';
				if (vehicle.assignedToId) {
					const driver = driverById.get(vehicle.assignedToId);
					if (driver) {
						previousAssignee = `${driver.firstName} ${driver.lastName}`;
					}
				}

				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'RELEASE',
					entityType: 'Vehicle',
					entityId: booking.vehicleId,
					entityName: vehicle.name,
					description: `Vehicle "${vehicle.name}" automatically released (booking expired) from ${previousAssignee}`,
					details: {
						previousAssignee,
						bookingId: booking.id,
						source: 'booking_expired',
						endDate: booking.endDate,
						endTime: booking.endTime,
					},
				});

				releasedVehicles.push({
					vehicleId: booking.vehicleId,
					vehicleName: vehicle.name,
					bookingId: booking.id,
				});
			}

			// Mark booking as COMPLETED
			await prisma.vehicleBooking.update({
				where: { id: booking.id },
				data: { status: 'COMPLETED' },
			});
		}

		res.json({
			message: `Released ${releasedVehicles.length} vehicles from expired bookings`,
			releasedVehicles,
			totalExpired: expiredBookings.length,
		});
	} catch (error) {
		console.error('Error releasing expired bookings:', error);
		res.status(500).json({ error: 'Failed to release expired bookings' });
	}
});

// GET /api/bookings - Get all bookings (with optional filters)
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { vehicleId, startDate, endDate, upcoming, status, eventId } = req.query;
		console.log('Fetching bookings with filters:', {
			vehicleId,
			startDate,
			endDate,
			upcoming,
			status,
			eventId,
		});

		const where: Record<string, unknown> = { platoonId };

		if (vehicleId) {
			where.vehicleId = vehicleId as string;
		}
		if (status) {
			where.status = status as string;
		}

		if (eventId) {
			where.eventId = eventId as string;
			console.log('Filtering by eventId:', eventId);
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
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			where.endDate = { gte: today };
		}
		const bookings = await withPlatoonContext(req, tx => tx.vehicleBooking.findMany({
			where,
			include: {
				vehicle: true,
			},
			orderBy: [{ startDate: 'asc' }, { startTime: 'asc' }],
		}));

		res.json(bookings);
	} catch (error) {
		console.error('Error fetching bookings:', error);
		res.status(500).json({ error: 'Failed to fetch bookings' });
	}
});

// GET /api/bookings/vehicle/:vehicleId - Get bookings for a specific vehicle
router.get(
	'/vehicle/:vehicleId',
	authenticateToken,
	async (req: AuthRequest, res) => {
		try {
			const platoonId = getPlatoonId(req);
			const { vehicleId } = req.params;
			const { upcoming } = req.query;

			const where: Record<string, unknown> = { vehicleId, platoonId };

			if (upcoming === 'true') {
				const today = new Date();
				today.setHours(0, 0, 0, 0);
				where.endDate = { gte: today };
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
	}
);

// POST /api/bookings/check-availability - Check if a vehicle is available
router.post(
	'/check-availability',
	authenticateToken,
	async (req: AuthRequest, res) => {
		try {
			const platoonId = getPlatoonId(req);
			const { vehicleId, startDate, endDate, startTime, endTime, excludeBookingId } =
				req.body;

			if (!vehicleId || !startDate || !endDate || !startTime || !endTime) {
				return res.status(400).json({ error: 'Missing required fields' });
			}

			const result = await checkBookingConflicts(
				vehicleId,
				platoonId,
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
	}
);

// POST /api/bookings - Create a new booking (external only)
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			vehicleId,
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
			assignedDriverId,
			customDriverName,
			customDriverRank,
			customDriverCompany,
		} = req.body;

		if (!vehicleId || typeof vehicleId !== 'string') {
			return res.status(400).json({ error: 'vehicleId is required' });
		}
		if (!customName || typeof customName !== 'string') {
			return res
				.status(400)
				.json({ error: 'External unit name (customName) is required' });
		}
		if (!startDate || !endDate || !startTime || !endTime) {
			return res
				.status(400)
				.json({ error: 'startDate, endDate, startTime, endTime are required' });
		}
		const start = new Date(startDate);
		const end = new Date(endDate);
		if (isNaN(start.getTime()) || isNaN(end.getTime())) {
			return res.status(400).json({ error: 'Invalid startDate or endDate' });
		}
		if (end < start) {
			return res.status(400).json({ error: 'endDate must be on or after startDate' });
		}
		const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
		if (!timeRe.test(startTime) || !timeRe.test(endTime)) {
			return res
				.status(400)
				.json({ error: 'startTime/endTime must be HH:MM 24h format' });
		}

		const conflictCheck = await checkBookingConflicts(
			vehicleId,
			platoonId,
			start,
			end,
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
				platoonId,
				vehicleId,
				customName,
				customUnit: customUnit || null,
				startDate: start,
				endDate: end,
				startTime,
				endTime,
				purpose: purpose || null,
				eventId: eventId || null,
				status: status || 'ACTIVE',
				notes: notes || null,
				assignedDriverId: assignedDriverId || null,
				customDriverName: customDriverName || null,
				customDriverRank: customDriverRank || null,
				customDriverCompany: customDriverCompany || null,
			},
			include: {
				vehicle: true,
			},
		});

		// If booking is ACTIVE and has driver assignment, update the vehicle
		if (booking.status === 'ACTIVE') {
			if (booking.assignedDriverId) {
				// Assign to personnel - get their name first
				const driver = await prisma.personnel.findUnique({
					where: { id: booking.assignedDriverId },
				});
				const driverName = driver
					? `${driver.firstName} ${driver.lastName}`
					: 'Unknown';

				await prisma.vehicle.update({
					where: { id: vehicleId },
					data: { assignedToId: booking.assignedDriverId },
				});

				// Log the assignment
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Vehicle',
					entityId: vehicleId,
					entityName: booking.vehicle.name,
					description: `Vehicle "${booking.vehicle.name}" assigned via booking to ${driverName}`,
					details: {
						assignee: driverName,
						assignedDriverId: booking.assignedDriverId,
						bookingId: booking.id,
						source: 'calendar_booking',
					},
				});
			} else if (booking.customDriverName) {
				// Assign with custom driver info
				await prisma.vehicle.update({
					where: { id: vehicleId },
					data: {
						assignedToId: null,
						customDriverName: booking.customDriverName,
						customDriverRank: booking.customDriverRank,
						customDriverCompany: booking.customDriverCompany,
					},
				});

				// Log the assignment
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Vehicle',
					entityId: vehicleId,
					entityName: booking.vehicle.name,
					description: `Vehicle "${booking.vehicle.name}" assigned via booking to ${booking.customDriverName}`,
					details: {
						assignee: booking.customDriverName,
						customDriverName: booking.customDriverName,
						customDriverRank: booking.customDriverRank,
						customDriverCompany: booking.customDriverCompany,
						bookingId: booking.id,
						source: 'calendar_booking',
					},
				});
			}
		}

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'TRANSPORT',
			action: 'BOOK',
			entityType: 'Vehicle',
			entityId: vehicleId,
			entityName: booking.vehicle.name,
			description: `Vehicle "${booking.vehicle.name}" booked by ${customName}${
				customUnit ? ` (${customUnit})` : ''
			} (${startDate} ${startTime} - ${endDate} ${endTime})`,
			details: {
				bookerName: customName,
				bookerUnit: customUnit,
				startDate,
				endDate,
				startTime,
				endTime,
				purpose,
			},
		});

		res.status(201).json(booking);
	} catch (error) {
		console.error('Error creating booking:', error);
		res.status(500).json({ error: 'Failed to create booking' });
	}
});

// PUT /api/bookings/:id - Update booking
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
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
			assignedDriverId,
			customDriverName,
			customDriverRank,
			customDriverCompany,
			status,
		} = req.body;

		// Get existing booking
		const existing = await prisma.vehicleBooking.findUnique({
			where: { id, platoonId },
		});
		if (!existing) {
			return res.status(404).json({ error: 'Booking not found' });
		}

		// Check for conflicts (excluding this booking)
		const conflictCheck = await checkBookingConflicts(
			vehicleId,
			platoonId,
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
			where: { id, platoonId },
			data: {
				customName: customName || undefined,
				customUnit: customUnit !== undefined ? customUnit || null : undefined,
				startDate: startDate ? new Date(startDate) : undefined,
				endDate: endDate ? new Date(endDate) : undefined,
				startTime: startTime || undefined,
				endTime: endTime || undefined,
				purpose: purpose !== undefined ? purpose || null : undefined,
				notes: notes !== undefined ? notes || null : undefined,
				assignedDriverId:
					assignedDriverId !== undefined ? assignedDriverId || null : undefined,
				customDriverName:
					customDriverName !== undefined ? customDriverName || null : undefined,
				customDriverRank:
					customDriverRank !== undefined ? customDriverRank || null : undefined,
				customDriverCompany:
					customDriverCompany !== undefined
						? customDriverCompany || null
						: undefined,
				status: status || undefined,
			},
			include: {
				vehicle: true,
			},
		});

		// If booking became ACTIVE and has driver assignment, update the vehicle
		if (booking.status === 'ACTIVE' && status === 'ACTIVE') {
			if (booking.assignedDriverId) {
				// Get driver name
				const driver = await prisma.personnel.findUnique({
					where: { id: booking.assignedDriverId },
				});
				const driverName = driver
					? `${driver.firstName} ${driver.lastName}`
					: 'Unknown';

				await prisma.vehicle.update({
					where: { id: booking.vehicleId },
					data: { assignedToId: booking.assignedDriverId },
				});

				// Log the assignment
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Vehicle',
					entityId: booking.vehicleId,
					entityName: booking.vehicle.name,
					description: `Vehicle "${booking.vehicle.name}" assigned via booking update to ${driverName}`,
					details: {
						assignee: driverName,
						assignedDriverId: booking.assignedDriverId,
						bookingId: booking.id,
						source: 'calendar_booking_update',
					},
				});
			} else if (booking.customDriverName) {
				await prisma.vehicle.update({
					where: { id: booking.vehicleId },
					data: {
						assignedToId: null,
						customDriverName: booking.customDriverName,
						customDriverRank: booking.customDriverRank,
						customDriverCompany: booking.customDriverCompany,
					},
				});

				// Log the assignment
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Vehicle',
					entityId: booking.vehicleId,
					entityName: booking.vehicle.name,
					description: `Vehicle "${booking.vehicle.name}" assigned via booking update to ${booking.customDriverName}`,
					details: {
						assignee: booking.customDriverName,
						customDriverName: booking.customDriverName,
						customDriverRank: booking.customDriverRank,
						customDriverCompany: booking.customDriverCompany,
						bookingId: booking.id,
						source: 'calendar_booking_update',
					},
				});
			}
		}

		await logActivity({
			userId: req.user?.userId,
			platoonId,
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
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const booking = await prisma.vehicleBooking.findUnique({
			where: { id, platoonId },
			include: { vehicle: true },
		});

		if (!booking) {
			return res.status(404).json({ error: 'Booking not found' });
		}

		// If booking was ACTIVE and had driver assignment, release the vehicle
		if (booking.status === 'ACTIVE') {
			if (booking.assignedDriverId || booking.customDriverName) {
				// Get driver name before releasing
				let previousAssignee = booking.customDriverName || 'Unknown';
				if (booking.assignedDriverId) {
					const driver = await prisma.personnel.findUnique({
						where: { id: booking.assignedDriverId },
					});
					if (driver) {
						previousAssignee = `${driver.firstName} ${driver.lastName}`;
					}
				}

				await prisma.vehicle.update({
					where: { id: booking.vehicleId },
					data: {
						assignedToId: null,
						customDriverName: null,
						customDriverRank: null,
						customDriverCompany: null,
					},
				});

				// Log the release
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'RELEASE',
					entityType: 'Vehicle',
					entityId: booking.vehicleId,
					entityName: booking.vehicle.name,
					description: `Vehicle "${booking.vehicle.name}" released (booking cancelled) from ${previousAssignee}`,
					details: {
						previousAssignee,
						bookingId: booking.id,
						source: 'booking_cancelled',
					},
				});
			}
		}

		await prisma.vehicleBooking.delete({ where: { id } });

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'TRANSPORT',
			action: 'CANCEL_BOOKING',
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

// DELETE /api/bookings/event/:eventId - Delete all bookings for event
router.delete(
	'/event/:eventId',
	authenticateToken,
	async (req: AuthRequest, res) => {
		try {
			const platoonId = getPlatoonId(req);
			const { eventId } = req.params;
			console.log(
				'[DELETE /api/bookings/event/:eventId] Received request for eventId:',
				eventId
			);

			const bookings = await prisma.vehicleBooking.findMany({
				where: { eventId, platoonId },
				include: { vehicle: true },
			}); // Release vehicles from active bookings
			for (const booking of bookings) {
				if (
					booking.status === 'ACTIVE' &&
					(booking.assignedDriverId || booking.customDriverName)
				) {
					// Get driver name before releasing
					let previousAssignee = booking.customDriverName || 'Unknown';
					if (booking.assignedDriverId) {
						const driver = await prisma.personnel.findUnique({
							where: { id: booking.assignedDriverId },
						});
						if (driver) {
							previousAssignee = `${driver.firstName} ${driver.lastName}`;
						}
					}

					await prisma.vehicle.update({
						where: { id: booking.vehicleId },
						data: {
							assignedToId: null,
							customDriverName: null,
							customDriverRank: null,
							customDriverCompany: null,
						},
					});

					// Log the release
					await logActivity({
						userId: req.user?.userId,
						platoonId,
						module: 'TRANSPORT',
						action: 'RELEASE',
						entityType: 'Vehicle',
						entityId: booking.vehicleId,
						entityName: booking.vehicle.name,
						description: `Vehicle "${booking.vehicle.name}" released (event booking cancelled) from ${previousAssignee}`,
						details: {
							previousAssignee,
							bookingId: booking.id,
							source: 'event_booking_cancelled',
						},
					});
				}
			}

			await prisma.vehicleBooking.deleteMany({ where: { eventId, platoonId } });

			for (const booking of bookings) {
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'CANCEL_BOOKING',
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
	}
);

export default router;
