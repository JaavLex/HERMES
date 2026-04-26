import bcrypt from 'bcryptjs';
import argon2 from 'argon2';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_PLACEHOLDER_PATTERNS = [
	/change.?in.?production/i,
	/^changeme$/i,
	/^secret$/i,
	/^placeholder$/i,
];
if (!JWT_SECRET) {
	throw new Error(
		'JWT_SECRET environment variable is required. Generate one with: openssl rand -base64 64'
	);
}
if (JWT_SECRET.length < 32) {
	throw new Error(
		'JWT_SECRET must be at least 32 characters. Generate one with: openssl rand -base64 64'
	);
}
if (JWT_PLACEHOLDER_PATTERNS.some(re => re.test(JWT_SECRET))) {
	throw new Error(
		'JWT_SECRET appears to be a placeholder value. Generate a real secret with: openssl rand -base64 64'
	);
}
const JWT_ALGORITHM: 'HS256' = 'HS256';
// Short-lived access token: the rotated refresh-token cookie (see
// utils/refreshTokens.ts) bumps the access token transparently from the
// frontend, so a 15-minute access TTL costs nothing in UX while sharply
// shrinking the window in which a stolen access cookie is useful.
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';

export interface AuthPayload {
	userId: string;
	platoonId: string;
	email: string;
	role: 'USER' | 'ADMIN';
}

export interface AuthRequest extends Request {
	user?: AuthPayload;
}

// Generate a 6-character invite code
export function generateInviteCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed ambiguous characters
	let code = '';
	for (let i = 0; i < 6; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

// Password hashing — argon2id is memory-hard, defeats GPU/ASIC farms that
// crack bcrypt cheaply. Existing bcrypt hashes still verify; the calling
// code is expected to rehash on next successful login (see needsRehash).
//
// Argon2id parameters: m=64 MiB, t=3, p=4. Roughly 200–400 ms per hash on
// a modern CPU. Tunable via env if hardware demands.
const ARGON2_OPTIONS: argon2.Options = {
	type: argon2.argon2id,
	memoryCost: parseInt(process.env.ARGON2_MEMORY_KIB || '65536', 10),
	timeCost: parseInt(process.env.ARGON2_TIME_COST || '3', 10),
	parallelism: parseInt(process.env.ARGON2_PARALLELISM || '4', 10),
};

export async function hashPassword(password: string): Promise<string> {
	return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
	password: string,
	hash: string
): Promise<boolean> {
	if (hash.startsWith('$argon2')) {
		try {
			return await argon2.verify(hash, password);
		} catch {
			return false;
		}
	}
	// Legacy bcrypt hash ($2a$/$2b$/$2y$). Still accept; caller should rehash.
	return bcrypt.compare(password, hash);
}

// Returns true if the stored hash is older than the current preferred
// algorithm/parameters. Caller should rehash with hashPassword() after a
// successful verifyPassword() and persist the new hash.
export function needsRehash(hash: string): boolean {
	if (!hash.startsWith('$argon2')) return true;
	try {
		return argon2.needsRehash(hash, ARGON2_OPTIONS);
	} catch {
		return true;
	}
}

// Generate JWT token
export function generateToken(payload: AuthPayload): string {
	const options: SignOptions = {
		expiresIn: JWT_EXPIRES_IN as SignOptions['expiresIn'],
		algorithm: JWT_ALGORITHM,
	};
	return jwt.sign(payload, JWT_SECRET, options);
}

// Verify JWT token
export function verifyToken(token: string): AuthPayload | null {
	try {
		return jwt.verify(token, JWT_SECRET, {
			algorithms: [JWT_ALGORITHM],
		}) as AuthPayload;
	} catch {
		return null;
	}
}

// Middleware to authenticate requests
export function authenticateToken(
	req: AuthRequest,
	res: Response,
	next: NextFunction
) {
	const token =
		req.cookies.token || req.headers.authorization?.replace('Bearer ', '');

	if (!token) {
		return res.status(401).json({ error: 'Authentication required' });
	}

	const payload = verifyToken(token);
	if (!payload) {
		return res.status(401).json({ error: 'Invalid or expired token' });
	}

	// Attach user info to request
	req.user = payload;
	next();
}

// Extract platoonId from authenticated request
export function getPlatoonId(req: AuthRequest): string {
	const user = req.user;
	if (!user || !user.platoonId) {
		throw new Error('User not authenticated or platoon not found');
	}
	return user.platoonId;
}

// Extract userId from authenticated request
export function getUserId(req: AuthRequest): string {
	const user = req.user;
	if (!user || !user.userId) {
		throw new Error('User not authenticated');
	}
	return user.userId;
}
