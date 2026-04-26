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

			// User lookup is platoon-agnostic, so it stays outside the
			// platoon-scoped transaction. Insert + read of the chat row
			// happens inside withPlatoonContext for RLS enforcement.
			const user = await prisma.user.findUnique({
				where: { id: userId },
				select: { firstName: true, lastName: true },
			});
			if (!user) {
				return res.status(404).json({ error: 'User not found' });
			}

			const chatMessage = await withPlatoonContext(req, tx =>
				tx.chatMessage.create({
					data: {
						platoonId,
						userId,
						userName: `${user.firstName} ${user.lastName}`,
						message: encVersion ? message : message.trim(),
						encVersion: encVersion ?? 0,
						encNonce: encNonce ?? null,
						keyVersion: keyVersion ?? 0,
					},
				}),
			);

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

		// All verification + delete happen inside the platoon-scoped
		// transaction. RLS would prevent reading another platoon's message
		// even if the explicit checks were absent.
		await withPlatoonContext(req, async tx => {
			const message = await tx.chatMessage.findUnique({ where: { id } });

			if (!message) {
				const err = new Error('Message not found');
				(err as Error & { status?: number }).status = 404;
				throw err;
			}
			if (message.platoonId !== platoonId) {
				const err = new Error('Access denied');
				(err as Error & { status?: number }).status = 403;
				throw err;
			}
			if (message.userId !== userId) {
				const err = new Error('Can only delete own messages');
				(err as Error & { status?: number }).status = 403;
				throw err;
			}
			await tx.chatMessage.delete({ where: { id } });
		});

		res.json({ message: 'Message deleted successfully' });
	} catch (error) {
		const status = (error as { status?: number }).status;
		if (status) {
			return res.status(status).json({ error: (error as Error).message });
		}
		console.error('Error deleting chat message:', error);
		res.status(500).json({ error: 'Failed to delete chat message' });
	}
});

export default router;
