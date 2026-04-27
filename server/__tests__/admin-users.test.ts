process.env.JWT_SECRET =
  process.env.JWT_SECRET ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
// Skip the network call to HIBP under unit tests; we exercise the
// policy itself in an isolated suite.
process.env.HIBP_DISABLE = '1';

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';

// Mock the prisma client before importing the router
const mockPrisma = {
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

vi.mock('../utils/prisma', () => ({ prisma: mockPrisma }));

// Stub authenticateToken + requireAdmin so we can drive req.user directly
vi.mock('../utils/auth', async () => {
  const actual = await vi.importActual<typeof import('../utils/auth')>('../utils/auth');
  return {
    ...actual,
    authenticateToken: (req: any, _res: any, next: any) => {
      req.user = req.headers['x-test-user']
        ? JSON.parse(req.headers['x-test-user'] as string)
        : undefined;
      next();
    },
  };
});

// Stub the sudo gate. The self-delete-prevention test exists to prove the
// route's own guard, not the sudo middleware (which has its own coverage).
// Without this, every state-changing admin call would 403 before reaching
// the route handler.
vi.mock('../utils/sudoMode', async () => {
  const actual = await vi.importActual<typeof import('../utils/sudoMode')>(
    '../utils/sudoMode',
  );
  return {
    ...actual,
    requireSudo: (_req: any, _res: any, next: any) => next(),
    verifySudoToken: () => true,
  };
});

// Import AFTER mocks are set up
const { default: adminRouter } = await import('../routes/admin/index');

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/admin', adminRouter);

const adminHeader = JSON.stringify({
  userId: 'admin-id',
  platoonId: '',
  email: 'admin@x',
  role: 'ADMIN',
});
const userHeader = JSON.stringify({
  userId: 'user-id',
  platoonId: '',
  email: 'user@x',
  role: 'USER',
});

beforeEach(() => {
  Object.values(mockPrisma.user).forEach(fn => fn.mockReset());
});

describe('GET /api/admin/users', () => {
  it('lists users for admin (no password hashes)', async () => {
    mockPrisma.user.findMany.mockResolvedValue([
      { id: 'a', email: 'admin@x', firstName: 'A', lastName: 'A', role: 'ADMIN', createdAt: new Date(), updatedAt: new Date() },
      { id: 'u', email: 'user@x', firstName: 'U', lastName: 'U', role: 'USER', createdAt: new Date(), updatedAt: new Date() },
    ]);
    const res = await request(app).get('/api/admin/users').set('x-test-user', adminHeader);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0]).not.toHaveProperty('passwordHash');
  });

  it('forbids non-admin', async () => {
    const res = await request(app).get('/api/admin/users').set('x-test-user', userHeader);
    expect(res.status).toBe(403);
  });
});

describe('POST /api/admin/users', () => {
  it('creates a user with USER role by default', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({
      id: 'new', email: 'new@x', firstName: 'New', lastName: 'User', role: 'USER', createdAt: new Date(), updatedAt: new Date(),
    });
    const res = await request(app)
      .post('/api/admin/users')
      .set('x-test-user', adminHeader)
      .send({ email: 'new@x', password: 'newpassword1234', firstName: 'New', lastName: 'User' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('USER');
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('rejects duplicate email', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: 'x', email: 'existing@x' });
    const res = await request(app)
      .post('/api/admin/users')
      .set('x-test-user', adminHeader)
      .send({ email: 'existing@x', password: 'abcdefgh1234', firstName: 'X', lastName: 'Y' });
    expect(res.status).toBe(409);
  });
});

describe('DELETE /api/admin/users/:id', () => {
  it('prevents an admin from deleting themselves', async () => {
    const res = await request(app)
      .delete('/api/admin/users/admin-id')
      .set('x-test-user', adminHeader);
    expect(res.status).toBe(400);
    expect(mockPrisma.user.delete).not.toHaveBeenCalled();
  });
});
