import express from 'express';
import { prisma } from '../../utils/prisma.js';
import { generateInviteCode } from '../../utils/auth.js';
import { requireSudo } from '../../utils/sudoMode.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const platoons = await prisma.platoon.findMany({
    include: { _count: { select: { memberships: true, personnel: true, vehicles: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(platoons);
});

router.get('/:id', async (req, res) => {
  const platoon = await prisma.platoon.findUnique({
    where: { id: req.params.id },
    include: {
      memberships: { include: { user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } } } },
      _count: { select: { personnel: true, vehicles: true, trailers: true, supplies: true } },
    },
  });
  if (!platoon) return res.status(404).json({ error: 'Platoon not found' });
  res.json(platoon);
});

router.post('/', async (req, res) => {
  const { name, invitesEnabled } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const platoon = await prisma.platoon.create({
    data: {
      name,
      inviteCode: generateInviteCode(),
      invitesEnabled: invitesEnabled ?? true,
    },
  });
  res.status(201).json(platoon);
});

router.patch('/:id', async (req, res) => {
  const { name, invitesEnabled } = req.body;
  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name;
  if (invitesEnabled !== undefined) data.invitesEnabled = invitesEnabled;
  try {
    const platoon = await prisma.platoon.update({ where: { id: req.params.id }, data });
    res.json(platoon);
  } catch {
    res.status(404).json({ error: 'Platoon not found' });
  }
});

router.post('/:id/regenerate-invite', requireSudo, async (req, res) => {
  try {
    const platoon = await prisma.platoon.update({
      where: { id: req.params.id },
      data: { inviteCode: generateInviteCode() },
    });
    res.json({ inviteCode: platoon.inviteCode });
  } catch {
    res.status(404).json({ error: 'Platoon not found' });
  }
});

router.delete('/:id', requireSudo, async (req, res) => {
  try {
    await prisma.platoon.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Platoon not found' });
  }
});

router.post('/:id/members', async (req, res) => {
  const { userId, isOwner } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  try {
    const membership = await prisma.platoonMembership.create({
      data: { platoonId: req.params.id, userId, isOwner: !!isOwner },
    });
    res.status(201).json(membership);
  } catch {
    res.status(409).json({ error: 'User is already a member or platoon/user not found' });
  }
});

router.delete('/:id/members/:userId', async (req, res) => {
  try {
    await prisma.platoonMembership.delete({
      where: { userId_platoonId: { userId: req.params.userId, platoonId: req.params.id } },
    });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Membership not found' });
  }
});

export default router;
