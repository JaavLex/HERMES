process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret';

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import authRouter from '../routes/auth';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRouter);

describe('POST /api/auth/register', () => {
  it('returns 410 Gone with an explanatory message', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'x@y.z', password: 'p', firstName: 'A', lastName: 'B', mode: 'create' });
    expect(res.status).toBe(410);
    expect(res.body.error).toMatch(/disabled/i);
  });
});
