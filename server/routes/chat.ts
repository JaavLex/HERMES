import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, getPlatoonId, getUserId, type AuthRequest } from '../utils/auth.js';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/chat - Get all chat messages for the platoon
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const limit = parseInt(req.query.limit as string) || 50;

		const messages = await prisma.chatMessage.findMany({
			where: { platoonId },
			orderBy: { createdAt: 'desc' },
			take: limit,
		});

		// Reverse to show oldest first
		res.json(messages.reverse());
	} catch (error) {
		console.error('Error fetching chat messages:', error);
		res.status(500).json({ error: 'Failed to fetch chat messages' });
	}
});

// POST /api/chat - Create a new chat message
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const userId = getUserId(req);
		const { message } = req.body;

		if (!message || message.trim() === '') {
			return res.status(400).json({ error: 'Message cannot be empty' });
		}

		// Get user info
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
				message: message.trim(),
			},
		});

		res.status(201).json(chatMessage);
	} catch (error) {
		console.error('Error creating chat message:', error);
		res.status(500).json({ error: 'Failed to create chat message' });
	}
});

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
