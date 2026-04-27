/**
 * Logistical-order notes E2EE.
 *
 * Only the free-text `notes` field is encrypted. Structured fields
 * (status, items, person-in-charge name/rank) stay plaintext so the
 * server can sort, filter, and aggregate orders.
 */
import {
	encryptWithPlatoonKey,
	decryptWithPlatoonKey,
} from './memberVault';

export async function encryptOrderNotes(
	notes: string | null | undefined,
	platoonKey: Uint8Array,
	keyVersion: number,
): Promise<{
	encNotes: string;
	encVersion: 2;
	encNonce: string;
	keyVersion: number;
}> {
	const enc = await encryptWithPlatoonKey(
		notes ?? '',
		platoonKey,
		keyVersion,
	);
	return {
		encNotes: enc.message,
		encVersion: 2,
		encNonce: enc.encNonce,
		keyVersion: enc.keyVersion,
	};
}

export async function decryptOrderNotes(
	row: {
		notes?: string | null;
		encNotes?: string | null;
		encVersion?: number;
		encNonce?: string | null;
	},
	platoonKey: Uint8Array | null,
): Promise<{ notes: string | null; locked: boolean }> {
	const v = row.encVersion ?? 0;
	if (v === 0) return { notes: row.notes ?? null, locked: false };
	if (v !== 2) return { notes: null, locked: true };
	const pt = await decryptWithPlatoonKey(
		row.encNotes ?? '',
		row.encNonce ?? '',
		platoonKey,
	);
	if (pt === null) return { notes: null, locked: true };
	return { notes: pt, locked: false };
}
