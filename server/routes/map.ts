import express from 'express';
import { PrismaClient } from '@prisma/client';
import { logActivity } from '../utils/activityLogger';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/points - Get all map points
router.get('/', async (req, res) => {
  try {
    const points = await prisma.mapPoint.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(points);
  } catch (error) {
    console.error('Error fetching points:', error);
    res.status(500).json({ error: 'Failed to fetch points' });
  }
});

// POST /api/points - Create a new map point
router.post('/', async (req, res) => {
  try {
    const { name, type, lat, lng, metadata } = req.body;
    const point = await prisma.mapPoint.create({
      data: {
        name,
        type,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });
    
    await logActivity({
      module: 'MAP',
      action: 'CREATE',
      entityType: 'MapPoint',
      entityId: point.id,
      entityName: name,
      description: `Created ${type} point "${name}" at coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      details: { type, lat, lng }
    });
    
    res.status(201).json(point);
  } catch (error) {
    console.error('Error creating point:', error);
    res.status(500).json({ error: 'Failed to create point' });
  }
});

// PUT /api/points/:id - Update a map point
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, lat, lng, metadata } = req.body;
    
    const point = await prisma.mapPoint.update({
      where: { id },
      data: {
        name,
        type,
        lat: lat ? parseFloat(lat) : undefined,
        lng: lng ? parseFloat(lng) : undefined,
        metadata: metadata ? JSON.stringify(metadata) : undefined,
      },
    });
    
    await logActivity({
      module: 'MAP',
      action: 'UPDATE',
      entityType: 'MapPoint',
      entityId: id,
      entityName: name,
      description: `Updated ${type} point "${name}"`,
    });
    
    res.json(point);
  } catch (error) {
    console.error('Error updating point:', error);
    res.status(500).json({ error: 'Failed to update point' });
  }
});

// DELETE /api/points/:id - Delete a map point
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const point = await prisma.mapPoint.findUnique({ where: { id } });
    
    await prisma.mapPoint.delete({
      where: { id },
    });
    
    if (point) {
      await logActivity({
        module: 'MAP',
        action: 'DELETE',
        entityType: 'MapPoint',
        entityId: id,
        entityName: point.name,
        description: `Deleted ${point.type} point "${point.name}"`,
      });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting point:', error);
    res.status(500).json({ error: 'Failed to delete point' });
  }
});

export default router;
