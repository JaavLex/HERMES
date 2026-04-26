import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../config/api';
import { useMemberVault } from './MemberVaultContext';

interface Platoon {
	id: string;
	name: string;
	inviteCode: string;
	isOwner: boolean;
}

interface User {
	id: string;
	email: string;
	firstName: string;
	lastName: string;
	role: 'USER' | 'ADMIN';
}

interface TotpStep {
	requiresTotp: true;
	totpToken: string;
}

interface AuthContextType {
	user: User | null;
	currentPlatoon: Platoon | null;
	platoons: Platoon[];
	loading: boolean;
	/** Returns a step descriptor when TOTP is required, otherwise null on full success. */
	login: (email: string, password: string) => Promise<TotpStep | null>;
	/** Complete a TOTP-gated login. Either `code` (6-digit) or `recoveryCode`. */
	loginCompleteTotp: (
		totpToken: string,
		password: string,
		input: { code?: string; recoveryCode?: string },
	) => Promise<void>;
	register: (data: RegisterData) => Promise<void>;
	logout: () => Promise<void>;
	switchPlatoon: (platoonId: string) => Promise<void>;
	joinPlatoon: (inviteCode: string) => Promise<void>;
	createPlatoon: (platoonName: string) => Promise<void>;
	refreshPlatoons: () => Promise<void>;
}

interface RegisterData {
	email: string;
	password: string;
	firstName: string;
	lastName: string;
	mode: 'create' | 'join';
	platoonName?: string;
	inviteCode?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [currentPlatoon, setCurrentPlatoon] = useState<Platoon | null>(null);
	const [platoons, setPlatoons] = useState<Platoon[]>([]);
	const [loading, setLoading] = useState(true);
	// Keep a reference to the member vault so login can bootstrap or
	// unlock the user's keypair using the password they just entered.
	const vault = useMemberVault();

	// Verify token on mount
	useEffect(() => {
		verifyToken();
	}, []);

	const verifyToken = async () => {
		try {
			const response = await fetch(API_ENDPOINTS.auth.verify, {
				credentials: 'include',
			});

			if (response.ok) {
				const data = await response.json();
				setUser({ ...data.user, role: data.user.role ?? 'USER' });
				setCurrentPlatoon(data.currentPlatoon);
				setPlatoons(data.platoons);
			}
		} catch (error) {
			console.error('Token verification failed:', error);
		} finally {
			setLoading(false);
		}
	};

	const finishLoginSession = async (data: {
		user: User;
		currentPlatoon: Platoon | null;
		platoons: Platoon[];
	}, password: string) => {
		setUser({ ...data.user, role: data.user.role ?? 'USER' });
		setCurrentPlatoon(data.currentPlatoon);
		setPlatoons(data.platoons);
		try {
			await vault.unlockWithPassword(password);
			if (data.currentPlatoon?.id) {
				await vault.bindPlatoon(data.currentPlatoon.id);
			}
		} catch (e) {
			console.warn('Vault unlock failed:', e);
		}
	};

	const login = async (
		email: string,
		password: string,
	): Promise<TotpStep | null> => {
		const response = await fetch(API_ENDPOINTS.auth.login, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify({ email, password }),
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || 'Login failed');
		}

		const data = await response.json();
		if (data?.requiresTotp && data?.totpToken) {
			return { requiresTotp: true, totpToken: data.totpToken };
		}
		await finishLoginSession(data, password);
		return null;
	};

	const loginCompleteTotp = async (
		totpToken: string,
		password: string,
		input: { code?: string; recoveryCode?: string },
	) => {
		const response = await fetch('/api/auth/login/totp', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify({ totpToken, ...input }),
		});
		if (!response.ok) {
			const error = await response.json().catch(() => ({}));
			throw new Error(error.error || 'TOTP verification failed');
		}
		const data = await response.json();
		await finishLoginSession(data, password);
	};

	const register = async (registerData: RegisterData) => {
		const response = await fetch(API_ENDPOINTS.auth.register, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify(registerData),
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || 'Registration failed');
		}

		const data = await response.json();
		setUser({ ...data.user, role: data.user.role ?? 'USER' });
		setCurrentPlatoon(data.currentPlatoon);
		setPlatoons(data.platoons);
	};

	const switchPlatoon = async (platoonId: string) => {
		const response = await fetch(API_ENDPOINTS.auth.switchPlatoon, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify({ platoonId }),
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || 'Failed to switch platoon');
		}

		const data = await response.json();
		setCurrentPlatoon(data.currentPlatoon);
		// Re-bind the vault to the newly active platoon. The page reload
		// below will rerun this anyway, but we update state in case the
		// reload is suppressed.
		try {
			await vault.bindPlatoon(platoonId);
		} catch {
			/* non-fatal */
		}

		// Refresh page to load new platoon data
		window.location.reload();
	};

	const joinPlatoon = async (inviteCode: string) => {
		const response = await fetch(API_ENDPOINTS.auth.joinPlatoon, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify({ inviteCode }),
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || 'Failed to join platoon');
		}

		const data = await response.json();
		setPlatoons([...platoons, data.platoon]);
	};

	const createPlatoon = async (platoonName: string) => {
		const response = await fetch(API_ENDPOINTS.auth.createPlatoon, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			credentials: 'include',
			body: JSON.stringify({ platoonName }),
		});

		if (!response.ok) {
			const error = await response.json();
			throw new Error(error.error || 'Failed to create platoon');
		}

		const data = await response.json();
		setPlatoons([...platoons, data.platoon]);
	};

	const refreshPlatoons = async () => {
		const response = await fetch(API_ENDPOINTS.auth.platoons, {
			credentials: 'include',
		});

		if (response.ok) {
			const data = await response.json();
			setPlatoons(data.platoons);
		}
	};

	const logout = async () => {
		await fetch(API_ENDPOINTS.auth.logout, {
			method: 'POST',
			credentials: 'include',
		});
		// Wipe in-memory key material before clearing user state.
		vault.lock();
		setUser(null);
		setCurrentPlatoon(null);
		setPlatoons([]);
	};

	return (
		<AuthContext.Provider
			value={{
				user,
				currentPlatoon,
				platoons,
				loading,
				login,
				loginCompleteTotp,
				register,
				logout,
				switchPlatoon,
				joinPlatoon,
				createPlatoon,
				refreshPlatoons,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (!context) {
		throw new Error('useAuth must be used within AuthProvider');
	}
	return context;
}

export function useIsAdmin(): boolean {
	const { user } = useAuth();
	return user?.role === 'ADMIN';
}
