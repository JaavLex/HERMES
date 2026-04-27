import express from 'express';
import rateLimit from 'express-rate-limit';
import { authenticateToken, type AuthRequest } from '../utils/auth.js';

const router = express.Router();

// Per-IP rate limit specifically for the upstream-facing proxy endpoints.
// Prevents an authenticated client from weaponizing our server's IP for
// nominatim/overpass/OSRM abuse, which would risk the upstreams blocking
// the whole HERMES installation.
const proxyLimiter = rateLimit({
	windowMs: 60 * 1000,
	max: 30,
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: 'Proxy rate limit exceeded — try again shortly.' },
});

const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_OVERPASS_QUERY_BYTES = 4096;

function withTimeout(ms: number): { signal: AbortSignal; cancel: () => void } {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), ms);
	return { signal: controller.signal, cancel: () => clearTimeout(timer) };
}

// Proxy for OSRM routing requests. Path is opaque — we forward whatever the
// client puts after /osrm/ as a routing query to a known upstream. The
// upstream URL is hardcoded; never echo it back to the client.
router.get('/osrm/*', proxyLimiter, authenticateToken, async (req: AuthRequest, res) => {
	const { signal, cancel } = withTimeout(UPSTREAM_TIMEOUT_MS);
	try {
		const path = req.params[0];
		const queryString = req.url.split('?')[1];
		const osrmUrl = `https://routing.openstreetmap.de/routed-car/${path}${queryString ? '?' + queryString : ''}`;
		const response = await fetch(osrmUrl, { signal });
		if (!response.ok) {
			return res.status(response.status).json({
				error: 'OSRM request failed',
				status: response.status,
			});
		}
		const data = await response.json();
		res.json(data);
	} catch (error) {
		console.error('OSRM proxy error:', (error as Error).message);
		res.status(502).json({ error: 'Failed to proxy OSRM request' });
	} finally {
		cancel();
	}
});

// Proxy for Overpass API. The body is an Overpass-QL query — we accept it
// only as a length-bounded string to keep us out of the easy abuse path.
// (Overpass already enforces complexity limits server-side.)
router.post('/overpass', proxyLimiter, authenticateToken, express.text({ type: '*/*', limit: '8kb' }), async (req: AuthRequest, res) => {
	const { signal, cancel } = withTimeout(UPSTREAM_TIMEOUT_MS);
	try {
		// Body may arrive as either a JSON envelope ({ query }) or a raw
		// text/x-www-form-urlencoded payload, depending on the client.
		// Normalize to a single string and length-cap before forwarding.
		const raw =
			typeof req.body === 'string'
				? req.body
				: typeof req.body?.query === 'string'
					? req.body.query
					: '';
		const query = raw.trim();
		if (!query) {
			return res.status(400).json({ error: 'Missing Overpass query' });
		}
		if (Buffer.byteLength(query, 'utf8') > MAX_OVERPASS_QUERY_BYTES) {
			return res.status(413).json({ error: 'Overpass query too large' });
		}

		const response = await fetch('https://overpass-api.de/api/interpreter', {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: query,
			signal,
		});
		if (!response.ok) {
			return res.status(response.status).json({
				error: 'Overpass request failed',
				status: response.status,
			});
		}
		const data = await response.json();
		res.json(data);
	} catch (error) {
		console.error('Overpass proxy error:', (error as Error).message);
		res.status(502).json({ error: 'Failed to proxy Overpass request' });
	} finally {
		cancel();
	}
});

export default router;
