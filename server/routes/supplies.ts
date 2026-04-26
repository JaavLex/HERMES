import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// GET /api/supplies - Get all supplies
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const supplies = await withPlatoonContext(req, tx => tx.supply.findMany({
			where: { platoonId },
			orderBy: [{ natoClass: 'asc' }, { name: 'asc' }],
		}));
		res.json(supplies);
	} catch (error) {
		console.error('Error fetching supplies:', error);
		res.status(500).json({ error: 'Failed to fetch supplies' });
	}
});

// GET /api/supplies/class/:natoClass - Get supplies by NATO class
router.get('/class/:natoClass', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { natoClass } = req.params;
		const supplies = await withPlatoonContext(req, tx => tx.supply.findMany({
			where: { platoonId, natoClass: natoClass as any },
			orderBy: { name: 'asc' },
		}));
		res.json(supplies);
	} catch (error) {
		console.error('Error fetching supplies by class:', error);
		res.status(500).json({ error: 'Failed to fetch supplies' });
	}
});

// GET /api/supplies/low-stock - Get low stock items
router.get('/low-stock', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const supplies = await withPlatoonContext(req, tx => tx.supply.findMany({
			where: { platoonId },
			orderBy: { name: 'asc' },
		}));
		// Filter in memory since Prisma doesn't support comparing two columns directly
		const lowStock = supplies.filter(s => s.minLevel && s.quantity < s.minLevel);
		res.json(lowStock);
	} catch (error) {
		console.error('Error fetching low stock supplies:', error);
		res.status(500).json({ error: 'Failed to fetch low stock supplies' });
	}
});

// POST /api/supplies - Create new supply
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { natoClass, name, quantity, unit, description, minLevel } = req.body;

		const supply = await withPlatoonContext(req, tx => tx.supply.create({
			data: {
				platoonId,
				natoClass,
				name,
				quantity: parseFloat(quantity) || 0,
				unit,
				description,
				minLevel: minLevel ? parseFloat(minLevel) : null,
			},
		}));

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'SUPPLIES',
			action: 'CREATE',
			entityType: 'Supply',
			entityId: supply.id,
			entityName: name,
			description: `Added new supply: ${name} (${natoClass})`,
			details: { natoClass, quantity, unit },
		});

		res.status(201).json(supply);
	} catch (error) {
		console.error('Error creating supply:', error);
		res.status(500).json({ error: 'Failed to create supply' });
	}
});

// PUT /api/supplies/:id - Update supply
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const { natoClass, name, quantity, unit, description, minLevel } = req.body;

		const supply = await withPlatoonContext(req, tx => tx.supply.update({
			where: { platoonId, id },
			data: {
				natoClass,
				name,
				quantity: quantity !== undefined ? parseFloat(quantity) : undefined,
				unit,
				description,
				minLevel:
					minLevel !== undefined
						? minLevel
							? parseFloat(minLevel)
							: null
						: undefined,
			},
		}));

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'SUPPLIES',
			action: 'UPDATE',
			entityType: 'Supply',
			entityId: id,
			entityName: name,
			description: `Updated supply: ${name}`,
		});

		res.json(supply);
	} catch (error) {
		console.error('Error updating supply:', error);
		res.status(500).json({ error: 'Failed to update supply' });
	}
});

// PATCH /api/supplies/:id - Partial update (for quick quantity update)
router.patch('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const updates: Record<string, unknown> = {};

		if (req.body.quantity !== undefined) {
			updates.quantity = parseFloat(req.body.quantity);
		}

		const supply = await withPlatoonContext(req, tx => tx.supply.update({
			where: { platoonId, id },
			data: updates,
		}));

		res.json(supply);
	} catch (error) {
		console.error('Error updating supply:', error);
		res.status(500).json({ error: 'Failed to update supply' });
	}
});

// DELETE /api/supplies/:id - Delete supply
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const supply = await withPlatoonContext(req, async tx => {
			const found = await tx.supply.findUnique({ where: { platoonId, id } });
			await tx.supply.delete({ where: { platoonId, id } });
			return found;
		});

		if (supply) {
			await logActivity({
				userId: req.user?.userId,
				platoonId,
				module: 'SUPPLIES',
				action: 'DELETE',
				entityType: 'Supply',
				entityId: id,
				entityName: supply.name,
				description: `Deleted supply: ${supply.name}`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting supply:', error);
		res.status(500).json({ error: 'Failed to delete supply' });
	}
});

export default router;
