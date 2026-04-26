/**
 * Password policy + HIBP "Pwned Passwords" range API check.
 *
 * The range API is k-anonymous: we send only the first 5 hex chars of the
 * SHA-1 of the password. The server returns ~500 hash suffixes that share
 * that prefix, and we look for ours locally. The full password never
 * leaves the process.
 *
 * Behaviour:
 *   - HIBP_DISABLE=1     skip the range query entirely (dev / offline /
 *                        air-gapped deploys).
 *   - HIBP_FAIL_OPEN=1   on network error, allow the password through with
 *                        a warning to stderr. Default is fail-closed:
 *                        password set is rejected if HIBP can't be reached.
 *
 * Thresholds and rules can be tuned via env without code changes.
 */
import crypto from 'node:crypto';

const MIN_LEN = parseInt(process.env.PASSWORD_MIN_LEN || '12', 10);
const HIBP_THRESHOLD = parseInt(process.env.HIBP_BREACH_THRESHOLD || '1', 10);
const HIBP_DISABLED = process.env.HIBP_DISABLE === '1';
const HIBP_FAIL_OPEN = process.env.HIBP_FAIL_OPEN === '1';
const HIBP_TIMEOUT_MS = parseInt(process.env.HIBP_TIMEOUT_MS || '3000', 10);

export class PasswordPolicyError extends Error {
	code: 'TOO_SHORT' | 'PWNED' | 'HIBP_UNREACHABLE';
	constructor(code: PasswordPolicyError['code'], message: string) {
		super(message);
		this.code = code;
	}
}

function sha1Hex(s: string): string {
	return crypto.createHash('sha1').update(s, 'utf8').digest('hex').toUpperCase();
}

/**
 * Query the HIBP "Pwned Passwords" range endpoint and return how many
 * times the given password has been seen across known breaches.
 * Returns 0 if not present in the corpus.
 */
export async function pwnedCount(password: string): Promise<number> {
	if (HIBP_DISABLED) return 0;
	const hash = sha1Hex(password);
	const prefix = hash.slice(0, 5);
	const suffix = hash.slice(5);

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), HIBP_TIMEOUT_MS);
	try {
		const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
			signal: controller.signal,
			headers: {
				// Setting Add-Padding=true causes HIBP to return a randomized
				// number of records, hiding the true count via traffic
				// analysis. Costless on our side.
				'Add-Padding': 'true',
				'User-Agent': 'HERMES-PasswordPolicy',
			},
		});
		if (!res.ok) {
			throw new PasswordPolicyError(
				'HIBP_UNREACHABLE',
				`HIBP returned HTTP ${res.status}`,
			);
		}
		const body = await res.text();
		for (const line of body.split('\n')) {
			const [s, c] = line.trim().split(':');
			if (s === suffix) return parseInt(c, 10) || 0;
		}
		return 0;
	} finally {
		clearTimeout(timer);
	}
}

/**
 * Enforce HERMES password policy. Throws PasswordPolicyError on any
 * violation. Caller should map the error to a 400 response.
 *
 * @param password   The proposed plaintext password.
 * @param context    Optional context for log lines (e.g. "admin-create").
 */
export async function enforcePasswordPolicy(
	password: string,
	context = 'unspecified',
): Promise<void> {
	if (typeof password !== 'string' || password.length < MIN_LEN) {
		throw new PasswordPolicyError(
			'TOO_SHORT',
			`Password must be at least ${MIN_LEN} characters.`,
		);
	}

	let count = 0;
	try {
		count = await pwnedCount(password);
	} catch (err) {
		if (err instanceof PasswordPolicyError) {
			if (HIBP_FAIL_OPEN) {
				console.warn(
					`[passwordPolicy:${context}] HIBP unreachable, fail-open: ${err.message}`,
				);
				return;
			}
			throw err;
		}
		// Network/abort errors land here.
		if (HIBP_FAIL_OPEN) {
			console.warn(
				`[passwordPolicy:${context}] HIBP unreachable, fail-open: ${(err as Error).message}`,
			);
			return;
		}
		throw new PasswordPolicyError(
			'HIBP_UNREACHABLE',
			`Could not verify password against breach corpus: ${(err as Error).message}`,
		);
	}

	if (count >= HIBP_THRESHOLD) {
		throw new PasswordPolicyError(
			'PWNED',
			`This password has appeared in ${count} known data breach(es). Choose a different password.`,
		);
	}
}
