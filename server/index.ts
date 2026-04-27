import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Import routes
import authRoutes from './routes/auth.js';
import passkeyRoutes from './routes/passkey.js';
import totpRoutes from './routes/totp.js';
import printRoutes from './routes/print.js';
import vaultKeysRoutes from './routes/vaultKeys.js';
import vaultRecoveryRoutes from './routes/vaultRecovery.js';
import mapRoutes from './routes/map.js';
import personnelRoutes from './routes/personnel.js';
import vehiclesRoutes from './routes/vehicles.js';
import trailersRoutes from './routes/trailers.js';
import suppliesRoutes from './routes/supplies.js';
import journalRoutes from './routes/journal.js';
import routeGeneratorRoutes from './routes/routeGenerator.js';
import logStreamRoutes from './routes/logStream.js';
import ordersRoutes from './routes/orders.js';
import calendarRoutes from './routes/calendar.js';
import squadsRoutes from './routes/squads.js';
import activityLogRoutes from './routes/activityLog.js';
import bookingsRoutes from './routes/bookings.js';
import trailerBookingsRoutes from './routes/trailerBookings.js';
import convoysRoutes from './routes/convoys.js';
import chatRoutes from './routes/chat.js';
import platoonRoutes from './routes/platoon.js';
import proxyRoutes from './routes/proxy.js';
import reconReportsRoutes from './routes/reconReports.js';
import adminRouter from './routes/admin/index.js';
import lookupsRouter from './routes/lookups.js';
import { prisma } from './utils/prisma.js';
import { isSSERoute } from './utils/sseRoute.js';
import { csrfProtect } from './utils/csrf.js';

// Load environment variables
config();

// BigInt JSON serialization. Prisma returns bigint columns (e.g. ActivityLog.seq)
// as native BigInt; res.json() throws "Do not know how to serialize a BigInt"
// without this. Serialize as a string to preserve precision over JSON.
(BigInt.prototype as unknown as { toJSON(): string }).toJSON = function () {
	return this.toString();
};

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

// Security: Helmet for non-CSP headers + a custom CSP middleware so we can
// inject a per-request nonce. Helmet 8 dropped function-valued directives,
// so we set the CSP header ourselves.
import crypto from 'node:crypto';

app.use(
	helmet({
		contentSecurityPolicy: false, // we set this ourselves below
		crossOriginEmbedderPolicy: false,
		crossOriginOpenerPolicy: { policy: 'same-origin' },
		crossOriginResourcePolicy: { policy: 'same-origin' },
		referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
		strictTransportSecurity: isProduction
			? { maxAge: 63072000, includeSubDomains: true, preload: true }
			: false,
	}),
);

// Per-request nonce + CSP header. Vite's prod bundle emits only external
// <script src> tags, so 'self' is sufficient there; the nonce is still
// generated and exposed via res.locals.cspNonce for any future inline use
// (e.g. server-rendered bootstrap script). Dev allows 'unsafe-inline' for
// Vite's HMR client.
app.use((_req, res, next) => {
	const nonce = crypto.randomBytes(16).toString('base64');
	(res.locals as Record<string, string>).cspNonce = nonce;

	const scriptSrc = isProduction
		? `'self' 'nonce-${nonce}'`
		: `'self' 'nonce-${nonce}' 'unsafe-inline'`;

	const directives = [
		`default-src 'self'`,
		`script-src ${scriptSrc}`,
		`style-src 'self' 'unsafe-inline'`,
		`img-src 'self' data: https: blob:`,
		`connect-src 'self' https://nominatim.openstreetmap.org https://api.open-meteo.com https://*.tile.openstreetmap.org https://router.project-osrm.org https://routing.openstreetmap.de https://overpass-api.de`,
		`font-src 'self' data:`,
		`object-src 'none'`,
		`media-src 'self'`,
		`frame-src 'none'`,
		`frame-ancestors 'none'`,
		`base-uri 'self'`,
		`form-action 'self'`,
	];
	if (isProduction) {
		directives.push(`upgrade-insecure-requests`);
		// Trusted Types: block unsafe DOM sinks (innerHTML etc.) unless the
		// caller goes through a registered policy. See src/main.tsx for the
		// matching client-side policy registration.
		directives.push(`require-trusted-types-for 'script'`);
	}
	res.setHeader('Content-Security-Policy', directives.join('; '));
	next();
});

// Extra security headers not covered by Helmet defaults
app.use((_req, res, next) => {
	res.setHeader(
		'Permissions-Policy',
		[
			'accelerometer=()',
			'camera=()',
			'geolocation=(self)',
			'gyroscope=()',
			'magnetometer=()',
			'microphone=()',
			'payment=()',
			'usb=()',
			'interest-cohort=()',
		].join(', ')
	);
	next();
});

// Compression middleware — bypass SSE routes so responses flush in real time.
app.use(
	compression({
		filter: (req, res) =>
			isSSERoute(req) ? false : compression.filter(req, res),
	})
);

// Logging middleware
if (isProduction) {
	const logFilePath = process.env.LOG_FILE_PATH;

	if (logFilePath) {
		const logDir = path.dirname(logFilePath);
		try {
			if (!fs.existsSync(logDir)) {
				fs.mkdirSync(logDir, { recursive: true });
			}
			const accessLogStream = fs.createWriteStream(logFilePath, { flags: 'a' });
			app.use(morgan('combined', { stream: accessLogStream }));
		} catch (error) {
			console.warn('Could not create log file, logging to console:', error);
			app.use(morgan('combined'));
		}
	} else {
		app.use(morgan('combined'));
	}
} else {
	app.use(morgan('dev'));
}

// Rate limiting. The auth router has a tighter per-(email,IP) limiter on
// /login (see routes/auth.ts), so this is the coarse outer guard.
const generalLimiter = rateLimit({
	windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
	max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'),
	standardHeaders: true,
	legacyHeaders: false,
	message: 'Too many requests from this IP, please try again later.',
});

const authLimiter = rateLimit({
	windowMs: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
	max: parseInt(process.env.AUTH_RATE_LIMIT_MAX_REQUESTS || '10'),
	standardHeaders: true,
	legacyHeaders: false,
	message: 'Too many authentication attempts, please try again later.',
	skipSuccessfulRequests: true,
});

// Apply rate limiting
app.use('/api/', generalLimiter);
app.use('/api/auth', authLimiter);

// CORS configuration
const allowedOrigins = isProduction
	? process.env.ALLOWED_ORIGINS?.split(',') || [
			process.env.FRONTEND_URL || 'https://your-domain.com',
	  ]
	: [
			'http://localhost:5173',
			'http://localhost:5174',
			'http://localhost:5175',
			'http://127.0.0.1:5173',
			'http://127.0.0.1:5174',
			'http://127.0.0.1:5175',
	  ];

app.use(
	cors({
		origin: allowedOrigins,
		credentials: true,
		methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
		allowedHeaders: ['Content-Type', 'Authorization'],
	})
);

app.use(cookieParser());
// Per-route bigger body limit for endpoints carrying GeoJSON. Mounted
// before the global parser so it runs first; the global parser then no-ops
// because express.json marks the request as already parsed. 2 MB is large
// enough for realistic convoy/route polylines but well below RAM-amp DoS
// territory.
app.use('/api/convoys', express.json({ limit: '2mb' }));
app.use('/api/routes', express.json({ limit: '2mb' }));
// Tight global body-size cap.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// CSRF double-submit. Mounted after cookies+body so the middleware can
// read req.cookies.csrf, before any state-changing route.
app.use('/api', csrfProtect);

// Auth routes (public)
app.use('/api/auth', authRoutes);
app.use('/api/auth/passkey', passkeyRoutes);
app.use('/api/auth/totp', totpRoutes);
app.use('/api/print', printRoutes);
app.use('/api/vault', vaultKeysRoutes);
app.use('/api/vault-recovery', vaultRecoveryRoutes);

// Protected routes (require authentication) - we'll add auth middleware later
app.use('/api/points', mapRoutes);
app.use('/api/personnel', personnelRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/trailers', trailersRoutes);
app.use('/api/supplies', suppliesRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/routes', routeGeneratorRoutes);
app.use('/api/logs', logStreamRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/squads', squadsRoutes);
app.use('/api/activity-log', activityLogRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/trailer-bookings', trailerBookingsRoutes);
app.use('/api/convoys', convoysRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/platoon', platoonRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/recon-reports', reconReportsRoutes);
app.use('/api/lookups', lookupsRouter);
app.use('/api/admin', adminRouter);

// Serve static files from the dist directory
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

// Health check
app.get('/api/health', (req, res) => {
	res.json({
		status: 'OK',
		message: 'HERMES Server is running',
		timestamp: new Date().toISOString(),
		environment: process.env.NODE_ENV || 'development',
		uptime: process.uptime(),
	});
});

// Metrics endpoint for Prometheus. Bound to localhost-only so the scrape
// has to come from a sibling container or an SSH tunnel; never expose this
// publicly. If the deployment requires remote scraping, front it with mTLS
// or a token-aware sidecar instead of opening the bare endpoint. Must be
// registered BEFORE the SPA fallback below — otherwise '*' would swallow
// /metrics and return index.html.
app.get('/metrics', (req, res) => {
	const remote = req.socket.remoteAddress ?? '';
	const isLocal =
		remote === '127.0.0.1' ||
		remote === '::1' ||
		remote === '::ffff:127.0.0.1';
	if (!isLocal) {
		return res.status(404).end();
	}
	res.set('Content-Type', 'text/plain');
	res.send('# HELP hermes_up Server status\n# TYPE hermes_up gauge\nhermes_up 1\n');
});

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
	res.sendFile(path.join(distPath, 'index.html'));
});

// Error handling middleware. Always log full error server-side; never return
// stack traces to the client (even in dev — staging deploys are routinely
// exposed and the stack reveals internal paths and dependency versions).
//
// Never log the request body verbatim: Express will pass through to this
// handler bodies that may contain passwords, recovery codes, vault keys, or
// TOTP secrets. Log the route, the error message, and the stack only.
const SENSITIVE_BODY_FIELDS = new Set([
	'password',
	'newPassword',
	'oldPassword',
	'currentPassword',
	'passwordHash',
	'recoveryCode',
	'totpToken',
	'totpSecret',
	'token',
	'refreshToken',
	'sudoToken',
	'inviteCode',
	'apiKey',
	'secret',
]);
function redactBody(body: unknown): unknown {
	if (!body || typeof body !== 'object') return body;
	const out: Record<string, unknown> = {};
	for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
		out[k] = SENSITIVE_BODY_FIELDS.has(k) ? '[redacted]' : v;
	}
	return out;
}
app.use((err: any, req: any, res: any, _next: any) => {
	console.error('Error:', {
		method: req?.method,
		path: req?.originalUrl,
		message: err?.message,
		stack: err?.stack,
		body: redactBody(req?.body),
	});
	const safeMessage = isProduction
		? 'An error occurred processing your request'
		: err?.message || 'Internal server error';
	res.status(err?.status || 500).json({ error: safeMessage });
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
	console.log(`\n${signal} received. Shutting down gracefully...`);

	// Stop accepting new connections
	server.close(() => {
		console.log('HTTP server closed');
	});

	// Close database connections
	await prisma.$disconnect();
	console.log('Database connections closed');

	process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start server
const server = app.listen(PORT, () => {
	console.log(`🚀 HERMES Server running on http://localhost:${PORT}`);
	console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
	console.log(`🔒 Environment: ${process.env.NODE_ENV || 'development'}`);
	if (isProduction) {
		console.log('✅ Production security enabled');
	}
});

export default app;
