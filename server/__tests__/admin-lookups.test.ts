process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';

// Mock the prisma client before importing the router
const mockPrisma = {
  rankDef: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    aggregate: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  functionDef: { findMany: vi.fn() },
  licenseDef: { findMany: vi.fn() },
  vehicleTypeDef: { findMany: vi.fn() },
  trailerTypeDef: { findMany: vi.fn() },
  personnel: { count: vi.fn() },
  vehicle: { count: vi.fn() },
  trailer: { count: vi.fn() },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  $transaction: vi.fn(async (cb: any) => cb(mockPrisma)),
};

vi.mock('../utils/prisma', () => ({ prisma: mockPrisma }));

// Stub authenticateToken so we can drive req.user via header injection
vi.mock('../utils/auth', async () => {
  const actual = await vi.importActual<typeof import('../utils/auth')>('../utils/auth');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    authenticateToken: (req: any, _res: any, next: any) => {
      req.user = req.headers['x-test-user']
        ? JSON.parse(req.headers['x-test-user'] as string)
        : undefined;
      next();
    },
  };
});

// Import AFTER mocks are set up
const { default: adminRouter } = await import('../routes/admin/index');
const { default: lookupsRouter } = await import('../routes/lookups');

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/admin', adminRouter);
app.use('/api/lookups', lookupsRouter);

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
  // Reset every mock fn nested under each model delegate
  Object.values(mockPrisma).forEach((v: unknown) => {
    if (v && typeof v === 'object' && !('mockReset' in (v as object))) {
      Object.values(v as Record<string, unknown>).forEach((fn: unknown) => {
        (fn as { mockReset?: () => void })?.mockReset?.();
      });
    }
  });
  mockPrisma.$transaction.mockReset();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mockPrisma.$transaction.mockImplementation(async (cb: any) => cb(mockPrisma));
});

describe('POST /api/admin/lookups/:type', () => {
  it('creates a row and returns 201', async () => {
    mockPrisma.rankDef.aggregate.mockResolvedValue({ _max: { order: 3 } });
    mockPrisma.rankDef.create.mockResolvedValue({
      id: 'r1',
      key: 'CAPT',
      label: 'Captain',
      labelFr: null,
      labelDe: null,
      labelIt: null,
      order: 4,
      archived: false,
    });
    const res = await request(app)
      .post('/api/admin/lookups/rank')
      .set('x-test-user', adminHeader)
      .send({ key: 'CAPT', label: 'Captain' });
    expect(res.status).toBe(201);
    expect(res.body.key).toBe('CAPT');
    expect(res.body.order).toBe(4);
    expect(mockPrisma.rankDef.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ key: 'CAPT', label: 'Captain', order: 4 }),
    });
  });

  it('returns 409 on duplicate key (P2002)', async () => {
    mockPrisma.rankDef.aggregate.mockResolvedValue({ _max: { order: 1 } });
    mockPrisma.rankDef.create.mockRejectedValue({ code: 'P2002' });
    const res = await request(app)
      .post('/api/admin/lookups/rank')
      .set('x-test-user', adminHeader)
      .send({ key: 'CAPT', label: 'Captain' });
    expect(res.status).toBe(409);
  });

  it('returns 400 on missing key/label', async () => {
    const res = await request(app)
      .post('/api/admin/lookups/rank')
      .set('x-test-user', adminHeader)
      .send({});
    expect(res.status).toBe(400);
  });

  it('returns 400 on bad key shape (lowercase)', async () => {
    const res = await request(app)
      .post('/api/admin/lookups/rank')
      .set('x-test-user', adminHeader)
      .send({ key: 'lowercase', label: 'X' });
    expect(res.status).toBe(400);
  });

  it('returns 400 on bad type slug', async () => {
    const res = await request(app)
      .post('/api/admin/lookups/wrong-type')
      .set('x-test-user', adminHeader)
      .send({ key: 'OK', label: 'X' });
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/admin/lookups/:type/:id', () => {
  it('updates label and returns 200', async () => {
    mockPrisma.rankDef.update.mockResolvedValue({
      id: 'r1',
      key: 'CAPT',
      label: 'Renamed',
      labelFr: null,
      labelDe: null,
      labelIt: null,
      order: 4,
      archived: false,
    });
    const res = await request(app)
      .patch('/api/admin/lookups/rank/r1')
      .set('x-test-user', adminHeader)
      .send({ label: 'Renamed' });
    expect(res.status).toBe(200);
    expect(res.body.label).toBe('Renamed');
    expect(mockPrisma.rankDef.update).toHaveBeenCalledWith({
      where: { id: 'r1' },
      data: { label: 'Renamed' },
    });
  });

  it('returns 400 if `key` is in body (immutable)', async () => {
    const res = await request(app)
      .patch('/api/admin/lookups/rank/r1')
      .set('x-test-user', adminHeader)
      .send({ key: 'NEW' });
    expect(res.status).toBe(400);
    expect(mockPrisma.rankDef.update).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/admin/lookups/:type/:id', () => {
  it('returns 204 when not in use', async () => {
    mockPrisma.rankDef.findUnique.mockResolvedValue({ id: 'r1', key: 'CAPT' });
    mockPrisma.personnel.count.mockResolvedValue(0);
    mockPrisma.rankDef.delete.mockResolvedValue({ id: 'r1' });
    const res = await request(app)
      .delete('/api/admin/lookups/rank/r1')
      .set('x-test-user', adminHeader);
    expect(res.status).toBe(204);
    expect(mockPrisma.rankDef.delete).toHaveBeenCalledWith({ where: { id: 'r1' } });
  });

  it('returns 409 when in use, with usedBy count', async () => {
    mockPrisma.rankDef.findUnique.mockResolvedValue({ id: 'r1', key: 'CAPT' });
    mockPrisma.personnel.count.mockResolvedValue(5);
    const res = await request(app)
      .delete('/api/admin/lookups/rank/r1')
      .set('x-test-user', adminHeader);
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'In use', usedBy: 5 });
    expect(mockPrisma.rankDef.delete).not.toHaveBeenCalled();
  });

  it('returns 404 when not found', async () => {
    mockPrisma.rankDef.findUnique.mockResolvedValue(null);
    const res = await request(app)
      .delete('/api/admin/lookups/rank/missing')
      .set('x-test-user', adminHeader);
    expect(res.status).toBe(404);
    expect(mockPrisma.rankDef.delete).not.toHaveBeenCalled();
  });
});

describe('GET /api/admin/lookups/:type', () => {
  it('lists all rows', async () => {
    mockPrisma.rankDef.findMany.mockResolvedValue([
      { id: 'r1', key: 'CAPT', label: 'Captain', order: 1 },
      { id: 'r2', key: 'LT', label: 'Lieutenant', order: 2 },
    ]);
    const res = await request(app)
      .get('/api/admin/lookups/rank')
      .set('x-test-user', adminHeader);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
    expect(mockPrisma.rankDef.findMany).toHaveBeenCalledWith({ orderBy: { order: 'asc' } });
  });
});

describe('non-admin access', () => {
  it('returns 403 for USER role', async () => {
    const res = await request(app)
      .get('/api/admin/lookups/rank')
      .set('x-test-user', userHeader);
    expect(res.status).toBe(403);
    expect(mockPrisma.rankDef.findMany).not.toHaveBeenCalled();
  });
});

describe('GET /api/lookups (public)', () => {
  it('returns active rows only, ordered, grouped by responseKey', async () => {
    mockPrisma.rankDef.findMany.mockResolvedValue([{ id: 'r1', key: 'CAPT', label: 'Captain', order: 1 }]);
    mockPrisma.functionDef.findMany.mockResolvedValue([]);
    mockPrisma.licenseDef.findMany.mockResolvedValue([]);
    mockPrisma.vehicleTypeDef.findMany.mockResolvedValue([]);
    mockPrisma.trailerTypeDef.findMany.mockResolvedValue([]);

    const res = await request(app)
      .get('/api/lookups')
      .set('x-test-user', userHeader);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('rank');
    expect(res.body).toHaveProperty('function');
    expect(res.body).toHaveProperty('license');
    expect(res.body).toHaveProperty('vehicleType');
    expect(res.body).toHaveProperty('trailerType');

    // Verify each lookup model was queried with archived: false and ordered
    for (const fn of [
      mockPrisma.rankDef.findMany,
      mockPrisma.functionDef.findMany,
      mockPrisma.licenseDef.findMany,
      mockPrisma.vehicleTypeDef.findMany,
      mockPrisma.trailerTypeDef.findMany,
    ]) {
      expect(fn).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { archived: false },
          orderBy: [{ order: 'asc' }, { key: 'asc' }],
        })
      );
    }
  });
});
