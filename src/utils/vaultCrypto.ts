/**
 * Client-side cryptography for the platoon vault.
 *
 * Threat model assumptions:
 *   - The HERMES server is honest-but-curious or potentially compromised.
 *     It must not be able to read encrypted-at-rest content even with full
 *     DB access.
 *   - Members of a platoon agree on a vault passphrase out of band. Server
 *     never sees the passphrase or the derived key.
 *   - Loss of the passphrase = loss of all messages encrypted under it.
 *     This is intentional. Recovery requires Shamir-escrow (future work).
 *
 * Construction:
 *   - Argon2id (libsodium opslimit/memlimit_INTERACTIVE) derives a 32-byte
 *     symmetric key from (passphrase, platoonId-as-salt-input || versionByte).
 *     The salt deliberately includes the platoonId so the same passphrase
 *     used in two platoons yields different keys, preventing cross-platoon
 *     ciphertext confusion.
 *   - XChaCha20-Poly1305 AEAD (24-byte random nonce per message). Long
 *     enough that random nonces are safe without a counter.
 *
 * Wire format:
 *   - encVersion = 1
 *   - encNonce   = base64(24-byte random)
 *   - message    = base64(ciphertext || tag)
 */
import sodium from 'libsodium-wrappers';

let ready: Promise<void> | null = null;
async function ensureReady(): Promise<void> {
	if (!ready) ready = sodium.ready;
	await ready;
}

export const VAULT_ENC_VERSION = 1;
const KEY_LEN = 32;
const NONCE_LEN = 24;

function platoonSalt(platoonId: string): Uint8Array {
	// Derive a deterministic 16-byte salt from platoonId. Using the platoon
	// id as the salt input means the same passphrase used elsewhere yields
	// a distinct key. The literal prefix is a domain separator.
	const input = sodium.from_string(`hermes-vault:v1:${platoonId}`);
	const hash = sodium.crypto_generichash(16, input, null, 'uint8array');
	return hash;
}

/**
 * Derive the 32-byte platoon vault key from a user-entered passphrase.
 * Argon2id parameters: INTERACTIVE — ~500 ms on a typical laptop. Tuned
 * so a vault unlock is responsive but offline brute force remains costly.
 */
export async function deriveVaultKey(
	passphrase: string,
	platoonId: string,
): Promise<Uint8Array> {
	await ensureReady();
	if (!passphrase || passphrase.length < 8) {
		throw new Error('Vault passphrase must be at least 8 characters');
	}
	const salt = platoonSalt(platoonId);
	const key = sodium.crypto_pwhash(
		KEY_LEN,
		passphrase,
		salt,
		sodium.crypto_pwhash_OPSLIMIT_INTERACTIVE,
		sodium.crypto_pwhash_MEMLIMIT_INTERACTIVE,
		sodium.crypto_pwhash_ALG_ARGON2ID13,
	);
	return key;
}

export interface EncryptedPayload {
	message: string; // base64 ciphertext
	encNonce: string; // base64 nonce
	encVersion: number;
}

export async function encryptMessage(
	plaintext: string,
	key: Uint8Array,
): Promise<EncryptedPayload> {
	await ensureReady();
	const nonce = sodium.randombytes_buf(NONCE_LEN);
	const ct = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
		sodium.from_string(plaintext),
		null,
		null,
		nonce,
		key,
	);
	return {
		message: sodium.to_base64(ct, sodium.base64_variants.ORIGINAL),
		encNonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
		encVersion: VAULT_ENC_VERSION,
	};
}

/**
 * Try to decrypt a stored message. Returns the plaintext on success, or
 * null on any failure (wrong key, malformed input, tampered ciphertext).
 * The caller renders a "🔒 unable to decrypt" placeholder in that case
 * rather than leaking the failure mode to the user.
 */
export async function decryptMessage(
	ciphertextB64: string,
	nonceB64: string | null,
	encVersion: number,
	key: Uint8Array | null,
): Promise<string | null> {
	if (!encVersion || encVersion === 0) return ciphertextB64; // legacy plaintext
	if (encVersion !== VAULT_ENC_VERSION) return null;
	if (!key || !nonceB64) return null;
	try {
		await ensureReady();
		const ct = sodium.from_base64(
			ciphertextB64,
			sodium.base64_variants.ORIGINAL,
		);
		const nonce = sodium.from_base64(nonceB64, sodium.base64_variants.ORIGINAL);
		const pt = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
			null,
			ct,
			null,
			nonce,
			key,
		);
		return sodium.to_string(pt);
	} catch {
		return null;
	}
}

/**
 * Wipe a key buffer in place. Keys must never linger after lock; this is
 * called by the VaultContext on logout / auto-lock / tab close.
 */
export function wipeKey(key: Uint8Array): void {
	for (let i = 0; i < key.length; i++) key[i] = 0;
}
