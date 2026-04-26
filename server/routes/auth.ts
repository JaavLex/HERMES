import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import {
	generateInviteCode,
	verifyPassword,
	hashPassword,
	needsRehash,
	generateToken,
	authenticateToken,
	type AuthRequest,
} from '../utils/auth.js';
import { validateBody } from '../utils/validate.js';
import { issueSudoToken, SUDO_COOKIE_OPTIONS } from '../utils/sudoMode.js';
import { issueCsrfToken, clearCsrfCookie } from '../utils/csrf.js';
import {
	issueRefreshSession,
	rotateRefreshSession,
	revokeRefreshSession,
} from '../utils/refreshTokens.js';
import jwt from 'jsonwebtoken';
import argon2 from 'argon2';
import { verifyTotpCode } from '../utils/totp.js';
import { decryptTotpSecret } from '../utils/totpStorage.js';

const TOTP_AUDIENCE = 'hermes-totp';
const TOTP_TOKEN_TTL_S = 5 * 60;
const TOTP_REQUIRE_ADMIN = process.env.TOTP_REQUIRE_ADMIN === '1';
// When set, every account (USER or ADMIN) must have TOTP enrolled before
// a session is issued. Existing accounts that haven't enrolled get an
// enrollment-required response and must complete enrollment before login
// completes. Stricter than TOTP_REQUIRE_ADMIN.
const TOTP_REQUIRE_ALL = process.env.TOTP_REQUIRE_ALL === '1';

// Per-account lockout thresholds. Defaults: 5 failed attempts → 15-minute
// lockout. Tunable via env without code change.
const LOCKOUT_THRESHOLD = parseInt(process.env.LOCKOUT_THRESHOLD || '5', 10);
const LOCKOUT_DURATION_MS = parseInt(
	process.env.LOCKOUT_DURATION_MS || String(15 * 60 * 1000),
	10,
);

interface TotpStepPayload {
	userId: string;
	aud: string;
	exp: number;
}

function issueTotpStepToken(userId: string): string {
	return jwt.sign({ userId }, process.env.JWT_SECRET as string, {
		algorithm: 'HS256',
		expiresIn: TOTP_TOKEN_TTL_S,
		audience: TOTP_AUDIENCE,
	});
}

function verifyTotpStepToken(token: string): { userId: string } | null {
	try {
		const payload = jwt.verify(token, process.env.JWT_SECRET as string, {
			algorithms: ['HS256'],
			audience: TOTP_AUDIENCE,
		}) as TotpStepPayload;
		return { userId: payload.userId };
	} catch {
		return null;
	}
}

const router = express.Router();

const loginSchema = z
	.object({
		email: z.string().trim().toLowerCase().email().max(254),
		password: z.string().min(1).max(256),
	})
	.strict();

const switchPlatoonSchema = z
	.object({
		platoonId: z.string().min(1).max(64),
	})
	.strict();

const joinPlatoonSchema = z
	.object({
		inviteCode: z.string().trim().min(4).max(32),
	})
	.strict();

const createPlatoonSchema = z
	.object({
		platoonName: z.string().trim().min(1).max(120),
	})
	.strict();

const sudoSchema = z
	.object({
		password: z.string().min(1).max(256),
	})
	.strict();

// Per-email + per-IP login lockout. Failed logins count toward the cap;
// successful logins reset the counter (skipSuccessfulRequests). Defends
// against credential-stuffing and single-account brute force regardless of
// the attacker's IP rotation strategy.
const loginLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 5,
	standardHeaders: true,
	legacyHeaders: false,
	skipSuccessfulRequests: true,
	keyGenerator: req => {
		const email =
			typeof req.body?.email === 'string' ? req.body.email.toLowerCase() : '';
		const ip = ipKeyGenerator(req.ip ?? '');
		return `${email}|${ip}`;
	},
	message: { error: 'Too many failed login attempts. Try again in 15 minutes.' },
});

// Strict per-IP limiter on invite-code-based platoon join. Without this the
// 6-char invite code (~10^9 combinations) is brute-forceable.
const joinLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 10,
	standardHeaders: true,
	legacyHeaders: false,
	skipSuccessfulRequests: true,
	message: { error: 'Too many invite-code attempts. Try again in 15 minutes.' },
});

const COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict' as const,
	maxAge: 24 * 60 * 60 * 1000,
};

// Register: disabled — accounts are created by an administrator
router.post('/register', (_req, res) => {
	res.status(410).json({
		error: 'Public registration is disabled. Contact your administrator for an account.',
	});
});

// Login: Returns user and all their platoons
router.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) => {
	try {
		const { email, password } = req.body as z.infer<typeof loginSchema>;

		// Find user with all platoon memberships
		const user = await prisma.user.findUnique({
			where: { email },
			include: {
				memberships: {
					include: {
						platoon: true,
					},
				},
			},
		});

		if (!user) {
			return res.status(401).json({ error: 'Invalid credentials' });
		}

		// Lockout check before any password work — defends against
		// credential stuffing without burning argon2 CPU on locked accounts.
		if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
			const retryAfterS = Math.ceil(
				(user.lockedUntil.getTime() - Date.now()) / 1000,
			);
			res.setHeader('Retry-After', String(retryAfterS));
			return res.status(423).json({
				error: 'Account temporarily locked due to too many failed attempts.',
				code: 'ACCOUNT_LOCKED',
				retryAfterS,
			});
		}

		// Verify password
		const isValid = await verifyPassword(password, user.passwordHash);
		if (!isValid) {
			// Increment fail count; lock if threshold reached.
			const nextCount = user.failedLoginCount + 1;
			const shouldLock = nextCount >= LOCKOUT_THRESHOLD;
			try {
				await prisma.user.update({
					where: { id: user.id },
					data: {
						failedLoginCount: nextCount,
						lastFailedLoginAt: new Date(),
						lockedUntil: shouldLock
							? new Date(Date.now() + LOCKOUT_DURATION_MS)
							: null,
					},
				});
			} catch (e) {
				console.warn('Failed-login bookkeeping update failed:', e);
			}
			return res.status(401).json({ error: 'Invalid credentials' });
		}

		// Successful password: clear any lockout state. We do this even if
		// the user still has to clear a TOTP gate — at this point the
		// caller has demonstrated knowledge of the password, which is what
		// the lockout is meant to slow down.
		if (
			user.failedLoginCount > 0 ||
			user.lockedUntil !== null ||
			user.lastLoginAt === null
		) {
			try {
				await prisma.user.update({
					where: { id: user.id },
					data: {
						failedLoginCount: 0,
						lockedUntil: null,
						lastLoginAt: new Date(),
					},
				});
			} catch (e) {
				console.warn('Login bookkeeping update failed:', e);
			}
		}

		// Transparent migration: if the stored hash is bcrypt (or argon2 with
		// outdated parameters), rehash with current settings on this verified
		// login and persist. Failure here is non-fatal — login still succeeds.
		if (needsRehash(user.passwordHash)) {
			try {
				const newHash = await hashPassword(password);
				await prisma.user.update({
					where: { id: user.id },
					data: { passwordHash: newHash },
				});
			} catch (rehashErr) {
				console.warn('Password rehash failed (non-fatal):', rehashErr);
			}
		}

		// TOTP gate: if the user has TOTP enabled, do NOT issue a session
		// cookie yet. Return a short-lived `totpToken` that the client
		// presents to /login/totp along with the 6-digit code (or a
		// recovery code).
		if (user.totpEnabled) {
			return res.json({
				requiresTotp: true,
				totpToken: issueTotpStepToken(user.id),
			});
		}
		// Enrollment-required gates. TOTP_REQUIRE_ALL covers everyone;
		// TOTP_REQUIRE_ADMIN is a narrower default that only forces admins.
		// Either way the caller must walk through TOTP enrollment before a
		// session is issued.
		if (TOTP_REQUIRE_ALL || (TOTP_REQUIRE_ADMIN && user.role === 'ADMIN')) {
			return res.status(403).json({
				error:
					'Two-factor authentication is required for this account. Enroll a TOTP authenticator before signing in.',
				code: 'TOTP_ENROLLMENT_REQUIRED',
			});
		}

		// User has no platoons - return user only (no token with platoonId)
		if (user.memberships.length === 0) {
			// Generate basic token without platoonId
			const token = generateToken({
				userId: user.id,
				platoonId: '', // Empty platoonId for users with no platoon
				email: user.email,
				role: user.role,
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
				currentPlatoon: null,
				platoons: [],
			});
		}

		const firstMembership = user.memberships[0];

		const token = generateToken({
			userId: user.id,
			platoonId: firstMembership.platoonId,
			email: user.email,
			role: user.role,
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
			currentPlatoon: {
				id: firstMembership.platoon.id,
				name: firstMembership.platoon.name,
				inviteCode: firstMembership.platoon.inviteCode,
				isOwner: firstMembership.isOwner,
			},
			platoons: user.memberships.map(m => ({
				id: m.platoon.id,
				name: m.platoon.name,
				inviteCode: m.platoon.inviteCode,
				isOwner: m.isOwner,
			})),
			// JWT lives only in the httpOnly `token` cookie. Returning it in
			// the body would defeat httpOnly and leak it into XHR logs and
			// any future logging surface.
		});
	} catch (error) {
		console.error('Login error:', error);
		return res.status(500).json({ error: 'Login failed' });
	}
});

// Switch platoon: Change active platoon for user
router.post(
	'/switch-platoon',
	authenticateToken,
	validateBody(switchPlatoonSchema),
	async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const { platoonId } = req.body as z.infer<typeof switchPlatoonSchema>;

		// Verify user has access to this platoon
		const membership = await prisma.platoonMembership.findUnique({
			where: {
				userId_platoonId: {
					userId: req.user.userId,
					platoonId,
				},
			},
			include: {
				platoon: true,
			},
		});

		if (!membership) {
			return res.status(403).json({ error: 'Access denied to this platoon' });
		}

		// Fetch current role from DB (JWT payload only carries what was present at last login)
		const userRecord = await prisma.user.findUnique({
			where: { id: req.user.userId },
			select: { role: true },
		});
		if (!userRecord) return res.status(401).json({ error: 'User not found' });

		// Generate new token with selected platoon
		const token = generateToken({
			userId: req.user.userId,
			platoonId,
			email: req.user.email,
			role: userRecord.role,
		});

		res.cookie('token', token, COOKIE_OPTIONS);
		issueCsrfToken(res);

		return res.json({
			success: true,
			currentPlatoon: {
				id: membership.platoon.id,
				name: membership.platoon.name,
				inviteCode: membership.platoon.inviteCode,
				isOwner: membership.isOwner,
			},
		});
	} catch (error) {
		console.error('Switch platoon error:', error);
		return res.status(500).json({ error: 'Failed to switch platoon' });
	}
});

// Join additional platoon (for existing users)
router.post(
	'/join-platoon',
	joinLimiter,
	authenticateToken,
	validateBody(joinPlatoonSchema),
	async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const { inviteCode } = req.body as z.infer<typeof joinPlatoonSchema>;

		const platoon = await prisma.platoon.findUnique({
			where: { inviteCode: inviteCode.toUpperCase() },
		});

		if (!platoon) {
			return res.status(404).json({ error: 'Invalid invite code' });
		}

		// Check if invites are enabled
		if (!platoon.invitesEnabled) {
			return res
				.status(403)
				.json({ error: 'This platoon is not accepting new members at this time' });
		}

		// Check if already a member
		const existingMembership = await prisma.platoonMembership.findUnique({
			where: {
				userId_platoonId: {
					userId: req.user.userId,
					platoonId: platoon.id,
				},
			},
		});

		if (existingMembership) {
			return res.status(400).json({ error: 'Already a member of this platoon' });
		}

		// Create membership
		const membership = await prisma.platoonMembership.create({
			data: {
				userId: req.user.userId,
				platoonId: platoon.id,
				isOwner: false,
			},
		});

		return res.json({
			success: true,
			platoon: {
				id: platoon.id,
				name: platoon.name,
				inviteCode: platoon.inviteCode,
				isOwner: membership.isOwner,
			},
		});
	} catch (error) {
		console.error('Join platoon error:', error);
		return res.status(500).json({ error: 'Failed to join platoon' });
	}
});

// Create additional platoon (for existing users)
router.post(
	'/create-platoon',
	authenticateToken,
	validateBody(createPlatoonSchema),
	async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const { platoonName } = req.body as z.infer<typeof createPlatoonSchema>;

		const newInviteCode = generateInviteCode();

		// Create platoon and membership in transaction
		const result = await prisma.$transaction(async tx => {
			const platoon = await tx.platoon.create({
				data: {
					name: platoonName,
					inviteCode: newInviteCode,
				},
			});

			const membership = await tx.platoonMembership.create({
				data: {
					userId: req.user!.userId,
					platoonId: platoon.id,
					isOwner: true,
				},
			});

			return { platoon, membership };
		});

		return res.json({
			success: true,
			platoon: {
				id: result.platoon.id,
				name: result.platoon.name,
				inviteCode: result.platoon.inviteCode,
				isOwner: true,
			},
		});
	} catch (error) {
		console.error('Create platoon error:', error);
		return res.status(500).json({ error: 'Failed to create platoon' });
	}
});

// Get user's platoons
router.get('/platoons', authenticateToken, async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const memberships = await prisma.platoonMembership.findMany({
			where: { userId: req.user.userId },
			include: { platoon: true },
		});

		return res.json({
			success: true,
			platoons: memberships.map(m => ({
				id: m.platoon.id,
				name: m.platoon.name,
				inviteCode: m.platoon.inviteCode,
				isOwner: m.isOwner,
			})),
		});
	} catch (error) {
		console.error('Get platoons error:', error);
		return res.status(500).json({ error: 'Failed to get platoons' });
	}
});

// Sudo mode: re-authenticate with password to obtain a short-lived sudo
// cookie. Required by `requireSudo` middleware on high-impact endpoints
// (delete user, regenerate invite, export audit log, etc.). Limits the
// blast radius of a stolen session cookie. Reuses the loginLimiter
// rate-limit because the inputs and brute-force surface are identical.
router.post(
	'/sudo',
	loginLimiter,
	authenticateToken,
	validateBody(sudoSchema),
	async (req: AuthRequest, res) => {
		try {
			if (!req.user) {
				return res.status(401).json({ error: 'Not authenticated' });
			}
			const { password } = req.body as z.infer<typeof sudoSchema>;
			const user = await prisma.user.findUnique({
				where: { id: req.user.userId },
				select: { id: true, passwordHash: true },
			});
			if (!user) {
				return res.status(401).json({ error: 'User not found' });
			}
			const ok = await verifyPassword(password, user.passwordHash);
			if (!ok) {
				return res.status(401).json({ error: 'Invalid credentials' });
			}
			const sudoToken = issueSudoToken(user.id);
			res.cookie('sudo', sudoToken, SUDO_COOKIE_OPTIONS);
			return res.json({ success: true, ttlMs: SUDO_COOKIE_OPTIONS.maxAge });
		} catch (error) {
			console.error('Sudo error:', error);
			return res.status(500).json({ error: 'Failed to elevate' });
		}
	},
);

// Drop the sudo cookie immediately. Useful from the client when leaving an
// admin section.
router.post('/sudo/release', (_req, res) => {
	res.clearCookie('sudo', {
		httpOnly: SUDO_COOKIE_OPTIONS.httpOnly,
		secure: SUDO_COOKIE_OPTIONS.secure,
		sameSite: SUDO_COOKIE_OPTIONS.sameSite,
		path: SUDO_COOKIE_OPTIONS.path,
	});
	return res.json({ success: true });
});

// Second step of TOTP-gated login. The caller proves they hold the TOTP
// secret (or a single-use recovery code). On success we issue the same
// session + CSRF cookies that a non-TOTP login would.
const totpLoginSchema = z
	.object({
		totpToken: z.string().min(20).max(2048),
		code: z.string().regex(/^\d{6}$/).optional(),
		recoveryCode: z.string().min(8).max(64).optional(),
	})
	.strict()
	.refine(d => !!d.code || !!d.recoveryCode, {
		message: 'Provide either a TOTP code or a recovery code',
	});

router.post(
	'/login/totp',
	loginLimiter,
	validateBody(totpLoginSchema),
	async (req, res) => {
		const body = req.body as z.infer<typeof totpLoginSchema>;
		const step = verifyTotpStepToken(body.totpToken);
		if (!step) {
			return res.status(401).json({ error: 'TOTP step token expired or invalid' });
		}
		const user = await prisma.user.findUnique({
			where: { id: step.userId },
			include: { memberships: { include: { platoon: true } } },
		});
		if (!user || !user.totpEnabled || !user.totpSecret) {
			return res.status(401).json({ error: 'TOTP is not enabled for this account' });
		}

		let accepted = false;

		if (body.code) {
			let secret: string;
			try {
				secret = decryptTotpSecret(user.totpSecret);
			} catch {
				return res.status(500).json({ error: 'Stored TOTP secret is corrupt' });
			}
			accepted = verifyTotpCode(secret, body.code);
		} else if (body.recoveryCode) {
			// Recovery codes are single-use: on a match, splice the matching
			// hash out of the array and persist. argon2.verify is constant-time
			// against the supplied password.
			const hashes = (user.totpRecoveryHashes as unknown as string[] | null) ?? [];
			let matchedIndex = -1;
			for (let i = 0; i < hashes.length; i++) {
				try {
					if (await argon2.verify(hashes[i], body.recoveryCode)) {
						matchedIndex = i;
						break;
					}
				} catch {
					/* corrupt hash — skip */
				}
			}
			if (matchedIndex >= 0) {
				const remaining = [...hashes.slice(0, matchedIndex), ...hashes.slice(matchedIndex + 1)];
				await prisma.user.update({
					where: { id: user.id },
					data: { totpRecoveryHashes: remaining },
				});
				accepted = true;
			}
		}

		if (!accepted) {
			return res.status(401).json({ error: 'Invalid TOTP code' });
		}

		const firstMembership = user.memberships[0];
		const token = generateToken({
			userId: user.id,
			platoonId: firstMembership?.platoonId ?? '',
			email: user.email,
			role: user.role,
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
	},
);

// Refresh: rotate the refresh-token jti and re-issue both cookies. The
// CSRF middleware exempts this route by prefix because the access token
// may have already expired and the caller may not have a fresh CSRF
// header pair yet.
router.post('/refresh', async (req, res) => {
	const outcome = await rotateRefreshSession(req, res);
	if (!outcome.ok) {
		const code = outcome.reason === 'replay' ? 'REFRESH_REPLAY' : 'REFRESH_INVALID';
		return res.status(401).json({ error: 'Refresh failed', code });
	}
	const user = await prisma.user.findUnique({
		where: { id: outcome.userId! },
		include: { memberships: { include: { platoon: true } } },
	});
	if (!user) return res.status(401).json({ error: 'User not found' });
	const firstMembership = user.memberships[0];
	const token = generateToken({
		userId: user.id,
		platoonId: firstMembership?.platoonId ?? '',
		email: user.email,
		role: user.role,
	});
	res.cookie('token', token, COOKIE_OPTIONS);
	issueCsrfToken(res);
	return res.json({ success: true });
});

// Logout
router.post('/logout', async (req, res) => {
	res.clearCookie('token', {
		httpOnly: COOKIE_OPTIONS.httpOnly,
		secure: COOKIE_OPTIONS.secure,
		sameSite: COOKIE_OPTIONS.sameSite,
	});
	// Drop sudo elevation as well; otherwise it would survive a logout/login
	// cycle as long as its TTL window allowed.
	res.clearCookie('sudo', {
		httpOnly: SUDO_COOKIE_OPTIONS.httpOnly,
		secure: SUDO_COOKIE_OPTIONS.secure,
		sameSite: SUDO_COOKIE_OPTIONS.sameSite,
		path: SUDO_COOKIE_OPTIONS.path,
	});
	await revokeRefreshSession(req, res, 'logout');
	clearCsrfCookie(res);
	return res.json({ success: true });
});

// Verify token (check if user is logged in)
router.get('/verify', authenticateToken, async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		// Fetch fresh user data with all platoons
		const user = await prisma.user.findUnique({
			where: { id: req.user.userId },
			include: {
				memberships: {
					include: {
						platoon: true,
					},
				},
			},
		});

		if (!user) {
			return res.status(404).json({ error: 'User not found' });
		}

		// User has no platoons
		if (user.memberships.length === 0) {
			return res.json({
				success: true,
				user: {
					id: user.id,
					email: user.email,
					firstName: user.firstName,
					lastName: user.lastName,
					role: user.role,
				},
				currentPlatoon: null,
				platoons: [],
			});
		}

		// Find current platoon membership
		const currentMembership = user.memberships.find(
			m => m.platoonId === req.user!.platoonId
		);

		if (!currentMembership) {
			// User lost access to current platoon, use first available
			const firstMembership = user.memberships[0];

			// Generate new token
			const token = generateToken({
				userId: user.id,
				platoonId: firstMembership.platoonId,
				email: user.email,
				role: user.role,
			});

			res.cookie('token', token, COOKIE_OPTIONS);
			issueCsrfToken(res);

			return res.json({
				success: true,
				user: {
					id: user.id,
					email: user.email,
					firstName: user.firstName,
					lastName: user.lastName,
					role: user.role,
				},
				currentPlatoon: {
					id: firstMembership.platoon.id,
					name: firstMembership.platoon.name,
					inviteCode: firstMembership.platoon.inviteCode,
					isOwner: firstMembership.isOwner,
				},
				platoons: user.memberships.map(m => ({
					id: m.platoon.id,
					name: m.platoon.name,
					inviteCode: m.platoon.inviteCode,
					isOwner: m.isOwner,
				})),
			});
		}

		return res.json({
			success: true,
			user: {
				id: user.id,
				email: user.email,
				firstName: user.firstName,
				lastName: user.lastName,
				role: user.role,
			},
			currentPlatoon: {
				id: currentMembership.platoon.id,
				name: currentMembership.platoon.name,
				inviteCode: currentMembership.platoon.inviteCode,
				isOwner: currentMembership.isOwner,
			},
			platoons: user.memberships.map(m => ({
				id: m.platoon.id,
				name: m.platoon.name,
				inviteCode: m.platoon.inviteCode,
				isOwner: m.isOwner,
			})),
		});
	} catch (error) {
		console.error('Verify error:', error);
		return res.status(500).json({ error: 'Verification failed' });
	}
});

// GET /api/auth/me - Get current user info
router.get('/me', authenticateToken, async (req: AuthRequest, res) => {
	try {
		const userId = req.user?.userId;

		if (!userId) {
			return res.status(401).json({ error: 'Unauthorized' });
		}

		const user = await prisma.user.findUnique({
			where: { id: userId },
			select: {
				id: true,
				email: true,
				firstName: true,
				lastName: true,
				createdAt: true,
			},
		});

		if (!user) {
			return res.status(404).json({ error: 'User not found' });
		}

		res.json(user);
	} catch (error) {
		console.error('Error fetching user:', error);
		res.status(500).json({ error: 'Failed to fetch user info' });
	}
});

export default router;
