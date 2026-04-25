/**
 * E2EE keypair + per-platoon key share routes.
 *
 * The server is intentionally blind to plaintext key material. It only
 * stores opaque blobs the client produced.
 *
 * Endpoints:
 *
 *   GET  /api/vault/me                                 — owner identity bundle
 *   POST /api/vault/me/bootstrap                       — first-time keypair upload
 *   GET  /api/vault/platoons/:id/members               — list members + their pubkeys
 *   GET  /api/vault/platoons/:id/share                 — fetch caller's own share
 *   POST /api/vault/platoons/:id/initialize            — first member encrypts platoon
 *   GET  /api/vault/platoons/:id/version               — current key version
 */
import express from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import {
	authenticateToken,
	getPlatoonId,
	getUserId,
	type AuthRequest,
} from '../utils/auth.js';
import { validateBody } from '../utils/validate.js';

const router = express.Router();

router.use(authenticateToken);

// --- Identity / bootstrap -------------------------------------------------

router.get('/me', async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	const me = await prisma.user.findUnique({
		where: { id: req.user.userId },
		select: {
			id: true,
			publicKey: true,
			encryptedPrivateKey: true,
			encPrivateKeyNonce: true,
			vaultSalt: true,
			encPrivateKeyVersion: true,
		},
	});
	if (!me) return res.status(404).json({ error: 'User not found' });
	res.json({
		userId: me.id,
		publicKey: me.publicKey,
		encryptedPrivateKey: me.encryptedPrivateKey,
		encPrivateKeyNonce: me.encPrivateKeyNonce,
		vaultSalt: me.vaultSalt,
		encPrivateKeyVersion: me.encPrivateKeyVersion,
		hasKeypair: !!(me.publicKey && me.encryptedPrivateKey),
	});
});

const bootstrapSchema = z
	.object({
		publicKey: z.string().min(20).max(256), // base64 32-byte X25519 = 44 chars
		encryptedPrivateKey: z.string().min(20).max(2048),
		encPrivateKeyNonce: z.string().min(20).max(64),
		vaultSalt: z.string().min(16).max(64),
		encPrivateKeyVersion: z.number().int().min(1).max(255).optional(),
	})
	.strict();

router.post(
	'/me/bootstrap',
	validateBody(bootstrapSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const body = req.body as z.infer<typeof bootstrapSchema>;

		// Idempotency: only allow first-time bootstrap. Re-keying must go
		// through a separate, authenticated rotation flow (deferred).
		const existing = await prisma.user.findUnique({
			where: { id: req.user.userId },
			select: { publicKey: true },
		});
		if (existing?.publicKey) {
			return res
				.status(409)
				.json({ error: 'Keypair already bootstrapped — rotation requires sudo' });
		}

		await prisma.user.update({
			where: { id: req.user.userId },
			data: {
				publicKey: body.publicKey,
				encryptedPrivateKey: body.encryptedPrivateKey,
				encPrivateKeyNonce: body.encPrivateKeyNonce,
				vaultSalt: body.vaultSalt,
				encPrivateKeyVersion: body.encPrivateKeyVersion ?? 1,
			},
		});
		res.json({ success: true });
	},
);

// --- Per-platoon members + shares ----------------------------------------

router.get('/platoons/:id/members', async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

	// Caller must be a member of the platoon they're listing.
	const membership = await prisma.platoonMembership.findUnique({
		where: { userId_platoonId: { userId: req.user.userId, platoonId: req.params.id } },
	});
	if (!membership) return res.status(403).json({ error: 'Not a member' });

	const memberships = await prisma.platoonMembership.findMany({
		where: { platoonId: req.params.id },
		include: {
			user: {
				select: { id: true, email: true, firstName: true, lastName: true, publicKey: true },
			},
		},
	});
	res.json(
		memberships.map(m => ({
			userId: m.userId,
			email: m.user.email,
			firstName: m.user.firstName,
			lastName: m.user.lastName,
			publicKey: m.user.publicKey, // null if user hasn't bootstrapped
			isOwner: m.isOwner,
		})),
	);
});

router.get('/platoons/:id/share', async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	const userId = req.user.userId;

	const platoon = await prisma.platoon.findUnique({
		where: { id: req.params.id },
		select: { currentKeyVersion: true },
	});
	if (!platoon) return res.status(404).json({ error: 'Platoon not found' });
	if (platoon.currentKeyVersion === 0) {
		return res.json({ initialized: false, currentKeyVersion: 0 });
	}

	const share = await prisma.platoonKeyShare.findUnique({
		where: {
			platoonId_userId_keyVersion: {
				platoonId: req.params.id,
				userId,
				keyVersion: platoon.currentKeyVersion,
			},
		},
	});
	res.json({
		initialized: true,
		currentKeyVersion: platoon.currentKeyVersion,
		share: share
			? {
					keyVersion: share.keyVersion,
					wrappedKey: share.wrappedKey,
					createdAt: share.createdAt,
				}
			: null,
	});
});

router.get('/platoons/:id/version', async (req: AuthRequest, res) => {
	const platoon = await prisma.platoon.findUnique({
		where: { id: req.params.id },
		select: { currentKeyVersion: true },
	});
	if (!platoon) return res.status(404).json({ error: 'Platoon not found' });
	res.json({ currentKeyVersion: platoon.currentKeyVersion });
});

// Initialize the per-member-wrapped vault for a platoon. Caller must be
// the owner. They generated the platoon master key client-side and now
// upload one wrapping per member.
const initializeSchema = z
	.object({
		shares: z
			.array(
				z
					.object({
						userId: z.string().min(1).max(64),
						wrappedKey: z.string().min(20).max(1024),
					})
					.strict(),
			)
			.min(1)
			.max(256),
	})
	.strict();

router.post(
	'/platoons/:id/initialize',
	validateBody(initializeSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const platoonId = req.params.id;
		const body = req.body as z.infer<typeof initializeSchema>;

		const ownership = await prisma.platoonMembership.findUnique({
			where: { userId_platoonId: { userId: req.user.userId, platoonId } },
			include: { platoon: true },
		});
		if (!ownership) return res.status(403).json({ error: 'Not a member' });
		if (!ownership.isOwner) {
			return res.status(403).json({ error: 'Only platoon owner can initialize' });
		}

		// All users named in the shares must be current members. This is
		// belt-and-braces: the client lists members from /members, but we
		// re-verify here so a hostile client can't write shares for users
		// who aren't supposed to be in the platoon.
		const memberships = await prisma.platoonMembership.findMany({
			where: { platoonId },
			select: { userId: true },
		});
		const memberIds = new Set(memberships.map(m => m.userId));
		for (const s of body.shares) {
			if (!memberIds.has(s.userId)) {
				return res
					.status(400)
					.json({ error: `User ${s.userId} is not a member of this platoon` });
			}
		}

		const newVersion = ownership.platoon.currentKeyVersion + 1;

		await prisma.$transaction(async tx => {
			await tx.platoon.update({
				where: { id: platoonId },
				data: { currentKeyVersion: newVersion },
			});
			for (const s of body.shares) {
				await tx.platoonKeyShare.upsert({
					where: {
						platoonId_userId_keyVersion: {
							platoonId,
							userId: s.userId,
							keyVersion: newVersion,
						},
					},
					create: {
						platoonId,
						userId: s.userId,
						keyVersion: newVersion,
						wrappedKey: s.wrappedKey,
					},
					update: { wrappedKey: s.wrappedKey },
				});
			}
		});

		res.json({ success: true, currentKeyVersion: newVersion });
	},
);

// List members who have a public key but no share at the current key
// version. Used by the owner UI to surface "N new members need keys".
router.get('/platoons/:id/missing-shares', async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

	const membership = await prisma.platoonMembership.findUnique({
		where: { userId_platoonId: { userId: req.user.userId, platoonId: req.params.id } },
	});
	if (!membership) return res.status(403).json({ error: 'Not a member' });

	const platoon = await prisma.platoon.findUnique({
		where: { id: req.params.id },
		select: { currentKeyVersion: true },
	});
	if (!platoon) return res.status(404).json({ error: 'Platoon not found' });
	if (platoon.currentKeyVersion === 0) {
		return res.json({ currentKeyVersion: 0, missing: [] });
	}

	const memberships = await prisma.platoonMembership.findMany({
		where: { platoonId: req.params.id },
		include: {
			user: {
				select: { id: true, email: true, firstName: true, lastName: true, publicKey: true },
			},
		},
	});

	const sharedUserIds = new Set(
		(
			await prisma.platoonKeyShare.findMany({
				where: {
					platoonId: req.params.id,
					keyVersion: platoon.currentKeyVersion,
				},
				select: { userId: true },
			})
		).map(s => s.userId),
	);

	const missing = memberships
		.filter(m => m.user.publicKey && !sharedUserIds.has(m.userId))
		.map(m => ({
			userId: m.userId,
			email: m.user.email,
			firstName: m.user.firstName,
			lastName: m.user.lastName,
			publicKey: m.user.publicKey,
		}));

	res.json({ currentKeyVersion: platoon.currentKeyVersion, missing });
});

// Add shares at the CURRENT key version (no rotation). Use case: a new
// member joins after the vault was initialized; an existing member
// unwraps their own share, re-wraps the same master key for the
// newcomer's pubkey, and uploads via this endpoint.
const addSharesSchema = z
	.object({
		keyVersion: z.number().int().min(1),
		shares: z
			.array(
				z
					.object({
						userId: z.string().min(1).max(64),
						wrappedKey: z.string().min(20).max(1024),
					})
					.strict(),
			)
			.min(1)
			.max(64),
	})
	.strict();

router.post(
	'/platoons/:id/shares',
	validateBody(addSharesSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const platoonId = req.params.id;
		const body = req.body as z.infer<typeof addSharesSchema>;

		// Caller must be a current member (not necessarily owner — anyone
		// with a valid share can wrap for newcomers).
		const callerMembership = await prisma.platoonMembership.findUnique({
			where: { userId_platoonId: { userId: req.user.userId, platoonId } },
		});
		if (!callerMembership) return res.status(403).json({ error: 'Not a member' });

		const platoon = await prisma.platoon.findUnique({
			where: { id: platoonId },
			select: { currentKeyVersion: true },
		});
		if (!platoon) return res.status(404).json({ error: 'Platoon not found' });
		if (platoon.currentKeyVersion === 0) {
			return res
				.status(400)
				.json({ error: 'Platoon vault not initialized — call /initialize first' });
		}
		if (body.keyVersion !== platoon.currentKeyVersion) {
			return res.status(409).json({
				error: 'keyVersion does not match current',
				currentKeyVersion: platoon.currentKeyVersion,
			});
		}

		const memberships = await prisma.platoonMembership.findMany({
			where: { platoonId },
			select: { userId: true },
		});
		const memberIds = new Set(memberships.map(m => m.userId));
		for (const s of body.shares) {
			if (!memberIds.has(s.userId)) {
				return res
					.status(400)
					.json({ error: `User ${s.userId} is not a member of this platoon` });
			}
		}

		await prisma.$transaction(
			body.shares.map(s =>
				prisma.platoonKeyShare.upsert({
					where: {
						platoonId_userId_keyVersion: {
							platoonId,
							userId: s.userId,
							keyVersion: body.keyVersion,
						},
					},
					create: {
						platoonId,
						userId: s.userId,
						keyVersion: body.keyVersion,
						wrappedKey: s.wrappedKey,
					},
					update: { wrappedKey: s.wrappedKey },
				}),
			),
		);
		res.json({ success: true, count: body.shares.length });
	},
);

// Fetch a share at a specific older keyVersion (for decrypting old content
// after a rotation). The caller must be the user the share was minted for.
router.get(
	'/platoons/:id/share/:keyVersion',
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const keyVersion = parseInt(req.params.keyVersion, 10);
		if (!Number.isFinite(keyVersion) || keyVersion < 1) {
			return res.status(400).json({ error: 'Invalid keyVersion' });
		}
		const share = await prisma.platoonKeyShare.findUnique({
			where: {
				platoonId_userId_keyVersion: {
					platoonId: req.params.id,
					userId: req.user.userId,
					keyVersion,
				},
			},
		});
		if (!share) return res.status(404).json({ error: 'Share not found' });
		res.json({
			keyVersion: share.keyVersion,
			wrappedKey: share.wrappedKey,
			createdAt: share.createdAt,
		});
	},
);

// --- Shamir-escrow recovery -----------------------------------------------

const setupEscrowSchema = z
	.object({
		recoveryBlob: z.string().min(20).max(2048),
		recoveryNonce: z.string().min(20).max(64),
		threshold: z.number().int().min(2).max(8),
		shardCount: z.number().int().min(2).max(16),
	})
	.strict()
	.refine(v => v.shardCount >= v.threshold, {
		message: 'shardCount must be >= threshold',
	});

router.post(
	'/me/escrow',
	validateBody(setupEscrowSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const body = req.body as z.infer<typeof setupEscrowSchema>;
		await prisma.user.update({
			where: { id: req.user.userId },
			data: {
				recoveryBlob: body.recoveryBlob,
				recoveryNonce: body.recoveryNonce,
				recoveryThreshold: body.threshold,
				recoveryShardCount: body.shardCount,
			},
		});
		res.json({ success: true });
	},
);

router.delete('/me/escrow', async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	await prisma.user.update({
		where: { id: req.user.userId },
		data: {
			recoveryBlob: null,
			recoveryNonce: null,
			recoveryThreshold: null,
			recoveryShardCount: null,
		},
	});
	res.json({ success: true });
});

// Suppress lint: getPlatoonId/getUserId imported intentionally for future
// use by member-add and revoke endpoints.
void getPlatoonId;
void getUserId;

export default router;
