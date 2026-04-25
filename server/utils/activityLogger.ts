import crypto from 'node:crypto';
import { prisma } from './prisma.js';

type LogModule =
	| 'MAP'
	| 'ROUTES'
	| 'CONVOY'
	| 'PERSONNEL'
	| 'ORGANIGRAM'
	| 'TRANSPORT'
	| 'ORDERS'
	| 'SUPPLIES'
	| 'JOURNAL'
	| 'CALENDAR'
	| 'RECON';
type LogAction =
	| 'CREATE'
	| 'UPDATE'
	| 'DELETE'
	| 'ASSIGN'
	| 'RELEASE'
	| 'REPAIR_START'
	| 'REPAIR_END'
	| 'GENERATE'
	| 'SAVE'
	| 'BOOK'
	| 'CANCEL_BOOKING';

interface LogParams {
	platoonId: string;
	userId?: string;
	module: LogModule;
	action: LogAction;
	entityType?: string;
	entityId?: string;
	entityName?: string;
	description: string;
	details?: Record<string, unknown>;
}

// Build the canonical, deterministic JSON used as the hashing input.
// Keys are sorted; nulls are preserved. Avoids non-determinism from
// object iteration order or insertion-order surprises.
function canonicalize(value: unknown): string {
	if (value === null || typeof value !== 'object') return JSON.stringify(value);
	if (Array.isArray(value)) {
		return '[' + value.map(canonicalize).join(',') + ']';
	}
	const obj = value as Record<string, unknown>;
	const keys = Object.keys(obj).sort();
	return (
		'{' +
		keys
			.map(k => JSON.stringify(k) + ':' + canonicalize(obj[k]))
			.join(',') +
		'}'
	);
}

function sha256Hex(input: string): string {
	return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Append a tamper-evident entry to the per-platoon activity log.
 *
 * Each entry stores:
 *   - seq: monotonic counter scoped to the platoon
 *   - prevHash: previous entry's entryHash (or "" for genesis)
 *   - entryHash: SHA-256(prevHash || canonical_json({ ...payload, seq, prevHash, timestamp }))
 *
 * Verification: walk the chain in seq order, recompute each entryHash, and
 * confirm prevHash linkage. Any mutation to a historical row breaks the
 * chain at and after the modified row.
 *
 * Logging failures are swallowed (logging must never break the main op),
 * but they are surfaced to stderr so monitoring can alert.
 */
export async function logActivity(params: LogParams): Promise<void> {
	try {
		await prisma.$transaction(async tx => {
			// Lock the latest row for this platoon to serialize concurrent writers.
			// Postgres-only; SQLite does not honor FOR UPDATE but degrades safely.
			const previous = await tx.$queryRaw<
				Array<{ entryHash: string; seq: bigint }>
			>`
				SELECT "entryHash", seq
				FROM "ActivityLog"
				WHERE "platoonId" = ${params.platoonId}
				ORDER BY seq DESC
				LIMIT 1
				FOR UPDATE
			`;

			const prev = previous[0];
			const prevHash = prev?.entryHash ?? '';
			const seq = prev ? prev.seq + 1n : 1n;
			const timestamp = new Date();
			const detailsString = params.details ? JSON.stringify(params.details) : null;

			const payload = {
				platoonId: params.platoonId,
				userId: params.userId ?? null,
				module: params.module,
				action: params.action,
				entityType: params.entityType ?? null,
				entityId: params.entityId ?? null,
				entityName: params.entityName ?? null,
				description: params.description,
				details: detailsString,
				timestamp: timestamp.toISOString(),
				seq: seq.toString(),
				prevHash,
			};
			const entryHash = sha256Hex(prevHash + canonicalize(payload));

			await tx.activityLog.create({
				data: {
					platoonId: params.platoonId,
					userId: params.userId,
					module: params.module,
					action: params.action,
					entityType: params.entityType,
					entityId: params.entityId,
					entityName: params.entityName,
					description: params.description,
					details: detailsString,
					timestamp,
					seq,
					prevHash,
					entryHash,
				},
			});
		});
	} catch (error) {
		console.error('Failed to log activity:', error);
		// Don't throw — logging failures must not break the main operation.
	}
}

/**
 * Verify the integrity of a platoon's activity log chain. Returns the
 * sequence number where the chain breaks, or null if intact.
 *
 * Intended to be called from an admin endpoint or scheduled job, not
 * inline with normal request handling.
 */
export async function verifyActivityLogChain(
	platoonId: string,
): Promise<{ ok: true } | { ok: false; brokenAtSeq: bigint }> {
	const rows = await prisma.activityLog.findMany({
		where: { platoonId },
		orderBy: { seq: 'asc' },
	});
	let prevHash = '';
	for (const row of rows) {
		const payload = {
			platoonId: row.platoonId,
			userId: row.userId ?? null,
			module: row.module,
			action: row.action,
			entityType: row.entityType ?? null,
			entityId: row.entityId ?? null,
			entityName: row.entityName ?? null,
			description: row.description,
			details: row.details ?? null,
			timestamp: row.timestamp.toISOString(),
			seq: row.seq.toString(),
			prevHash: row.prevHash,
		};
		const expected = sha256Hex(prevHash + canonicalize(payload));
		if (row.prevHash !== prevHash || row.entryHash !== expected) {
			return { ok: false, brokenAtSeq: row.seq };
		}
		prevHash = row.entryHash;
	}
	return { ok: true };
}

export default logActivity;
