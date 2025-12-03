import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// Helper function to create/update linked supply for fuel tanker
async function syncFuelTankerSupply(trailerId: string, name: string, currentFuel: number, fuelCapacity: number) {
  // Check if supply already exists for this trailer
  const existingSupply = await prisma.supply.findFirst({
    where: { linkedTrailerId: trailerId }
  });

  const minLevel = Math.round(fuelCapacity * 0.2); // 20% is low stock alert

  if (existingSupply) {
    // Update existing supply
    await prisma.supply.update({
      where: { id: existingSupply.id },
      data: {
        name: `Fuel - ${name}`,
        quantity: currentFuel,
        minLevel: minLevel
      }
    });
  } else {
    // Create new linked supply
    await prisma.supply.create({
      data: {
        natoClass: 'CLASS_III',
        name: `Fuel - ${name}`,
        quantity: currentFuel,
        unit: 'L',
        description: `Linked to fuel tanker: ${name}`,
        minLevel: minLevel,
        linkedTrailerId: trailerId
      }
    });
  }
}

// GET /api/trailers - Get all trailers
router.get('/', async (req, res) => {
  try {
    const trailers = await prisma.trailer.findMany({
      orderBy: { name: 'asc' },
      include: { linkedSupply: true }
    });
    res.json(trailers);
  } catch (error) {
    console.error('Error fetching trailers:', error);
    res.status(500).json({ error: 'Failed to fetch trailers' });
  }
});

// POST /api/trailers - Create new trailer
router.post('/', async (req, res) => {
  try {
    const { licensePlate, name, trailerType, isFunctional, fuelCapacity, currentFuel, notes } = req.body;
    
    const trailer = await prisma.trailer.create({
      data: {
        licensePlate,
        name,
        trailerType,
        isFunctional: isFunctional ?? true,
        fuelCapacity: trailerType === 'FUEL_TANKER' ? parseFloat(fuelCapacity) || null : null,
        currentFuel: trailerType === 'FUEL_TANKER' ? parseFloat(currentFuel) || 0 : null,
        notes,
      },
    });

    // If it's a fuel tanker, create linked supply
    if (trailerType === 'FUEL_TANKER' && fuelCapacity) {
      await syncFuelTankerSupply(trailer.id, name, currentFuel || 0, fuelCapacity);
    }
    
    res.status(201).json(trailer);
  } catch (error) {
    console.error('Error creating trailer:', error);
    res.status(500).json({ error: 'Failed to create trailer' });
  }
});

// PUT /api/trailers/:id - Update trailer
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { licensePlate, name, trailerType, isFunctional, fuelCapacity, currentFuel, notes } = req.body;
    
    const trailer = await prisma.trailer.update({
      where: { id },
      data: {
        licensePlate,
        name,
        trailerType,
        isFunctional,
        fuelCapacity: trailerType === 'FUEL_TANKER' ? parseFloat(fuelCapacity) || null : null,
        currentFuel: trailerType === 'FUEL_TANKER' ? parseFloat(currentFuel) || 0 : null,
        notes,
      },
    });

    // Sync linked supply for fuel tanker
    if (trailerType === 'FUEL_TANKER' && fuelCapacity) {
      await syncFuelTankerSupply(id, name, currentFuel || 0, fuelCapacity);
    } else {
      // If changing from fuel tanker to another type, delete linked supply
      await prisma.supply.deleteMany({
        where: { linkedTrailerId: id }
      });
    }
    
    res.json(trailer);
  } catch (error) {
    console.error('Error updating trailer:', error);
    res.status(500).json({ error: 'Failed to update trailer' });
  }
});

// PATCH /api/trailers/:id - Partial update (for toggling functional status)
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates: Record<string, unknown> = {};
    
    if (req.body.isFunctional !== undefined) {
      updates.isFunctional = req.body.isFunctional;
    }
    
    const trailer = await prisma.trailer.update({
      where: { id },
      data: updates,
    });
    
    res.json(trailer);
  } catch (error) {
    console.error('Error updating trailer:', error);
    res.status(500).json({ error: 'Failed to update trailer' });
  }
});

// PATCH /api/trailers/:id/fuel - Update fuel level for fuel tanker
router.patch('/:id/fuel', async (req, res) => {
  try {
    const { id } = req.params;
    const { currentFuel } = req.body;
    
    const trailer = await prisma.trailer.update({
      where: { id },
      data: {
        currentFuel: parseFloat(currentFuel)
      },
    });

    // Update linked supply
    if (trailer.fuelCapacity) {
      await syncFuelTankerSupply(id, trailer.name, currentFuel, trailer.fuelCapacity);
    }
    
    res.json(trailer);
  } catch (error) {
    console.error('Error updating fuel level:', error);
    res.status(500).json({ error: 'Failed to update fuel level' });
  }
});

// DELETE /api/trailers/:id - Delete trailer
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete linked supply first (handled by onDelete: SetNull, but let's be explicit)
    await prisma.supply.deleteMany({
      where: { linkedTrailerId: id }
    });
    
    await prisma.trailer.delete({
      where: { id },
    });
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting trailer:', error);
    res.status(500).json({ error: 'Failed to delete trailer' });
  }
});

export default router;
