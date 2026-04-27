/**
 * At-rest envelope encryption for TOTP secrets.
 *
 * The base32 secret is stored encrypted with AES-256-GCM. The KEK is
 * derived from JWT_SECRET via HKDF-SHA256 with a fixed info string. A DB
 * leak alone therefore does not yield usable TOTP secrets — the attacker
 * also needs the runtime JWT_SECRET, which is held in env / secrets
 * manager.
 *
 * Storage format: `v1.<nonce_b64>.<ct_b64>.<tag_b64>` (period-separated,
 * versioned for forward compatibility).
 */
import crypto from 'node:crypto';

const KEK_INFO = Buffer.from('hermes-totp-kek-v1', 'utf8');
const NONCE_LEN = 12;
const TAG_LEN = 16;
const VERSION = 'v1';

let cachedKek: Buffer | null = null;

function getKek(): Buffer {
	if (cachedKek) return cachedKek;
	const secret = process.env.JWT_SECRET;
	if (!secret) throw new Error('JWT_SECRET required for TOTP storage');
	const salt = Buffer.alloc(32); // zero salt — info string carries domain separation
	cachedKek = Buffer.from(
		crypto.hkdfSync('sha256', Buffer.from(secret, 'utf8'), salt, KEK_INFO, 32),
	);
	return cachedKek;
}

export function encryptTotpSecret(plaintext: string): string {
	const kek = getKek();
	const nonce = crypto.randomBytes(NONCE_LEN);
	const cipher = crypto.createCipheriv('aes-256-gcm', kek, nonce);
	const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
	const tag = cipher.getAuthTag();
	return [
		VERSION,
		nonce.toString('base64url'),
		ct.toString('base64url'),
		tag.toString('base64url'),
	].join('.');
}

export function decryptTotpSecret(stored: string): string {
	const parts = stored.split('.');
	if (parts.length !== 4 || parts[0] !== VERSION) {
		throw new Error('Unrecognized TOTP secret envelope');
	}
	const [, nonceB64, ctB64, tagB64] = parts;
	const nonce = Buffer.from(nonceB64, 'base64url');
	const ct = Buffer.from(ctB64, 'base64url');
	const tag = Buffer.from(tagB64, 'base64url');
	if (nonce.length !== NONCE_LEN || tag.length !== TAG_LEN) {
		throw new Error('Invalid TOTP secret envelope');
	}
	const kek = getKek();
	const decipher = crypto.createDecipheriv('aes-256-gcm', kek, nonce);
	decipher.setAuthTag(tag);
	const pt = Buffer.concat([decipher.update(ct), decipher.final()]);
	return pt.toString('utf8');
}
