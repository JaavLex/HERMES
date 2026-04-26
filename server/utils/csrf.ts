/**
 * Double-submit CSRF protection.
 *
 * `SameSite=strict` on the auth cookie already blocks the classic
 * cross-site-form CSRF, but a same-site attacker (think a sibling
 * subdomain or a hijacked first-party iframe) can still forge requests.
 * The double-submit pattern blocks them: a non-httpOnly `csrf` cookie is
 * issued at login, and every state-changing request must echo the same
 * value in the `X-CSRF-Token` header. A cross-origin attacker cannot
 * read the cookie (Same-Origin Policy), so they cannot mint the header.
 *
 * The token itself is a 32-byte random base64 string. It is rotated on
 * login and on logout, and the cookie carries `Secure` in production.
 *
 * Routes that legitimately accept cross-origin POSTs (the WebAuthn
 * passkey login start, the public vault-recovery endpoints) are
 * explicitly skipped — those have their own anti-replay defenses.
 */
import crypto from 'node:crypto';
import type { Request, Response, NextFunction, CookieOptions } from 'express';

export const CSRF_COOKIE = 'csrf';
const HEADER_NAME = 'x-csrf-token';
const TOKEN_BYTES = 32;

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Endpoints that must work without a prior session (login, recovery, etc.).
// Each entry is matched as a prefix against `req.path`. Keep this list
// short and review on every change.
const EXEMPT_PREFIXES = [
	'/api/auth/login',
	'/api/auth/passkey/login',
	'/api/auth/passkey/register/start', // server has its own challenge cookie
	'/api/auth/passkey/register/finish',
	'/api/auth/refresh', // rotates refresh-jti; safety from refresh cookie + same-site
	'/api/vault-recovery/',
	'/api/health',
];

// `/api/auth/login/totp` is the second leg of TOTP login. The CSRF cookie
// is issued only after the session is created, so the second leg cannot
// carry one — same exemption pattern as /api/auth/login.

export function csrfCookieOptions(): CookieOptions {
	return {
		httpOnly: false, // client JS must read it to set the header
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'strict',
		path: '/',
		maxAge: 24 * 60 * 60 * 1000,
	};
}

export function issueCsrfToken(res: Response): string {
	const token = crypto.randomBytes(TOKEN_BYTES).toString('base64url');
	res.cookie(CSRF_COOKIE, token, csrfCookieOptions());
	return token;
}

export function clearCsrfCookie(res: Response): void {
	res.clearCookie(CSRF_COOKIE, {
		httpOnly: false,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'strict',
		path: '/',
	});
}

function isExempt(req: Request): boolean {
	if (SAFE_METHODS.has(req.method)) return true;
	// Mounted as `app.use('/api', csrfProtect)`, so `req.path` is relative
	// to the mount. Combine with `req.baseUrl` to match against full
	// EXEMPT_PREFIXES that begin with `/api`.
	const fullPath = (req.baseUrl || '') + req.path;
	for (const prefix of EXEMPT_PREFIXES) {
		if (fullPath === prefix || fullPath.startsWith(prefix)) return true;
	}
	return false;
}

function timingSafeStringEq(a: string, b: string): boolean {
	if (typeof a !== 'string' || typeof b !== 'string') return false;
	if (a.length !== b.length) return false;
	const ba = Buffer.from(a);
	const bb = Buffer.from(b);
	return crypto.timingSafeEqual(ba, bb);
}

export function csrfProtect(
	req: Request,
	res: Response,
	next: NextFunction,
): void {
	if (isExempt(req)) {
		next();
		return;
	}
	const cookieToken = (req as Request & { cookies: Record<string, string> })
		.cookies?.[CSRF_COOKIE];
	const headerToken = req.get(HEADER_NAME) || '';
	if (!cookieToken || !headerToken || !timingSafeStringEq(cookieToken, headerToken)) {
		res.status(403).json({
			error: 'CSRF token missing or invalid',
			code: 'CSRF_FAILED',
		});
		return;
	}
	next();
}
