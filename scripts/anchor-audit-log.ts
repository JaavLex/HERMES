/**
 * External anchoring of the per-platoon ActivityLog hash chain.
 *
 * What this does:
 *   For each platoon with audit-log activity, read the latest seq + entryHash
 *   and produce a signed snapshot:
 *     {
 *       platoonId, seq, entryHash, signedAt,
 *       signature: ed25519(signing-key, JSON.stringify(snapshot-without-sig))
 *     }
 *   Snapshots are written to AUDIT_ANCHOR_DIR with one file per run, plus
 *   appended to a single `manifest.jsonl` for grep-friendliness.
 *
 * Why:
 *   The chain itself is tamper-evident (any historical row mutation breaks
 *   the chain at and after that point). But an attacker with DB write
 *   access can rewrite the WHOLE chain — recompute every entryHash from
 *   forged contents — and the system has no internal way to notice. An
 *   externally stored signature of the chain head proves what the chain
 *   "looked like" at signing time. Distribute the signed manifest to a
 *   write-once medium (S3 Object Lock, immudb, a printed strip in a safe,
 *   etc.) and you can later detect any rewrite that happens AFTER signing.
 *
 * Where it runs:
 *   Cron, ideally daily. Reuses the print-signing ed25519 keypair so no
 *   second key needs to be managed.
 *
 *     0 23 * * * cd /var/www/hermes && node dist-server/scripts/anchor-audit-log.js
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../server/utils/prisma.js';

const ANCHOR_DIR =
	process.env.AUDIT_ANCHOR_DIR ||
	path.resolve(process.cwd(), 'data', 'audit-anchors');

// We borrow the print-signing key. If the operator wants to keep audit
// anchoring on a different key, set AUDIT_ANCHOR_KEY_PATH.
const KEY_PATH =
	process.env.AUDIT_ANCHOR_KEY_PATH ||
	process.env.PRINT_SIGNING_KEY_PATH ||
	path.resolve(process.cwd(), 'data', 'print-signing.key');

function loadOrCreateKey(): { privateKey: crypto.KeyObject; publicKey: crypto.KeyObject } {
	if (fs.existsSync(KEY_PATH)) {
		const pem = fs.readFileSync(KEY_PATH, 'utf-8');
		const privateKey = crypto.createPrivateKey({ key: pem, format: 'pem' });
		return { privateKey, publicKey: crypto.createPublicKey(privateKey) };
	}
	const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
	fs.mkdirSync(path.dirname(KEY_PATH), { recursive: true });
	fs.writeFileSync(
		KEY_PATH,
		(privateKey.export({ format: 'pem', type: 'pkcs8' }) as string),
		{ mode: 0o600 },
	);
	return { privateKey, publicKey };
}

interface Snapshot {
	platoonId: string;
	seq: string;
	entryHash: string;
	rowCount: number;
	signedAt: string;
}

async function buildSnapshot(platoonId: string): Promise<Snapshot | null> {
	const head = await prisma.activityLog.findFirst({
		where: { platoonId },
		orderBy: { seq: 'desc' },
		select: { seq: true, entryHash: true },
	});
	if (!head) return null;
	const rowCount = await prisma.activityLog.count({ where: { platoonId } });
	return {
		platoonId,
		seq: head.seq.toString(),
		entryHash: head.entryHash,
		rowCount,
		signedAt: new Date().toISOString(),
	};
}

async function main() {
	const { privateKey, publicKey } = loadOrCreateKey();
	fs.mkdirSync(ANCHOR_DIR, { recursive: true });

	const platoons = await prisma.platoon.findMany({ select: { id: true } });
	const manifestPath = path.join(ANCHOR_DIR, 'manifest.jsonl');
	const lines: string[] = [];

	for (const { id } of platoons) {
		const snap = await buildSnapshot(id);
		if (!snap) continue;
		const message = JSON.stringify(snap);
		const signature = crypto
			.sign(null, Buffer.from(message), privateKey)
			.toString('base64');
		const record = {
			...snap,
			signature,
			publicKey: publicKey.export({ format: 'der', type: 'spki' }).toString('base64'),
			alg: 'ed25519',
		};
		lines.push(JSON.stringify(record));
	}

	const stamp = new Date().toISOString().replace(/[:]/g, '-');
	const runFile = path.join(ANCHOR_DIR, `anchor-${stamp}.jsonl`);
	fs.writeFileSync(runFile, lines.join('\n') + (lines.length ? '\n' : ''), {
		mode: 0o600,
	});
	fs.appendFileSync(manifestPath, lines.join('\n') + (lines.length ? '\n' : ''), {
		mode: 0o600,
	});

	console.log(`[anchor-audit-log] wrote ${lines.length} snapshot(s) to ${runFile}`);
	console.log(`[anchor-audit-log] manifest: ${manifestPath}`);
	console.log(
		'[anchor-audit-log] copy to write-once storage (S3 Object Lock, USB to safe, etc.) ASAP.',
	);

	await prisma.$disconnect();
}

main().catch(err => {
	console.error('[anchor-audit-log] fatal:', err);
	process.exit(1);
});
