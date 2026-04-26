import express from 'express';
import { z } from 'zod';
import { prisma } from '../../utils/prisma.js';
import { validateBody } from '../../utils/validate.js';

const router = express.Router();

const createPersonnelSchema = z
  .object({
    platoonId: z.string().min(1).max(64),
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    rank: z.string().trim().min(1).max(40),
    function: z.string().trim().min(1).max(80),
    licenses: z.string().max(2048).optional(),
    weaponRestriction: z.boolean().optional(),
    presence: z.boolean().optional(),
    medicalExemption: z.boolean().optional(),
    readiness: z.enum(['AVAILABLE', 'BUSY']).optional(),
    notes: z.string().max(2000).nullish(),
  })
  .strict();

const updatePersonnelSchema = createPersonnelSchema
  .omit({ platoonId: true })
  .partial()
  .strict();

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

router.post('/', validateBody(createPersonnelSchema), async (req, res) => {
  const data = req.body as z.infer<typeof createPersonnelSchema>;
  const person = await prisma.personnel.create({
    data: {
      platoonId: data.platoonId,
      firstName: data.firstName,
      lastName: data.lastName,
      rank: data.rank,
      function: data.function,
      licenses: data.licenses ?? '[]',
      weaponRestriction: data.weaponRestriction,
      presence: data.presence,
      medicalExemption: data.medicalExemption,
      readiness: data.readiness,
      notes: data.notes ?? null,
    },
  });
  res.status(201).json(person);
});

router.patch('/:id', validateBody(updatePersonnelSchema), async (req, res) => {
  try {
    const person = await prisma.personnel.update({
      where: { id: req.params.id },
      data: req.body as z.infer<typeof updatePersonnelSchema>,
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
