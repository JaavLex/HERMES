import { describe, it, expect, vi } from 'vitest';
import type { Response, NextFunction } from 'express';
import { requireAdmin } from '../utils/requireAdmin';
import type { AuthRequest } from '../utils/auth';

function mockRes(): Response {
  const res: Partial<Response> = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as Response;
}

describe('requireAdmin', () => {
  it('rejects requests with no user', () => {
    const req = {} as AuthRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;
    requireAdmin(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects USER role with 403', () => {
    const req = { user: { userId: 'u', platoonId: 'p', email: 'x', role: 'USER' as const } } as AuthRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;
    requireAdmin(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('passes ADMIN role to next', () => {
    const req = { user: { userId: 'u', platoonId: 'p', email: 'x', role: 'ADMIN' as const } } as AuthRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;
    requireAdmin(req, res, next);
    expect(next).toHaveBeenCalledWith();
    expect(res.status).not.toHaveBeenCalled();
  });
});
