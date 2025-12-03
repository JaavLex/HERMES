import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logActivity } from '../utils/activityLogger';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/supplies - Get all supplies
router.get('/', async (req, res) => {
  try {
    const supplies = await prisma.supply.findMany({
      orderBy: [
        { natoClass: 'asc' },
        { name: 'asc' }
      ]
    });
    res.json(supplies);
  } catch (error) {
    console.error('Error fetching supplies:', error);
    res.status(500).json({ error: 'Failed to fetch supplies' });
  }
});

// GET /api/supplies/class/:natoClass - Get supplies by NATO class
router.get('/class/:natoClass', async (req, res) => {
  try {
    const { natoClass } = req.params;
    const supplies = await prisma.supply.findMany({
      where: { natoClass: natoClass as any },
      orderBy: { name: 'asc' }
    });
    res.json(supplies);
  } catch (error) {
    console.error('Error fetching supplies by class:', error);
    res.status(500).json({ error: 'Failed to fetch supplies' });
  }
});

// GET /api/supplies/low-stock - Get low stock items
router.get('/low-stock', async (req, res) => {
  try {
    const supplies = await prisma.supply.findMany({
      orderBy: { name: 'asc' }
    });
    // Filter in memory since Prisma doesn't support comparing two columns directly
    const lowStock = supplies.filter(s => s.minLevel && s.quantity < s.minLevel);
    res.json(lowStock);
  } catch (error) {
    console.error('Error fetching low stock supplies:', error);
    res.status(500).json({ error: 'Failed to fetch low stock supplies' });
  }
});

// POST /api/supplies - Create new supply
router.post('/', async (req, res) => {
  try {
    const { natoClass, name, quantity, unit, description, minLevel } = req.body;
    
    const supply = await prisma.supply.create({
      data: {
        natoClass,
        name,
        quantity: parseFloat(quantity) || 0,
        unit,
        description,
        minLevel: minLevel ? parseFloat(minLevel) : null,
      },
    });
    
    await logActivity({
      module: 'SUPPLIES',
      action: 'CREATE',
      entityType: 'Supply',
      entityId: supply.id,
      entityName: name,
      description: `Added new supply: ${name} (${natoClass})`,
      details: { natoClass, quantity, unit }
    });
    
    res.status(201).json(supply);
  } catch (error) {
    console.error('Error creating supply:', error);
    res.status(500).json({ error: 'Failed to create supply' });
  }
});

// PUT /api/supplies/:id - Update supply
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { natoClass, name, quantity, unit, description, minLevel } = req.body;
    
    const supply = await prisma.supply.update({
      where: { id },
      data: {
        natoClass,
        name,
        quantity: quantity !== undefined ? parseFloat(quantity) : undefined,
        unit,
        description,
        minLevel: minLevel !== undefined ? (minLevel ? parseFloat(minLevel) : null) : undefined,
      },
    });
    
    await logActivity({
      module: 'SUPPLIES',
      action: 'UPDATE',
      entityType: 'Supply',
      entityId: id,
      entityName: name,
      description: `Updated supply: ${name}`,
    });
    
    res.json(supply);
  } catch (error) {
    console.error('Error updating supply:', error);
    res.status(500).json({ error: 'Failed to update supply' });
  }
});

// PATCH /api/supplies/:id - Partial update (for quick quantity update)
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates: Record<string, unknown> = {};
    
    if (req.body.quantity !== undefined) {
      updates.quantity = parseFloat(req.body.quantity);
    }
    
    const supply = await prisma.supply.update({
      where: { id },
      data: updates,
    });
    
    res.json(supply);
  } catch (error) {
    console.error('Error updating supply:', error);
    res.status(500).json({ error: 'Failed to update supply' });
  }
});

// DELETE /api/supplies/:id - Delete supply
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const supply = await prisma.supply.findUnique({ where: { id } });
    
    await prisma.supply.delete({
      where: { id },
    });
    
    if (supply) {
      await logActivity({
        module: 'SUPPLIES',
        action: 'DELETE',
        entityType: 'Supply',
        entityId: id,
        entityName: supply.name,
        description: `Deleted supply: ${supply.name}`,
      });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting supply:', error);
    res.status(500).json({ error: 'Failed to delete supply' });
  }
});

export default router;
