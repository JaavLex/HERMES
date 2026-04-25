/**
 * Client-side WebAuthn helpers. Wraps @simplewebauthn/browser with the
 * fetch calls our API expects.
 */
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';

export async function registerPasskey(name?: string): Promise<void> {
	const optionsResp = await fetch('/api/auth/passkey/register/start', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({}),
	});
	if (!optionsResp.ok) {
		throw new Error('Failed to start passkey registration');
	}
	const options = await optionsResp.json();
	const attestation = await startRegistration({ optionsJSON: options });

	const finishResp = await fetch('/api/auth/passkey/register/finish', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ response: attestation, name }),
	});
	if (!finishResp.ok) {
		const err = await finishResp.json().catch(() => ({}));
		throw new Error(err.error || 'Failed to register passkey');
	}
}

export async function loginWithPasskey(email: string): Promise<unknown> {
	const optionsResp = await fetch('/api/auth/passkey/login/start', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email }),
	});
	if (!optionsResp.ok) {
		throw new Error('Failed to start passkey login');
	}
	const options = await optionsResp.json();
	const assertion = await startAuthentication({ optionsJSON: options });

	const finishResp = await fetch('/api/auth/passkey/login/finish', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ response: assertion }),
	});
	if (!finishResp.ok) {
		const err = await finishResp.json().catch(() => ({}));
		throw new Error(err.error || 'Passkey authentication failed');
	}
	return finishResp.json();
}

export interface PasskeyRecord {
	id: string;
	name: string | null;
	transports: string | null;
	createdAt: string;
	lastUsedAt: string;
}

export async function listPasskeys(): Promise<PasskeyRecord[]> {
	const resp = await fetch('/api/auth/passkey/credentials', {
		credentials: 'include',
	});
	if (!resp.ok) throw new Error('Failed to list passkeys');
	return resp.json();
}

export async function deletePasskey(id: string): Promise<void> {
	const resp = await fetch(`/api/auth/passkey/credentials/${id}`, {
		method: 'DELETE',
		credentials: 'include',
	});
	if (!resp.ok) throw new Error('Failed to delete passkey');
}

export function isPasskeySupported(): boolean {
	return (
		typeof window !== 'undefined' &&
		!!window.PublicKeyCredential &&
		typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ===
			'function'
	);
}
