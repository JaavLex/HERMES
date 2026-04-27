import express from 'express';
import { logActivity } from '../utils/activityLogger.js';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
	if (!raw) return fallback;
	try {
		return JSON.parse(raw) as T;
	} catch {
		return fallback;
	}
}

// GET all convoy itineraries
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const convoys = await withPlatoonContext(req, tx => tx.convoyItinerary.findMany({
			where: { platoonId },
			orderBy: { createdAt: 'desc' },
		}));

		// Parse JSON fields for each convoy. Malformed JSON in any single row
		// must not break the whole list response; fall back to safe defaults.
		const parsedConvoys = convoys.map(convoy => ({
			id: convoy.id,
			name: convoy.name,
			pen: safeParse(convoy.pen, null),
			pec: safeParse(convoy.pec, null),
			paths: safeParse(convoy.paths, []),
			phaseLines: safeParse(convoy.phaseLines, []),
			rallyPoints: safeParse(convoy.rallyPoints, []),
			totalDistance: convoy.totalDistance,
			avoidAreas: safeParse(convoy.avoidAreas, []),
			createdAt: convoy.createdAt,
			updatedAt: convoy.updatedAt,
		}));

		res.json(parsedConvoys);
	} catch (error) {
		console.error('Error fetching convoys:', error);
		res.status(500).json({ error: 'Failed to fetch convoy itineraries' });
	}
});

// GET convoy by ID
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const convoy = await withPlatoonContext(req, tx =>
			tx.convoyItinerary.findUnique({ where: { platoonId, id: req.params.id } }),
		);

		if (!convoy) {
			return res.status(404).json({ error: 'Convoy itinerary not found' });
		}

		// Parse JSON fields with safe fallbacks (see GET / above).
		const parsedConvoy = {
			id: convoy.id,
			name: convoy.name,
			pen: safeParse(convoy.pen, null),
			pec: safeParse(convoy.pec, null),
			paths: safeParse(convoy.paths, []),
			phaseLines: safeParse(convoy.phaseLines, []),
			rallyPoints: safeParse(convoy.rallyPoints, []),
			totalDistance: convoy.totalDistance,
			avoidAreas: safeParse(convoy.avoidAreas, []),
			createdAt: convoy.createdAt,
			updatedAt: convoy.updatedAt,
		};

		res.json(parsedConvoy);
	} catch (error) {
		console.error('Error fetching convoy:', error);
		res.status(500).json({ error: 'Failed to fetch convoy itinerary' });
	}
});

// POST create new convoy itinerary
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			name,
			pen,
			pec,
			paths,
			phaseLines,
			rallyPoints,
			totalDistance,
			avoidAreas,
		} = req.body;

		const convoy = await prisma.convoyItinerary.create({
			data: {
				platoonId,
				name,
				pen: JSON.stringify(pen),
				pec: JSON.stringify(pec),
				paths: JSON.stringify(paths),
				phaseLines: phaseLines ? JSON.stringify(phaseLines) : null,
				rallyPoints: rallyPoints ? JSON.stringify(rallyPoints) : null,
				totalDistance,
				avoidAreas: avoidAreas ? JSON.stringify(avoidAreas) : null,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'CONVOY',
			action: 'CREATE',
			entityType: 'ConvoyItinerary',
			entityId: convoy.id,
			entityName: convoy.name,
			description: `Created convoy itinerary: ${convoy.name}`,
			details: { totalDistance },
		});

		// Parse JSON fields for response
		const parsedConvoy = {
			id: convoy.id,
			name: convoy.name,
			pen: safeParse(convoy.pen, null),
			pec: safeParse(convoy.pec, null),
			paths: safeParse(convoy.paths, []),
			phaseLines: safeParse(convoy.phaseLines, []),
			rallyPoints: safeParse(convoy.rallyPoints, []),
			totalDistance: convoy.totalDistance,
			avoidAreas: safeParse(convoy.avoidAreas, []),
			createdAt: convoy.createdAt,
			updatedAt: convoy.updatedAt,
		};

		res.status(201).json(parsedConvoy);
	} catch (error) {
		console.error('Error creating convoy:', error);
		res.status(500).json({ error: 'Failed to create convoy itinerary' });
	}
});

// PUT update convoy itinerary
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			name,
			pen,
			pec,
			paths,
			phaseLines,
			rallyPoints,
			totalDistance,
			avoidAreas,
		} = req.body;

		const convoy = await prisma.convoyItinerary.update({
			where: { platoonId, id: req.params.id },
			data: {
				name,
				pen: JSON.stringify(pen),
				pec: JSON.stringify(pec),
				paths: JSON.stringify(paths),
				phaseLines: phaseLines ? JSON.stringify(phaseLines) : null,
				rallyPoints: rallyPoints ? JSON.stringify(rallyPoints) : null,
				totalDistance,
				avoidAreas: avoidAreas ? JSON.stringify(avoidAreas) : null,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'CONVOY',
			action: 'UPDATE',
			entityType: 'ConvoyItinerary',
			entityId: convoy.id,
			entityName: convoy.name,
			description: `Updated convoy itinerary: ${convoy.name}`,
			details: { totalDistance },
		});

		// Parse JSON fields for response
		const parsedConvoy = {
			id: convoy.id,
			name: convoy.name,
			pen: safeParse(convoy.pen, null),
			pec: safeParse(convoy.pec, null),
			paths: safeParse(convoy.paths, []),
			phaseLines: safeParse(convoy.phaseLines, []),
			rallyPoints: safeParse(convoy.rallyPoints, []),
			totalDistance: convoy.totalDistance,
			avoidAreas: safeParse(convoy.avoidAreas, []),
			createdAt: convoy.createdAt,
			updatedAt: convoy.updatedAt,
		};

		res.json(parsedConvoy);
	} catch (error) {
		console.error('Error updating convoy:', error);
		res.status(500).json({ error: 'Failed to update convoy itinerary' });
	}
});

// DELETE convoy itinerary
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const convoy = await withPlatoonContext(req, tx =>
			tx.convoyItinerary.findUnique({ where: { platoonId, id: req.params.id } }),
		);

		if (!convoy) {
			return res.status(404).json({ error: 'Convoy itinerary not found' });
		}

		await prisma.convoyItinerary.delete({
			where: { platoonId, id: req.params.id },
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'CONVOY',
			action: 'DELETE',
			entityType: 'ConvoyItinerary',
			entityId: convoy.id,
			entityName: convoy.name,
			description: `Deleted convoy itinerary: ${convoy.name}`,
		});

		res.json({ message: 'Convoy itinerary deleted successfully' });
	} catch (error) {
		console.error('Error deleting convoy:', error);
		res.status(500).json({ error: 'Failed to delete convoy itinerary' });
	}
});

export default router;
