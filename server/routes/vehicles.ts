import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logActivity } from '../utils/activityLogger';

const router = express.Router();
const prisma = new PrismaClient();

// Helper function to create/update linked supply for vehicle fuel tanker
async function syncVehicleFuelTankerSupply(
	vehicleId: string,
	name: string,
	currentFuelSupply: number,
	fuelSupplyCapacity: number
) {
	// Check if supply already exists for this vehicle
	const existingSupply = await prisma.supply.findFirst({
		where: { linkedVehicleId: vehicleId },
	});

	const minLevel = Math.round(fuelSupplyCapacity * 0.2); // 20% is low stock alert

	if (existingSupply) {
		// Update existing supply
		await prisma.supply.update({
			where: { id: existingSupply.id },
			data: {
				name: `Fuel - ${name}`,
				quantity: currentFuelSupply,
				minLevel: minLevel,
			},
		});
		return existingSupply.id;
	} else {
		// Create new linked supply
		const supply = await prisma.supply.create({
			data: {
				natoClass: 'CLASS_III',
				name: `Fuel - ${name}`,
				quantity: currentFuelSupply,
				unit: 'L',
				description: `Linked to fuel tanker vehicle: ${name}`,
				minLevel: minLevel,
				linkedVehicleId: vehicleId,
			},
		});
		return supply.id;
	}
}

// GET /api/vehicles - Get all vehicles
router.get('/', async (req, res) => {
	try {
		const today = new Date();
		today.setHours(0, 0, 0, 0); // Start of today

		const vehicles = await prisma.vehicle.findMany({
			orderBy: { name: 'asc' },
			include: {
				bookings: {
					where: {
						endDate: { gte: today },
					},
					orderBy: { startDate: 'asc' },
				},
			},
		});
		res.json(vehicles);
	} catch (error) {
		console.error('Error fetching vehicles:', error);
		res.status(500).json({ error: 'Failed to fetch vehicles' });
	}
});

// POST /api/vehicles - Create new vehicle
router.post('/', async (req, res) => {
	try {
		const {
			licensePlate,
			name,
			vehicleType,
			isFunctional,
			fuelCapacity,
			currentFuel,
			isFuelTanker,
			fuelSupplyCapacity,
			currentFuelSupply,
			linkedSupplyId,
			notes,
			ownerUnit,
			isLogisticPlatoon,
		} = req.body;

		const vehicle = await prisma.vehicle.create({
			data: {
				licensePlate,
				name,
				vehicleType,
				isFunctional: isFunctional ?? true,
				fuelCapacity: parseFloat(fuelCapacity) || 0,
				currentFuel: parseFloat(currentFuel) || 0,
				isFuelTanker: isFuelTanker ?? false,
				fuelSupplyCapacity: fuelSupplyCapacity
					? parseFloat(fuelSupplyCapacity)
					: null,
				currentFuelSupply: currentFuelSupply ? parseFloat(currentFuelSupply) : null,
				linkedSupplyId: linkedSupplyId || null,
				notes,
				ownerUnit: ownerUnit || null,
				isLogisticPlatoon: isLogisticPlatoon ?? false,
			},
		});

		// If it's a fuel tanker, create linked supply
		if (isFuelTanker && fuelSupplyCapacity) {
			const supplyId = await syncVehicleFuelTankerSupply(
				vehicle.id,
				name,
				currentFuelSupply || 0,
				fuelSupplyCapacity
			);
			// Update vehicle with linked supply ID
			await prisma.vehicle.update({
				where: { id: vehicle.id },
				data: { linkedSupplyId: supplyId },
			});
		}

		await logActivity({
			module: 'TRANSPORT',
			action: 'CREATE',
			entityType: 'Vehicle',
			entityId: vehicle.id,
			entityName: name,
			description: `Added new vehicle "${name}" (${licensePlate})${
				isLogisticPlatoon ? ' [Log Platoon]' : ''
			}`,
			details: { vehicleType, licensePlate, ownerUnit, isLogisticPlatoon },
		});

		res.status(201).json(vehicle);
	} catch (error) {
		console.error('Error creating vehicle:', error);
		res.status(500).json({ error: 'Failed to create vehicle' });
	}
});

// PUT /api/vehicles/:id - Update vehicle
router.put('/:id', async (req, res) => {
	try {
		const { id } = req.params;
		const {
			licensePlate,
			name,
			vehicleType,
			isFunctional,
			fuelCapacity,
			currentFuel,
			isFuelTanker,
			fuelSupplyCapacity,
			currentFuelSupply,
			linkedSupplyId,
			notes,
			ownerUnit,
			isLogisticPlatoon,
		} = req.body;

		const vehicle = await prisma.vehicle.update({
			where: { id },
			data: {
				licensePlate,
				name,
				vehicleType,
				isFunctional,
				fuelCapacity:
					fuelCapacity !== undefined ? parseFloat(fuelCapacity) : undefined,
				currentFuel: currentFuel !== undefined ? parseFloat(currentFuel) : undefined,
				isFuelTanker: isFuelTanker !== undefined ? isFuelTanker : undefined,
				fuelSupplyCapacity:
					fuelSupplyCapacity !== undefined
						? fuelSupplyCapacity
							? parseFloat(fuelSupplyCapacity)
							: null
						: undefined,
				currentFuelSupply:
					currentFuelSupply !== undefined
						? currentFuelSupply
							? parseFloat(currentFuelSupply)
							: null
						: undefined,
				linkedSupplyId:
					linkedSupplyId !== undefined ? linkedSupplyId || null : undefined,
				notes,
				ownerUnit: ownerUnit !== undefined ? ownerUnit || null : undefined,
				isLogisticPlatoon:
					isLogisticPlatoon !== undefined ? isLogisticPlatoon : undefined,
			},
		});

		// Sync linked supply for fuel tanker
		if (isFuelTanker && fuelSupplyCapacity) {
			const supplyId = await syncVehicleFuelTankerSupply(
				id,
				name,
				currentFuelSupply || 0,
				fuelSupplyCapacity
			);
			// Update vehicle with linked supply ID if not already set
			if (!vehicle.linkedSupplyId) {
				await prisma.vehicle.update({
					where: { id },
					data: { linkedSupplyId: supplyId },
				});
			}
		}

		await logActivity({
			module: 'TRANSPORT',
			action: 'UPDATE',
			entityType: 'Vehicle',
			entityId: id,
			entityName: name,
			description: `Updated vehicle "${name}"`,
		});

		res.json(vehicle);
	} catch (error) {
		console.error('Error updating vehicle:', error);
		res.status(500).json({ error: 'Failed to update vehicle' });
	}
});

// PATCH /api/vehicles/:id - Partial update (for toggling functional status, fuel, or assignment)
router.patch('/:id', async (req, res) => {
	try {
		const { id } = req.params;

		// Get current vehicle state for logging
		const currentVehicle = await prisma.vehicle.findUnique({ where: { id } });

		const updates: Record<string, unknown> = {};

		if (req.body.isFunctional !== undefined) {
			updates.isFunctional = req.body.isFunctional;
		}
		if (req.body.currentFuel !== undefined) {
			updates.currentFuel = parseFloat(req.body.currentFuel);
		}
		if (req.body.currentFuelSupply !== undefined) {
			updates.currentFuelSupply = parseFloat(req.body.currentFuelSupply);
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

		const vehicle = await prisma.vehicle.update({
			where: { id },
			data: updates,
		});

		// If fuel supply level was updated for a fuel tanker, sync the linked supply
		if (
			req.body.currentFuelSupply !== undefined &&
			currentVehicle?.isFuelTanker &&
			currentVehicle.fuelSupplyCapacity
		) {
			await syncVehicleFuelTankerSupply(
				id,
				currentVehicle.name,
				parseFloat(req.body.currentFuelSupply),
				currentVehicle.fuelSupplyCapacity
			);
		}

		// Log specific actions
		if (currentVehicle) {
			// Repair status changes
			if (
				req.body.isFunctional !== undefined &&
				req.body.isFunctional !== currentVehicle.isFunctional
			) {
				if (req.body.isFunctional) {
					await logActivity({
						module: 'TRANSPORT',
						action: 'REPAIR_END',
						entityType: 'Vehicle',
						entityId: id,
						entityName: currentVehicle.name,
						description: `Vehicle "${currentVehicle.name}" returned to service (repair completed)`,
					});
				} else {
					await logActivity({
						module: 'TRANSPORT',
						action: 'REPAIR_START',
						entityType: 'Vehicle',
						entityId: id,
						entityName: currentVehicle.name,
						description: `Vehicle "${currentVehicle.name}" put into repair`,
					});
				}
			}

			// Assignment changes
			const wasAssigned =
				currentVehicle.assignedToId || currentVehicle.customDriverName;
			const isNowAssigned = vehicle.assignedToId || vehicle.customDriverName;

			if (!wasAssigned && isNowAssigned) {
				// Get assignee name
				let assigneeName = vehicle.customDriverName || '';
				if (vehicle.assignedToId) {
					const person = await prisma.personnel.findUnique({
						where: { id: vehicle.assignedToId },
					});
					if (person) {
						assigneeName = `${person.firstName} ${person.lastName}`;
					}
				}
				await logActivity({
					module: 'TRANSPORT',
					action: 'ASSIGN',
					entityType: 'Vehicle',
					entityId: id,
					entityName: currentVehicle.name,
					description: `Vehicle "${currentVehicle.name}" assigned to ${assigneeName}`,
					details: { assignee: assigneeName, assignedToId: vehicle.assignedToId },
				});
			} else if (wasAssigned && !isNowAssigned) {
				// Get previous assignee name
				let previousAssignee = currentVehicle.customDriverName || '';
				if (currentVehicle.assignedToId) {
					const person = await prisma.personnel.findUnique({
						where: { id: currentVehicle.assignedToId },
					});
					if (person) {
						previousAssignee = `${person.firstName} ${person.lastName}`;
					}
				}
				await logActivity({
					module: 'TRANSPORT',
					action: 'RELEASE',
					entityType: 'Vehicle',
					entityId: id,
					entityName: currentVehicle.name,
					description: `Vehicle "${currentVehicle.name}" released by ${previousAssignee}`,
					details: { previousAssignee },
				});
			}
		}

		res.json(vehicle);
	} catch (error) {
		console.error('Error updating vehicle:', error);
		res.status(500).json({ error: 'Failed to update vehicle' });
	}
});

// DELETE /api/vehicles/:id - Delete vehicle
router.delete('/:id', async (req, res) => {
	try {
		const { id } = req.params;

		const vehicle = await prisma.vehicle.findUnique({ where: { id } });

		await prisma.vehicle.delete({
			where: { id },
		});

		if (vehicle) {
			await logActivity({
				module: 'TRANSPORT',
				action: 'DELETE',
				entityType: 'Vehicle',
				entityId: id,
				entityName: vehicle.name,
				description: `Deleted vehicle "${vehicle.name}" (${vehicle.licensePlate})`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting vehicle:', error);
		res.status(500).json({ error: 'Failed to delete vehicle' });
	}
});

export default router;
