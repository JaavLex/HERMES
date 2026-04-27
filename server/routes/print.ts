/**
 * Print signing endpoints.
 *
 * POST /api/print/sign — authenticated. Caller submits the canonical
 *   content of the artefact being printed; server returns a signed
 *   bundle (serial, signedAt, actor, hash, signature, public key).
 * GET  /api/print/public-key — public. Returns the Ed25519 public key
 *   so a third party can verify a leaked artefact offline.
 */
import express from 'express';
import { z } from 'zod';
import { authenticateToken, type AuthRequest } from '../utils/auth.js';
import { validateBody } from '../utils/validate.js';
import { signPrintable, getPublicKeyBase64 } from '../utils/printSigning.js';

const router = express.Router();

const signSchema = z
	.object({
		content: z.string().min(1).max(2_000_000), // ~2 MB cap
	})
	.strict();

router.post(
	'/sign',
	authenticateToken,
	validateBody(signSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
		const bundle = signPrintable({
			content: (req.body as z.infer<typeof signSchema>).content,
			actorEmail: req.user.email,
		});
		res.json(bundle);
	},
);

router.get('/public-key', (_req, res) => {
	res.json({ publicKey: getPublicKeyBase64(), algorithm: 'Ed25519' });
});

export default router;
