import express from 'express';
import { z } from 'zod';
import { prisma } from '../../utils/prisma.js';
import { validateBody } from '../../utils/validate.js';

const router = express.Router();

const createVehicleSchema = z
  .object({
    platoonId: z.string().min(1).max(64),
    licensePlate: z.string().trim().min(1).max(20),
    name: z.string().trim().min(1).max(80),
    vehicleType: z.string().trim().min(1).max(60),
    isFunctional: z.boolean().optional(),
    fuelCapacity: z.number().nonnegative().max(1_000_000),
    currentFuel: z.number().nonnegative().max(1_000_000).optional(),
    weightCapacity: z.number().nonnegative().max(1_000_000).nullish(),
    maxPalettes: z.number().int().nonnegative().max(10_000).nullish(),
    passengerCapacity: z.number().int().nonnegative().max(1_000).nullish(),
    isFuelTanker: z.boolean().optional(),
    fuelSupplyCapacity: z.number().nonnegative().max(1_000_000).nullish(),
    currentFuelSupply: z.number().nonnegative().max(1_000_000).nullish(),
    litersPerMinute: z.number().nonnegative().max(10_000).nullish(),
    linkedSupplyId: z.string().max(64).nullish(),
    notes: z.string().max(2000).nullish(),
    ownerUnit: z.string().max(120).nullish(),
    isLogisticPlatoon: z.boolean().optional(),
    assignedToId: z.string().max(64).nullish(),
    customDriverRank: z.string().max(40).nullish(),
    customDriverName: z.string().max(120).nullish(),
    customDriverCompany: z.string().max(120).nullish(),
  })
  .strict();

// platoonId is immutable on update — refuse it explicitly so callers can't
// silently move a vehicle to another platoon (which would also bypass the
// @@unique([platoonId, licensePlate]) guard in unintuitive ways).
const updateVehicleSchema = createVehicleSchema.omit({ platoonId: true }).partial().strict();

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

router.post('/', validateBody(createVehicleSchema), async (req, res) => {
  const vehicle = await prisma.vehicle.create({
    data: req.body as z.infer<typeof createVehicleSchema>,
  });
  res.status(201).json(vehicle);
});

router.patch('/:id', validateBody(updateVehicleSchema), async (req, res) => {
  try {
    const vehicle = await prisma.vehicle.update({
      where: { id: req.params.id },
      data: req.body as z.infer<typeof updateVehicleSchema>,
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
