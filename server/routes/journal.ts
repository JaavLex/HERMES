import express from 'express';
import { logActivity } from '../utils/activityLogger';
import { prisma } from '../utils/prisma.js';
import { authenticateToken, getPlatoonId, type AuthRequest } from '../utils/auth.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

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

		const entries = await withPlatoonContext(req, tx =>
			tx.journalEntry.findMany({
				where: whereClause,
				orderBy: { date: 'desc' },
			}),
		);

		res.json(entries);
	} catch (error) {
		console.error('Error fetching journal entries:', error);
		res.status(500).json({ error: 'Failed to fetch journal entries' });
	}
});

// POST /api/journal - Create new journal entry. Server stores either
// plaintext columns (legacy) or an opaque encPayload blob (E2EE), as
// dictated by the client's encVersion. It never decrypts encPayload.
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
			encPayload,
			encVersion,
			encNonce,
			keyVersion,
		} = req.body;

		const isEncrypted = (encVersion ?? 0) >= 1;
		if (isEncrypted && (!encPayload || !encNonce)) {
			return res
				.status(400)
				.json({ error: 'encPayload and encNonce required when encVersion >= 1' });
		}
		if ((encVersion ?? 0) >= 2 && !(keyVersion >= 1)) {
			return res.status(400).json({ error: 'keyVersion required when encVersion >= 2' });
		}

		const entry = await withPlatoonContext(req, tx =>
			tx.journalEntry.create({
				data: {
					platoonId,
					date: new Date(date),
					notes: isEncrypted ? null : notes,
					retrospectivePersonnel: isEncrypted ? null : retrospectivePersonnel,
					retrospectiveInstruction: isEncrypted ? null : retrospectiveInstruction,
					retrospectiveLogistics: isEncrypted ? null : retrospectiveLogistics,
					retrospectiveConduct: isEncrypted ? null : retrospectiveConduct,
					perspectivePersonnel: isEncrypted ? null : perspectivePersonnel,
					perspectiveInstruction: isEncrypted ? null : perspectiveInstruction,
					perspectiveLogistics: isEncrypted ? null : perspectiveLogistics,
					perspectiveConduct: isEncrypted ? null : perspectiveConduct,
					encPayload: isEncrypted ? encPayload : null,
					encVersion: encVersion ?? 0,
					encNonce: isEncrypted ? encNonce : null,
					keyVersion: (encVersion ?? 0) >= 2 ? keyVersion : 0,
				},
			}),
		);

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

// PUT /api/journal/:id - Update journal entry. Same E2EE handling as POST.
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
			encPayload,
			encVersion,
			encNonce,
			keyVersion,
		} = req.body;

		const isEncrypted = (encVersion ?? 0) >= 1;
		if (isEncrypted && (!encPayload || !encNonce)) {
			return res
				.status(400)
				.json({ error: 'encPayload and encNonce required when encVersion >= 1' });
		}
		if ((encVersion ?? 0) >= 2 && !(keyVersion >= 1)) {
			return res.status(400).json({ error: 'keyVersion required when encVersion >= 2' });
		}

		const entry = await withPlatoonContext(req, tx =>
			tx.journalEntry.update({
				where: { id, platoonId },
				data: {
					date: date ? new Date(date) : undefined,
					notes: isEncrypted ? null : notes,
					retrospectivePersonnel: isEncrypted ? null : retrospectivePersonnel,
					retrospectiveInstruction: isEncrypted ? null : retrospectiveInstruction,
					retrospectiveLogistics: isEncrypted ? null : retrospectiveLogistics,
					retrospectiveConduct: isEncrypted ? null : retrospectiveConduct,
					perspectivePersonnel: isEncrypted ? null : perspectivePersonnel,
					perspectiveInstruction: isEncrypted ? null : perspectiveInstruction,
					perspectiveLogistics: isEncrypted ? null : perspectiveLogistics,
					perspectiveConduct: isEncrypted ? null : perspectiveConduct,
					encPayload: isEncrypted ? encPayload : null,
					encVersion: encVersion ?? 0,
					encNonce: isEncrypted ? encNonce : null,
					keyVersion: (encVersion ?? 0) >= 2 ? keyVersion : 0,
				},
			}),
		);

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

		const entry = await withPlatoonContext(req, async tx => {
			const found = await tx.journalEntry.findUnique({ where: { id, platoonId } });
			await tx.journalEntry.delete({ where: { id, platoonId } });
			return found;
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
