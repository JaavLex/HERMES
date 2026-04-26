import express from 'express';
import { z } from 'zod';
import { prisma } from '../../utils/prisma.js';
import { validateBody } from '../../utils/validate.js';

const router = express.Router();

const createTrailerSchema = z
  .object({
    platoonId: z.string().min(1).max(64),
    licensePlate: z.string().trim().min(1).max(20),
    name: z.string().trim().min(1).max(80),
    trailerType: z.string().trim().min(1).max(60),
    customTrailerType: z.string().max(60).nullish(),
    isFunctional: z.boolean().optional(),
    fuelCapacity: z.number().nonnegative().max(1_000_000).nullish(),
    currentFuel: z.number().nonnegative().max(1_000_000).nullish(),
    maxPalettes: z.number().int().nonnegative().max(10_000).nullish(),
    maxJerrycans: z.number().int().nonnegative().max(10_000).nullish(),
    notes: z.string().max(2000).nullish(),
    isLogisticPlatoon: z.boolean().optional(),
    assignedToId: z.string().max(64).nullish(),
    customDriverRank: z.string().max(40).nullish(),
    customDriverName: z.string().max(120).nullish(),
    customDriverCompany: z.string().max(120).nullish(),
  })
  .strict();

const updateTrailerSchema = createTrailerSchema.omit({ platoonId: true }).partial().strict();

router.get('/', async (req, res) => {
  const { platoonId } = req.query;
  const where = platoonId ? { platoonId: String(platoonId) } : {};
  const trailers = await prisma.trailer.findMany({
    where,
    include: { platoon: { select: { id: true, name: true } } },
    orderBy: [{ platoonId: 'asc' }, { name: 'asc' }],
  });
  res.json(trailers);
});

router.post('/', validateBody(createTrailerSchema), async (req, res) => {
  const trailer = await prisma.trailer.create({
    data: req.body as z.infer<typeof createTrailerSchema>,
  });
  res.status(201).json(trailer);
});

router.patch('/:id', validateBody(updateTrailerSchema), async (req, res) => {
  try {
    const trailer = await prisma.trailer.update({
      where: { id: req.params.id },
      data: req.body as z.infer<typeof updateTrailerSchema>,
    });
    res.json(trailer);
  } catch {
    res.status(404).json({ error: 'Trailer not found' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.trailer.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Trailer not found' });
  }
});

export default router;
