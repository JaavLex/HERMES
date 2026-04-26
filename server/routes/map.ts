import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// GET /api/points - Get all map points
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const points = await withPlatoonContext(req, tx => tx.mapPoint.findMany({
			where: { platoonId },
			orderBy: { createdAt: 'desc' },
		}));
		res.json(points);
	} catch (error) {
		console.error('Error fetching points:', error);
		res.status(500).json({ error: 'Failed to fetch points' });
	}
});

// POST /api/points - Create a new map point
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { name, type, lat, lng, metadata } = req.body;
		const point = await prisma.mapPoint.create({
			data: {
				platoonId,
				name,
				type,
				lat: parseFloat(lat),
				lng: parseFloat(lng),
				metadata: metadata ? JSON.stringify(metadata) : null,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'MAP',
			action: 'CREATE',
			entityType: 'MapPoint',
			entityId: point.id,
			entityName: name,
			description: `Created ${type} point "${name}" at coordinates (${lat.toFixed(
				4
			)}, ${lng.toFixed(4)})`,
			details: { type, lat, lng },
		});

		res.status(201).json(point);
	} catch (error) {
		console.error('Error creating point:', error);
		res.status(500).json({ error: 'Failed to create point' });
	}
});

// PUT /api/points/:id - Update a map point
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const { name, type, lat, lng, metadata } = req.body;

		const point = await prisma.mapPoint.update({
			where: { platoonId, id },
			data: {
				name,
				type,
				lat: lat ? parseFloat(lat) : undefined,
				lng: lng ? parseFloat(lng) : undefined,
				metadata: metadata ? JSON.stringify(metadata) : undefined,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'MAP',
			action: 'UPDATE',
			entityType: 'MapPoint',
			entityId: id,
			entityName: name,
			description: `Updated ${type} point "${name}"`,
		});

		res.json(point);
	} catch (error) {
		console.error('Error updating point:', error);
		res.status(500).json({ error: 'Failed to update point' });
	}
});

// DELETE /api/points/:id - Delete a map point
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const point = await prisma.mapPoint.findUnique({ where: { platoonId, id } });

		await prisma.mapPoint.delete({
			where: { platoonId, id },
		});

		if (point) {
			await logActivity({
				userId: req.user?.userId,
				platoonId,
				module: 'MAP',
				action: 'DELETE',
				entityType: 'MapPoint',
				entityId: id,
				entityName: point.name,
				description: `Deleted ${point.type} point "${point.name}"`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting point:', error);
		res.status(500).json({ error: 'Failed to delete point' });
	}
});

export default router;
