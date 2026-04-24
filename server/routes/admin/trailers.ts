import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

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

router.post('/', async (req, res) => {
  const { platoonId, licensePlate, name, trailerType } = req.body;
  if (!platoonId || !licensePlate || !name || !trailerType) {
    return res.status(400).json({ error: 'platoonId, licensePlate, name, trailerType are required' });
  }
  const trailer = await prisma.trailer.create({
    data: { platoonId, licensePlate, name, trailerType },
  });
  res.status(201).json(trailer);
});

router.patch('/:id', async (req, res) => {
  try {
    const trailer = await prisma.trailer.update({
      where: { id: req.params.id },
      data: req.body,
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
