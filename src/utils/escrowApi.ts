/**
 * Server-side helpers for vault-escrow operations.
 */
import { buildEscrowPackage } from './escrow';

export async function setupEscrow(
	privateKey: Uint8Array,
	threshold: number,
	shardCount: number,
): Promise<{ shards: string[] }> {
	const pkg = await buildEscrowPackage(privateKey, threshold, shardCount);
	const r = await fetch('/api/vault/me/escrow', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			recoveryBlob: pkg.recoveryBlob,
			recoveryNonce: pkg.recoveryNonce,
			threshold,
			shardCount,
		}),
	});
	if (!r.ok) {
		const err = await r.json().catch(() => ({}));
		throw new Error(err.error || 'Failed to register escrow');
	}
	return { shards: pkg.shards };
}

export async function clearEscrow(): Promise<void> {
	const r = await fetch('/api/vault/me/escrow', {
		method: 'DELETE',
		credentials: 'include',
	});
	if (!r.ok) throw new Error('Failed to clear escrow');
}

export async function lookupRecovery(email: string): Promise<{
	recoveryBlob: string;
	recoveryNonce: string;
	threshold: number;
	shardCount: number;
	vaultSalt: string;
}> {
	const r = await fetch('/api/vault-recovery/lookup', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email }),
	});
	if (!r.ok) {
		const err = await r.json().catch(() => ({}));
		throw new Error(err.error || 'No recovery package found');
	}
	return r.json();
}
