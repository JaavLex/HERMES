/**
 * RFC 6238 TOTP / RFC 4226 HOTP — minimal-deps implementation.
 *
 * - HMAC-SHA1 (the spec; SHA-256/512 are optional and rarely supported in
 *   authenticator apps).
 * - 30-second time step.
 * - 6-digit code.
 * - ±1 step verification window to absorb clock skew (default).
 *
 * Secrets are stored base32-encoded (no padding) per the otpauth URI
 * convention.
 */
import crypto from 'node:crypto';

const STEP_SECONDS = 30;
const DIGITS = 6;
const SKEW_STEPS = 1;

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf: Buffer): string {
	let bits = 0;
	let value = 0;
	let out = '';
	for (let i = 0; i < buf.length; i++) {
		value = (value << 8) | buf[i];
		bits += 8;
		while (bits >= 5) {
			out += BASE32_ALPHABET[(value >>> (bits - 5)) & 0x1f];
			bits -= 5;
		}
	}
	if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 0x1f];
	return out;
}

function base32Decode(s: string): Buffer {
	const clean = s.toUpperCase().replace(/=+$/, '').replace(/\s/g, '');
	let bits = 0;
	let value = 0;
	const out: number[] = [];
	for (const ch of clean) {
		const idx = BASE32_ALPHABET.indexOf(ch);
		if (idx === -1) throw new Error('Invalid base32 character');
		value = (value << 5) | idx;
		bits += 5;
		if (bits >= 8) {
			out.push((value >>> (bits - 8)) & 0xff);
			bits -= 8;
		}
	}
	return Buffer.from(out);
}

/**
 * Generate a fresh 20-byte random secret (160 bits, the RFC recommendation
 * for SHA-1) and return it base32-encoded for use in otpauth URIs.
 */
export function generateBase32Secret(): string {
	return base32Encode(crypto.randomBytes(20));
}

function hotp(secret: Buffer, counter: bigint): string {
	const buf = Buffer.alloc(8);
	buf.writeBigUInt64BE(counter);
	const hmac = crypto.createHmac('sha1', secret).update(buf).digest();
	const offset = hmac[hmac.length - 1] & 0x0f;
	const truncated =
		((hmac[offset] & 0x7f) << 24) |
		((hmac[offset + 1] & 0xff) << 16) |
		((hmac[offset + 2] & 0xff) << 8) |
		(hmac[offset + 3] & 0xff);
	const code = truncated % 10 ** DIGITS;
	return code.toString().padStart(DIGITS, '0');
}

function constantTimeStringEq(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	const ba = Buffer.from(a);
	const bb = Buffer.from(b);
	return crypto.timingSafeEqual(ba, bb);
}

export interface VerifyOptions {
	skewSteps?: number;
	now?: number; // ms since epoch (override for tests)
}

/**
 * Verify a 6-digit code against a base32 secret. Allows ±skewSteps drift
 * to absorb client/server clock differences. Returns true on match.
 */
export function verifyTotpCode(
	base32Secret: string,
	code: string,
	options: VerifyOptions = {},
): boolean {
	if (!/^\d{6}$/.test(code)) return false;
	const skew = options.skewSteps ?? SKEW_STEPS;
	const nowMs = options.now ?? Date.now();
	const counter = BigInt(Math.floor(nowMs / 1000 / STEP_SECONDS));
	const secret = base32Decode(base32Secret);
	for (let i = -skew; i <= skew; i++) {
		const candidate = hotp(secret, counter + BigInt(i));
		if (constantTimeStringEq(candidate, code)) return true;
	}
	return false;
}

/**
 * Build an otpauth:// URI for direct paste into an authenticator app, or
 * for rendering as a QR code. Issuer is the human-friendly RP name.
 */
export function buildOtpauthUri(input: {
	base32Secret: string;
	accountName: string;
	issuer: string;
}): string {
	const enc = encodeURIComponent;
	const label = `${enc(input.issuer)}:${enc(input.accountName)}`;
	const params = new URLSearchParams({
		secret: input.base32Secret,
		issuer: input.issuer,
		algorithm: 'SHA1',
		digits: String(DIGITS),
		period: String(STEP_SECONDS),
	});
	return `otpauth://totp/${label}?${params.toString()}`;
}

/**
 * Generate N short, human-readable recovery codes (base32, grouped 4-4-4).
 * Stored as Argon2id hashes; the plaintext is shown to the user once.
 */
export function generateRecoveryCodes(count = 10): string[] {
	const out: string[] = [];
	for (let i = 0; i < count; i++) {
		const raw = base32Encode(crypto.randomBytes(8)).slice(0, 12);
		out.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`);
	}
	return out;
}
