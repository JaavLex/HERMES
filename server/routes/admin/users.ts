import express from 'express';
import { prisma } from '../../utils/prisma.js';
import { hashPassword, type AuthRequest } from '../../utils/auth.js';
import { requireSudo } from '../../utils/sudoMode.js';
import {
  enforcePasswordPolicy,
  PasswordPolicyError,
} from '../../utils/passwordPolicy.js';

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

function policyError(res: express.Response, err: PasswordPolicyError) {
  const status = err.code === 'HIBP_UNREACHABLE' ? 503 : 400;
  return res.status(status).json({ error: err.message, code: err.code });
}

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
  if (role && role !== 'USER' && role !== 'ADMIN') {
    return res.status(400).json({ error: 'role must be USER or ADMIN' });
  }
  try {
    await enforcePasswordPolicy(password, 'admin-user-create');
  } catch (err) {
    if (err instanceof PasswordPolicyError) return policyError(res, err);
    throw err;
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Email already in use' });
  const passwordHash = await hashPassword(password);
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
    try {
      await enforcePasswordPolicy(password, 'admin-user-update');
    } catch (err) {
      if (err instanceof PasswordPolicyError) return policyError(res, err);
      throw err;
    }
    data.passwordHash = await hashPassword(password);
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
