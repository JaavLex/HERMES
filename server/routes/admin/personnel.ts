import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { platoonId } = req.query;
  const where = platoonId ? { platoonId: String(platoonId) } : {};
  const personnel = await prisma.personnel.findMany({
    where,
    include: { platoon: { select: { id: true, name: true } } },
    orderBy: [{ platoonId: 'asc' }, { lastName: 'asc' }],
  });
  res.json(personnel);
});

router.post('/', async (req, res) => {
  const { platoonId, firstName, lastName, rank, function: fn, licenses } = req.body;
  if (!platoonId || !firstName || !lastName || !rank) {
    return res.status(400).json({ error: 'platoonId, firstName, lastName, rank are required' });
  }
  const person = await prisma.personnel.create({
    data: {
      platoonId,
      firstName,
      lastName,
      rank,
      function: fn ?? null,
      licenses: licenses ?? [],
    },
  });
  res.status(201).json(person);
});

router.patch('/:id', async (req, res) => {
  try {
    const person = await prisma.personnel.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(person);
  } catch {
    res.status(404).json({ error: 'Personnel not found' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.personnel.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Personnel not found' });
  }
});

export default router;
