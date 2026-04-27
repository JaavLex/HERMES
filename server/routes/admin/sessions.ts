/**
 * Platform-wide session controls — the "kill switch" admins reach for when
 * a credential leak is suspected, a key is being rotated, or an emergency
 * containment is needed.
 *
 * These actions are sudo-gated and audited. They do not delete user
 * accounts; they only invalidate active refresh tokens, which forces every
 * active client to re-authenticate (and, if TOTP_REQUIRE_* is on, to clear
 * a second factor).
 */
import express from 'express';
import { z } from 'zod';
import { prisma } from '../../utils/prisma.js';
import { type AuthRequest } from '../../utils/auth.js';
import { requireSudo } from '../../utils/sudoMode.js';
import { revokeAllForUser } from '../../utils/refreshTokens.js';
import { validateBody } from '../../utils/validate.js';
import { logActivity } from '../../utils/activityLogger.js';

const router = express.Router();

const revokeAllSchema = z
	.object({
		// Free-text reason that lands in the audit log. Required so the
		// operator has to commit to a justification.
		reason: z.string().trim().min(3).max(280),
		confirm: z.literal('I UNDERSTAND THIS WILL LOG EVERYONE OUT'),
	})
	.strict();

/**
 * Revoke every refresh token for every user. The next state-changing call
 * each client makes will hit a 401 → /api/auth/refresh → 401 (because the
 * row is revoked) and the user is forced back to the login screen.
 *
 * The acting admin's own session is also revoked so the operator can't
 * pretend the action didn't apply to them.
 */
router.post(
	'/revoke-all',
	requireSudo,
	validateBody(revokeAllSchema),
	async (req: AuthRequest, res) => {
		const { reason } = req.body as z.infer<typeof revokeAllSchema>;
		const result = await prisma.refreshToken.updateMany({
			where: { revokedAt: null },
			data: {
				revokedAt: new Date(),
				reason: `kill-switch:${reason.slice(0, 64)}`,
			},
		});
		// Audit: emit a row in every platoon the acting admin touches. We
		// don't know which platoons every revoked user belongs to, so the
		// minimum is one admin-platoon entry. Operators reading the chain
		// can correlate by timestamp.
		const platoonId = req.user?.platoonId;
		if (platoonId) {
			await logActivity({
				platoonId,
				userId: req.user?.userId,
				module: 'PERSONNEL',
				action: 'DELETE',
				entityType: 'RefreshToken',
				description: `KILL SWITCH: admin ${req.user?.email ?? 'unknown'} revoked all sessions (${result.count} tokens). Reason: ${reason}`,
				details: { count: result.count, reason },
			});
		}
		res.json({ success: true, revoked: result.count });
	},
);

const revokeUserSchema = z
	.object({
		userId: z.string().min(1).max(64),
		reason: z.string().trim().min(3).max(280),
	})
	.strict();

router.post(
	'/revoke-user',
	requireSudo,
	validateBody(revokeUserSchema),
	async (req: AuthRequest, res) => {
		const { userId, reason } = req.body as z.infer<typeof revokeUserSchema>;
		await revokeAllForUser(userId, `admin:${reason.slice(0, 64)}`);
		const platoonId = req.user?.platoonId;
		if (platoonId) {
			await logActivity({
				platoonId,
				userId: req.user?.userId,
				module: 'PERSONNEL',
				action: 'DELETE',
				entityType: 'RefreshToken',
				entityId: userId,
				description: `Admin ${req.user?.email ?? 'unknown'} revoked sessions for user ${userId}. Reason: ${reason}`,
			});
		}
		res.json({ success: true });
	},
);

const unlockUserSchema = z.object({ userId: z.string().min(1).max(64) }).strict();

// Clears the lockout state set by the failed-login counter. Useful when an
// account holder is locked out and the operator has independently verified
// the request to unlock (e.g. over an out-of-band channel).
router.post(
	'/unlock-user',
	requireSudo,
	validateBody(unlockUserSchema),
	async (req: AuthRequest, res) => {
		const { userId } = req.body as z.infer<typeof unlockUserSchema>;
		try {
			await prisma.user.update({
				where: { id: userId },
				data: { failedLoginCount: 0, lockedUntil: null },
			});
		} catch {
			return res.status(404).json({ error: 'User not found' });
		}
		const platoonId = req.user?.platoonId;
		if (platoonId) {
			await logActivity({
				platoonId,
				userId: req.user?.userId,
				module: 'PERSONNEL',
				action: 'UPDATE',
				entityType: 'User',
				entityId: userId,
				description: `Admin ${req.user?.email ?? 'unknown'} cleared lockout for user ${userId}`,
			});
		}
		res.json({ success: true });
	},
);

export default router;
