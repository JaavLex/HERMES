/**
 * Global fetch interceptor — injects the CSRF token on same-origin
 * mutating requests.
 *
 * The server issues a non-httpOnly `csrf` cookie at login. For every
 * POST / PUT / PATCH / DELETE going to our own API, we copy that cookie
 * value into an `X-CSRF-Token` header. The server middleware
 * (`csrfProtect` in `server/utils/csrf.ts`) timing-safe-compares the two
 * and rejects mismatches with HTTP 403 + `code: 'CSRF_FAILED'`.
 *
 * A cross-origin attacker cannot read our cookies (Same-Origin Policy),
 * so they cannot forge the header. `SameSite=strict` already blocks
 * classic cross-site form CSRF; this adds defense against same-site
 * attackers (compromised first-party iframes, sibling subdomains).
 *
 * Wrapping `window.fetch` once at boot avoids modifying every callsite
 * across the SPA.
 */

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const HEADER = 'X-CSRF-Token';

function readCsrfToken(): string | null {
	const m = document.cookie.match(/(?:^|;\s*)csrf=([^;]+)/);
	return m ? decodeURIComponent(m[1]) : null;
}

function isSameOrigin(url: string | URL): boolean {
	if (typeof url === 'string') {
		// Relative path / same origin / our own dev API → always same-origin.
		if (url.startsWith('/')) return true;
		try {
			return new URL(url, window.location.origin).origin === window.location.origin;
		} catch {
			return false;
		}
	}
	return url.origin === window.location.origin;
}

const originalFetch = window.fetch.bind(window);

// Routes that must NOT auto-retry on 401 (would recurse or
// double-issue cookies).
const NO_REFRESH_PATHS = [
	'/api/auth/login',
	'/api/auth/passkey/login',
	'/api/auth/refresh',
	'/api/auth/logout',
	'/api/auth/verify',
	'/api/vault-recovery/',
];

let inflightRefresh: Promise<boolean> | null = null;

function shouldSkipRefresh(url: string): boolean {
	for (const p of NO_REFRESH_PATHS) {
		if (url.includes(p)) return true;
	}
	return false;
}

async function tryRefresh(): Promise<boolean> {
	if (inflightRefresh) return inflightRefresh;
	inflightRefresh = (async () => {
		try {
			const r = await originalFetch('/api/auth/refresh', {
				method: 'POST',
				credentials: 'include',
			});
			return r.ok;
		} catch {
			return false;
		} finally {
			// Clear so subsequent failures get fresh attempts.
			setTimeout(() => {
				inflightRefresh = null;
			}, 0);
		}
	})();
	return inflightRefresh;
}

function buildRequest(
	input: RequestInfo | URL,
	init: RequestInit | undefined,
): { request: Request; method: string; url: string } {
	const url =
		input instanceof Request
			? input.url
			: typeof input === 'string'
				? input
				: input.toString();
	const method = (
		init?.method ?? (input instanceof Request ? input.method : 'GET')
	).toUpperCase();
	const baseHeaders = new Headers(
		init?.headers ?? (input instanceof Request ? input.headers : undefined),
	);
	if (MUTATING.has(method) && isSameOrigin(url)) {
		const token = readCsrfToken();
		if (token && !baseHeaders.has(HEADER)) baseHeaders.set(HEADER, token);
	}
	const request =
		input instanceof Request
			? new Request(input, { ...init, headers: baseHeaders })
			: new Request(url, { ...init, headers: baseHeaders });
	return { request, method, url };
}

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
	const first = buildRequest(input, init);
	const r1 = await originalFetch(first.request);

	// Auto-refresh on 401 once. Skipped for the refresh/login routes
	// themselves to prevent recursion. Only retry idempotent + mutating
	// app requests, not server-initiated streams.
	if (r1.status !== 401 || !isSameOrigin(first.url) || shouldSkipRefresh(first.url)) {
		return r1;
	}
	const refreshed = await tryRefresh();
	if (!refreshed) return r1;
	// Build a fresh Request — the CSRF cookie may have rotated, and the
	// original Request body is single-use.
	const second = buildRequest(input, init);
	return originalFetch(second.request);
};

export {};
