import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/personnel - Get all personnel
router.get('/', async (req, res) => {
  try {
    const personnel = await prisma.personnel.findMany({
      orderBy: { lastName: 'asc' }
    });
    
    // Parse licenses from JSON string
    const parsedPersonnel = personnel.map(person => ({
      ...person,
      licenses: JSON.parse(person.licenses || '[]')
    }));
    
    res.json(parsedPersonnel);
  } catch (error) {
    console.error('Error fetching personnel:', error);
    res.status(500).json({ error: 'Failed to fetch personnel' });
  }
});

// POST /api/personnel - Create new personnel
router.post('/', async (req, res) => {
  try {
    const { firstName, lastName, rank, function: personnelFunction, licenses, weaponRestriction, presence, medicalExemption, notes } = req.body;
    
    const person = await prisma.personnel.create({
      data: {
        firstName,
        lastName,
        rank,
        function: personnelFunction,
        licenses: JSON.stringify(licenses || []),
        weaponRestriction: Boolean(weaponRestriction),
        presence: Boolean(presence ?? true),
        medicalExemption: Boolean(medicalExemption),
        notes,
      },
    });
    
    res.status(201).json({
      ...person,
      licenses: JSON.parse(person.licenses)
    });
  } catch (error) {
    console.error('Error creating personnel:', error);
    res.status(500).json({ error: 'Failed to create personnel' });
  }
});

// PUT /api/personnel/:id - Update personnel
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, rank, function: personnelFunction, licenses, weaponRestriction, presence, medicalExemption, notes } = req.body;
    
    const person = await prisma.personnel.update({
      where: { id },
      data: {
        firstName,
        lastName,
        rank,
        function: personnelFunction,
        licenses: licenses ? JSON.stringify(licenses) : undefined,
        weaponRestriction: weaponRestriction !== undefined ? Boolean(weaponRestriction) : undefined,
        presence: presence !== undefined ? Boolean(presence) : undefined,
        medicalExemption: medicalExemption !== undefined ? Boolean(medicalExemption) : undefined,
        notes,
      },
    });
    
    res.json({
      ...person,
      licenses: JSON.parse(person.licenses)
    });
  } catch (error) {
    console.error('Error updating personnel:', error);
    res.status(500).json({ error: 'Failed to update personnel' });
  }
});

// DELETE /api/personnel/:id - Delete personnel
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.personnel.delete({
      where: { id },
    });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting personnel:', error);
    res.status(500).json({ error: 'Failed to delete personnel' });
  }
});

export default router;
