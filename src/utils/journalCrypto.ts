/**
 * Journal-entry E2EE helpers (vault v2 — per-member-wrapped platoon key).
 *
 * The plaintext sensitive fields are serialized as JSON, encrypted with
 * the active platoon master key (XChaCha20-Poly1305), and stored as
 * opaque encPayload + encNonce + keyVersion. Server cannot decrypt.
 *
 * Legacy entries (encVersion=0) keep their plaintext columns and remain
 * readable normally. Vault v1 entries (encVersion=1) are no longer
 * decryptable in this client and render as locked — surface a migration
 * notice to the operator.
 */
import {
	encryptWithPlatoonKey,
	decryptWithPlatoonKey,
} from './memberVault';

export interface JournalSensitiveFields {
	notes?: string | null;
	retrospectivePersonnel?: string | null;
	retrospectiveInstruction?: string | null;
	retrospectiveLogistics?: string | null;
	retrospectiveConduct?: string | null;
	perspectivePersonnel?: string | null;
	perspectiveInstruction?: string | null;
	perspectiveLogistics?: string | null;
	perspectiveConduct?: string | null;
}

export interface JournalEntryWire extends JournalSensitiveFields {
	id?: string;
	date?: string | Date;
	encPayload?: string | null;
	encVersion?: number;
	encNonce?: string | null;
	keyVersion?: number;
	createdAt?: string;
	updatedAt?: string;
}

const SENSITIVE_KEYS: (keyof JournalSensitiveFields)[] = [
	'notes',
	'retrospectivePersonnel',
	'retrospectiveInstruction',
	'retrospectiveLogistics',
	'retrospectiveConduct',
	'perspectivePersonnel',
	'perspectiveInstruction',
	'perspectiveLogistics',
	'perspectiveConduct',
];

/**
 * Build the encrypted-write payload from a populated form object plus
 * the platoon master key. Returns the fields the server route expects:
 * encPayload, encVersion=2, encNonce, keyVersion, plus all plaintext
 * sensitive columns set to null so legacy storage is not also written.
 */
export async function encryptJournalFields(
	fields: JournalSensitiveFields,
	platoonKey: Uint8Array,
	keyVersion: number,
): Promise<
	Pick<JournalEntryWire, 'encPayload' | 'encVersion' | 'encNonce' | 'keyVersion'> &
		JournalSensitiveFields
> {
	const subset: JournalSensitiveFields = {};
	for (const k of SENSITIVE_KEYS) {
		const v = fields[k];
		if (v !== undefined && v !== null && v !== '') subset[k] = v;
	}
	const enc = await encryptWithPlatoonKey(
		JSON.stringify(subset),
		platoonKey,
		keyVersion,
	);
	const out: Pick<
		JournalEntryWire,
		'encPayload' | 'encVersion' | 'encNonce' | 'keyVersion'
	> &
		JournalSensitiveFields = {
		encPayload: enc.message,
		encVersion: enc.encVersion,
		encNonce: enc.encNonce,
		keyVersion: enc.keyVersion,
	};
	for (const k of SENSITIVE_KEYS) out[k] = null;
	return out;
}

/**
 * Take a wire entry and produce a "viewable" entry with sensitive fields
 * filled in from either plaintext columns (legacy) or decrypted payload.
 *
 * Returns:
 *   - viewable: the entry with sensitive fields populated where possible
 *   - locked: true if encVersion>=1 and we couldn't decrypt
 */
export async function decryptJournalEntry(
	entry: JournalEntryWire,
	platoonKey: Uint8Array | null,
): Promise<{ viewable: JournalEntryWire; locked: boolean }> {
	const v = entry.encVersion ?? 0;
	if (v === 0) return { viewable: entry, locked: false };
	if (v !== 2) {
		// v=1 (passphrase vault) is no longer supported by this client.
		return { viewable: entry, locked: true };
	}

	const pt = await decryptWithPlatoonKey(
		entry.encPayload ?? '',
		entry.encNonce ?? '',
		platoonKey,
	);
	if (pt === null) return { viewable: entry, locked: true };
	try {
		const parsed = JSON.parse(pt) as JournalSensitiveFields;
		return { viewable: { ...entry, ...parsed }, locked: false };
	} catch {
		return { viewable: entry, locked: true };
	}
}
