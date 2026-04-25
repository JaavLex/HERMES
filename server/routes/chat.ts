import express from 'express';
import { z } from 'zod';
import { authenticateToken, getPlatoonId, getUserId, type AuthRequest } from '../utils/auth.js';
import { prisma } from '../utils/prisma.js';
import { validateBody } from '../utils/validate.js';
import { withPlatoonContext } from '../utils/platoonContext.js';

const router = express.Router();

// Strict schema: server is intentionally blind to message content. It only
// validates structure (length/shape) and stores the bytes the client sent.
// `message` is plaintext when encVersion=0 and base64 ciphertext when
// encVersion>=1. encNonce is required for any encrypted message.
const sendMessageSchema = z
	.object({
		message: z.string().min(1).max(4096),
		encVersion: z.number().int().min(0).max(255).optional(),
		encNonce: z.string().max(64).nullable().optional(),
		// keyVersion only meaningful for encVersion>=2 (per-member-wrapped).
		// 0 for plaintext or passphrase-vault rows.
		keyVersion: z.number().int().min(0).max(2147483647).optional(),
	})
	.strict()
	.refine(
		v =>
			!v.encVersion || v.encVersion === 0 || (v.encNonce && v.encNonce.length > 0),
		{ message: 'encNonce required when encVersion >= 1' },
	)
	.refine(
		v => !(v.encVersion && v.encVersion >= 2) || (v.keyVersion && v.keyVersion >= 1),
		{ message: 'keyVersion required when encVersion >= 2' },
	);

// GET /api/chat - Get all chat messages for the platoon. Runs inside a
// platoon-scoped Postgres transaction so RLS enforces tenant isolation
// at the DB layer; the explicit `where: { platoonId }` clause is kept as
// belt-and-braces and to use the index.
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const limit = parseInt(req.query.limit as string) || 50;

		const messages = await withPlatoonContext(req, tx =>
			tx.chatMessage.findMany({
				where: { platoonId },
				orderBy: { createdAt: 'desc' },
				take: limit,
			}),
		);

		// Reverse to show oldest first
		res.json(messages.reverse());
	} catch (error) {
		console.error('Error fetching chat messages:', error);
		res.status(500).json({ error: 'Failed to fetch chat messages' });
	}
});

// POST /api/chat - Create a new chat message. Server stores the bytes the
// client sent and never decrypts them.
router.post(
	'/',
	authenticateToken,
	validateBody(sendMessageSchema),
	async (req: AuthRequest, res) => {
		try {
			const platoonId = getPlatoonId(req);
			const userId = getUserId(req);
			const { message, encVersion, encNonce, keyVersion } = req.body as z.infer<
				typeof sendMessageSchema
			>;

			const user = await prisma.user.findUnique({
				where: { id: userId },
				select: { firstName: true, lastName: true },
			});
			if (!user) {
				return res.status(404).json({ error: 'User not found' });
			}

			const chatMessage = await prisma.chatMessage.create({
				data: {
					platoonId,
					userId,
					userName: `${user.firstName} ${user.lastName}`,
					message: encVersion ? message : message.trim(),
					encVersion: encVersion ?? 0,
					encNonce: encNonce ?? null,
					keyVersion: keyVersion ?? 0,
				},
			});

			res.status(201).json(chatMessage);
		} catch (error) {
			console.error('Error creating chat message:', error);
			res.status(500).json({ error: 'Failed to create chat message' });
		}
	},
);

// DELETE /api/chat/:id - Delete a chat message (only own messages)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const userId = getUserId(req);
		const { id } = req.params;

		// Verify message belongs to user and platoon
		const message = await prisma.chatMessage.findUnique({
			where: { id },
		});

		if (!message) {
			return res.status(404).json({ error: 'Message not found' });
		}

		if (message.platoonId !== platoonId) {
			return res.status(403).json({ error: 'Access denied' });
		}

		if (message.userId !== userId) {
			return res.status(403).json({ error: 'Can only delete own messages' });
		}

		await prisma.chatMessage.delete({
			where: { id },
		});

		res.json({ message: 'Message deleted successfully' });
	} catch (error) {
		console.error('Error deleting chat message:', error);
		res.status(500).json({ error: 'Failed to delete chat message' });
	}
});

export default router;
