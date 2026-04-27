/**
 * Shamir secret-sharing escrow for the user's vault key.
 *
 * Use case: a user forgets their password. Their encrypted private key
 * blob on the server is unrecoverable without the password — by design,
 * since the server cannot derive the wrapping key. Escrow lets a user
 * pre-distribute T-of-N shards of a recovery key to trusted custodians
 * (officers, IT staff). Reassembling T shards reconstructs the recovery
 * key, which decrypts a separate copy of the private key blob.
 *
 * Construction:
 *   1. User generates a 32-byte recovery key R client-side at enrollment.
 *   2. Their X25519 private key is wrapped a second time with R via
 *      XChaCha20-Poly1305, producing recoveryBlob + recoveryNonce.
 *   3. R is split with Shamir's secret sharing (T-of-N) into hex shards.
 *      Each shard is delivered out-of-band to a custodian (printed,
 *      handed off, etc.). The shards are NEVER uploaded to the server.
 *   4. The server stores recoveryBlob + recoveryNonce + threshold +
 *      shardCount as opaque metadata.
 *
 * Recovery:
 *   1. T custodians submit their shards via a one-time form.
 *   2. Client combines shards → R.
 *   3. Client unwraps the recoveryBlob → private key.
 *   4. Client immediately re-bootstraps with a new password (and
 *      re-enrolls escrow if desired).
 *
 * Shamir over GF(2^8) gives information-theoretic security: T-1 shards
 * leak nothing about R. We use the well-vetted `secrets.js-grempe`
 * library, configured for the byte alphabet.
 */
import sodium from 'libsodium-wrappers';
import secrets from 'secrets.js-grempe';

let _ready: Promise<void> | null = null;
async function ready() {
	if (!_ready) _ready = sodium.ready;
	return _ready;
}

const KEY_LEN = 32;
const NONCE_LEN = 24;

/**
 * Build a recovery package from the user's plaintext private key.
 * Returns the per-custodian shards (hex strings) plus the server-side
 * blob to upload alongside the user's regular keypair.
 *
 * @param privateKey  unwrapped X25519 private key (32 bytes)
 * @param threshold   how many shards required to recover (T)
 * @param shardCount  total shards generated (N >= T)
 */
export async function buildEscrowPackage(
	privateKey: Uint8Array,
	threshold: number,
	shardCount: number,
): Promise<{
	shards: string[];
	recoveryBlob: string;
	recoveryNonce: string;
}> {
	if (threshold < 2 || threshold > 8) {
		throw new Error('threshold must be 2..8');
	}
	if (shardCount < threshold || shardCount > 16) {
		throw new Error('shardCount must be threshold..16');
	}
	await ready();
	const recoveryKey = sodium.randombytes_buf(KEY_LEN);
	const nonce = sodium.randombytes_buf(NONCE_LEN);
	const ct = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
		privateKey,
		null,
		null,
		nonce,
		recoveryKey,
	);

	// Shamir split. secrets.js operates on hex.
	const recoveryHex = sodium.to_hex(recoveryKey);
	const shards = secrets.share(recoveryHex, shardCount, threshold);

	// Wipe the recovery key — we only keep its shards (distributed
	// out-of-band) and the ciphertext (uploaded to server).
	for (let i = 0; i < recoveryKey.length; i++) recoveryKey[i] = 0;

	return {
		shards,
		recoveryBlob: sodium.to_base64(ct, sodium.base64_variants.ORIGINAL),
		recoveryNonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
	};
}

/**
 * Decrypt the proof-of-possession challenge issued by /lookup using the
 * recovered private key. The plaintext is submitted verbatim to /rekey
 * to prove the caller actually holds the private key matching the
 * registered public key.
 */
export async function answerRecoveryChallenge(
	challengeCipherB64: string,
	publicKeyB64: string,
	privateKey: Uint8Array,
): Promise<string | null> {
	await ready();
	try {
		const sealed = sodium.from_base64(
			challengeCipherB64,
			sodium.base64_variants.ORIGINAL,
		);
		const pub = sodium.from_base64(
			publicKeyB64,
			sodium.base64_variants.ORIGINAL,
		);
		const pt = sodium.crypto_box_seal_open(sealed, pub, privateKey);
		return sodium.to_base64(pt, sodium.base64_variants.ORIGINAL);
	} catch {
		return null;
	}
}

/**
 * Recover the private key by combining shards. Returns null if the
 * combined key fails to decrypt the recovery blob (wrong shards, fewer
 * than threshold, or tampered input).
 */
export async function recoverPrivateKey(
	shards: string[],
	recoveryBlob: string,
	recoveryNonce: string,
): Promise<Uint8Array | null> {
	if (shards.length < 2) return null;
	await ready();
	try {
		const recoveryHex = secrets.combine(shards);
		const recoveryKey = sodium.from_hex(recoveryHex);
		if (recoveryKey.length !== KEY_LEN) return null;
		const ct = sodium.from_base64(
			recoveryBlob,
			sodium.base64_variants.ORIGINAL,
		);
		const nonce = sodium.from_base64(
			recoveryNonce,
			sodium.base64_variants.ORIGINAL,
		);
		const pt = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
			null,
			ct,
			null,
			nonce,
			recoveryKey,
		);
		for (let i = 0; i < recoveryKey.length; i++) recoveryKey[i] = 0;
		return pt;
	} catch {
		return null;
	}
}
