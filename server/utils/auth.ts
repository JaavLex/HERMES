import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
	throw new Error(
		'JWT_SECRET environment variable is required. Generate one with: openssl rand -base64 64'
	);
}
const JWT_EXPIRES_IN = '7d';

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

// Hash password
export async function hashPassword(password: string): Promise<string> {
	return bcrypt.hash(password, 10);
}

// Verify password
export async function verifyPassword(
	password: string,
	hash: string
): Promise<boolean> {
	return bcrypt.compare(password, hash);
}

// Generate JWT token
export function generateToken(payload: AuthPayload): string {
	return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// Verify JWT token
export function verifyToken(token: string): AuthPayload | null {
	try {
		return jwt.verify(token, JWT_SECRET) as AuthPayload;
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
