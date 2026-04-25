/**
 * Per-member-wrapped vault (vault v2).
 *
 * Replaces the shared-passphrase model:
 *   - Each user has their own X25519 keypair. Public key is registered on
 *     the server at first login. Private key is encrypted with a key
 *     derived from the user's password (Argon2id with a per-user salt) and
 *     stored on the server as opaque ciphertext.
 *   - Each platoon has a 32-byte symmetric master key. The owner generates
 *     it client-side at platoon initialization and uploads one wrapping
 *     per current member, produced via libsodium's crypto_box_seal.
 *   - Member revocation = generate a new platoon master key, re-wrap to
 *     the remaining members at currentKeyVersion+1, and delete the
 *     revoked user's shares (server enforces). Existing rows encrypted
 *     under the old key remain decryptable by users who still have the
 *     old share; new rows use the new key.
 *
 * Threat model:
 *   - Server compromised at rest: opaque ciphertext only; cannot decrypt.
 *   - Server compromised at login: temporarily sees the password and
 *     could derive the user's vaultKey. Mitigation: hardware-backed 2FA
 *     (WebAuthn) or active monitoring of the login path.
 *   - Member revocation: revoked member retains the OLD platoon key from
 *     before rotation but cannot decrypt anything written after.
 */
import sodium from 'libsodium-wrappers';

let _ready: Promise<void> | null = null;
async function ready() {
	if (!_ready) _ready = sodium.ready;
	return _ready;
}

const KEY_LEN = 32;
const NONCE_LEN = 24; // XChaCha20-Poly1305

// --- Encoding helpers ----------------------------------------------------

export const b64 = {
	encode: async (b: Uint8Array): Promise<string> => {
		await ready();
		return sodium.to_base64(b, sodium.base64_variants.ORIGINAL);
	},
	decode: async (s: string): Promise<Uint8Array> => {
		await ready();
		return sodium.from_base64(s, sodium.base64_variants.ORIGINAL);
	},
};

// --- Password → vault key ------------------------------------------------

/**
 * Derive the user's vault key from their password and per-user salt.
 * The key is used to wrap/unwrap the user's X25519 private key blob.
 *
 * Argon2id INTERACTIVE: ~500 ms on a typical laptop. Tuned so login is
 * responsive but offline brute force of the password remains costly.
 */
export async function deriveUserVaultKey(
	password: string,
	saltB64: string,
): Promise<Uint8Array> {
	await ready();
	const salt = sodium.from_base64(saltB64, sodium.base64_variants.ORIGINAL);
	if (salt.length !== sodium.crypto_pwhash_SALTBYTES) {
		throw new Error('Invalid vault salt length');
	}
	return sodium.crypto_pwhash(
		KEY_LEN,
		password,
		salt,
		sodium.crypto_pwhash_OPSLIMIT_INTERACTIVE,
		sodium.crypto_pwhash_MEMLIMIT_INTERACTIVE,
		sodium.crypto_pwhash_ALG_ARGON2ID13,
	);
}

// --- Keypair generation + privkey wrapping -------------------------------

export interface BootstrappedKeypair {
	publicKey: string; // base64
	encryptedPrivateKey: string; // base64
	encPrivateKeyNonce: string; // base64
	vaultSalt: string; // base64
	encPrivateKeyVersion: 1;
	// Returned to the caller for immediate in-memory use; the caller
	// should NOT persist this.
	plainPrivateKey: Uint8Array;
}

/**
 * Generate a fresh X25519 keypair for a brand-new account (or one being
 * upgraded to v2). Wrap the private key with a vault key derived from
 * the user's password. Returns the bundle to upload to the server plus
 * the unwrapped private key for immediate in-memory use.
 */
export async function bootstrapKeypair(
	password: string,
): Promise<BootstrappedKeypair> {
	await ready();
	const kp = sodium.crypto_box_keypair();
	const salt = sodium.randombytes_buf(sodium.crypto_pwhash_SALTBYTES);
	const vaultKey = await deriveUserVaultKey(
		password,
		sodium.to_base64(salt, sodium.base64_variants.ORIGINAL),
	);
	const nonce = sodium.randombytes_buf(NONCE_LEN);
	const ct = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
		kp.privateKey,
		null,
		null,
		nonce,
		vaultKey,
	);
	// Wipe the derived vault key — never persist it.
	for (let i = 0; i < vaultKey.length; i++) vaultKey[i] = 0;

	return {
		publicKey: sodium.to_base64(kp.publicKey, sodium.base64_variants.ORIGINAL),
		encryptedPrivateKey: sodium.to_base64(
			ct,
			sodium.base64_variants.ORIGINAL,
		),
		encPrivateKeyNonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
		vaultSalt: sodium.to_base64(salt, sodium.base64_variants.ORIGINAL),
		encPrivateKeyVersion: 1,
		plainPrivateKey: kp.privateKey,
	};
}

/**
 * Decrypt the user's private key blob using their password.
 * Returns null on any failure (wrong password, corrupted blob).
 */
export async function unwrapPrivateKey(
	password: string,
	encryptedPrivateKey: string,
	encPrivateKeyNonce: string,
	vaultSalt: string,
): Promise<Uint8Array | null> {
	await ready();
	try {
		const vaultKey = await deriveUserVaultKey(password, vaultSalt);
		const ct = sodium.from_base64(
			encryptedPrivateKey,
			sodium.base64_variants.ORIGINAL,
		);
		const nonce = sodium.from_base64(
			encPrivateKeyNonce,
			sodium.base64_variants.ORIGINAL,
		);
		const pt = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
			null,
			ct,
			null,
			nonce,
			vaultKey,
		);
		for (let i = 0; i < vaultKey.length; i++) vaultKey[i] = 0;
		return pt;
	} catch {
		return null;
	}
}

// --- Platoon master key wrapping ----------------------------------------

/**
 * Generate a fresh 32-byte platoon master key.
 */
export async function generatePlatoonMasterKey(): Promise<Uint8Array> {
	await ready();
	return sodium.randombytes_buf(KEY_LEN);
}

/**
 * Wrap the platoon master key for a specific recipient using their
 * X25519 public key. crypto_box_seal is anonymous (no sender identity)
 * which is fine here — the server tracks who uploaded each share.
 */
export async function wrapForMember(
	platoonKey: Uint8Array,
	memberPublicKeyB64: string,
): Promise<string> {
	await ready();
	const pub = sodium.from_base64(
		memberPublicKeyB64,
		sodium.base64_variants.ORIGINAL,
	);
	const sealed = sodium.crypto_box_seal(platoonKey, pub);
	return sodium.to_base64(sealed, sodium.base64_variants.ORIGINAL);
}

/**
 * Unwrap a platoon master key from a stored share using the caller's
 * keypair. Returns null on failure.
 */
export async function unwrapShare(
	wrappedKeyB64: string,
	myPublicKeyB64: string,
	myPrivateKey: Uint8Array,
): Promise<Uint8Array | null> {
	await ready();
	try {
		const sealed = sodium.from_base64(
			wrappedKeyB64,
			sodium.base64_variants.ORIGINAL,
		);
		const pub = sodium.from_base64(
			myPublicKeyB64,
			sodium.base64_variants.ORIGINAL,
		);
		return sodium.crypto_box_seal_open(sealed, pub, myPrivateKey);
	} catch {
		return null;
	}
}

// --- Content encryption with platoon master key --------------------------

export interface EncryptedV2 {
	message: string; // base64 ciphertext
	encNonce: string; // base64 nonce
	encVersion: 2;
	keyVersion: number;
}

export async function encryptWithPlatoonKey(
	plaintext: string,
	platoonKey: Uint8Array,
	keyVersion: number,
): Promise<EncryptedV2> {
	await ready();
	const nonce = sodium.randombytes_buf(NONCE_LEN);
	const ct = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
		sodium.from_string(plaintext),
		null,
		null,
		nonce,
		platoonKey,
	);
	return {
		message: sodium.to_base64(ct, sodium.base64_variants.ORIGINAL),
		encNonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
		encVersion: 2,
		keyVersion,
	};
}

export async function decryptWithPlatoonKey(
	ciphertextB64: string,
	nonceB64: string,
	platoonKey: Uint8Array | null,
): Promise<string | null> {
	if (!platoonKey) return null;
	await ready();
	try {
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
			platoonKey,
		);
		return sodium.to_string(pt);
	} catch {
		return null;
	}
}

export function wipe(buf: Uint8Array | null) {
	if (!buf) return;
	for (let i = 0; i < buf.length; i++) buf[i] = 0;
}
