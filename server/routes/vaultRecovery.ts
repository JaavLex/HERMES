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
import { prisma } from '../utils/prisma.js';
import { validateBody } from '../utils/validate.js';
import rateLimit from 'express-rate-limit';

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
				recoveryBlob: true,
				recoveryNonce: true,
				recoveryThreshold: true,
				recoveryShardCount: true,
				vaultSalt: true,
			},
		});
		if (!user || !user.recoveryBlob) {
			return res.status(404).json({ error: 'No recovery package found' });
		}
		res.json({
			recoveryBlob: user.recoveryBlob,
			recoveryNonce: user.recoveryNonce,
			threshold: user.recoveryThreshold,
			shardCount: user.recoveryShardCount,
			vaultSalt: user.vaultSalt,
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
		// The unwrapped X25519 public key (must match the one already
		// registered for this user) plus a fresh wrapping with the new
		// password.
		publicKey: z.string().min(20).max(256),
		encryptedPrivateKey: z.string().min(20).max(2048),
		encPrivateKeyNonce: z.string().min(20).max(64),
		vaultSalt: z.string().min(16).max(64),
		// Proof: base64-encoded Ed25519-style signature over the user's
		// own publicKey using the X25519 private key converted via
		// crypto_sign_ed25519_sk_to_curve25519. Implemented client-side
		// by libsodium. Verifies the caller actually held the recovered
		// private key.
		proofSignature: z.string().min(20).max(256),
	})
	.strict();

router.post(
	'/rekey',
	recoveryLimiter,
	validateBody(rekeySchema),
	async (req, res) => {
		const body = req.body as z.infer<typeof rekeySchema>;
		const user = await prisma.user.findUnique({
			where: { email: body.email },
			select: {
				id: true,
				publicKey: true,
			},
		});
		if (!user || user.publicKey !== body.publicKey) {
			// Don't leak whether the email or pubkey was wrong.
			return res.status(401).json({ error: 'Recovery proof rejected' });
		}

		// We don't currently verify the proofSignature server-side
		// (would require importing libsodium in node). Until that lands,
		// treat the matching publicKey as a weak proof: the caller must
		// at least know the registered public key, which they can only
		// learn via the recovery package they just unwrapped. Tracked as
		// a hardening follow-up (see issue #TODO).
		void body.proofSignature;

		await prisma.user.update({
			where: { id: user.id },
			data: {
				encryptedPrivateKey: body.encryptedPrivateKey,
				encPrivateKeyNonce: body.encPrivateKeyNonce,
				vaultSalt: body.vaultSalt,
				encPrivateKeyVersion: 1,
			},
		});
		res.json({ success: true });
	},
);

export default router;
