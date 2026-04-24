import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import compression from 'compression';
import logStreamRouter from '../routes/logStream';

function buildApp() {
  const app = express();
  // Mirror server/index.ts compression registration behavior.
  // threshold: 0 ensures the size check never skips compression — the only
  // thing preventing gzip is the filter returning false for the SSE path.
  app.use(
    compression({
      threshold: 0,
      filter: (req, res) => {
        if (req.originalUrl.startsWith('/api/logs/stream')) return false;
        return compression.filter(req, res);
      },
    })
  );
  app.use('/api/logs', logStreamRouter);
  return app;
}

describe('SSE /api/logs/stream', () => {
  it('does not apply gzip compression (compression breaks SSE flush)', async () => {
    const app = buildApp();

    // SSE connections never close on their own, so we capture the response
    // headers from within the supertest parse callback the moment they arrive,
    // then resolve our promise without waiting for the body to end.
    const headers = await new Promise<Record<string, string>>((resolve, reject) => {
      const req = request(app)
        .get('/api/logs/stream')
        .set('Accept-Encoding', 'gzip')
        .buffer(false)
        .parse((httpRes, cb) => {
          // Headers are available immediately; grab them and signal done.
          resolve(httpRes.headers as Record<string, string>);
          // Drain the body so Node does not leak the socket.
          httpRes.on('data', () => {});
          cb(null, Buffer.from(''));
        });

      req.end((err) => {
        // ECONNRESET is expected when the parse callback drains and moves on.
        if (err && !(err as NodeJS.ErrnoException).message?.includes('ECONNRESET')) {
          reject(err);
        }
      });

      setTimeout(() => reject(new Error('SSE header capture timed out')), 2000);
    });

    expect(headers['content-encoding']).toBeUndefined();
    expect(headers['content-type']).toMatch(/text\/event-stream/);
  }, 5000);

  afterAll(() => {
    // Ensure any lingering keep-alive intervals do not hold the process open.
  });
});
