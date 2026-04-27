/**
 * Postgres RLS helper.
 *
 * Wraps a Prisma operation in a transaction with
 *   SET LOCAL app.platoon_id = '<id>'
 * so the active row-level-security policy enforces tenant isolation at
 * the database layer, not just the application's `where` clause.
 *
 * Routes that opt into RLS use this helper instead of calling `prisma`
 * directly. Routes that have not been migrated keep working because the
 * policy treats an unset GUC as permissive (see prisma/sql/enable-rls.sql).
 *
 * Cost: one extra round-trip to BEGIN/SET LOCAL/COMMIT per request.
 * Negligible compared to round-trips saved by Prisma's pooling.
 *
 * Usage:
 *   const result = await withPlatoonContext(req, tx =>
 *     tx.journalEntry.findMany({ where: { platoonId: getPlatoonId(req) } })
 *   );
 *
 * The `where: { platoonId }` clause is still recommended — it allows
 * Prisma to use indexes and acts as belt-and-braces. RLS is the safety
 * net, not a replacement for explicit filtering.
 */
import { Prisma } from '@prisma/client';
import { prisma } from './prisma.js';
import { getPlatoonId, type AuthRequest } from './auth.js';

type Tx = Prisma.TransactionClient;

export async function withPlatoonContext<T>(
	req: AuthRequest,
	fn: (tx: Tx) => Promise<T>,
): Promise<T> {
	const platoonId = getPlatoonId(req);
	return prisma.$transaction(async tx => {
		// SET LOCAL only takes effect inside a transaction; it expires when
		// the transaction commits or rolls back. Using $executeRawUnsafe
		// because Prisma's $executeRaw escapes parameters as values, but
		// SET LOCAL needs a literal in the SQL text. The platoonId comes
		// from a verified JWT and is a cuid (alphanumeric), so it is safe;
		// we additionally validate the shape here.
		if (!/^[a-zA-Z0-9_-]{8,128}$/.test(platoonId)) {
			throw new Error('Invalid platoonId for RLS context');
		}
		await tx.$executeRawUnsafe(`SET LOCAL app.platoon_id = '${platoonId}'`);
		return fn(tx);
	});
}

/**
 * Variant for ops that legitimately span platoons (e.g. admin tools).
 * Explicitly clears the GUC; the permissive default policy then allows
 * cross-tenant reads. Should be used sparingly and only behind admin
 * authentication.
 */
export async function withoutPlatoonContext<T>(
	fn: (tx: Tx) => Promise<T>,
): Promise<T> {
	return prisma.$transaction(async tx => {
		await tx.$executeRawUnsafe(`SET LOCAL app.platoon_id = ''`);
		return fn(tx);
	});
}
