import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

interface OrderItem {
	supplyId?: string;
	trailerId?: string;
	vehicleId?: string;
	name: string;
	natoClass: string;
	quantity: number; // Original quantity ordered
	returned: number; // Quantity returned (default 0)
	unit: string;
	sourceName?: string;
}

// GET /api/orders - Get all orders sorted by date (newest first)
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const orders = await withPlatoonContext(req, tx => tx.logisticalOrder.findMany({
			where: { platoonId },
			orderBy: { orderDate: 'desc' },
		}));
		// Map platoonName to platoon for frontend compatibility
		const mappedOrders = orders.map(order => ({
			...order,
			platoon: order.platoonName,
		}));
		res.json(mappedOrders);
	} catch (error) {
		console.error('Error fetching orders:', error);
		res.status(500).json({ error: 'Failed to fetch orders' });
	}
});

// GET /api/orders/:id - Get single order
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const order = await withPlatoonContext(req, tx =>
			tx.logisticalOrder.findUnique({ where: { id, platoonId } }),
		);
		if (!order) {
			return res.status(404).json({ error: 'Order not found' });
		}
		// Map platoonName to platoon for frontend compatibility
		const mappedOrder = {
			...order,
			platoon: order.platoonName,
		};
		res.json(mappedOrder);
	} catch (error) {
		console.error('Error fetching order:', error);
		res.status(500).json({ error: 'Failed to fetch order' });
	}
});

// POST /api/orders - Create new order and subtract from inventory
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			orderDate,
			platoon,
			company,
			personInChargeRank,
			personInChargeName,
			notes,
			orderItems,
			encNotes,
			encVersion,
			encNonce,
			keyVersion,
		} = req.body;
		const isEncrypted = (encVersion ?? 0) >= 1;
		if (isEncrypted && (!encNotes || !encNonce)) {
			return res
				.status(400)
				.json({ error: 'encNotes and encNonce required when encVersion >= 1' });
		}

		if (!orderDate || !platoon || !company || !personInChargeName) {
			return res.status(400).json({
				error:
					'orderDate, platoon, company, and personInChargeName are required',
			});
		}
		const orderDateParsed = new Date(orderDate);
		if (isNaN(orderDateParsed.getTime())) {
			return res.status(400).json({ error: 'Invalid orderDate' });
		}

		let items: OrderItem[];
		try {
			items = typeof orderItems === 'string' ? JSON.parse(orderItems) : orderItems;
		} catch {
			return res.status(400).json({ error: 'orderItems must be valid JSON' });
		}
		if (!Array.isArray(items)) {
			return res.status(400).json({ error: 'orderItems must be an array' });
		}
		items = items.map(item => ({ ...item, returned: 0 }));

		const order = await prisma.logisticalOrder.create({
			data: {
				platoonId,
				orderDate: orderDateParsed,
				platoonName: platoon,
				company,
				personInChargeRank,
				personInChargeName,
				notes: isEncrypted ? null : notes,
				orderItems: JSON.stringify(items),
				encNotes: isEncrypted ? encNotes : null,
				encVersion: encVersion ?? 0,
				encNonce: isEncrypted ? encNonce : null,
				keyVersion: (encVersion ?? 0) >= 2 ? keyVersion ?? 0 : 0,
			},
		});

		// Subtract quantities from inventory
		for (const item of items) {
			if (item.supplyId) {
				const supply = await prisma.supply.findUnique({
					where: { id: item.supplyId },
				});
				if (supply) {
					await prisma.supply.update({
						where: { id: item.supplyId },
						data: { quantity: Math.max(0, supply.quantity - item.quantity) },
					});
				}
			}

			if (item.trailerId) {
				const trailer = await prisma.trailer.findUnique({
					where: { id: item.trailerId },
				});
				if (trailer && trailer.currentFuel !== null) {
					await prisma.trailer.update({
						where: { id: item.trailerId },
						data: {
							currentFuel: Math.max(0, (trailer.currentFuel || 0) - item.quantity),
						},
					});

					const linkedSupply = await prisma.supply.findFirst({
						where: { linkedTrailerId: item.trailerId },
					});
					if (linkedSupply) {
						await prisma.supply.update({
							where: { id: linkedSupply.id },
							data: { quantity: Math.max(0, linkedSupply.quantity - item.quantity) },
						});
					}
				}
			}

			// Handle vehicle fuel tankers
			if (item.vehicleId) {
				const vehicle = await prisma.vehicle.findUnique({
					where: { id: item.vehicleId },
				});
				if (vehicle && vehicle.isFuelTanker && vehicle.currentFuelSupply !== null) {
					await prisma.vehicle.update({
						where: { id: item.vehicleId },
						data: {
							currentFuelSupply: Math.max(
								0,
								(vehicle.currentFuelSupply || 0) - item.quantity
							),
						},
					});

					// Also update linked supply if exists
					const linkedSupply = await prisma.supply.findFirst({
						where: { linkedVehicleId: item.vehicleId },
					});
					if (linkedSupply) {
						await prisma.supply.update({
							where: { id: linkedSupply.id },
							data: { quantity: Math.max(0, linkedSupply.quantity - item.quantity) },
						});
					}
				}
			}
		}

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'ORDERS',
			action: 'CREATE',
			entityType: 'Order',
			entityId: order.id,
			entityName: `Order for ${platoon}/${company}`,
			description: `Created order for ${personInChargeRank} ${personInChargeName} (${platoon}/${company})`,
			details: { platoon, company, personInChargeName, itemCount: items.length },
		});

		res.status(201).json(order);
	} catch (error) {
		console.error('Error creating order:', error);
		res.status(500).json({ error: 'Failed to create order' });
	}
});

// PATCH /api/orders/:id/status - Update order status
router.patch('/:id/status', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const { status } = req.body;

		const order = await prisma.logisticalOrder.update({
			where: { id, platoonId },
			data: { status },
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'ORDERS',
			action: 'UPDATE',
			entityType: 'Order',
			entityId: id,
			entityName: `Order for ${order.platoon}/${order.company}`,
			description: `Order status changed to ${status}`,
			details: { status },
		});

		res.json(order);
	} catch (error) {
		console.error('Error updating order status:', error);
		res.status(500).json({ error: 'Failed to update order status' });
	}
});

// POST /api/orders/:id/return - Return items to inventory
router.post('/:id/return', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const { returns } = req.body; // Array of { itemIndex: number, returnQuantity: number }

		const order = await prisma.logisticalOrder.findUnique({
			where: { id, platoonId },
		});

		if (!order) {
			return res.status(404).json({ error: 'Order not found' });
		}

		const items: OrderItem[] = JSON.parse(order.orderItems);

		// Process each return
		for (const ret of returns) {
			const { itemIndex, returnQuantity } = ret;

			if (itemIndex < 0 || itemIndex >= items.length) continue;

			const item = items[itemIndex];
			const maxReturnable = item.quantity - (item.returned || 0);
			const actualReturn = Math.min(returnQuantity, maxReturnable);

			if (actualReturn <= 0) continue;

			// Update item's returned count
			items[itemIndex].returned = (item.returned || 0) + actualReturn;

			// Add back to inventory
			if (item.supplyId) {
				const supply = await prisma.supply.findUnique({
					where: { id: item.supplyId },
				});
				if (supply) {
					await prisma.supply.update({
						where: { id: item.supplyId },
						data: { quantity: supply.quantity + actualReturn },
					});
				}
			}

			if (item.trailerId) {
				const trailer = await prisma.trailer.findUnique({
					where: { id: item.trailerId },
				});
				if (trailer) {
					const newFuel = Math.min(
						trailer.fuelCapacity || Infinity,
						(trailer.currentFuel || 0) + actualReturn
					);
					await prisma.trailer.update({
						where: { id: item.trailerId },
						data: { currentFuel: newFuel },
					});

					const linkedSupply = await prisma.supply.findFirst({
						where: { linkedTrailerId: item.trailerId },
					});
					if (linkedSupply) {
						await prisma.supply.update({
							where: { id: linkedSupply.id },
							data: { quantity: linkedSupply.quantity + actualReturn },
						});
					}
				}
			}

			// Handle vehicle fuel tanker returns
			if (item.vehicleId) {
				const vehicle = await prisma.vehicle.findUnique({
					where: { id: item.vehicleId },
				});
				if (vehicle && vehicle.isFuelTanker) {
					const newFuel = Math.min(
						vehicle.fuelSupplyCapacity || Infinity,
						(vehicle.currentFuelSupply || 0) + actualReturn
					);
					await prisma.vehicle.update({
						where: { id: item.vehicleId },
						data: { currentFuelSupply: newFuel },
					});

					const linkedSupply = await prisma.supply.findFirst({
						where: { linkedVehicleId: item.vehicleId },
					});
					if (linkedSupply) {
						await prisma.supply.update({
							where: { id: linkedSupply.id },
							data: { quantity: linkedSupply.quantity + actualReturn },
						});
					}
				}
			}
		}

		// Update order with new items data
		const updatedOrder = await prisma.logisticalOrder.update({
			where: { id, platoonId },
			data: { orderItems: JSON.stringify(items) },
		});

		res.json(updatedOrder);
	} catch (error) {
		console.error('Error processing returns:', error);
		res.status(500).json({ error: 'Failed to process returns' });
	}
});

// DELETE /api/orders/:id - Delete order (without restoring inventory)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		await prisma.logisticalOrder.delete({
			where: { id, platoonId },
		});
		res.json({ success: true });
	} catch (error) {
		console.error('Error deleting order:', error);
		res.status(500).json({ error: 'Failed to delete order' });
	}
});

// DELETE /api/orders/:id/restore - Delete order AND restore inventory (considering returns)
router.delete('/:id/restore', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const order = await prisma.logisticalOrder.findUnique({
			where: { id, platoonId },
		});

		if (!order) {
			return res.status(404).json({ error: 'Order not found' });
		}

		const items: OrderItem[] = JSON.parse(order.orderItems);

		// Restore only the "used" quantity (quantity - returned) to inventory
		// This effectively restores inventory to the state before the order was made
		for (const item of items) {
			const usedQuantity = item.quantity - (item.returned || 0);

			if (usedQuantity <= 0) continue; // Already fully returned

			if (item.supplyId) {
				const supply = await prisma.supply.findUnique({
					where: { id: item.supplyId },
				});
				if (supply) {
					await prisma.supply.update({
						where: { id: item.supplyId },
						data: { quantity: supply.quantity + usedQuantity },
					});
				}
			}

			if (item.trailerId) {
				const trailer = await prisma.trailer.findUnique({
					where: { id: item.trailerId },
				});
				if (trailer) {
					const newFuel = Math.min(
						trailer.fuelCapacity || Infinity,
						(trailer.currentFuel || 0) + usedQuantity
					);
					await prisma.trailer.update({
						where: { id: item.trailerId },
						data: { currentFuel: newFuel },
					});

					const linkedSupply = await prisma.supply.findFirst({
						where: { linkedTrailerId: item.trailerId },
					});
					if (linkedSupply) {
						await prisma.supply.update({
							where: { id: linkedSupply.id },
							data: { quantity: linkedSupply.quantity + usedQuantity },
						});
					}
				}
			}

			// Handle vehicle fuel tanker restore
			if (item.vehicleId) {
				const vehicle = await prisma.vehicle.findUnique({
					where: { id: item.vehicleId },
				});
				if (vehicle && vehicle.isFuelTanker) {
					const newFuel = Math.min(
						vehicle.fuelSupplyCapacity || Infinity,
						(vehicle.currentFuelSupply || 0) + usedQuantity
					);
					await prisma.vehicle.update({
						where: { id: item.vehicleId },
						data: { currentFuelSupply: newFuel },
					});

					const linkedSupply = await prisma.supply.findFirst({
						where: { linkedVehicleId: item.vehicleId },
					});
					if (linkedSupply) {
						await prisma.supply.update({
							where: { id: linkedSupply.id },
							data: { quantity: linkedSupply.quantity + usedQuantity },
						});
					}
				}
			}
		}

		// Delete the order
		await prisma.logisticalOrder.delete({
			where: { id, platoonId },
		});

		res.json({ success: true, restored: true });
	} catch (error) {
		console.error('Error deleting order with restore:', error);
		res.status(500).json({ error: 'Failed to delete order' });
	}
});

export default router;
