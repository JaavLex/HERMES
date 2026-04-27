import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// Helper function to create/update linked supply for fuel tanker
async function syncFuelTankerSupply(
	trailerId: string,
	platoonId: string,
	name: string,
	currentFuel: number,
	fuelCapacity: number
) {
	// Check if supply already exists for this trailer
	const existingSupply = await prisma.supply.findFirst({
		where: { linkedTrailerId: trailerId, platoonId },
	});

	const minLevel = Math.round(fuelCapacity * 0.2); // 20% is low stock alert

	if (existingSupply) {
		// Update existing supply
		await prisma.supply.update({
			where: { id: existingSupply.id },
			data: {
				name: `Fuel - ${name}`,
				quantity: currentFuel,
				minLevel: minLevel,
			},
		});
	} else {
		// Create new linked supply
		await prisma.supply.create({
			data: {
				platoonId,
				natoClass: 'CLASS_III',
				name: `Fuel - ${name}`,
				quantity: currentFuel,
				unit: 'L',
				description: `Linked to fuel tanker: ${name}`,
				minLevel: minLevel,
				linkedTrailerId: trailerId,
			},
		});
	}
}

// GET /api/trailers - Get all trailers
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const trailers = await withPlatoonContext(req, tx => tx.trailer.findMany({
			where: { platoonId },
			orderBy: { name: 'asc' },
			include: {
				linkedSupply: true,
				bookings: {
					where: {
						status: 'ACTIVE',
					},
					orderBy: { startDate: 'asc' },
				},
			},
		}));
		res.json(trailers);
	} catch (error) {
		console.error('Error fetching trailers:', error);
		res.status(500).json({ error: 'Failed to fetch trailers' });
	}
});

// POST /api/trailers - Create new trailer
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			licensePlate,
			name,
			trailerType,
			customTrailerType,
			isFunctional,
			fuelCapacity,
			currentFuel,
			maxPalettes,
			maxJerrycans,
			isLogisticPlatoon,
			notes,
		} = req.body;

		const trailer = await prisma.trailer.create({
			data: {
				platoonId,
				licensePlate,
				name,
				trailerType,
				customTrailerType: trailerType === 'OTHER' ? customTrailerType : null,
				isFunctional: isFunctional ?? true,
				fuelCapacity:
					trailerType === 'FUEL_TANKER' ? parseFloat(fuelCapacity) || null : null,
				currentFuel:
					trailerType === 'FUEL_TANKER' ? parseFloat(currentFuel) || 0 : null,
				maxPalettes: maxPalettes ? parseInt(maxPalettes) : null,
				maxJerrycans: maxJerrycans ? parseInt(maxJerrycans) : null,
				isLogisticPlatoon: isLogisticPlatoon ?? false,
				notes,
			},
		});

		// If it's a fuel tanker, create linked supply
		if (trailerType === 'FUEL_TANKER' && fuelCapacity) {
			await syncFuelTankerSupply(
				trailer.id,
				platoonId,
				name,
				currentFuel || 0,
				fuelCapacity
			);
		}

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'TRANSPORT',
			action: 'CREATE',
			entityType: 'Trailer',
			entityId: trailer.id,
			entityName: name,
			description: `Added new trailer "${name}" (${licensePlate})`,
			details: { trailerType, customTrailerType, licensePlate },
		});

		res.status(201).json(trailer);
	} catch (error) {
		console.error('Error creating trailer:', error);
		res.status(500).json({ error: 'Failed to create trailer' });
	}
});

// PUT /api/trailers/:id - Update trailer
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const {
			licensePlate,
			name,
			trailerType,
			customTrailerType,
			isFunctional,
			fuelCapacity,
			currentFuel,
			maxPalettes,
			maxJerrycans,
			isLogisticPlatoon,
			notes,
		} = req.body;

		const trailer = await prisma.trailer.update({
			where: { id },
			data: {
				licensePlate,
				name,
				trailerType,
				customTrailerType: trailerType === 'OTHER' ? customTrailerType : null,
				isFunctional,
				fuelCapacity:
					trailerType === 'FUEL_TANKER' ? parseFloat(fuelCapacity) || null : null,
				currentFuel:
					trailerType === 'FUEL_TANKER' ? parseFloat(currentFuel) || 0 : null,
				maxPalettes:
					maxPalettes !== undefined
						? maxPalettes
							? parseInt(maxPalettes)
							: null
						: undefined,
				maxJerrycans:
					maxJerrycans !== undefined
						? maxJerrycans
							? parseInt(maxJerrycans)
							: null
						: undefined,
				isLogisticPlatoon:
					isLogisticPlatoon !== undefined ? isLogisticPlatoon : undefined,
				notes,
			},
		});

		// Sync linked supply for fuel tanker
		if (trailerType === 'FUEL_TANKER' && fuelCapacity) {
			await syncFuelTankerSupply(id, name, currentFuel || 0, fuelCapacity);
		} else {
			// If changing from fuel tanker to another type, delete linked supply
			await prisma.supply.deleteMany({
				where: { linkedTrailerId: id },
			});
		}

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'TRANSPORT',
			action: 'UPDATE',
			entityType: 'Trailer',
			entityId: id,
			entityName: name,
			description: `Updated trailer "${name}"`,
		});

		res.json(trailer);
	} catch (error) {
		console.error('Error updating trailer:', error);
		res.status(500).json({ error: 'Failed to update trailer' });
	}
});

// PATCH /api/trailers/:id - Partial update (for toggling functional status or assignment)
router.patch('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		// Get current trailer state for logging
		const currentTrailer = await prisma.trailer.findUnique({
			where: { id, platoonId },
		});

		const updates: Record<string, unknown> = {};

		if (req.body.isFunctional !== undefined) {
			updates.isFunctional = req.body.isFunctional;
		}
		// Assignment fields
		if ('assignedToId' in req.body) {
			updates.assignedToId = req.body.assignedToId || null;
		}
		if ('customDriverRank' in req.body) {
			updates.customDriverRank = req.body.customDriverRank || null;
		}
		if ('customDriverName' in req.body) {
			updates.customDriverName = req.body.customDriverName || null;
		}
		if ('customDriverCompany' in req.body) {
			updates.customDriverCompany = req.body.customDriverCompany || null;
		}

		const trailer = await prisma.trailer.update({
			where: { id, platoonId },
			data: updates,
		});

		// Log specific actions
		if (currentTrailer) {
			// Repair status changes
			if (
				req.body.isFunctional !== undefined &&
				req.body.isFunctional !== currentTrailer.isFunctional
			) {
				if (req.body.isFunctional) {
					await logActivity({
						userId: req.user?.userId,
						platoonId,
						module: 'TRANSPORT',
						action: 'REPAIR_END',
						entityType: 'Trailer',
						entityId: id,
						entityName: currentTrailer.name,
						description: `Trailer "${currentTrailer.name}" returned to service (repair completed)`,
					});
				} else {
					await logActivity({
						userId: req.user?.userId,
						platoonId,
						module: 'TRANSPORT',
						action: 'REPAIR_START',
						entityType: 'Trailer',
						entityId: id,
						entityName: currentTrailer.name,
						description: `Trailer "${currentTrailer.name}" put into repair`,
					});
				}
			}

			// Assignment changes
			const wasAssigned =
				currentTrailer.assignedToId || currentTrailer.customDriverName;
			const isNowAssigned = trailer.assignedToId || trailer.customDriverName;

			if (!wasAssigned && isNowAssigned) {
				// Get assignee name
				let assigneeName = trailer.customDriverName || '';
				if (trailer.assignedToId) {
					const person = await prisma.personnel.findUnique({
						where: { id: trailer.assignedToId },
					});
					if (person) {
						assigneeName = `${person.firstName} ${person.lastName}`;
					}
				}
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Trailer',
					entityId: id,
					entityName: currentTrailer.name,
					description: `Trailer "${currentTrailer.name}" assigned to ${assigneeName}`,
					details: { assignee: assigneeName, assignedToId: trailer.assignedToId },
				});
			} else if (wasAssigned && !isNowAssigned) {
				// Get previous assignee name
				let previousAssignee = currentTrailer.customDriverName || '';
				if (currentTrailer.assignedToId) {
					const person = await prisma.personnel.findUnique({
						where: { id: currentTrailer.assignedToId },
					});
					if (person) {
						previousAssignee = `${person.firstName} ${person.lastName}`;
					}
				}
				await logActivity({
					userId: req.user?.userId,
					platoonId,
					module: 'TRANSPORT',
					action: 'RELEASE',
					entityType: 'Trailer',
					entityId: id,
					entityName: currentTrailer.name,
					description: `Trailer "${currentTrailer.name}" released by ${previousAssignee}`,
					details: { previousAssignee },
				});
			}
		}

		res.json(trailer);
	} catch (error) {
		console.error('Error updating trailer:', error);
		res.status(500).json({ error: 'Failed to update trailer' });
	}
});

// PATCH /api/trailers/:id/fuel - Update fuel level for fuel tanker
router.patch('/:id/fuel', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const { currentFuel } = req.body;

		const trailer = await prisma.trailer.update({
			where: { id, platoonId },
			data: {
				currentFuel: parseFloat(currentFuel),
			},
		});

		// Update linked supply
		if (trailer.fuelCapacity) {
			await syncFuelTankerSupply(
				id,
				trailer.name,
				currentFuel,
				trailer.fuelCapacity
			);
		}

		res.json(trailer);
	} catch (error) {
		console.error('Error updating fuel level:', error);
		res.status(500).json({ error: 'Failed to update fuel level' });
	}
});

// DELETE /api/trailers/:id - Delete trailer
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const trailer = await prisma.trailer.findUnique({ where: { id, platoonId } });

		// Delete linked supply first (handled by onDelete: SetNull, but let's be explicit)
		await prisma.supply.deleteMany({
			where: { linkedTrailerId: id, platoonId },
		});

		await prisma.trailer.delete({
			where: { id, platoonId },
		});

		if (trailer) {
			await logActivity({
				userId: req.user?.userId,
				platoonId,
				module: 'TRANSPORT',
				action: 'DELETE',
				entityType: 'Trailer',
				entityId: id,
				entityName: trailer.name,
				description: `Deleted trailer "${trailer.name}" (${trailer.licensePlate})`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting trailer:', error);
		res.status(500).json({ error: 'Failed to delete trailer' });
	}
});

export default router;
