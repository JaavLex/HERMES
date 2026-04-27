/**
 * Public-by-design vault-recovery lookup.
 *
 * Mounted at /api/vault-recovery (separate from /api/vault, which
 * requires authentication). Returns the encrypted recovery blob for a
 * given email. Useful only to a caller who already has T custodian
 * shards — the blob is opaque without them.
 *
 * Why public: the user has forgotten their password and cannot
 * authenticate. Gating this endpoint on auth would break the recovery
 * flow that the escrow exists to enable.
 *
 * Email-existence: the response shape is identical for "no user" and
 * "user without recovery enrolled" (both 404 with the same body), so a
 * caller cannot enumerate registered emails through this endpoint.
 */
import express from 'express';
import { z } from 'zod';
import sodium from 'libsodium-wrappers';
import { prisma } from '../utils/prisma.js';
import { validateBody } from '../utils/validate.js';
import rateLimit from 'express-rate-limit';
import { hashPassword } from '../utils/auth.js';
import {
	enforcePasswordPolicy,
	PasswordPolicyError,
} from '../utils/passwordPolicy.js';

const router = express.Router();

// Tight rate limit: recovery lookups are rare. Anything frequent is
// either an attacker probing for valid emails or a bug.
const recoveryLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 10,
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: 'Too many recovery requests. Try again later.' },
});

const recoveryLookupSchema = z
	.object({ email: z.string().trim().toLowerCase().email().max(254) })
	.strict();

router.post(
	'/lookup',
	recoveryLimiter,
	validateBody(recoveryLookupSchema),
	async (req, res) => {
		const { email } = req.body as z.infer<typeof recoveryLookupSchema>;
		const user = await prisma.user.findUnique({
			where: { email },
			select: {
				id: true,
				publicKey: true,
				recoveryBlob: true,
				recoveryNonce: true,
				recoveryThreshold: true,
				recoveryShardCount: true,
				vaultSalt: true,
			},
		});
		if (!user || !user.recoveryBlob || !user.publicKey) {
			return res.status(404).json({ error: 'No recovery package found' });
		}

		// Issue a proof-of-possession challenge: encrypt a random 32-byte
		// secret to the user's public key with crypto_box_seal. Only a
		// caller who recovers the matching private key can decrypt it.
		// The expected secret is signed into a short-lived cookie so the
		// server doesn't need to keep state.
		await sodium.ready;
		const expected = sodium.randombytes_buf(32);
		const userPub = sodium.from_base64(
			user.publicKey,
			sodium.base64_variants.ORIGINAL,
		);
		const challengeCipher = sodium.crypto_box_seal(expected, userPub);

		const jwt = await import('jsonwebtoken');
		const challengeToken = jwt.default.sign(
			{
				userId: user.id,
				expected: sodium.to_base64(expected, sodium.base64_variants.ORIGINAL),
			},
			process.env.JWT_SECRET as string,
			{
				algorithm: 'HS256',
				expiresIn: '5m',
				audience: 'hermes-recovery',
			},
		);

		res.cookie('recovery_challenge', challengeToken, {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: 'strict',
			maxAge: 5 * 60 * 1000,
			path: '/',
		});

		res.json({
			recoveryBlob: user.recoveryBlob,
			recoveryNonce: user.recoveryNonce,
			threshold: user.recoveryThreshold,
			shardCount: user.recoveryShardCount,
			vaultSalt: user.vaultSalt,
			challengeCipher: sodium.to_base64(
				challengeCipher,
				sodium.base64_variants.ORIGINAL,
			),
		});
	},
);

// Apply a recovered private key + new password to re-bootstrap the user.
// The client supplies the (now plaintext) X25519 keypair re-wrapped with
// a fresh password — see src/utils/escrow.ts. The endpoint simply
// replaces the stored encrypted-private-key blob with the new one.
//
// Authentication: the user has just proven they have T custodian shards
// (otherwise they couldn't produce a valid wrap of their own key). We
// also require they prove they know the new password by asking them to
// log in with it after this call. So this endpoint takes a one-time
// "recovery proof" — a signature over a fresh challenge using the
// recovered private key — to prevent random callers from overwriting
// someone's keypair just because they know the email.
//
// Implementation note: this is intentionally minimal. The "rekey on
// recovery" flow is staged so it can be hardened with WebAuthn step-up
// in a follow-up commit.
const rekeySchema = z
	.object({
		email: z.string().trim().toLowerCase().email().max(254),
		publicKey: z.string().min(20).max(256),
		encryptedPrivateKey: z.string().min(20).max(2048),
		encPrivateKeyNonce: z.string().min(20).max(64),
		vaultSalt: z.string().min(16).max(64),
		// Base64-encoded plaintext recovered from the challengeCipher
		// returned by /lookup. Verifies the caller decrypted it with the
		// recovered private key.
		challengeAnswer: z.string().min(20).max(64),
		// New login password. Server hashes with Argon2id and updates
		// passwordHash so the user can sign in immediately after recovery.
		// The recovery proof above (pubkey match + challenge answer) is
		// what authorizes this reset.
		newPassword: z.string().min(12).max(256),
	})
	.strict();

router.post(
	'/rekey',
	recoveryLimiter,
	validateBody(rekeySchema),
	async (req, res) => {
		const body = req.body as z.infer<typeof rekeySchema>;
		const challengeToken = req.cookies?.recovery_challenge;
		if (!challengeToken) {
			return res.status(400).json({ error: 'No recovery challenge — call /lookup first' });
		}

		const jwt = await import('jsonwebtoken');
		let payload: { userId: string; expected: string };
		try {
			payload = jwt.default.verify(challengeToken, process.env.JWT_SECRET as string, {
				algorithms: ['HS256'],
				audience: 'hermes-recovery',
			}) as { userId: string; expected: string };
		} catch {
			return res.status(401).json({ error: 'Recovery challenge expired or invalid' });
		}

		// Constant-time comparison of expected vs answer.
		await sodium.ready;
		const expected = sodium.from_base64(
			payload.expected,
			sodium.base64_variants.ORIGINAL,
		);
		const answer = (() => {
			try {
				return sodium.from_base64(
					body.challengeAnswer,
					sodium.base64_variants.ORIGINAL,
				);
			} catch {
				return null;
			}
		})();
		if (!answer || answer.length !== expected.length) {
			return res.status(401).json({ error: 'Recovery proof rejected' });
		}
		if (!sodium.memcmp(expected, answer)) {
			return res.status(401).json({ error: 'Recovery proof rejected' });
		}

		const user = await prisma.user.findUnique({
			where: { email: body.email },
			select: { id: true, publicKey: true },
		});
		if (!user || user.id !== payload.userId || user.publicKey !== body.publicKey) {
			return res.status(401).json({ error: 'Recovery proof rejected' });
		}

		// Reject the recovery if the new password is short or has
		// appeared in a known breach. Done after the proof check so HIBP
		// traffic isn't a side-channel for unauthenticated probes.
		try {
			await enforcePasswordPolicy(body.newPassword, 'vault-recovery-rekey');
		} catch (err) {
			if (err instanceof PasswordPolicyError) {
				const status = err.code === 'HIBP_UNREACHABLE' ? 503 : 400;
				return res.status(status).json({ error: err.message, code: err.code });
			}
			throw err;
		}

		// Atomic rekey + login-password reset. The recovery proof
		// (pubkey match + challenge answer) authorizes both. After this
		// returns, the user can sign in normally with newPassword.
		const passwordHash = await hashPassword(body.newPassword);
		await prisma.user.update({
			where: { id: user.id },
			data: {
				encryptedPrivateKey: body.encryptedPrivateKey,
				encPrivateKeyNonce: body.encPrivateKeyNonce,
				vaultSalt: body.vaultSalt,
				encPrivateKeyVersion: 1,
				passwordHash,
			},
		});

		res.clearCookie('recovery_challenge', {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production',
			sameSite: 'strict',
			path: '/',
		});

		res.json({ success: true });
	},
);

export default router;
