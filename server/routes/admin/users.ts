import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../../utils/prisma.js';
import { type AuthRequest } from '../../utils/auth.js';
import { requireSudo } from '../../utils/sudoMode.js';

const router = express.Router();

const SAFE_USER = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

router.get('/', async (_req, res) => {
  const users = await prisma.user.findMany({
    select: SAFE_USER,
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
});

router.get('/:id', async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { ...SAFE_USER, memberships: { include: { platoon: true } } },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

router.post('/', async (req, res) => {
  const { email, password, firstName, lastName, role } = req.body;
  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: 'email, password, firstName, lastName are required' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (role && role !== 'USER' && role !== 'ADMIN') {
    return res.status(400).json({ error: 'role must be USER or ADMIN' });
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Email already in use' });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, firstName, lastName, role: role ?? 'USER' },
    select: SAFE_USER,
  });
  res.status(201).json(user);
});

router.patch('/:id', async (req, res) => {
  const { email, firstName, lastName, role, password } = req.body;
  const data: Record<string, unknown> = {};
  if (email !== undefined) data.email = email;
  if (firstName !== undefined) data.firstName = firstName;
  if (lastName !== undefined) data.lastName = lastName;
  if (role !== undefined) {
    if (role !== 'USER' && role !== 'ADMIN') {
      return res.status(400).json({ error: 'role must be USER or ADMIN' });
    }
    data.role = role;
  }
  if (password !== undefined) {
    if (password.length < 8) return res.status(400).json({ error: 'Password too short' });
    data.passwordHash = await bcrypt.hash(password, 10);
  }
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: SAFE_USER,
    });
    res.json(user);
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

router.delete('/:id', requireSudo, async (req: AuthRequest, res) => {
  if (req.user?.userId === req.params.id) {
    return res.status(400).json({ error: 'You cannot delete your own account' });
  }
  try {
    await prisma.user.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

export default router;
