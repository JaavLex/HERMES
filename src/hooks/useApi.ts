import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseApiResult<T> {
	data: T | null;
	loading: boolean;
	error: Error | null;
	refetch: () => Promise<void>;
	setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useApi<T>(
	url: string | null,
	opts?: RequestInit
): UseApiResult<T> {
	const [data, setData] = useState<T | null>(null);
	const [loading, setLoading] = useState<boolean>(!!url);
	const [error, setError] = useState<Error | null>(null);
	const optsRef = useRef(opts);
	optsRef.current = opts;

	const fetchData = useCallback(async () => {
		if (!url) return;
		setLoading(true);
		setError(null);
		try {
			const res = await fetch(url, optsRef.current);
			if (res.status === 401) {
				window.location.href = '/';
				throw new Error('Session expired');
			}
			if (!res.ok) {
				throw new Error(`${res.status} ${res.statusText}`);
			}
			const json = (await res.json()) as T;
			setData(json);
		} catch (e) {
			setError(e instanceof Error ? e : new Error(String(e)));
		} finally {
			setLoading(false);
		}
	}, [url]);

	useEffect(() => {
		fetchData();
	}, [fetchData]);

	return { data, loading, error, refetch: fetchData, setData };
}

export async function apiFetch<T>(url: string, opts?: RequestInit): Promise<T> {
	const res = await fetch(url, {
		headers: { 'Content-Type': 'application/json', ...(opts?.headers || {}) },
		...opts,
	});
	if (res.status === 401) {
		window.location.href = '/';
		throw new Error('Session expired');
	}
	if (!res.ok) {
		let message = `${res.status} ${res.statusText}`;
		try {
			const body = await res.json();
			if (body?.error) message = body.error;
		} catch {
			// ignore
		}
		throw new Error(message);
	}
	if (res.status === 204) return undefined as T;
	return (await res.json()) as T;
}
