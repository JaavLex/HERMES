import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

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
