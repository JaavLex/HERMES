import express from 'express';
import { logActivity } from '../utils/activityLogger.js';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// POST /api/trailer-bookings/release-expired - Release trailers from expired bookings
router.post('/release-expired', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const now = new Date();
		const today = now.toISOString().split('T')[0];
		const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
			now.getMinutes()
		).padStart(2, '0')}`;

		// Find all ACTIVE bookings that have ended
		const expiredBookings = await prisma.trailerBooking.findMany({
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
			include: { trailer: true },
		});

		const releasedTrailers: Array<{
			trailerId: string;
			trailerName: string;
			bookingId: string;
		}> = [];

		const assignedDriverIds = expiredBookings
			.map(b => b.trailer.assignedToId)
			.filter((id): id is string => !!id);
		const drivers = assignedDriverIds.length
			? await prisma.personnel.findMany({
					where: { id: { in: assignedDriverIds } },
					select: { id: true, firstName: true, lastName: true },
				})
			: [];
		const driverById = new Map(drivers.map(d => [d.id, d]));

		for (const booking of expiredBookings) {
			const trailer = booking.trailer;
			if (trailer.assignedToId || trailer.customDriverName) {
				await prisma.trailer.update({
					where: { id: booking.trailerId },
					data: {
						assignedToId: null,
						customDriverName: null,
						customDriverRank: null,
						customDriverCompany: null,
					},
				});

				let previousAssignee = trailer.customDriverName || 'Unknown';
				if (trailer.assignedToId) {
					const driver = driverById.get(trailer.assignedToId);
					if (driver) {
						previousAssignee = `${driver.firstName} ${driver.lastName}`;
					}
				}

				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'RELEASE',
					entityType: 'Trailer',
					entityId: booking.trailerId,
					entityName: trailer.name,
					description: `Trailer "${trailer.name}" automatically released (booking expired) from ${previousAssignee}`,
					details: {
						previousAssignee,
						bookingId: booking.id,
						source: 'booking_expired',
						endDate: booking.endDate,
						endTime: booking.endTime,
					},
				});

				releasedTrailers.push({
					trailerId: booking.trailerId,
					trailerName: trailer.name,
					bookingId: booking.id,
				});
			}

			// Mark booking as COMPLETED
			await prisma.trailerBooking.update({
				where: { id: booking.id },
				data: { status: 'COMPLETED' },
			});
		}

		res.json({
			message: `Released ${releasedTrailers.length} trailers from expired bookings`,
			releasedTrailers,
			totalExpired: expiredBookings.length,
		});
	} catch (error) {
		console.error('Error releasing expired trailer bookings:', error);
		res.status(500).json({ error: 'Failed to release expired trailer bookings' });
	}
});

// GET all trailer bookings (with optional filters)
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { upcoming, trailerId, month, startDate, endDate, status, eventId } =
			req.query;

		let where: any = {};

		// Filter by trailer
		if (trailerId) {
			where.trailerId = trailerId as string;
		}

		// Filter by eventId
		if (eventId) {
			where.eventId = eventId as string;
		}

		// Filter by status
		if (status) {
			where.status = status as string;
		}

		// Filter upcoming bookings (from today onwards)
		if (upcoming === 'true') {
			where.status = 'ACTIVE';
			where.endDate = {
				gte: new Date(new Date().setHours(0, 0, 0, 0)),
			};
		}

		// Filter by date range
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
		}

		// Filter by month
		if (month) {
			const [year, monthNum] = (month as string).split('-');
			const monthStartDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
			const monthEndDate = new Date(
				parseInt(year),
				parseInt(monthNum),
				0,
				23,
				59,
				59
			);
			where.startDate = { lte: monthEndDate };
			where.endDate = { gte: monthStartDate };
		}
		where.platoonId = platoonId;

		const bookings = await withPlatoonContext(req, tx => tx.trailerBooking.findMany({
			where,
			include: {
				trailer: true,
			},
			orderBy: { startDate: 'asc' },
		}));

		res.json(bookings);
	} catch (error) {
		console.error('Error fetching trailer bookings:', error);
		res.status(500).json({ error: 'Failed to fetch trailer bookings' });
	}
});

// POST create new trailer booking
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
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
			assignedDriverId,
			customDriverName,
			customDriverRank,
			customDriverCompany,
		} = req.body;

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

		const trailer = await prisma.trailer.findUnique({ where: { id: trailerId } });
		if (!trailer) {
			return res.status(404).json({ error: 'Trailer not found' });
		}

		const booking = await prisma.trailerBooking.create({
			data: {
				platoonId,
				trailerId,
				customName,
				customUnit,
				startDate: start,
				endDate: end,
				startTime,
				endTime,
				purpose,
				notes,
				eventId,
				status: 'ACTIVE',
				assignedDriverId: assignedDriverId || null,
				customDriverName: customDriverName || null,
				customDriverRank: customDriverRank || null,
				customDriverCompany: customDriverCompany || null,
			},
			include: {
				trailer: true,
			},
		});

		// If booking is ACTIVE and has driver assignment, update the trailer
		if (booking.status === 'ACTIVE') {
			if (booking.assignedDriverId) {
				// Get driver name
				const driver = await prisma.personnel.findUnique({
					where: { id: booking.assignedDriverId },
				});
				const driverName = driver
					? `${driver.firstName} ${driver.lastName}`
					: 'Unknown';

				await prisma.trailer.update({
					where: { id: trailerId },
					data: { assignedToId: booking.assignedDriverId },
				});

				// Log the assignment
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Trailer',
					entityId: trailerId,
					entityName: trailer.name,
					description: `Trailer "${trailer.name}" assigned via booking to ${driverName}`,
					details: {
						assignee: driverName,
						assignedDriverId: booking.assignedDriverId,
						bookingId: booking.id,
						source: 'calendar_booking',
					},
				});
			} else if (booking.customDriverName) {
				await prisma.trailer.update({
					where: { id: trailerId },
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
					entityType: 'Trailer',
					entityId: trailerId,
					entityName: trailer.name,
					description: `Trailer "${trailer.name}" assigned via booking to ${booking.customDriverName}`,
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

		// Log activity
		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'TRANSPORT',
			action: 'BOOK',
			entityType: 'Trailer',
			entityId: trailerId,
			entityName: trailer.name,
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
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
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
			assignedDriverId,
			customDriverName,
			customDriverRank,
			customDriverCompany,
		} = req.body;

		const booking = await prisma.trailerBooking.update({
			where: { id, platoonId },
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
			},
			include: {
				trailer: true,
			},
		});

		// If booking became ACTIVE and has driver assignment, update the trailer
		if (booking.status === 'ACTIVE' && status === 'ACTIVE') {
			if (booking.assignedDriverId) {
				// Get driver name
				const driver = await prisma.personnel.findUnique({
					where: { id: booking.assignedDriverId },
				});
				const driverName = driver
					? `${driver.firstName} ${driver.lastName}`
					: 'Unknown';

				await prisma.trailer.update({
					where: { id: booking.trailerId },
					data: { assignedToId: booking.assignedDriverId },
				});

				// Log the assignment
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Trailer',
					entityId: booking.trailerId,
					entityName: booking.trailer.name,
					description: `Trailer "${booking.trailer.name}" assigned via booking update to ${driverName}`,
					details: {
						assignee: driverName,
						assignedDriverId: booking.assignedDriverId,
						bookingId: booking.id,
						source: 'calendar_booking_update',
					},
				});
			} else if (booking.customDriverName) {
				await prisma.trailer.update({
					where: { id: booking.trailerId },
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
					entityType: 'Trailer',
					entityId: booking.trailerId,
					entityName: booking.trailer.name,
					description: `Trailer "${booking.trailer.name}" assigned via booking update to ${booking.customDriverName}`,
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

		res.json(booking);
	} catch (error) {
		console.error('Error updating trailer booking:', error);
		res.status(500).json({ error: 'Failed to update trailer booking' });
	}
});

// DELETE trailer booking
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const { id } = req.params;

		const booking = await prisma.trailerBooking.findUnique({
			where: { id, platoonId },
			include: { trailer: true },
		});

		if (!booking) {
			return res.status(404).json({ error: 'Booking not found' });
		}

		// If booking was ACTIVE and had driver assignment, release the trailer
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

				await prisma.trailer.update({
					where: { id: booking.trailerId },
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
					entityType: 'Trailer',
					entityId: booking.trailerId,
					entityName: booking.trailer.name,
					description: `Trailer "${booking.trailer.name}" released (booking cancelled) from ${previousAssignee}`,
					details: {
						previousAssignee,
						bookingId: booking.id,
						source: 'booking_cancelled',
					},
				});
			}
		}

		await prisma.trailerBooking.delete({
			where: { id, platoonId },
		}); // Log activity
		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'TRANSPORT',
			action: 'CANCEL_BOOKING',
			entityType: 'TrailerBooking',
			entityId: booking.trailerId,
			entityName: booking.trailer.name,
			description: `Trailer booking for "${booking.trailer.name}" cancelled`,
		});

		res.json({ message: 'Booking deleted successfully' });
	} catch (error) {
		console.error('Error deleting trailer booking:', error);
		res.status(500).json({ error: 'Failed to delete trailer booking' });
	}
});

// DELETE /api/trailer-bookings/event/:eventId - Delete all bookings for event
router.delete(
	'/event/:eventId',
	authenticateToken,
	async (req: AuthRequest, res) => {
		try {
			const platoonId = getPlatoonId(req);
			const { eventId } = req.params;
			console.log(
				'[DELETE /api/trailer-bookings/event/:eventId] Received request for eventId:',
				eventId
			);

			const result = await prisma.trailerBooking.deleteMany({
				where: { eventId, platoonId },
			});

			console.log(
				`[DELETE /api/trailer-bookings/event/:eventId] Deleted ${result.count} trailer bookings`
			);

			res.json({
				message: `Deleted ${result.count} trailer bookings for event ${eventId}`,
				count: result.count,
			});
		} catch (error) {
			console.error('Error deleting trailer bookings by eventId:', error);
			res.status(500).json({ error: 'Failed to delete trailer bookings' });
		}
	}
);

// POST check trailer availability
router.post(
	'/check-availability',
	authenticateToken,
	async (req: AuthRequest, res) => {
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
					platoonId,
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
	}
);

export default router;
