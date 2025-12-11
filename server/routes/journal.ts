import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logActivity } from '../utils/activityLogger';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/journal - Get journal entries (optionally filter by date)
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { date } = req.query;

		let whereClause: Record<string, unknown> = { platoonId };
		if (date) {
			const queryDate = new Date(date as string);
			whereClause = {
				date: {
					gte: new Date(
						queryDate.getFullYear(),
						queryDate.getMonth(),
						queryDate.getDate()
					),
					lt: new Date(
						queryDate.getFullYear(),
						queryDate.getMonth(),
						queryDate.getDate() + 1
					),
				},
			};
		}

		const entries = await prisma.journalEntry.findMany({
			where: whereClause,
			orderBy: { date: 'desc' },
		});

		res.json(entries);
	} catch (error) {
		console.error('Error fetching journal entries:', error);
		res.status(500).json({ error: 'Failed to fetch journal entries' });
	}
});

// POST /api/journal - Create new journal entry
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const {
			date,
			notes,
			retrospectivePersonnel,
			retrospectiveInstruction,
			retrospectiveLogistics,
			retrospectiveConduct,
			perspectivePersonnel,
			perspectiveInstruction,
			perspectiveLogistics,
			perspectiveConduct,
		} = req.body;

		const entry = await prisma.journalEntry.create({
			data: {
				platoonId,
				date: new Date(date),
				notes,
				retrospectivePersonnel,
				retrospectiveInstruction,
				retrospectiveLogistics,
				retrospectiveConduct,
				perspectivePersonnel,
				perspectiveInstruction,
				perspectiveLogistics,
				perspectiveConduct,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'JOURNAL',
			action: 'CREATE',
			entityType: 'JournalEntry',
			entityId: entry.id,
			entityName: `Journal Entry - ${new Date(date).toLocaleDateString()}`,
			description: `Created journal entry for ${new Date(
				date
			).toLocaleDateString()}`,
		});

		res.status(201).json(entry);
	} catch (error) {
		console.error('Error creating journal entry:', error);
		res.status(500).json({ error: 'Failed to create journal entry' });
	}
});

// PUT /api/journal/:id - Update journal entry
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;
		const {
			date,
			notes,
			retrospectivePersonnel,
			retrospectiveInstruction,
			retrospectiveLogistics,
			retrospectiveConduct,
			perspectivePersonnel,
			perspectiveInstruction,
			perspectiveLogistics,
			perspectiveConduct,
		} = req.body;

		const entry = await prisma.journalEntry.update({
			where: { id, platoonId },
			data: {
				date: date ? new Date(date) : undefined,
				notes,
				retrospectivePersonnel,
				retrospectiveInstruction,
				retrospectiveLogistics,
				retrospectiveConduct,
				perspectivePersonnel,
				perspectiveInstruction,
				perspectiveLogistics,
				perspectiveConduct,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'JOURNAL',
			action: 'UPDATE',
			entityType: 'JournalEntry',
			entityId: id,
			entityName: `Journal Entry - ${entry.date.toLocaleDateString()}`,
			description: `Updated journal entry for ${entry.date.toLocaleDateString()}`,
		});

		res.json(entry);
	} catch (error) {
		console.error('Error updating journal entry:', error);
		res.status(500).json({ error: 'Failed to update journal entry' });
	}
});

// DELETE /api/journal/:id - Delete journal entry
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const { id } = req.params;

		const entry = await prisma.journalEntry.findUnique({ where: { id, platoonId } });

		await prisma.journalEntry.delete({
			where: { id, platoonId },
		});

		if (entry) {
			await logActivity({
				userId: req.user?.userId,
				platoonId,
				module: 'JOURNAL',
				action: 'DELETE',
				entityType: 'JournalEntry',
				entityId: id,
				entityName: `Journal Entry - ${entry.date.toLocaleDateString()}`,
				description: `Deleted journal entry for ${entry.date.toLocaleDateString()}`,
			});
		}

		res.status(204).send();
	} catch (error) {
		console.error('Error deleting journal entry:', error);
		res.status(500).json({ error: 'Failed to delete journal entry' });
	}
});

export default router;
