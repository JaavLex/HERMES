/**
 * Detached Ed25519 signatures for printable artefacts (journal print,
 * recon report PDF, convoy order, etc.).
 *
 * Goal: when a leaked PDF surfaces, the signature footer proves authenticity
 * (came from this HERMES instance) and the included serial+timestamp+actor
 * narrows the source. Watermarking provides the visible deterrent;
 * signatures provide cryptographic proof.
 *
 * Key handling:
 *   - Server-side keypair, generated once and stored on disk under
 *     PRINT_SIGNING_KEY_PATH. The seed (32 bytes) is enough to derive both
 *     the public and private key with Node's crypto APIs.
 *   - Public key is exported via /api/public/print-key for offline
 *     verification.
 *   - In production the key should live on an HSM or in a secrets manager.
 *     Filesystem storage is a reasonable bootstrap for self-hosted dev.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const KEY_PATH =
	process.env.PRINT_SIGNING_KEY_PATH ||
	path.resolve(process.cwd(), 'data', 'print-signing.key');

let cached: { privateKey: crypto.KeyObject; publicKey: crypto.KeyObject } | null =
	null;

function loadOrCreateKey(): {
	privateKey: crypto.KeyObject;
	publicKey: crypto.KeyObject;
} {
	if (cached) return cached;

	if (fs.existsSync(KEY_PATH)) {
		const pem = fs.readFileSync(KEY_PATH, 'utf-8');
		const privateKey = crypto.createPrivateKey({
			key: pem,
			format: 'pem',
		});
		const publicKey = crypto.createPublicKey(privateKey);
		cached = { privateKey, publicKey };
		return cached;
	}

	const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
	const pem = privateKey.export({ format: 'pem', type: 'pkcs8' }) as string;
	fs.mkdirSync(path.dirname(KEY_PATH), { recursive: true });
	// Owner-only read; matches typical key permissions.
	fs.writeFileSync(KEY_PATH, pem, { mode: 0o600 });
	cached = { privateKey, publicKey };
	return cached;
}

export interface PrintSignatureBundle {
	serial: string;
	signedAt: string;
	actorEmail: string;
	contentHash: string;
	signature: string;
	publicKey: string;
}

/**
 * Sign a printable artefact. The caller passes the canonical text (e.g.
 * the rendered HTML body or a deterministic JSON form of the data) plus
 * minimal context. The signed object is meant to be appended visibly to
 * the printed page.
 */
export function signPrintable(input: {
	content: string;
	actorEmail: string;
}): PrintSignatureBundle {
	const { privateKey, publicKey } = loadOrCreateKey();

	const serial = crypto.randomBytes(8).toString('hex'); // 16-char hex
	const signedAt = new Date().toISOString();
	const contentHash = crypto
		.createHash('sha256')
		.update(input.content)
		.digest('hex');

	const message = JSON.stringify({
		serial,
		signedAt,
		actorEmail: input.actorEmail,
		contentHash,
	});
	const sig = crypto.sign(null, Buffer.from(message), privateKey);

	return {
		serial,
		signedAt,
		actorEmail: input.actorEmail,
		contentHash,
		signature: sig.toString('base64'),
		publicKey: publicKey
			.export({ format: 'der', type: 'spki' })
			.toString('base64'),
	};
}

export function getPublicKeyBase64(): string {
	const { publicKey } = loadOrCreateKey();
	return publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
}
