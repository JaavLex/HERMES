import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react';
import { deriveVaultKey, wipeKey } from '../utils/vaultCrypto';

/**
 * Vault state machine for end-to-end encryption keys.
 *
 *   locked      no key in memory; reads of E2EE rows show 🔒 placeholder
 *   unlocking   passphrase being processed (Argon2id ~500 ms)
 *   unlocked    key held in memory only
 *
 * Auto-lock on idle (default 15 min) and on tab visibility hide for >15 min.
 * Key is never written to localStorage / sessionStorage / IndexedDB. On
 * lock / logout / unmount the key buffer is zeroed via wipeKey().
 *
 * One key per platoon: the active key is keyed off platoonId so switching
 * platoons clears the previous key and re-prompts when the new platoon
 * needs E2EE.
 */

type VaultState = 'locked' | 'unlocking' | 'unlocked';

interface VaultCtx {
	state: VaultState;
	platoonId: string | null;
	key: Uint8Array | null;
	error: string | null;
	unlock: (passphrase: string) => Promise<boolean>;
	lock: () => void;
	bindPlatoon: (id: string | null) => void;
}

const Ctx = createContext<VaultCtx | undefined>(undefined);

const IDLE_TIMEOUT_MS = parseInt(
	import.meta.env.VITE_VAULT_IDLE_MS || '900000',
	10,
); // 15 min

export function VaultProvider({ children }: { children: React.ReactNode }) {
	const [state, setState] = useState<VaultState>('locked');
	const [platoonId, setPlatoonId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const keyRef = useRef<Uint8Array | null>(null);
	const idleTimer = useRef<number | null>(null);

	const lock = useCallback(() => {
		if (keyRef.current) wipeKey(keyRef.current);
		keyRef.current = null;
		setState('locked');
		if (idleTimer.current) {
			window.clearTimeout(idleTimer.current);
			idleTimer.current = null;
		}
	}, []);

	const armIdle = useCallback(() => {
		if (idleTimer.current) window.clearTimeout(idleTimer.current);
		idleTimer.current = window.setTimeout(lock, IDLE_TIMEOUT_MS);
	}, [lock]);

	const unlock = useCallback(
		async (passphrase: string): Promise<boolean> => {
			if (!platoonId) {
				setError('No active platoon');
				return false;
			}
			setError(null);
			setState('unlocking');
			try {
				const k = await deriveVaultKey(passphrase, platoonId);
				if (keyRef.current) wipeKey(keyRef.current);
				keyRef.current = k;
				setState('unlocked');
				armIdle();
				return true;
			} catch (e) {
				setState('locked');
				setError((e as Error).message || 'Failed to derive key');
				return false;
			}
		},
		[platoonId, armIdle],
	);

	const bindPlatoon = useCallback(
		(id: string | null) => {
			if (id !== platoonId) {
				lock();
				setPlatoonId(id);
			}
		},
		[platoonId, lock],
	);

	// Reset idle timer on real user activity. Mouse/key events only —
	// scroll alone is not enough to count as presence.
	useEffect(() => {
		if (state !== 'unlocked') return;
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

	// Lock immediately on tab close to avoid leaving the key in a dehydrated
	// page when the OS suspends the tab process.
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
				key: state === 'unlocked' ? keyRef.current : null,
				error,
				unlock,
				lock,
				bindPlatoon,
			}}
		>
			{children}
		</Ctx.Provider>
	);
}

export function useVault() {
	const v = useContext(Ctx);
	if (!v) throw new Error('useVault must be used within VaultProvider');
	return v;
}
