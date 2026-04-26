import express from 'express';
import { z } from 'zod';
import { prisma } from '../../utils/prisma.js';
import { validateBody } from '../../utils/validate.js';

const router = express.Router();

const NATO_CLASSES = [
  'CLASS_I',
  'CLASS_II',
  'CLASS_III',
  'CLASS_IV',
  'CLASS_V',
  'CLASS_VI',
  'CLASS_VII',
  'CLASS_VIII',
  'CLASS_IX',
  'CLASS_X',
] as const;

const createSupplySchema = z
  .object({
    platoonId: z.string().min(1).max(64),
    natoClass: z.enum(NATO_CLASSES),
    name: z.string().trim().min(1).max(120),
    quantity: z.number().nonnegative().max(1e12),
    unit: z.string().trim().min(1).max(20),
    description: z.string().max(2000).nullish(),
    minLevel: z.number().nonnegative().max(1e12).nullish(),
    linkedTrailerId: z.string().max(64).nullish(),
    linkedVehicleId: z.string().max(64).nullish(),
  })
  .strict();

const updateSupplySchema = createSupplySchema.omit({ platoonId: true }).partial().strict();

router.get('/', async (req, res) => {
  const { platoonId } = req.query;
  const where = platoonId ? { platoonId: String(platoonId) } : {};
  const supplies = await prisma.supply.findMany({
    where,
    include: { platoon: { select: { id: true, name: true } } },
    orderBy: [{ platoonId: 'asc' }, { natoClass: 'asc' }, { name: 'asc' }],
  });
  res.json(supplies);
});

router.post('/', validateBody(createSupplySchema), async (req, res) => {
  const supply = await prisma.supply.create({
    data: req.body as z.infer<typeof createSupplySchema>,
  });
  res.status(201).json(supply);
});

router.patch('/:id', validateBody(updateSupplySchema), async (req, res) => {
  try {
    const supply = await prisma.supply.update({
      where: { id: req.params.id },
      data: req.body as z.infer<typeof updateSupplySchema>,
    });
    res.json(supply);
  } catch {
    res.status(404).json({ error: 'Supply not found' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.supply.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Supply not found' });
  }
});

export default router;
