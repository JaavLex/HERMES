import express from 'express';
import { prisma } from '../utils/prisma.js';
import {
	generateInviteCode,
	hashPassword,
	verifyPassword,
	generateToken,
	authenticateToken,
	type AuthRequest,
} from '../utils/auth.js';

const router = express.Router();

const COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict' as const,
	maxAge: 7 * 24 * 60 * 60 * 1000,
};

// Register: Create account (can create or join platoon)
router.post('/register', async (req, res) => {
	try {
		const { email, password, firstName, lastName, mode, platoonName, inviteCode } =
			req.body;

		// Validation
		if (!email || !password || !firstName || !lastName || !mode) {
			return res.status(400).json({ error: 'All fields are required' });
		}

		if (mode !== 'create' && mode !== 'join') {
			return res.status(400).json({ error: 'Invalid mode' });
		}

		// Check if user already exists
		const existingUser = await prisma.user.findUnique({ where: { email } });
		if (existingUser) {
			return res.status(400).json({ error: 'Email already registered' });
		}

		const passwordHash = await hashPassword(password);

		if (mode === 'create') {
			// Create new platoon
			if (!platoonName) {
				return res.status(400).json({ error: 'Platoon name is required' });
			}

			const newInviteCode = generateInviteCode();

			// Create platoon, user, and membership in transaction
			const result = await prisma.$transaction(async tx => {
				const platoon = await tx.platoon.create({
					data: {
						name: platoonName,
						inviteCode: newInviteCode,
					},
				});

				const user = await tx.user.create({
					data: {
						email,
						passwordHash,
						firstName,
						lastName,
					},
				});

				const membership = await tx.platoonMembership.create({
					data: {
						userId: user.id,
						platoonId: platoon.id,
						isOwner: true,
					},
				});

				return { user, platoon, membership };
			});

			// Generate token with first platoon
			const token = generateToken({
				userId: result.user.id,
				platoonId: result.platoon.id,
				email: result.user.email,
				role: result.user.role,
			});

			res.cookie('token', token, COOKIE_OPTIONS);

			return res.json({
				success: true,
				user: {
					id: result.user.id,
					email: result.user.email,
					firstName: result.user.firstName,
					lastName: result.user.lastName,
					role: result.user.role,
				},
				currentPlatoon: {
					id: result.platoon.id,
					name: result.platoon.name,
					inviteCode: result.platoon.inviteCode,
					isOwner: true,
				},
				platoons: [
					{
						id: result.platoon.id,
						name: result.platoon.name,
						inviteCode: result.platoon.inviteCode,
						isOwner: true,
					},
				],
				token,
			});
		} else {
			// Join existing platoon
			if (!inviteCode) {
				return res.status(400).json({ error: 'Invite code is required' });
			}

			const platoon = await prisma.platoon.findUnique({
				where: { inviteCode: inviteCode.toUpperCase() },
			});

			if (!platoon) {
				return res.status(404).json({ error: 'Invalid invite code' });
			}

			const result = await prisma.$transaction(async tx => {
				const user = await tx.user.create({
					data: {
						email,
						passwordHash,
						firstName,
						lastName,
					},
				});

				const membership = await tx.platoonMembership.create({
					data: {
						userId: user.id,
						platoonId: platoon.id,
						isOwner: false,
					},
				});

				return { user, membership };
			});

			// Generate token
			const token = generateToken({
				userId: result.user.id,
				platoonId: platoon.id,
				email: result.user.email,
				role: result.user.role,
			});

			res.cookie('token', token, COOKIE_OPTIONS);

			return res.json({
				success: true,
				user: {
					id: result.user.id,
					email: result.user.email,
					firstName: result.user.firstName,
					lastName: result.user.lastName,
					role: result.user.role,
				},
				currentPlatoon: {
					id: platoon.id,
					name: platoon.name,
					inviteCode: platoon.inviteCode,
					isOwner: false,
				},
				platoons: [
					{
						id: platoon.id,
						name: platoon.name,
						inviteCode: platoon.inviteCode,
						isOwner: false,
					},
				],
				token,
			});
		}
	} catch (error) {
		console.error('Registration error:', error);
		return res.status(500).json({ error: 'Registration failed' });
	}
});

// Login: Returns user and all their platoons
router.post('/login', async (req, res) => {
	try {
		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({ error: 'Email and password are required' });
		}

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

		// Verify password
		const isValid = await verifyPassword(password, user.passwordHash);
		if (!isValid) {
			return res.status(401).json({ error: 'Invalid credentials' });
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
			token,
		});
	} catch (error) {
		console.error('Login error:', error);
		return res.status(500).json({ error: 'Login failed' });
	}
});

// Switch platoon: Change active platoon for user
router.post('/switch-platoon', authenticateToken, async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const { platoonId } = req.body;

		if (!platoonId) {
			return res.status(400).json({ error: 'Platoon ID is required' });
		}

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

		return res.json({
			success: true,
			currentPlatoon: {
				id: membership.platoon.id,
				name: membership.platoon.name,
				inviteCode: membership.platoon.inviteCode,
				isOwner: membership.isOwner,
			},
			token,
		});
	} catch (error) {
		console.error('Switch platoon error:', error);
		return res.status(500).json({ error: 'Failed to switch platoon' });
	}
});

// Join additional platoon (for existing users)
router.post('/join-platoon', authenticateToken, async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const { inviteCode } = req.body;

		if (!inviteCode) {
			return res.status(400).json({ error: 'Invite code is required' });
		}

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
router.post('/create-platoon', authenticateToken, async (req: AuthRequest, res) => {
	try {
		if (!req.user) {
			return res.status(401).json({ error: 'Not authenticated' });
		}

		const { platoonName } = req.body;

		if (!platoonName) {
			return res.status(400).json({ error: 'Platoon name is required' });
		}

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

// Logout
router.post('/logout', (_req, res) => {
	res.clearCookie('token', {
		httpOnly: COOKIE_OPTIONS.httpOnly,
		secure: COOKIE_OPTIONS.secure,
		sameSite: COOKIE_OPTIONS.sameSite,
	});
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
