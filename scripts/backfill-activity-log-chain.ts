/**
 * Backfill ActivityLog hash chain for rows created before the chain was
 * introduced. Safe to run multiple times: rows already in a valid chain
 * are skipped (their entryHash is non-empty and recomputes to the same
 * value).
 *
 * Usage: tsx scripts/backfill-activity-log-chain.ts
 *
 * After this runs, every platoon's chain starts from seq=1 in timestamp
 * order, with prevHash="" for the genesis row. Subsequent writes via
 * logActivity() will append to the chain normally.
 */
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
const sha256Hex = (s: string) =>
	crypto.createHash('sha256').update(s).digest('hex');

async function main() {
	const platoonIds = (
		await prisma.platoon.findMany({ select: { id: true } })
	).map(p => p.id);

	let totalBackfilled = 0;
	for (const platoonId of platoonIds) {
		const rows = await prisma.activityLog.findMany({
			where: { platoonId },
			orderBy: [{ timestamp: 'asc' }, { id: 'asc' }],
		});

		let prevHash = '';
		let seq = 0n;
		for (const row of rows) {
			seq += 1n;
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
				seq: seq.toString(),
				prevHash,
			};
			const entryHash = sha256Hex(prevHash + canonicalize(payload));

			if (
				row.seq !== seq ||
				row.prevHash !== prevHash ||
				row.entryHash !== entryHash
			) {
				await prisma.activityLog.update({
					where: { id: row.id },
					data: { seq, prevHash, entryHash },
				});
				totalBackfilled += 1;
			}
			prevHash = entryHash;
		}
		console.log(`platoon ${platoonId}: ${rows.length} rows`);
	}
	console.log(`done — ${totalBackfilled} rows updated across ${platoonIds.length} platoons`);
}

main()
	.catch(err => {
		console.error(err);
		process.exit(1);
	})
	.finally(() => prisma.$disconnect());
