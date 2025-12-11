import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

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

// POST /api/activity-log - Create new log entry
router.post('/', async (req, res) => {
	try {
		const {
			module,
			action,
			entityType,
			entityId,
			entityName,
			description,
			details,
		} = req.body;

		const log = await prisma.activityLog.create({
			data: {
				module,
				action,
				entityType,
				entityId,
				entityName,
				description,
				details: details ? JSON.stringify(details) : null,
			},
		});

		res.status(201).json(log);
	} catch (error) {
		console.error('Error creating activity log:', error);
		res.status(500).json({ error: 'Failed to create activity log' });
	}
});

// DELETE /api/activity-log/clear - Clear old logs (optional, for maintenance)
router.delete('/clear', async (req, res) => {
	try {
		const { daysOld = '30' } = req.query;
		const cutoffDate = new Date();
		cutoffDate.setDate(cutoffDate.getDate() - parseInt(daysOld as string));

		const result = await prisma.activityLog.deleteMany({
			where: {
				timestamp: { lt: cutoffDate },
			},
		});

		res.json({ deleted: result.count });
	} catch (error) {
		console.error('Error clearing old logs:', error);
		res.status(500).json({ error: 'Failed to clear old logs' });
	}
});

export default router;
