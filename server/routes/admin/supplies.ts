import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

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

router.post('/', async (req, res) => {
  const { platoonId, name, natoClass, quantity, unit } = req.body;
  if (!platoonId || !name || !natoClass || quantity == null || !unit) {
    return res.status(400).json({ error: 'platoonId, name, natoClass, quantity, unit are required' });
  }
  const supply = await prisma.supply.create({ data: req.body });
  res.status(201).json(supply);
});

router.patch('/:id', async (req, res) => {
  try {
    const supply = await prisma.supply.update({
      where: { id: req.params.id },
      data: req.body,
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
