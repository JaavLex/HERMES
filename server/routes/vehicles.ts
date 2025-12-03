import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/vehicles - Get all vehicles
router.get('/', async (req, res) => {
  try {
    const vehicles = await prisma.vehicle.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(vehicles);
  } catch (error) {
    console.error('Error fetching vehicles:', error);
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

// POST /api/vehicles - Create new vehicle
router.post('/', async (req, res) => {
  try {
    const { licensePlate, name, vehicleType, isFunctional, fuelCapacity, currentFuel, notes } = req.body;
    
    const vehicle = await prisma.vehicle.create({
      data: {
        licensePlate,
        name,
        vehicleType,
        isFunctional: isFunctional ?? true,
        fuelCapacity: parseFloat(fuelCapacity) || 0,
        currentFuel: parseFloat(currentFuel) || 0,
        notes,
      },
    });
    
    res.status(201).json(vehicle);
  } catch (error) {
    console.error('Error creating vehicle:', error);
    res.status(500).json({ error: 'Failed to create vehicle' });
  }
});

// PUT /api/vehicles/:id - Update vehicle
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { licensePlate, name, vehicleType, isFunctional, fuelCapacity, currentFuel, notes } = req.body;
    
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        licensePlate,
        name,
        vehicleType,
        isFunctional,
        fuelCapacity: fuelCapacity !== undefined ? parseFloat(fuelCapacity) : undefined,
        currentFuel: currentFuel !== undefined ? parseFloat(currentFuel) : undefined,
        notes,
      },
    });
    
    res.json(vehicle);
  } catch (error) {
    console.error('Error updating vehicle:', error);
    res.status(500).json({ error: 'Failed to update vehicle' });
  }
});

// PATCH /api/vehicles/:id - Partial update (for toggling functional status or fuel)
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates: Record<string, unknown> = {};
    
    if (req.body.isFunctional !== undefined) {
      updates.isFunctional = req.body.isFunctional;
    }
    if (req.body.currentFuel !== undefined) {
      updates.currentFuel = parseFloat(req.body.currentFuel);
    }
    
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: updates,
    });
    
    res.json(vehicle);
  } catch (error) {
    console.error('Error updating vehicle:', error);
    res.status(500).json({ error: 'Failed to update vehicle' });
  }
});

// DELETE /api/vehicles/:id - Delete vehicle
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.vehicle.delete({
      where: { id },
    });
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting vehicle:', error);
    res.status(500).json({ error: 'Failed to delete vehicle' });
  }
});

export default router;
