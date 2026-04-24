import type { Request } from 'express';

/**
 * Returns true when `req` targets the SSE log-stream endpoint.
 *
 * We read `req.originalUrl` rather than `req.path` because `compression`
 * evaluates its filter during `onHeaders`, by which time express has
 * already rewritten `req.url` (and therefore `req.path`) to the
 * router-local path (`/stream`) inside the router mounted at `/api/logs`.
 * `originalUrl` retains the full path and is stable across routing.
 *
 * We strip the query string before comparing so that e.g.
 * `/api/logs/stream?x=1` still matches.
 */
export function isSSERoute(req: Request): boolean {
	const path = req.originalUrl.split('?')[0];
	return path === '/api/logs/stream';
}
