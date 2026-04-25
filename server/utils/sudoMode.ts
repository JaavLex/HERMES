import { Response, NextFunction } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { AuthRequest } from './auth.js';

/**
 * Sudo mode: short-lived elevation cookie required for high-impact actions
 * (delete user, regenerate invite code, export audit log, change platoon
 * key, regenerate API tokens, etc.).
 *
 * The user must have re-entered their password (and second factor when
 * available) within the last SUDO_TTL_MS milliseconds. The proof is a
 * separate signed JWT in a `sudo` cookie with its own short expiry.
 *
 * Pattern mirrors GitHub's "sudo mode" — limits the blast radius of a
 * stolen session cookie for destructive operations.
 */

const SUDO_TTL_MS = parseInt(process.env.SUDO_TTL_MS || '300000', 10); // 5 min default
const SUDO_SECRET = process.env.JWT_SECRET; // share JWT secret; verified separately
const SUDO_ALG: 'HS256' = 'HS256';
const SUDO_AUD = 'hermes-sudo';

if (!SUDO_SECRET) {
	throw new Error('JWT_SECRET required for sudo mode');
}

export const SUDO_COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === 'production',
	sameSite: 'strict' as const,
	maxAge: SUDO_TTL_MS,
	path: '/',
};

export interface SudoPayload {
	userId: string;
	iat: number;
	exp: number;
	aud: string;
}

export function issueSudoToken(userId: string): string {
	const options: SignOptions = {
		algorithm: SUDO_ALG,
		expiresIn: Math.floor(SUDO_TTL_MS / 1000),
		audience: SUDO_AUD,
	};
	return jwt.sign({ userId }, SUDO_SECRET, options);
}

export function verifySudoToken(
	token: string,
	expectedUserId: string,
): boolean {
	try {
		const payload = jwt.verify(token, SUDO_SECRET, {
			algorithms: [SUDO_ALG],
			audience: SUDO_AUD,
		}) as SudoPayload;
		return payload.userId === expectedUserId;
	} catch {
		return false;
	}
}

/**
 * Express middleware: requires a valid sudo cookie matching the
 * authenticated user. authenticateToken must run before this.
 */
export function requireSudo(
	req: AuthRequest,
	res: Response,
	next: NextFunction,
) {
	if (!req.user) {
		return res.status(401).json({ error: 'Authentication required' });
	}
	const token = req.cookies?.sudo;
	if (!token || !verifySudoToken(token, req.user.userId)) {
		return res.status(403).json({
			error: 'Sudo mode required',
			code: 'SUDO_REQUIRED',
			ttlMs: SUDO_TTL_MS,
		});
	}
	next();
}
