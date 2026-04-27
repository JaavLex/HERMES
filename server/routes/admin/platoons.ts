import express from 'express';
import { prisma } from '../../utils/prisma.js';
import { generateInviteCode, type AuthRequest } from '../../utils/auth.js';
import { requireSudo } from '../../utils/sudoMode.js';
import { logActivity } from '../../utils/activityLogger.js';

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

// Membership writes are sudo-gated and audited. Granting/removing access to
// a platoon is privilege-bearing; an admin session that's been stolen
// should not be enough to add an attacker to a target platoon undetected.
router.post('/:id/members', requireSudo, async (req: AuthRequest, res) => {
  const { userId, isOwner } = req.body;
  if (typeof userId !== 'string' || !userId) {
    return res.status(400).json({ error: 'userId is required' });
  }
  try {
    const membership = await prisma.platoonMembership.create({
      data: { platoonId: req.params.id, userId, isOwner: !!isOwner },
    });
    await logActivity({
      platoonId: req.params.id,
      userId: req.user?.userId,
      module: 'PERSONNEL',
      action: 'CREATE',
      entityType: 'PlatoonMembership',
      entityId: membership.userId,
      description: `Admin ${req.user?.email ?? 'unknown'} added user ${userId} to platoon ${req.params.id}${isOwner ? ' as owner' : ''}`,
      details: { isOwner: !!isOwner },
    });
    res.status(201).json(membership);
  } catch {
    res.status(409).json({ error: 'User is already a member or platoon/user not found' });
  }
});

router.delete('/:id/members/:userId', requireSudo, async (req: AuthRequest, res) => {
  try {
    await prisma.platoonMembership.delete({
      where: { userId_platoonId: { userId: req.params.userId, platoonId: req.params.id } },
    });
    await logActivity({
      platoonId: req.params.id,
      userId: req.user?.userId,
      module: 'PERSONNEL',
      action: 'DELETE',
      entityType: 'PlatoonMembership',
      entityId: req.params.userId,
      description: `Admin ${req.user?.email ?? 'unknown'} removed user ${req.params.userId} from platoon ${req.params.id}`,
    });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'Membership not found' });
  }
});

export default router;
