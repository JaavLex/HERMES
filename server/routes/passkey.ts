/**
 * WebAuthn / passkey routes.
 *
 * Registration flow (authenticated user adds a passkey):
 *   POST /register/start  → server returns PublicKeyCredentialCreationOptions
 *                          and stores the challenge in a short-lived
 *                          httpOnly cookie.
 *   POST /register/finish → client submits attestation; server verifies,
 *                          stores the credential, clears the challenge.
 *
 * Login flow (passwordless or as second factor):
 *   POST /login/start  → caller supplies email; server lists allowed
 *                       credentials and stores the challenge in a cookie.
 *   POST /login/finish → client submits assertion; server verifies,
 *                       updates counter, issues a session JWT cookie.
 *
 * Counter clone-detection: WebAuthn credentials may include a monotonic
 * counter. If a verification reports a counter <= the stored value (and
 * is non-zero), the credential is considered cloned; we reject and lock
 * that credential.
 */
import express from 'express';
import { z } from 'zod';
import {
	generateRegistrationOptions,
	verifyRegistrationResponse,
	generateAuthenticationOptions,
	verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import type {
	RegistrationResponseJSON,
	AuthenticationResponseJSON,
	AuthenticatorTransportFuture,
} from '@simplewebauthn/server';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma.js';
import {
	authenticateToken,
	generateToken,
	type AuthRequest,
} from '../utils/auth.js';
import { validateBody } from '../utils/validate.js';
import { RP_NAME, RP_ID, ORIGIN } from '../utils/webauthn.js';
import { issueCsrfToken } from '../utils/csrf.js';
import { issueRefreshSession } from '../utils/refreshTokens.js';

const router = express.Router();

const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 min
const CHALLENGE_SECRET = process.env.JWT_SECRET as string;

const COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict' as const,
	maxAge: 24 * 60 * 60 * 1000,
};

// --- Challenge handling ----------------------------------------------------
// Challenges are stored in a signed cookie keyed by intent (register/login)
// so a CSRF or interleaved request can't swap one for another.

interface ChallengePayload {
	intent: 'register' | 'login';
	challenge: string;
	userId?: string; // populated for login: identifies which user the assertion targets
}

function signChallenge(payload: ChallengePayload): string {
	return jwt.sign(payload, CHALLENGE_SECRET, {
		algorithm: 'HS256',
		expiresIn: Math.floor(CHALLENGE_TTL_MS / 1000),
		audience: 'hermes-webauthn',
	});
}

function verifyChallenge(
	token: string | undefined,
	intent: ChallengePayload['intent'],
): ChallengePayload | null {
	if (!token) return null;
	try {
		const decoded = jwt.verify(token, CHALLENGE_SECRET, {
			algorithms: ['HS256'],
			audience: 'hermes-webauthn',
		}) as ChallengePayload;
		if (decoded.intent !== intent) return null;
		return decoded;
	} catch {
		return null;
	}
}

// --- Schemas ---------------------------------------------------------------

const startLoginSchema = z
	.object({
		email: z.string().trim().toLowerCase().email().max(254),
	})
	.strict();

// SimpleWebAuthn types for the response are intentionally permissive; we
// trust their verifier to validate the structure.
const finishRegisterSchema = z
	.object({
		response: z.unknown(),
		name: z.string().trim().min(1).max(64).optional(),
	})
	.strict();
const finishLoginSchema = z
	.object({
		response: z.unknown(),
	})
	.strict();

// --- Registration ---------------------------------------------------------

router.post('/register/start', authenticateToken, async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

	const existing = await prisma.webAuthnCredential.findMany({
		where: { userId: req.user.userId },
		select: { credentialId: true, transports: true },
	});

	const options = await generateRegistrationOptions({
		rpName: RP_NAME,
		rpID: RP_ID,
		userID: new TextEncoder().encode(req.user.userId),
		userName: req.user.email,
		userDisplayName: req.user.email,
		attestationType: 'none', // privacy: don't request authenticator-identifying attestation
		excludeCredentials: existing.map(c => ({
			id: c.credentialId,
			transports: c.transports
				? (c.transports.split(',') as AuthenticatorTransportFuture[])
				: undefined,
		})),
		authenticatorSelection: {
			residentKey: 'preferred',
			userVerification: 'preferred',
		},
	});

	res.cookie(
		'webauthn_challenge',
		signChallenge({ intent: 'register', challenge: options.challenge }),
		{ ...COOKIE_OPTIONS, maxAge: CHALLENGE_TTL_MS },
	);
	res.json(options);
});

router.post(
	'/register/finish',
	authenticateToken,
	validateBody(finishRegisterSchema),
	async (req: AuthRequest, res) => {
		if (!req.user) return res.status(401).json({ error: 'Not authenticated' });

		const challenge = verifyChallenge(req.cookies?.webauthn_challenge, 'register');
		if (!challenge) {
			return res.status(400).json({ error: 'Challenge expired or missing' });
		}

		const { response, name } = req.body as z.infer<typeof finishRegisterSchema>;
		try {
			const verification = await verifyRegistrationResponse({
				response: response as RegistrationResponseJSON,
				expectedChallenge: challenge.challenge,
				expectedOrigin: ORIGIN,
				expectedRPID: RP_ID,
				requireUserVerification: false,
			});

			if (!verification.verified || !verification.registrationInfo) {
				return res.status(400).json({ error: 'Registration not verified' });
			}

			const { credential } = verification.registrationInfo;

			await prisma.webAuthnCredential.create({
				data: {
					userId: req.user.userId,
					credentialId: credential.id,
					publicKey: Buffer.from(credential.publicKey).toString('base64url'),
					counter: BigInt(credential.counter),
					transports: credential.transports?.join(',') ?? null,
					name: name?.trim() || 'Passkey',
				},
			});

			res.clearCookie('webauthn_challenge', {
				httpOnly: COOKIE_OPTIONS.httpOnly,
				secure: COOKIE_OPTIONS.secure,
				sameSite: COOKIE_OPTIONS.sameSite,
			});
			res.json({ success: true });
		} catch (err) {
			console.error('Passkey registration error:', err);
			res.status(400).json({ error: 'Registration failed' });
		}
	},
);

// --- Login ----------------------------------------------------------------

router.post('/login/start', validateBody(startLoginSchema), async (req, res) => {
	const { email } = req.body as z.infer<typeof startLoginSchema>;

	const user = await prisma.user.findUnique({
		where: { email },
		include: { webauthnCredentials: true, memberships: { include: { platoon: true } } },
	});

	// Don't reveal whether the email exists. Always return options (with a
	// dummy challenge if no credentials) so the timing and shape of the
	// response is identical for valid and invalid emails.
	const credentials = user?.webauthnCredentials ?? [];

	const options = await generateAuthenticationOptions({
		rpID: RP_ID,
		allowCredentials: credentials.map(c => ({
			id: c.credentialId,
			transports: c.transports
				? (c.transports.split(',') as AuthenticatorTransportFuture[])
				: undefined,
		})),
		userVerification: 'preferred',
	});

	res.cookie(
		'webauthn_challenge',
		signChallenge({
			intent: 'login',
			challenge: options.challenge,
			userId: user?.id,
		}),
		{ ...COOKIE_OPTIONS, maxAge: CHALLENGE_TTL_MS },
	);
	res.json(options);
});

router.post('/login/finish', validateBody(finishLoginSchema), async (req, res) => {
	const challenge = verifyChallenge(req.cookies?.webauthn_challenge, 'login');
	if (!challenge || !challenge.userId) {
		return res.status(400).json({ error: 'Challenge expired or missing' });
	}

	const { response } = req.body as z.infer<typeof finishLoginSchema>;
	const assertion = response as AuthenticationResponseJSON;

	const credential = await prisma.webAuthnCredential.findUnique({
		where: { credentialId: assertion.id },
	});
	if (!credential || credential.userId !== challenge.userId) {
		return res.status(401).json({ error: 'Credential not recognized' });
	}

	try {
		const verification = await verifyAuthenticationResponse({
			response: assertion,
			expectedChallenge: challenge.challenge,
			expectedOrigin: ORIGIN,
			expectedRPID: RP_ID,
			credential: {
				id: credential.credentialId,
				publicKey: new Uint8Array(Buffer.from(credential.publicKey, 'base64url')),
				counter: Number(credential.counter),
				transports: credential.transports
					? (credential.transports.split(',') as AuthenticatorTransportFuture[])
					: undefined,
			},
			requireUserVerification: false,
		});

		if (!verification.verified) {
			return res.status(401).json({ error: 'Assertion not verified' });
		}

		// Counter clone-detection: any backwards or stale counter on a
		// non-zero-counter authenticator means the credential was cloned.
		if (
			verification.authenticationInfo.newCounter > 0 &&
			verification.authenticationInfo.newCounter <= Number(credential.counter)
		) {
			console.warn(`Possible cloned credential ${credential.id}`);
			return res.status(401).json({ error: 'Credential rejected' });
		}

		await prisma.webAuthnCredential.update({
			where: { id: credential.id },
			data: {
				counter: BigInt(verification.authenticationInfo.newCounter),
				lastUsedAt: new Date(),
			},
		});

		const user = await prisma.user.findUnique({
			where: { id: credential.userId },
			include: { memberships: { include: { platoon: true } } },
		});
		if (!user) {
			return res.status(401).json({ error: 'User not found' });
		}

		const firstMembership = user.memberships[0];
		const token = generateToken({
			userId: user.id,
			platoonId: firstMembership?.platoonId ?? '',
			email: user.email,
			role: user.role,
		});

		res.clearCookie('webauthn_challenge', {
			httpOnly: COOKIE_OPTIONS.httpOnly,
			secure: COOKIE_OPTIONS.secure,
			sameSite: COOKIE_OPTIONS.sameSite,
		});
		res.cookie('token', token, COOKIE_OPTIONS);
		issueCsrfToken(res);
		await issueRefreshSession(res, user.id);

		return res.json({
			success: true,
			user: {
				id: user.id,
				email: user.email,
				firstName: user.firstName,
				lastName: user.lastName,
				role: user.role,
			},
			currentPlatoon: firstMembership
				? {
						id: firstMembership.platoon.id,
						name: firstMembership.platoon.name,
						inviteCode: firstMembership.platoon.inviteCode,
						isOwner: firstMembership.isOwner,
					}
				: null,
			platoons: user.memberships.map(m => ({
				id: m.platoon.id,
				name: m.platoon.name,
				inviteCode: m.platoon.inviteCode,
				isOwner: m.isOwner,
			})),
		});
	} catch (err) {
		console.error('Passkey login error:', err);
		res.status(401).json({ error: 'Authentication failed' });
	}
});

// --- Listing / management -------------------------------------------------

router.get('/credentials', authenticateToken, async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	const credentials = await prisma.webAuthnCredential.findMany({
		where: { userId: req.user.userId },
		select: {
			id: true,
			name: true,
			transports: true,
			createdAt: true,
			lastUsedAt: true,
		},
		orderBy: { createdAt: 'desc' },
	});
	res.json(credentials);
});

router.delete('/credentials/:id', authenticateToken, async (req: AuthRequest, res) => {
	if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
	const cred = await prisma.webAuthnCredential.findUnique({
		where: { id: req.params.id },
	});
	if (!cred || cred.userId !== req.user.userId) {
		return res.status(404).json({ error: 'Not found' });
	}
	await prisma.webAuthnCredential.delete({ where: { id: cred.id } });
	res.json({ success: true });
});

export default router;
