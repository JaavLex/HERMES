import express from 'express';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { prisma } from '../utils/prisma.js';

const router = express.Router();

// GET /api/activity-log - Get activity logs with optional filters
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { module, action, entityType, limit = '100', offset = '0' } = req.query;

		const where: Record<string, unknown> = { platoonId };

		if (module) {
			where.module = module;
		}
		if (action) {
			where.action = action;
		}
		if (entityType) {
			where.entityType = entityType;
		}

		const logs = await prisma.activityLog.findMany({
			where,
			include: {
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
					},
				},
			},
			orderBy: { timestamp: 'desc' },
			take: parseInt(limit as string),
			skip: parseInt(offset as string),
		});

		res.json(logs);
	} catch (error) {
		console.error('Error fetching activity logs:', error);
		res.status(500).json({ error: 'Failed to fetch activity logs' });
	}
});

// GET /api/activity-log/transport - Get transport-specific logs (assignments only)
router.get('/transport', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { limit = '50' } = req.query;

		const logs = await prisma.activityLog.findMany({
			where: {
				platoonId,
				module: 'TRANSPORT',
				action: { in: ['ASSIGN', 'RELEASE'] },
			},
			include: {
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
					},
				},
			},
			orderBy: { timestamp: 'desc' },
			take: parseInt(limit as string),
		});

		res.json(logs);
	} catch (error) {
		console.error('Error fetching transport logs:', error);
		res.status(500).json({ error: 'Failed to fetch transport logs' });
	}
});

// GET /api/activity-log/entity/:entityId - Get logs for a specific entity
router.get('/entity/:entityId', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { entityId } = req.params;
		const { action, limit = '100' } = req.query;

		const where: Record<string, unknown> = { platoonId, entityId };

		if (action) {
			// Support multiple actions via comma-separated list
			const actions = (action as string).split(',');
			where.action = { in: actions };
		}

		const logs = await prisma.activityLog.findMany({
			where,
			include: {
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
					},
				},
			},
			orderBy: { timestamp: 'desc' },
			take: parseInt(limit as string),
		});

		res.json(logs);
	} catch (error) {
		console.error('Error fetching entity logs:', error);
		res.status(500).json({ error: 'Failed to fetch entity logs' });
	}
});

// Activity logs are append-only and chained (see server/utils/activityLogger.ts).
// Direct create/delete endpoints would let callers forge or break the chain,
// so writes go exclusively through `logActivity()` from authenticated handlers.
// Retention/truncation, if ever needed, must preserve chain continuity and
// belongs in an offline maintenance script — not an HTTP route.

export default router;
