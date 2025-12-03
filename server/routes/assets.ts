import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/assets - Get all assets
router.get('/', async (req, res) => {
  try {
    const assets = await prisma.asset.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(assets);
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({ error: 'Failed to fetch assets' });
  }
});

// POST /api/assets - Create new asset
router.post('/', async (req, res) => {
  try {
    const { name, category, subtype, availability, capacity, currentLevel, ammoType, ammoQty, notes } = req.body;
    
    const asset = await prisma.asset.create({
      data: {
        name,
        category,
        subtype,
        availability: availability || 'OPERATIONAL',
        capacity: capacity ? parseFloat(capacity) : null,
        currentLevel: currentLevel ? parseFloat(currentLevel) : null,
        ammoType,
        ammoQty: ammoQty ? parseFloat(ammoQty) : null,
        notes,
      },
    });
    
    res.status(201).json(asset);
  } catch (error) {
    console.error('Error creating asset:', error);
    res.status(500).json({ error: 'Failed to create asset' });
  }
});

// PUT /api/assets/:id - Update asset
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, subtype, availability, capacity, currentLevel, ammoType, ammoQty, notes } = req.body;
    
    const asset = await prisma.asset.update({
      where: { id },
      data: {
        name,
        category,
        subtype,
        availability,
        capacity: capacity ? parseFloat(capacity) : undefined,
        currentLevel: currentLevel ? parseFloat(currentLevel) : undefined,
        ammoType,
        ammoQty: ammoQty ? parseFloat(ammoQty) : undefined,
        notes,
      },
    });
    
    res.json(asset);
  } catch (error) {
    console.error('Error updating asset:', error);
    res.status(500).json({ error: 'Failed to update asset' });
  }
});

// PATCH /api/assets/:id/fuel - Quick update fuel level
router.patch('/:id/fuel', async (req, res) => {
  try {
    const { id } = req.params;
    const { currentLevel } = req.body;
    
    const asset = await prisma.asset.update({
      where: { id },
      data: {
        currentLevel: parseFloat(currentLevel),
      },
    });
    
    res.json(asset);
  } catch (error) {
    console.error('Error updating fuel level:', error);
    res.status(500).json({ error: 'Failed to update fuel level' });
  }
});

// PATCH /api/assets/:id/availability - Quick update availability
router.patch('/:id/availability', async (req, res) => {
  try {
    const { id } = req.params;
    const { availability } = req.body;
    
    const asset = await prisma.asset.update({
      where: { id },
      data: {
        availability,
      },
    });
    
    res.json(asset);
  } catch (error) {
    console.error('Error updating availability:', error);
    res.status(500).json({ error: 'Failed to update availability' });
  }
});

// DELETE /api/assets/:id - Delete asset
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.asset.delete({
      where: { id },
    });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting asset:', error);
    res.status(500).json({ error: 'Failed to delete asset' });
  }
});

export default router;
