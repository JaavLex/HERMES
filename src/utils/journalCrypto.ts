/**
 * Journal-entry E2EE helpers.
 *
 * The plaintext sensitive fields are serialized as JSON, encrypted with
 * the platoon vault key (XChaCha20-Poly1305), and stored as opaque
 * encPayload + encNonce. Server cannot decrypt.
 *
 * Legacy entries (encVersion=0) keep their plaintext columns and remain
 * readable normally.
 */
import { encryptMessage, decryptMessage } from './vaultCrypto';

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
 * Build the encrypted-write payload from a populated form object plus the
 * vault key. Returns the fields the server route expects: encPayload,
 * encVersion, encNonce, plus all plaintext sensitive columns set to null
 * so legacy storage is not also written.
 */
export async function encryptJournalFields(
	fields: JournalSensitiveFields,
	key: Uint8Array,
): Promise<Pick<JournalEntryWire, 'encPayload' | 'encVersion' | 'encNonce'> &
	JournalSensitiveFields> {
	const subset: JournalSensitiveFields = {};
	for (const k of SENSITIVE_KEYS) {
		const v = fields[k];
		if (v !== undefined && v !== null && v !== '') subset[k] = v;
	}
	const enc = await encryptMessage(JSON.stringify(subset), key);
	const out: Pick<JournalEntryWire, 'encPayload' | 'encVersion' | 'encNonce'> &
		JournalSensitiveFields = {
		encPayload: enc.message,
		encVersion: enc.encVersion,
		encNonce: enc.encNonce,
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
	key: Uint8Array | null,
): Promise<{ viewable: JournalEntryWire; locked: boolean }> {
	const v = entry.encVersion ?? 0;
	if (v === 0) return { viewable: entry, locked: false };

	const pt = await decryptMessage(
		entry.encPayload ?? '',
		entry.encNonce ?? null,
		v,
		key,
	);
	if (pt === null) {
		return { viewable: entry, locked: true };
	}
	try {
		const parsed = JSON.parse(pt) as JournalSensitiveFields;
		return { viewable: { ...entry, ...parsed }, locked: false };
	} catch {
		return { viewable: entry, locked: true };
	}
}
