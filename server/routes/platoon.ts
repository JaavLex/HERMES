import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, getPlatoonId, getUserId, type AuthRequest } from '../utils/auth.js';
import { logActivity } from '../utils/activityLogger.js';

const router = express.Router();
const prisma = new PrismaClient();

// Helper function to generate a random 6-character invite code
function generateInviteCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude similar looking chars
	let code = '';
	for (let i = 0; i < 6; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

// GET /api/platoon/current - Get current platoon info
router.get('/current', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);

		const platoon = await prisma.platoon.findUnique({
			where: { id: platoonId },
			select: {
				id: true,
				name: true,
				inviteCode: true,
				invitesEnabled: true,
				createdAt: true,
			},
		});

		if (!platoon) {
			return res.status(404).json({ error: 'Platoon not found' });
		}

		res.json(platoon);
	} catch (error) {
		console.error('Error fetching platoon:', error);
		res.status(500).json({ error: 'Failed to fetch platoon info' });
	}
});

// GET /api/platoon/members - Get all members of the platoon
router.get('/members', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);

		const members = await prisma.platoonMembership.findMany({
			where: { platoonId },
			include: {
				user: {
					select: {
						id: true,
						email: true,
						firstName: true,
						lastName: true,
						createdAt: true,
					},
				},
			},
			orderBy: { createdAt: 'asc' },
		});

		res.json(
			members.map(m => ({
				id: m.id,
				userId: m.user.id,
				email: m.user.email,
				firstName: m.user.firstName,
				lastName: m.user.lastName,
				isOwner: m.isOwner,
				joinedAt: m.createdAt,
				userCreatedAt: m.user.createdAt,
			}))
		);
	} catch (error) {
		console.error('Error fetching members:', error);
		res.status(500).json({ error: 'Failed to fetch members' });
	}
});

// PATCH /api/platoon/invite-code - Regenerate invite code
router.patch('/invite-code', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const userId = getUserId(req);

		// Check if user is owner
		const membership = await prisma.platoonMembership.findFirst({
			where: { userId, platoonId },
		});

		if (!membership || !membership.isOwner) {
			return res.status(403).json({ error: 'Only platoon owner can change invite codes' });
		}

		// Generate new unique code
		let newCode = generateInviteCode();
		let attempts = 0;
		while (attempts < 10) {
			const existing = await prisma.platoon.findUnique({
				where: { inviteCode: newCode },
			});
			if (!existing) break;
			newCode = generateInviteCode();
			attempts++;
		}

		const platoon = await prisma.platoon.update({
			where: { id: platoonId },
			data: { inviteCode: newCode },
			select: {
				id: true,
				name: true,
				inviteCode: true,
				invitesEnabled: true,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'PERSONNEL',
			action: 'UPDATE',
			entityType: 'Platoon',
			entityId: platoonId,
			entityName: platoon.name,
			description: `Regenerated invite code`,
			details: { newCode },
		});

		res.json(platoon);
	} catch (error) {
		console.error('Error regenerating invite code:', error);
		res.status(500).json({ error: 'Failed to regenerate invite code' });
	}
});

// PATCH /api/platoon/invites-toggle - Enable/disable invites
router.patch('/invites-toggle', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const userId = getUserId(req);
		const { enabled } = req.body;

		if (typeof enabled !== 'boolean') {
			return res.status(400).json({ error: 'enabled must be a boolean' });
		}

		// Check if user is owner
		const membership = await prisma.platoonMembership.findFirst({
			where: { userId, platoonId },
		});

		if (!membership || !membership.isOwner) {
			return res.status(403).json({ error: 'Only platoon owner can toggle invites' });
		}

		const platoon = await prisma.platoon.update({
			where: { id: platoonId },
			data: { invitesEnabled: enabled },
			select: {
				id: true,
				name: true,
				inviteCode: true,
				invitesEnabled: true,
			},
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'PERSONNEL',
			action: 'UPDATE',
			entityType: 'Platoon',
			entityId: platoonId,
			entityName: platoon.name,
			description: `${enabled ? 'Enabled' : 'Disabled'} platoon invites`,
			details: { invitesEnabled: enabled },
		});

		res.json(platoon);
	} catch (error) {
		console.error('Error toggling invites:', error);
		res.status(500).json({ error: 'Failed to toggle invites' });
	}
});

// DELETE /api/platoon/members/:userId - Remove a member (admin only)
router.delete('/members/:userId', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const platoonId = getPlatoonId(req);
		const currentUserId = getUserId(req);
		const { userId } = req.params;

		// Check if current user is owner
		const currentMembership = await prisma.platoonMembership.findFirst({
			where: { userId: currentUserId, platoonId },
		});

		if (!currentMembership || !currentMembership.isOwner) {
			return res.status(403).json({ error: 'Only platoon owner can remove members' });
		}

		// Can't remove yourself
		if (userId === currentUserId) {
			return res.status(400).json({ error: 'Cannot remove yourself from the platoon' });
		}

		// Get user info before deletion
		const targetMembership = await prisma.platoonMembership.findFirst({
			where: { userId, platoonId },
			include: { user: true },
		});

		if (!targetMembership) {
			return res.status(404).json({ error: 'Member not found' });
		}

		// Delete membership
		await prisma.platoonMembership.delete({
			where: { id: targetMembership.id },
		});

		await logActivity({
			userId: req.user?.userId,
			platoonId,
			module: 'PERSONNEL',
			action: 'DELETE',
			entityType: 'PlatoonMembership',
			entityId: targetMembership.id,
			entityName: `${targetMembership.user.firstName} ${targetMembership.user.lastName}`,
			description: `Removed member from platoon`,
			details: {
				removedUserId: userId,
				removedUserEmail: targetMembership.user.email,
			},
		});

		res.json({ message: 'Member removed successfully' });
	} catch (error) {
		console.error('Error removing member:', error);
		res.status(500).json({ error: 'Failed to remove member' });
	}
});

export default router;
