import express from 'express';
import { prisma } from '../../utils/prisma.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { platoonId } = req.query;
  const where = platoonId ? { platoonId: String(platoonId) } : {};
  const vehicles = await prisma.vehicle.findMany({
    where,
    include: { platoon: { select: { id: true, name: true } } },
    orderBy: [{ platoonId: 'asc' }, { name: 'asc' }],
  });
  res.json(vehicles);
});

router.post('/', async (req, res) => {
  const { platoonId, licensePlate, name, vehicleType, fuelCapacity } = req.body;
  if (!platoonId || !licensePlate || !name || !vehicleType || fuelCapacity == null) {
    return res.status(400).json({ error: 'platoonId, licensePlate, name, vehicleType, fuelCapacity are required' });
  }
  const vehicle = await prisma.vehicle.create({ data: req.body });
  res.status(201).json(vehicle);
});

router.patch('/:id', async (req, res) => {
  try {
    const vehicle = await prisma.vehicle.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(vehicle);
  } catch {
    res.status(404).json({ error: 'Vehicle not found' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.vehicle.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Vehicle not found' });
  }
});

export default router;
