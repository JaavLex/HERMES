import React, { createContext, useContext, useState, useEffect } from 'react';
import { API_ENDPOINTS } from '../config/api';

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

interface AuthContextType {
	user: User | null;
	currentPlatoon: Platoon | null;
	platoons: Platoon[];
	loading: boolean;
	login: (email: string, password: string) => Promise<void>;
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

	const login = async (email: string, password: string) => {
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
		setUser({ ...data.user, role: data.user.role ?? 'USER' });
		setCurrentPlatoon(data.currentPlatoon);
		setPlatoons(data.platoons);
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
