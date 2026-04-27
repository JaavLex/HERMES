import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react';
import {
	bootstrapKeypair,
	unwrapPrivateKey,
	unwrapShare,
	wipe,
} from '../utils/memberVault';

/**
 * Per-member vault state machine.
 *
 *   locked         no platoon master key in memory
 *   unlocking      bootstrapping or unwrapping in progress
 *   unlocked       master key cached for the current platoon at a
 *                  specific keyVersion
 *   uninitialized  the active platoon has not yet enabled E2EE; reads
 *                  fall through to plaintext or v1 paths
 *
 * Lifecycle:
 *   - On login, AuthContext calls `unlockWithPassword(password)` which:
 *       - bootstraps a keypair on first ever use, OR
 *       - unwraps the existing private key blob.
 *     Then for the active platoon it fetches the current key share and
 *     unwraps the platoon master key.
 *   - On platoon switch, AuthContext calls `bindPlatoon(newId)` which
 *     locks the previous master key and unlocks the new one if a share
 *     exists for the caller.
 *   - 15 min idle → lock. `pagehide` → lock immediately.
 *
 * Keys are held in useRef and zeroed via wipe() on every lock.
 */

type State = 'locked' | 'unlocking' | 'unlocked' | 'uninitialized';

interface VaultV2Ctx {
	state: State;
	platoonId: string | null;
	keyVersion: number; // 0 when uninitialized/locked
	platoonKey: Uint8Array | null;
	// Caller's identity keypair (in memory). publicKey is base64.
	publicKey: string | null;
	privateKey: Uint8Array | null;
	error: string | null;

	/** Establish or rebuild the keypair using the user's password. */
	unlockWithPassword: (password: string) => Promise<boolean>;
	/** Bind to a platoon and unlock its master key (if a share exists). */
	bindPlatoon: (id: string | null) => Promise<void>;
	/** Lock everything. */
	lock: () => void;
	/** Refresh the active platoon's key (e.g. after rotation). */
	refresh: () => Promise<void>;
}

const Ctx = createContext<VaultV2Ctx | undefined>(undefined);

const IDLE_TIMEOUT_MS = parseInt(
	import.meta.env.VITE_VAULT_IDLE_MS || '900000',
	10,
);

interface BootstrapBundle {
	hasKeypair: boolean;
	publicKey: string | null;
	encryptedPrivateKey: string | null;
	encPrivateKeyNonce: string | null;
	vaultSalt: string | null;
	encPrivateKeyVersion: number;
}

async function fetchMyVault(): Promise<BootstrapBundle | null> {
	const r = await fetch('/api/vault/me', { credentials: 'include' });
	if (!r.ok) return null;
	return r.json();
}

async function uploadBootstrap(b: {
	publicKey: string;
	encryptedPrivateKey: string;
	encPrivateKeyNonce: string;
	vaultSalt: string;
	encPrivateKeyVersion: number;
}): Promise<boolean> {
	const r = await fetch('/api/vault/me/bootstrap', {
		method: 'POST',
		credentials: 'include',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(b),
	});
	return r.ok;
}

interface ShareResponse {
	initialized: boolean;
	currentKeyVersion: number;
	share?: { keyVersion: number; wrappedKey: string; createdAt: string } | null;
}

async function fetchPlatoonShare(
	platoonId: string,
): Promise<ShareResponse | null> {
	const r = await fetch(`/api/vault/platoons/${platoonId}/share`, {
		credentials: 'include',
	});
	if (!r.ok) return null;
	return r.json();
}

export function MemberVaultProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const [state, setState] = useState<State>('locked');
	const [platoonId, setPlatoonId] = useState<string | null>(null);
	const [keyVersion, setKeyVersion] = useState(0);
	const [publicKey, setPublicKey] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const platoonKeyRef = useRef<Uint8Array | null>(null);
	const privateKeyRef = useRef<Uint8Array | null>(null);
	const idleTimer = useRef<number | null>(null);

	const lock = useCallback(() => {
		wipe(platoonKeyRef.current);
		wipe(privateKeyRef.current);
		platoonKeyRef.current = null;
		privateKeyRef.current = null;
		setState('locked');
		setKeyVersion(0);
		if (idleTimer.current) {
			window.clearTimeout(idleTimer.current);
			idleTimer.current = null;
		}
	}, []);

	const armIdle = useCallback(() => {
		if (idleTimer.current) window.clearTimeout(idleTimer.current);
		idleTimer.current = window.setTimeout(lock, IDLE_TIMEOUT_MS);
	}, [lock]);

	const unlockWithPassword = useCallback(
		async (password: string): Promise<boolean> => {
			setError(null);
			setState('unlocking');
			try {
				const me = await fetchMyVault();
				if (!me) throw new Error('Failed to fetch vault state');

				let priv: Uint8Array | null = null;
				if (!me.hasKeypair) {
					const boot = await bootstrapKeypair(password);
					const ok = await uploadBootstrap({
						publicKey: boot.publicKey,
						encryptedPrivateKey: boot.encryptedPrivateKey,
						encPrivateKeyNonce: boot.encPrivateKeyNonce,
						vaultSalt: boot.vaultSalt,
						encPrivateKeyVersion: boot.encPrivateKeyVersion,
					});
					if (!ok) throw new Error('Failed to register keypair');
					priv = boot.plainPrivateKey;
					setPublicKey(boot.publicKey);
				} else {
					priv = await unwrapPrivateKey(
						password,
						me.encryptedPrivateKey!,
						me.encPrivateKeyNonce!,
						me.vaultSalt!,
					);
					if (!priv) {
						throw new Error('Wrong password — could not unwrap key');
					}
					setPublicKey(me.publicKey);
				}

				wipe(privateKeyRef.current);
				privateKeyRef.current = priv;
				setState('uninitialized');
				armIdle();
				return true;
			} catch (e) {
				setError((e as Error).message);
				setState('locked');
				return false;
			}
		},
		[armIdle],
	);

	const bindPlatoon = useCallback(
		async (id: string | null): Promise<void> => {
			// Switching platoons always re-evaluates the active master key.
			wipe(platoonKeyRef.current);
			platoonKeyRef.current = null;
			setKeyVersion(0);
			setPlatoonId(id);

			if (!id) {
				setState(privateKeyRef.current ? 'uninitialized' : 'locked');
				return;
			}
			if (!privateKeyRef.current || !publicKey) {
				// User has no keypair unlocked; stay locked. Caller should
				// trigger unlockWithPassword before bindPlatoon.
				setState('locked');
				return;
			}

			const share = await fetchPlatoonShare(id);
			if (!share || !share.initialized || !share.share) {
				setState('uninitialized');
				return;
			}
			const masterKey = await unwrapShare(
				share.share.wrappedKey,
				publicKey,
				privateKeyRef.current,
			);
			if (!masterKey) {
				setError('Could not unwrap platoon key — share may be invalid');
				setState('uninitialized');
				return;
			}
			platoonKeyRef.current = masterKey;
			setKeyVersion(share.currentKeyVersion);
			setState('unlocked');
			armIdle();
		},
		[publicKey, armIdle],
	);

	const refresh = useCallback(async () => {
		if (platoonId) await bindPlatoon(platoonId);
	}, [platoonId, bindPlatoon]);

	// Activity-based idle reset (only meaningful while unlocked).
	useEffect(() => {
		if (state !== 'unlocked' && state !== 'uninitialized') return;
		const onActivity = () => armIdle();
		window.addEventListener('keydown', onActivity);
		window.addEventListener('mousedown', onActivity);
		window.addEventListener('touchstart', onActivity);
		return () => {
			window.removeEventListener('keydown', onActivity);
			window.removeEventListener('mousedown', onActivity);
			window.removeEventListener('touchstart', onActivity);
		};
	}, [state, armIdle]);

	useEffect(() => {
		const onUnload = () => lock();
		window.addEventListener('pagehide', onUnload);
		return () => window.removeEventListener('pagehide', onUnload);
	}, [lock]);

	return (
		<Ctx.Provider
			value={{
				state,
				platoonId,
				keyVersion,
				platoonKey: state === 'unlocked' ? platoonKeyRef.current : null,
				publicKey,
				privateKey: privateKeyRef.current,
				error,
				unlockWithPassword,
				bindPlatoon,
				lock,
				refresh,
			}}
		>
			{children}
		</Ctx.Provider>
	);
}

export function useMemberVault() {
	const v = useContext(Ctx);
	if (!v) throw new Error('useMemberVault must be used within MemberVaultProvider');
	return v;
}
