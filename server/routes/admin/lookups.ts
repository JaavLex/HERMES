import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

type LookupType = 'rank' | 'function' | 'license' | 'vehicle-type' | 'trailer-type';

interface LookupConfig {
  // Prisma's strong typing makes a single union type awkward; the config table
  // is the intentional escape hatch, so a few `as any` casts on the model are OK.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: any;
  usage: (key: string) => Promise<number>;
}

const CONFIGS: Record<LookupType, LookupConfig> = {
  rank: {
    model: prisma.rankDef,
    usage: (key) => prisma.personnel.count({ where: { rank: key } }),
  },
  function: {
    model: prisma.functionDef,
    usage: (key) => prisma.personnel.count({ where: { function: key } }),
  },
  license: {
    model: prisma.licenseDef,
    usage: (key) => prisma.personnel.count({ where: { licenses: { contains: `"${key}"` } } }),
  },
  'vehicle-type': {
    model: prisma.vehicleTypeDef,
    usage: (key) => prisma.vehicle.count({ where: { vehicleType: key } }),
  },
  'trailer-type': {
    model: prisma.trailerTypeDef,
    usage: (key) => prisma.trailer.count({ where: { trailerType: key } }),
  },
};

const getConfig = (type: string): LookupConfig | null =>
  type in CONFIGS ? CONFIGS[type as LookupType] : null;

// GET /:type — list all rows (active + archived) ordered by `order`
router.get('/:type', async (req, res) => {
  const config = getConfig(req.params.type);
  if (!config) return res.status(400).json({ error: 'Unknown lookup type' });

  const rows = await config.model.findMany({ orderBy: { order: 'asc' } });
  res.json(rows);
});

// POST /:type — create a row, auto-assigning `order` to max+1 when omitted
router.post('/:type', async (req, res) => {
  const config = getConfig(req.params.type);
  if (!config) return res.status(400).json({ error: 'Unknown lookup type' });

  const { key, label, labelFr, labelDe, labelIt, order } = req.body;
  if (!key || !label) {
    return res.status(400).json({ error: 'key and label are required' });
  }

  let resolvedOrder: number;
  if (typeof order === 'number') {
    resolvedOrder = order;
  } else {
    const agg = await config.model.aggregate({ _max: { order: true } });
    resolvedOrder = (agg._max.order ?? 0) + 1;
  }

  try {
    const row = await config.model.create({
      data: {
        key,
        label,
        labelFr: labelFr ?? null,
        labelDe: labelDe ?? null,
        labelIt: labelIt ?? null,
        order: resolvedOrder,
      },
    });
    res.status(201).json(row);
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code === 'P2002') {
      return res.status(409).json({ error: 'Duplicate key' });
    }
    throw err;
  }
});

// PATCH /:type/:id — partial update; `key` is immutable
router.patch('/:type/:id', async (req, res) => {
  const config = getConfig(req.params.type);
  if (!config) return res.status(400).json({ error: 'Unknown lookup type' });

  if ('key' in req.body) {
    return res.status(400).json({ error: 'key is immutable' });
  }

  const data: Record<string, unknown> = {};
  for (const field of ['label', 'labelFr', 'labelDe', 'labelIt', 'order', 'archived'] as const) {
    if (field in req.body) data[field] = req.body[field];
  }

  try {
    const row = await config.model.update({ where: { id: req.params.id }, data });
    res.json(row);
  } catch {
    res.status(404).json({ error: 'Lookup not found' });
  }
});

// DELETE /:type/:id — hard delete; refuses if any dependent rows reference the key
router.delete('/:type/:id', async (req, res) => {
  const config = getConfig(req.params.type);
  if (!config) return res.status(400).json({ error: 'Unknown lookup type' });

  const row = await config.model.findUnique({ where: { id: req.params.id } });
  if (!row) return res.status(404).json({ error: 'Lookup not found' });

  const used = await config.usage(row.key);
  if (used > 0) {
    return res.status(409).json({ error: 'In use', usedBy: used });
  }

  try {
    await config.model.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Lookup not found' });
  }
});

export default router;
