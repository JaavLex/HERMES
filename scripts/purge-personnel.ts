/**
 * Retention purge for the Personnel table.
 *
 * Hard-deletes rows that satisfy EITHER of:
 *   - deletedAt is set AND older than ERASURE_GRACE_DAYS (default 30 days).
 *     This is the "soft-delete waiting period" — gives ops a window to
 *     undo accidental deletions before the data is gone.
 *   - retentionUntil has elapsed (the contractual / legal retention
 *     deadline assigned at creation time).
 *
 * Run nightly from cron / a scheduled job:
 *   0 3 * * * cd /var/www/hermes && node dist-server/scripts/purge-personnel.js
 *
 * Emits an ActivityLog row in each affected platoon so the chain reflects
 * the purge.
 */
import { prisma } from '../server/utils/prisma.js';
import { logActivity } from '../server/utils/activityLogger.js';

const GRACE_DAYS = parseInt(process.env.ERASURE_GRACE_DAYS || '30', 10);
const DRY_RUN = process.env.DRY_RUN === '1';

async function main() {
	const now = new Date();
	const graceCutoff = new Date(now.getTime() - GRACE_DAYS * 24 * 60 * 60 * 1000);

	// Candidates: soft-deleted past the grace period OR retention expired.
	const candidates = await prisma.personnel.findMany({
		where: {
			OR: [
				{ deletedAt: { lte: graceCutoff } },
				{ retentionUntil: { lte: now } },
			],
		},
		select: {
			id: true,
			platoonId: true,
			firstName: true,
			lastName: true,
			deletedAt: true,
			retentionUntil: true,
		},
	});

	console.log(
		`[purge-personnel] ${candidates.length} candidate row(s)${DRY_RUN ? ' (dry-run)' : ''}`,
	);

	for (const row of candidates) {
		const reason = row.deletedAt
			? `soft-deleted on ${row.deletedAt.toISOString()}, grace period elapsed`
			: `retention expired on ${row.retentionUntil?.toISOString() ?? 'unknown'}`;

		if (DRY_RUN) {
			console.log(`[purge-personnel] WOULD DELETE ${row.id} (${reason})`);
			continue;
		}

		try {
			await prisma.personnel.delete({ where: { id: row.id } });
			await logActivity({
				platoonId: row.platoonId,
				module: 'PERSONNEL',
				action: 'DELETE',
				entityType: 'Personnel',
				entityId: row.id,
				entityName: `${row.firstName} ${row.lastName}`,
				description: `Retention purge: ${reason}`,
			});
		} catch (e) {
			console.error(`[purge-personnel] FAILED ${row.id}:`, e);
		}
	}

	await prisma.$disconnect();
}

main().catch(err => {
	console.error('[purge-personnel] fatal:', err);
	process.exit(1);
});
