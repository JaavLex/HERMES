/**
 * Refresh-token registry + rotation.
 *
 * Cookie name: `refresh`. Carries a JWT signed with JWT_SECRET (audience
 * `hermes-refresh`) whose only meaningful claim is a random 32-byte
 * `jti`. The DB stores SHA-256(jti) — never the plain jti — so a
 * database leak alone yields nothing usable. The access-token cookie
 * (`token`) is unchanged.
 *
 * Lifecycle:
 *   issueRefreshSession(userId)           — at login: insert row, set cookie.
 *   rotateRefreshSession(req)             — at /api/auth/refresh: revoke
 *                                            current row, issue a new pair.
 *   revokeRefreshSession(req, reason)     — at logout.
 *   revokeAllForUser(userId, reason)      — replay-detection or admin.
 *
 * Replay detection: presenting a previously-revoked jti revokes every
 * unexpired token for that user. The attacker and the victim are now
 * both forced to re-authenticate; the attacker's stolen token is dead.
 */
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, CookieOptions } from 'express';
import { prisma } from './prisma.js';

const REFRESH_AUD = 'hermes-refresh';
const REFRESH_ALG: 'HS256' = 'HS256';
const REFRESH_TTL_MS = parseInt(
	process.env.REFRESH_TTL_MS || String(30 * 24 * 60 * 60 * 1000),
	10,
);

interface RefreshPayload {
	jti: string;
	uid: string;
	aud: string;
	exp: number;
}

function jtiHash(jti: string): string {
	return crypto.createHash('sha256').update(jti, 'utf8').digest('hex');
}

function refreshCookieOptions(): CookieOptions {
	return {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'strict',
		// Path-scoped: the cookie is only sent to the refresh endpoint.
		// Reduces ambient transmission and CSRF surface.
		path: '/api/auth/refresh',
		maxAge: REFRESH_TTL_MS,
	};
}

function signRefresh(userId: string, jti: string): string {
	return jwt.sign({ jti, uid: userId }, process.env.JWT_SECRET as string, {
		algorithm: REFRESH_ALG,
		expiresIn: Math.floor(REFRESH_TTL_MS / 1000),
		audience: REFRESH_AUD,
	});
}

function verifyRefresh(token: string): RefreshPayload | null {
	try {
		return jwt.verify(token, process.env.JWT_SECRET as string, {
			algorithms: [REFRESH_ALG],
			audience: REFRESH_AUD,
		}) as RefreshPayload;
	} catch {
		return null;
	}
}

export async function issueRefreshSession(
	res: Response,
	userId: string,
	parentJti?: string,
): Promise<void> {
	const jti = crypto.randomBytes(32).toString('base64url');
	const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);
	await prisma.refreshToken.create({
		data: {
			userId,
			jtiHash: jtiHash(jti),
			parentJti: parentJti ?? null,
			expiresAt,
		},
	});
	res.cookie('refresh', signRefresh(userId, jti), refreshCookieOptions());
}

export interface RotateOutcome {
	ok: boolean;
	userId?: string;
	reason?: 'no_cookie' | 'bad_signature' | 'unknown' | 'expired' | 'replay';
}

/**
 * Validate the refresh cookie, mark the row revoked, and issue a fresh
 * pair. On replay (revoked row presented) revoke ALL of the user's
 * refresh tokens. The caller is responsible for issuing the access JWT.
 */
export async function rotateRefreshSession(
	req: Request,
	res: Response,
): Promise<RotateOutcome> {
	const cookie = (req as Request & { cookies: Record<string, string> }).cookies
		?.refresh;
	if (!cookie) return { ok: false, reason: 'no_cookie' };
	const payload = verifyRefresh(cookie);
	if (!payload) return { ok: false, reason: 'bad_signature' };

	const row = await prisma.refreshToken.findUnique({
		where: { jtiHash: jtiHash(payload.jti) },
	});
	if (!row || row.userId !== payload.uid) {
		return { ok: false, reason: 'unknown' };
	}
	if (row.revokedAt) {
		// Replay: an earlier-rotated token is being presented. Treat the
		// chain as compromised and revoke everything for this user.
		await revokeAllForUser(row.userId, 'replay');
		clearRefreshCookie(res);
		return { ok: false, userId: row.userId, reason: 'replay' };
	}
	if (row.expiresAt.getTime() < Date.now()) {
		await prisma.refreshToken.update({
			where: { id: row.id },
			data: { revokedAt: new Date(), reason: 'expired' },
		});
		clearRefreshCookie(res);
		return { ok: false, reason: 'expired' };
	}

	await prisma.refreshToken.update({
		where: { id: row.id },
		data: { revokedAt: new Date(), reason: 'rotated' },
	});
	await issueRefreshSession(res, row.userId, payload.jti);
	return { ok: true, userId: row.userId };
}

export async function revokeRefreshSession(
	req: Request,
	res: Response,
	reason = 'logout',
): Promise<void> {
	const cookie = (req as Request & { cookies: Record<string, string> }).cookies
		?.refresh;
	clearRefreshCookie(res);
	if (!cookie) return;
	const payload = verifyRefresh(cookie);
	if (!payload) return;
	await prisma.refreshToken.updateMany({
		where: { jtiHash: jtiHash(payload.jti), revokedAt: null },
		data: { revokedAt: new Date(), reason },
	});
}

export async function revokeAllForUser(
	userId: string,
	reason: string,
): Promise<void> {
	await prisma.refreshToken.updateMany({
		where: { userId, revokedAt: null },
		data: { revokedAt: new Date(), reason },
	});
}

export function clearRefreshCookie(res: Response): void {
	res.clearCookie('refresh', {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'strict',
		path: '/api/auth/refresh',
	});
}
