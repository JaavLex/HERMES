import express from 'express';
import { prisma } from '../../utils/prisma.js';
import { getConfig } from './lookupConfigs.js';

const router = express.Router();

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

  if (typeof key !== 'string' || typeof label !== 'string') {
    return res.status(400).json({ error: 'key and label must be strings' });
  }
  if (labelFr !== undefined && typeof labelFr !== 'string')
    return res.status(400).json({ error: 'labelFr must be a string' });
  if (labelDe !== undefined && typeof labelDe !== 'string')
    return res.status(400).json({ error: 'labelDe must be a string' });
  if (labelIt !== undefined && typeof labelIt !== 'string')
    return res.status(400).json({ error: 'labelIt must be a string' });
  if (order !== undefined && typeof order !== 'number')
    return res.status(400).json({ error: 'order must be a number' });

  const trimmedKey = key.trim();
  if (!/^[A-Z][A-Z0-9_]*$/.test(trimmedKey)) {
    return res
      .status(400)
      .json({ error: 'key must be UPPERCASE_SNAKE_ASCII (start with letter, only A-Z, 0-9, _)' });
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
        key: trimmedKey,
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
  const stringFields = ['label', 'labelFr', 'labelDe', 'labelIt'] as const;
  for (const field of stringFields) {
    if (field in req.body) {
      const v = req.body[field];
      if (v !== null && typeof v !== 'string') {
        return res.status(400).json({ error: `${field} must be a string` });
      }
      data[field] = v;
    }
  }
  if ('order' in req.body) {
    if (typeof req.body.order !== 'number') {
      return res.status(400).json({ error: 'order must be a number' });
    }
    data.order = req.body.order;
  }
  if ('archived' in req.body) {
    if (typeof req.body.archived !== 'boolean') {
      return res.status(400).json({ error: 'archived must be a boolean' });
    }
    data.archived = req.body.archived;
  }

  try {
    const row = await config.model.update({ where: { id: req.params.id }, data });
    res.json(row);
  } catch (err) {
    if ((err as { code?: string }).code === 'P2025') {
      return res.status(404).json({ error: 'Lookup not found' });
    }
    throw err;
  }
});

// DELETE /:type/:id — hard delete; refuses if any dependent rows reference the key
router.delete('/:type/:id', async (req, res) => {
  const config = getConfig(req.params.type);
  if (!config) return res.status(400).json({ error: 'Unknown lookup type' });

  try {
    await prisma.$transaction(async (tx) => {
      // Use the tx-bound delegate so findUnique + delete are part of the transaction.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const txModel: any = (tx as unknown as Record<string, unknown>)[config.modelName];
      const row = await txModel.findUnique({ where: { id: req.params.id } });
      if (!row) {
        const e = new Error('NOT_FOUND') as Error & { code: string };
        e.code = 'NOT_FOUND';
        throw e;
      }
      const used = await config.usage(row.key, tx);
      if (used > 0) {
        const e = new Error('IN_USE') as Error & { code: string; usedBy: number };
        e.code = 'IN_USE';
        e.usedBy = used;
        throw e;
      }
      await txModel.delete({ where: { id: req.params.id } });
    });
    res.status(204).end();
  } catch (err) {
    const e = err as { code?: string; usedBy?: number };
    if (e.code === 'NOT_FOUND') return res.status(404).json({ error: 'Lookup not found' });
    if (e.code === 'IN_USE') return res.status(409).json({ error: 'In use', usedBy: e.usedBy });
    if (e.code === 'P2025') return res.status(404).json({ error: 'Lookup not found' });
    throw err;
  }
});

export default router;
