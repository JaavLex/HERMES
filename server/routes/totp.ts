/**
 * TOTP enrollment + management.
 *
 *   POST /setup    (auth)         start enrollment — store encrypted secret, return otpauth URI
 *   POST /enable   (auth)         verify a code against the pending secret, flip enabled=true,
 *                                  generate + return one-time recovery codes
 *   POST /disable  (auth + sudo)  verify a current code, clear secret + recovery codes, set enabled=false
 *   GET  /status   (auth)         { enabled, hasPending }
 *
 * The actual second-step login verification lives in /api/auth/login/totp
 * (see auth.ts) so it can issue a session token in the same handler.
 */
import express from 'express';
import argon2 from 'argon2';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import {
	authenticateToken,
	hashPassword,
	type AuthRequest,
} from '../utils/auth.js';
import { requireSudo } from '../utils/sudoMode.js';
import { validateBody } from '../utils/validate.js';
import {
	generateBase32Secret,
	verifyTotpCode,
	buildOtpauthUri,
	generateRecoveryCodes,
} from '../utils/totp.js';
import { encryptTotpSecret, decryptTotpSecret } from '../utils/totpStorage.js';

void hashPassword; // keep import path consistent — utility module

const router = express.Router();

const codeSchema = z
	.object({ code: z.string().regex(/^\d{6}$/) })
	.strict();

router.get('/status', authenticateToken, async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	const u = await prisma.user.findUnique({
		where: { id: req.user.userId },
		select: { totpEnabled: true, totpSecret: true },
	});
	if (!u) return res.status(404).json({ error: 'User not found' });
	res.json({ enabled: u.totpEnabled, hasPending: !!u.totpSecret && !u.totpEnabled });
});

router.post('/setup', authenticateToken, async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	// Generate a fresh secret. If the caller already had one pending
	// (enabled=false), it is overwritten — the previous setup is abandoned.
	const secret = generateBase32Secret();
	const stored = encryptTotpSecret(secret);
	await prisma.user.update({
		where: { id: req.user.userId },
		data: { totpSecret: stored, totpEnabled: false },
	});
	const issuer = process.env.TOTP_ISSUER || 'HERMES';
	res.json({
		secret,
		otpauthUri: buildOtpauthUri({
			base32Secret: secret,
			accountName: req.user.email,
			issuer,
		}),
	});
});

router.post(
	'/enable',
	authenticateToken,
	validateBody(codeSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const { code } = req.body as z.infer<typeof codeSchema>;
		const u = await prisma.user.findUnique({
			where: { id: req.user.userId },
			select: { totpSecret: true, totpEnabled: true },
		});
		if (!u || !u.totpSecret) {
			return res.status(400).json({ error: 'No pending TOTP setup. Call /setup first.' });
		}
		if (u.totpEnabled) {
			return res.status(400).json({ error: 'TOTP already enabled' });
		}
		let secret: string;
		try {
			secret = decryptTotpSecret(u.totpSecret);
		} catch {
			return res.status(500).json({ error: 'Stored TOTP secret is corrupt' });
		}
		if (!verifyTotpCode(secret, code)) {
			return res.status(401).json({ error: 'Invalid TOTP code' });
		}
		const recoveryCodes = generateRecoveryCodes(10);
		const recoveryHashes = await Promise.all(
			recoveryCodes.map(c => argon2.hash(c, { type: argon2.argon2id })),
		);
		await prisma.user.update({
			where: { id: req.user.userId },
			data: {
				totpEnabled: true,
				totpRecoveryHashes: recoveryHashes,
			},
		});
		// Recovery codes are returned ONCE. The client must surface them
		// for the user to save (printout, password manager). They are
		// hashed at rest; HERMES cannot recover them later.
		res.json({ enabled: true, recoveryCodes });
	},
);

router.post(
	'/disable',
	authenticateToken,
	requireSudo,
	validateBody(codeSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const { code } = req.body as z.infer<typeof codeSchema>;
		const u = await prisma.user.findUnique({
			where: { id: req.user.userId },
			select: { totpSecret: true, totpEnabled: true },
		});
		if (!u || !u.totpSecret || !u.totpEnabled) {
			return res.status(400).json({ error: 'TOTP not enabled' });
		}
		let secret: string;
		try {
			secret = decryptTotpSecret(u.totpSecret);
		} catch {
			return res.status(500).json({ error: 'Stored TOTP secret is corrupt' });
		}
		if (!verifyTotpCode(secret, code)) {
			return res.status(401).json({ error: 'Invalid TOTP code' });
		}
		await prisma.user.update({
			where: { id: req.user.userId },
			data: { totpSecret: null, totpEnabled: false, totpRecoveryHashes: undefined },
		});
		res.json({ enabled: false });
	},
);

export default router;
