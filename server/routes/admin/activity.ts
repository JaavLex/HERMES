import express from 'express';
import { prisma } from '../../utils/prisma.js';
import { verifyActivityLogChain } from '../../utils/activityLogger.js';

const router = express.Router();

// Verify the per-platoon hash chain. Returns ok or the seq where the chain
// breaks. Useful for periodic integrity checks; intended to be polled by a
// scheduled job and surfaced as an alert on failure.
router.get('/verify/:platoonId', async (req, res) => {
	const result = await verifyActivityLogChain(String(req.params.platoonId));
	if (result.ok === true) {
		res.json({ ok: true });
		return;
	}
	res.json({ ok: false, brokenAtSeq: result.brokenAtSeq.toString() });
});

router.get('/', async (req, res) => {
  const limit = Math.min(parseInt(String(req.query.limit ?? '100'), 10), 500);
  const offset = parseInt(String(req.query.offset ?? '0'), 10);
  const { platoonId, module, action } = req.query;
  const where: Record<string, unknown> = {};
  if (platoonId) where.platoonId = String(platoonId);
  if (module) where.module = String(module);
  if (action) where.action = String(action);
  const [logs, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      include: {
        platoon: { select: { id: true, name: true } },
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { timestamp: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.activityLog.count({ where }),
  ]);
  res.json({ logs, total, limit, offset });
});

export default router;
